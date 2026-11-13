import assert from 'node:assert/strict';

// Polyfill browser globals BEFORE importing db/geolocation services
const memStorage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memStorage.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStorage.set(k, String(v));
    },
    removeItem: (k: string) => {
      memStorage.delete(k);
    },
    clear: () => {
      memStorage.clear();
    }
  },
  configurable: true
});

let mockGeoImpl: (
  success: (pos: GeolocationPosition) => void,
  error: (err: GeolocationPositionError) => void,
  options?: PositionOptions
) => void = () => {};

Object.defineProperty(globalThis, 'window', {
  value: {
    isSecureContext: true,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true
  },
  configurable: true
});

Object.defineProperty(globalThis, 'navigator', {
  value: {
    geolocation: {
      getCurrentPosition: (
        success: (pos: GeolocationPosition) => void,
        error: (err: GeolocationPositionError) => void,
        options?: PositionOptions
      ) => mockGeoImpl(success, error, options)
    }
  },
  configurable: true
});

async function runTests() {
  const { disableNetwork } = await import('firebase/firestore');
  const { db: firestoreDb } = await import('../src/firebase/config');
  const {
    captureGpsLocation,
    GeolocationCaptureError,
    classifyLocationVerification,
    buildGoogleMapsDirectionsUrl
  } = await import('../src/services/geolocation');

  const warnMessages: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnMessages.push(args.map(String).join(' '));
    origWarn.apply(console, args);
  };

  const { db, getLocalDateString } = await import('../src/services/db');

  // Allow initial Firestore snapshot listeners to complete rule handshake
  await new Promise((r) => setTimeout(r, 1500));
  const permWarnings = warnMessages.filter((m) => m.includes('Missing or insufficient permissions'));
  assert.equal(
    permWarnings.length,
    0,
    `Expected zero Firestore PERMISSION_DENIED warnings on deployed rules, got: ${permWarnings.join(' | ')}`
  );

  // Isolate mock test punches from mutating live production employee records for today
  await disableNetwork(firestoreDb);

  console.log('Running Flash Solar Attendance & GPS Verification Suite...');

  // 1. GPS Permission Granted + High Accuracy Check
  let requestedHighAccuracy = false;
  mockGeoImpl = (success, _error, options) => {
    requestedHighAccuracy = Boolean(options?.enableHighAccuracy);
    success({
      coords: {
        latitude: 28.3489123,
        longitude: 77.3174456,
        accuracy: 14.2,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({})
      },
      timestamp: 1794585600000,
      toJSON: () => ({})
    });
  };

  const gpsIn = await captureGpsLocation('PUNCH_IN');
  assert.equal(requestedHighAccuracy, true, 'Must request enableHighAccuracy: true');
  assert.equal(gpsIn.eventType, 'PUNCH_IN');
  assert.equal(gpsIn.latitude, 28.3489123);
  assert.equal(gpsIn.longitude, 77.3174456);
  assert.equal(gpsIn.accuracy, 14.2);
  assert.equal(classifyLocationVerification(gpsIn.accuracy), 'High Accuracy GPS');
  assert.ok(buildGoogleMapsDirectionsUrl(gpsIn.latitude, gpsIn.longitude).includes('28.3489123%2C77.3174456'));

  // 2. GPS Permission Denied -> Must throw explicit error and NOT create any record
  mockGeoImpl = (_success, error) => {
    error({
      code: 1, // PERMISSION_DENIED
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
      message: 'User denied Geolocation'
    });
  };

  await assert.rejects(
    () => captureGpsLocation('PUNCH_IN'),
    (err: unknown) => err instanceof GeolocationCaptureError && err.code === 'PERMISSION_DENIED'
  );

  // 3. Invalid GPS coordinates/accuracy -> Must reject with zero fallback
  mockGeoImpl = (success) => {
    success({
      coords: {
        latitude: 999, // invalid latitude
        longitude: 77.3,
        accuracy: -5,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({})
      },
      timestamp: Date.now(),
      toJSON: () => ({})
    });
  };

  await assert.rejects(
    () => captureGpsLocation('PUNCH_IN'),
    (err: unknown) => err instanceof GeolocationCaptureError && err.code === 'INVALID_COORDINATES'
  );

  // 4. Security check: logged out user sees 0 attendance records
  db.logout();
  assert.equal(db.getAttendance().length, 0, 'Logged out user must not access attendance records');

  // 5. Login Employee 101 -> Check access isolation & Punch In -> Punch Out flow
  const seededEmployees = db.getEmployees();
  const targetEmp = seededEmployees[0];
  const loginRes = db.loginEmployee(
    targetEmp.employee_id,
    targetEmp.password || 'password123'
  );
  assert.equal(loginRes.success, true, `Expected employee login to succeed, got: ${loginRes.error}`);
  const emp101 = loginRes.session!.employeeDetails!;
  const emp102 = seededEmployees.find((e) => e.employee_id !== emp101.employee_id) || {
    ...emp101,
    id: 'emp-test-2',
    user_id: 'usr-test-2',
    employee_id: 'FSTP-EMP-999',
    full_name: 'Isolation Peer Engineer',
    email: 'peer@flashsolar.in'
  };

  // Employee 101 must never see other employees' records
  const visibleTo101 = db.getAttendance();
  assert.ok(visibleTo101.every((r) => r.employee_id === emp101.employee_id));

  // Cross-employee Punch In attack must fail
  const spoofAttempt = await db.punchInWithGps(emp102, gpsIn);
  assert.equal(spoofAttempt.success, false, 'Employee 101 must not punch in for Employee 102');

  // Punch Out before Punch In must fail
  const gpsOut = {
    latitude: 28.34901,
    longitude: 77.31759,
    accuracy: 18.5,
    locationTimestamp: new Date().toISOString(),
    eventType: 'PUNCH_OUT' as const
  };
  const prematureOut = await db.punchOutWithGps(emp101, gpsOut);
  assert.equal(prematureOut.success, false, 'Cannot Punch Out without active Punch In');

  // Genuine Punch In (offline/sync-safe)
  const punchInRes = await db.punchInWithGps(emp101, gpsIn);
  assert.equal(punchInRes.success, true);
  assert.equal(punchInRes.record?.attendance_status, 'ACTIVE');
  assert.equal(punchInRes.record?.punch_in_latitude, gpsIn.latitude);
  assert.equal(punchInRes.record?.punch_in_accuracy, gpsIn.accuracy);

  // Duplicate Punch In attempt must be rejected
  const dupIn = await db.punchInWithGps(emp101, gpsIn);
  assert.equal(dupIn.success, false, 'Duplicate Punch In must be rejected');

  // Employee cannot modify GPS coordinates via correctAttendance
  db.correctAttendance(
    punchInRes.record!.id,
    { punch_in_latitude: 0, punch_in_longitude: 0, work_hours: 99 },
    emp101.full_name,
    'Tamper attempt'
  );
  const afterEmpTamper = db.getTodayAttendanceForEmployee(emp101.employee_id, getLocalDateString());
  assert.equal(afterEmpTamper?.punch_in_latitude, gpsIn.latitude);
  assert.equal(afterEmpTamper?.is_corrected, false);

  // Genuine Punch Out -> Session becomes COMPLETED
  const punchOutRes = await db.punchOutWithGps(emp101, gpsOut);
  assert.equal(punchOutRes.success, true);
  assert.equal(punchOutRes.record?.attendance_status, 'COMPLETED');
  assert.equal(punchOutRes.record?.punch_in_latitude, gpsIn.latitude, 'Punch-In GPS must stay immutable');
  assert.equal(punchOutRes.record?.punch_out_latitude, gpsOut.latitude);

  // Duplicate Punch Out attempt must be rejected
  const dupOut = await db.punchOutWithGps(emp101, gpsOut);
  assert.equal(dupOut.success, false, 'Cannot Punch Out after session is COMPLETED');

  // Duplicate Punch In on completed day must be rejected
  const dupInAfterComplete = await db.punchInWithGps(emp101, gpsIn);
  assert.equal(dupInAfterComplete.success, false, 'Cannot Punch In again on same completed day');

  // 6. Manager Portal verification + immutable GPS check on manager correction
  const mgrLogin = db.loginManager('hr@flashsolar.in', 'admin123');
  assert.equal(mgrLogin.success, true);
  const allForMgr = db.getAttendance();
  const persisted = allForMgr.find((r) => r.id === punchInRes.record!.id);
  assert.ok(persisted, 'Manager must see persisted GPS attendance record');
  assert.equal(persisted?.punch_in_latitude, gpsIn.latitude);
  assert.equal(persisted?.punch_out_latitude, gpsOut.latitude);

  // Even manager corrections must preserve original GPS telemetry & timestamps
  db.correctAttendance(
    persisted!.id,
    {
      work_hours: 8.5,
      punch_in_latitude: 12.34,
      punch_out_longitude: 56.78
    },
    'HR Admin',
    'Verified site shift adjustment'
  );
  const afterMgrFix = db.getAttendance().find((r) => r.id === persisted!.id)!;
  assert.equal(afterMgrFix.work_hours, 8.5);
  assert.equal(afterMgrFix.is_corrected, true);
  assert.equal(afterMgrFix.punch_in_latitude, gpsIn.latitude, 'Punch-in latitude must remain immutable');
  assert.equal(afterMgrFix.punch_out_longitude, gpsOut.longitude, 'Punch-out longitude must remain immutable');

  // Unauthorized manager check
  const restrictedMgrRes = db.getAttendanceForSession({
    user: {
      id: 'm-restricted',
      email: 'restricted@flashsolar.in',
      full_name: 'Restricted',
      role: 'project_manager',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    managerDetails: {
      id: 'm-restricted',
      user_id: 'm-restricted',
      manager_code: 'MGR-999',
      full_name: 'Restricted',
      email: 'restricted@flashsolar.in',
      designation: 'PM',
      department: 'Solar',
      role: 'project_manager',
      can_manage_employees: false,
      can_manage_attendance: false,
      can_manage_payroll: false,
      can_manage_advances: false,
      can_manage_leaves: false,
      can_manage_projects: true,
      can_manage_policies: false,
      created_at: new Date().toISOString()
    }
  });
  assert.equal(restrictedMgrRes.length, 0, 'Manager without attendance permission must get 0 records');

  console.log('All Flash Solar Attendance & GPS Security tests PASSED!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
