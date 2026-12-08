import assert from 'node:assert/strict';

const localMem = new Map<string, string>();
const sessionMem = new Map<string, string>();

Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => localMem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      localMem.set(k, String(v));
    },
    removeItem: (k: string) => {
      localMem.delete(k);
    },
    clear: () => {
      localMem.clear();
    }
  },
  configurable: true
});

Object.defineProperty(globalThis, 'sessionStorage', {
  value: {
    getItem: (k: string) => sessionMem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      sessionMem.set(k, String(v));
    },
    removeItem: (k: string) => {
      sessionMem.delete(k);
    },
    clear: () => {
      sessionMem.clear();
    }
  },
  configurable: true
});

Object.defineProperty(globalThis, 'window', {
  value: {
    innerWidth: 1440,
    location: { hostname: 'flashsolar.in', search: '' },
    addEventListener: () => {},
    removeEventListener: () => {}
  },
  configurable: true
});

Object.defineProperty(globalThis, 'document', {
  value: {
    referrer: '',
    visibilityState: 'visible',
    addEventListener: () => {},
    removeEventListener: () => {}
  },
  configurable: true
});

Object.defineProperty(globalThis, 'navigator', {
  value: {
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    doNotTrack: '0'
  },
  configurable: true
});

async function runTests() {
  const { disableNetwork } = await import('firebase/firestore');
  const { db: firestoreDb } = await import('../src/firebase/config');
  await disableNetwork(firestoreDb);

  const { db, normalizeLeadStatus } = await import('../src/services/db');
  const { escapeCsvCell, visitorAnalytics } = await import('../src/services/analytics');
  const {
    getResendConfigStatus,
    getResendQuotaSnapshot,
    sendBusinessLeadNotification
  } = await import('../server/emailAdapter');

  console.log('Running Flash Solar Lead Management, Analytics, Quota & Resend Verification Suite...');

  // 1. Page visits & clicks must NEVER create leads or consume Firestore write quota
  db.logout();
  visitorAnalytics.trackPageView('home');
  visitorAnalytics.trackPageView('services');
  visitorAnalytics.trackPageView('contact');
  visitorAnalytics.trackEvent('quote_modal_open', '/', 'Opened quote modal');

  const firstMgr = db.getManagers()[0];
  const initialQuota = db.getFirestoreQuotaUsage();
  assert.equal(initialQuota.writes, 0, 'Page views and modal clicks must not consume Firestore writes');

  // Logged-out users must NOT read leads
  assert.equal(db.getLeadRecords().length, 0, 'Logged-out user must not read lead records');

  // Verify no leads exist from page visits alone
  const tmpMgrLogin = db.loginManager(firstMgr.email, firstMgr.password || 'admin123');
  assert.equal(tmpMgrLogin.success, true);
  assert.equal(db.getLeadRecords().length, 0, 'Page visits must never create leads');
  db.logout();

  // 2. Save-First Lead Creation (Quote + Contact, Commercial + Residential, City + Source Page)
  const quoteSave = await db.createLeadRecordAsync({
    id: 'FS_LEAD_test_quote_1',
    enquiry_type: 'quote',
    customer_segment: 'Commercial',
    customer_name: 'Rajesh Sharma',
    email: 'rajesh@apexindustrial.in',
    phone: '+91 98765 43210',
    city: 'Haridwar',
    company_name: 'Apex Industrial Works',
    project_location: 'Haridwar, UK',
    project_type: 'Industrial Metal Sheet Rooftop',
    required_capacity: '~250 kWp',
    source_page: '/',
    message: 'Rooftop Area: 25000 sq ft',
    status: 'New',
    notes: [],
    status_history: [],
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    email_notification_status: 'queued',
    email_notification_detail: 'Queued after save',
    dedup_hash: 'hash_quote_1'
  });
  assert.equal(quoteSave.created, true, 'Public quote lead creation should succeed');
  assert.equal(quoteSave.record.city, 'Haridwar');
  assert.equal(quoteSave.record.customer_segment, 'Commercial');
  assert.equal(quoteSave.record.source_page, '/');

  // Duplicate submission within 10 minutes must be blocked
  const dupQuote = await db.createLeadRecordAsync({
    ...quoteSave.record,
    id: 'FS_LEAD_test_quote_dup'
  });
  assert.equal(dupQuote.created, false);
  assert.equal(dupQuote.duplicate, true, 'Duplicate lead within 10 minutes must be blocked');

  const contactSave = await db.createLeadRecordAsync({
    id: 'FS_LEAD_test_contact_1',
    enquiry_type: 'contact',
    customer_segment: 'Residential',
    customer_name: 'Meera Nair',
    email: 'meera@homeowners.in',
    phone: '+91 91234 56789',
    city: 'Noida',
    company_name: '',
    project_location: 'Noida, UP',
    project_type: 'Residential Rooftop Solar',
    required_capacity: '',
    source_page: '/contact',
    message: 'Looking for 10 kW residential solar rooftop setup.',
    status: 'New',
    notes: [],
    status_history: [],
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    email_notification_status: 'pending_resend_config',
    email_notification_detail: 'Pending RESEND_API_KEY',
    dedup_hash: 'hash_contact_1'
  });
  assert.equal(contactSave.created, true, 'Public contact enquiry creation should succeed');
  assert.equal(contactSave.record.customer_segment, 'Residential');
  assert.equal(contactSave.record.source_page, '/contact');

  // 3. Access Control: Employees must NOT read or mutate lead records
  const firstEmp = db.getEmployees()[0];
  const empLogin = db.loginEmployee(firstEmp.employee_id, firstEmp.password || 'password123');
  assert.equal(empLogin.success, true);
  assert.equal(db.getLeadRecords().length, 0, 'Employee must not read lead records');
  assert.equal(db.updateLeadStatus('FS_LEAD_test_quote_1', 'Follow-Up', firstEmp.full_name), undefined);

  // 4. Manager Login -> Full Lead Lifecycle (New -> Follow-Up -> Converted / Lost + Notes + Audit)
  const mgrLogin = db.loginManager(firstMgr.email, firstMgr.password || 'admin123');
  assert.equal(mgrLogin.success, true, `Expected manager login to succeed, got: ${mgrLogin.error}`);

  const leads = db.getLeadRecords();
  assert.equal(leads.length, 2, 'Manager should see both quote and contact leads');

  // Legacy status normalization check
  assert.equal(normalizeLeadStatus('Contacted'), 'Follow-Up');
  assert.equal(normalizeLeadStatus('In Discussion'), 'Follow-Up');
  assert.equal(normalizeLeadStatus('Closed'), 'Lost');

  const followUpLead = db.updateLeadStatus('FS_LEAD_test_quote_1', 'Follow-Up', firstMgr.full_name, firstMgr.email);
  assert.equal(followUpLead?.status, 'Follow-Up');
  assert.equal(followUpLead?.status_history.length, 1);
  assert.equal(followUpLead?.status_history[0].old_status, 'New');
  assert.equal(followUpLead?.status_history[0].new_status, 'Follow-Up');

  const convertedLead = db.updateLeadStatus('FS_LEAD_test_quote_1', 'Converted', firstMgr.full_name, firstMgr.email);
  assert.equal(convertedLead?.status, 'Converted');
  assert.equal(convertedLead?.status_history.length, 2);

  const lostLead = db.updateLeadStatus('FS_LEAD_test_contact_1', 'Lost', firstMgr.full_name, firstMgr.email);
  assert.equal(lostLead?.status, 'Lost');

  const notedLead = db.addLeadNote(
    'FS_LEAD_test_quote_1',
    'Completed structural roof survey; client signed EPC LOI.',
    firstMgr.full_name,
    firstMgr.email
  );
  assert.equal(notedLead?.notes.length, 1);
  assert.equal(notedLead?.notes[0].content, 'Completed structural roof survey; client signed EPC LOI.');

  // In-memory admin token must never be stored in localStorage
  db.setAdminAuthToken('fstp.test_token.sig');
  assert.equal(db.getAdminAuthToken(), 'fstp.test_token.sig');
  for (const [, val] of localMem.entries()) {
    assert.ok(!val.includes('fstp.test_token.sig'), 'Admin auth token must never be persisted to localStorage');
  }

  // 5. CSV Formula Injection Protection
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), `"'${'+SUM(A1:A2)'}"`);
  assert.equal(escapeCsvCell('-10+2'), `"'-10+2"`);
  assert.equal(escapeCsvCell('@evil'), `"'@evil"`);
  assert.equal(escapeCsvCell('Haridwar Solar Lead'), '"Haridwar Solar Lead"');

  // 6. Resend Email Adapter & Free-Tier Quota Verification
  const resendStatus = getResendConfigStatus();
  assert.equal(resendStatus.provider, 'resend');
  assert.equal(resendStatus.toEmail, 'projects@flashsolar.in');
  const resendQuota = getResendQuotaSnapshot();
  assert.equal(resendQuota.dailyLimit, 100);
  assert.equal(resendQuota.monthlyLimit, 3000);

  if (!resendStatus.configured) {
    assert.ok(resendStatus.missingVars.includes('RESEND_API_KEY'), 'Missing RESEND_API_KEY must be reported');
    const delivery = await sendBusinessLeadNotification({
      leadId: 'FS_LEAD_test_quote_1',
      enquiryType: 'quote',
      customerSegment: 'Commercial',
      customerName: 'Rajesh Sharma',
      email: 'rajesh@apexindustrial.in',
      phone: '+91 98765 43210',
      city: 'Haridwar',
      companyName: 'Apex Industrial Works',
      projectLocation: 'Haridwar, UK',
      projectType: 'Industrial Metal Sheet Rooftop',
      requiredCapacity: '~250 kWp',
      sourcePage: '/',
      message: 'Test check',
      submittedAt: new Date().toISOString()
    });
    assert.equal(
      delivery.status,
      'pending_resend_config',
      'Must report pending_resend_config when RESEND_API_KEY is absent'
    );
  }

  console.log('All Flash Solar Lead Management, Analytics, Quota & Resend tests PASSED!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Lead Management & Analytics test suite failed:', err);
  process.exit(1);
});
