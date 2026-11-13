# Flash Solar Attendance & ERP — Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Deterministic Session Identity (Zero-Duplicate Punch-In)**:
   - An employee attendance document MUST use deterministic document ID `att_<employee_id>_<YYYY-MM-DD>` for a daily work session.
   - An employee CANNOT create more than one `ACTIVE` or daily attendance session for the same `(employee_id, attendance_date)`.
2. **State Machine Integrity & Terminal Lock**:
   - Creation (`PUNCH_IN`) MUST enter with `attendance_status == 'ACTIVE'` and `last_event_type == 'PUNCH_IN'`.
   - `PUNCH_OUT` fields (`punch_out_time`, `punch_out_latitude`, `punch_out_longitude`, `punch_out_accuracy`, `punch_out_location_timestamp`) MUST NOT exist on creation.
   - Transition (`PUNCH_OUT`) is permitted ONLY when `existing().attendance_status == 'ACTIVE'` and transitions monotonically to `attendance_status == 'COMPLETED'`.
   - Once `attendance_status == 'COMPLETED'`, employees are permanently blocked from mutating or re-opening the session.
3. **GPS Coordinate Integrity & Immutability**:
   - Every Punch In and Punch Out MUST include finite WGS84 coordinates (`-90 <= lat <= 90`, `-180 <= lng <= 180`), positive accuracy (`0 < accuracy <= 50000` meters), and an ISO location timestamp.
   - IP-based fallback or synthetic coordinates are strictly forbidden.
   - Once written on `PUNCH_IN`, `employee_id`, `attendance_date`, `punch_in_time`, `punch_in_latitude`, `punch_in_longitude`, `punch_in_accuracy`, `punch_in_location_timestamp`, and `created_at` are **immutable** across employee updates.
4. **Server-Generated Timestamps (Zero Client Clock Tampering)**:
   - On creation: `punch_in_time == request.time`, `created_at == request.time`, `updated_at == request.time`.
   - On punch-out: `punch_out_time == request.time`, `updated_at == request.time`.
5. **Access Control & PII Isolation**:
   - Attendance queries are scoped per active session: employees read/subscribe only where `employee_id == session.employeeDetails.employee_id`; managers require explicit `can_manage_attendance` authorization.
   - Public homepage does not subscribe to `attendance`, `payslips`, or `auditLogs`.
   - `allow delete: if false` prevents erasing attendance records or audit logs.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

| # | Attack Category | Collection / Operation | Adversarial JSON Payload | Blocked By Rule |
|---|---|---|---|---|
| 1 | **Duplicate Session / Non-Deterministic ID** | `attendance` CREATE `att-random-999` | `{ "id": "att-random-999", "employee_id": "FSTP-EMP-101", "attendance_date": "2026-11-13", ... }` | `attendanceId == ('att_' + incoming().employee_id + '_' + incoming().attendance_date)` |
| 2 | **Client Clock Spoofing on Punch In** | `attendance` CREATE `att_FSTP-EMP-101_2026-11-13` | `{ ..., "punch_in_time": "2026-11-13T04:00:00Z" }` (not `request.time`) | `incoming().punch_in_time == request.time` |
| 3 | **Instant Completed Bypass** | `attendance` CREATE `att_FSTP-EMP-101_2026-11-13` | `{ ..., "attendance_status": "COMPLETED", "punch_out_latitude": 28.4, ... }` | `incoming().attendance_status == 'ACTIVE' && !('punch_out_time' in incoming())` |
| 4 | **Out-of-Range / Fake GPS Coordinates** | `attendance` CREATE `att_FSTP-EMP-101_2026-11-13` | `{ ..., "punch_in_latitude": 195.4, "punch_in_longitude": 77.3, "punch_in_accuracy": 12 }` | `isValidGpsPoint` rejects lat outside `[-90, 90]` |
| 5 | **Zero / Negative GPS Accuracy Spoof** | `attendance` CREATE `att_FSTP-EMP-101_2026-11-13` | `{ ..., "punch_in_latitude": 28.41, "punch_in_longitude": 77.31, "punch_in_accuracy": 0 }` | `isValidGpsPoint` requires `acc > 0 && acc <= 50000` |
| 6 | **Shadow Field / Ghost Privilege Injection** | `attendance` CREATE `att_FSTP-EMP-101_2026-11-13` | `{ ..., "isVerified": true, "overtimeApproved": true }` | `keys().hasOnly([...])` blocks unknown keys |
| 7 | **Punch-In GPS Coordinate Tampering** | `attendance` UPDATE (on ACTIVE session) | `{ "punch_in_latitude": 28.5000, "attendance_status": "COMPLETED", ... }` | `affectedKeys().hasOnly(...)` + `incoming().punch_in_latitude == existing().punch_in_latitude` |
| 8 | **Punch-In Timestamp Backdating on Update** | `attendance` UPDATE (on ACTIVE session) | `{ "punch_in_time": "2026-11-13T02:00:00Z", "attendance_status": "COMPLETED", ... }` | `incoming().punch_in_time == existing().punch_in_time` |
| 9 | **Re-Opening / Double Punch Out on COMPLETED Session** | `attendance` UPDATE (when existing is `COMPLETED`) | `{ "attendance_status": "COMPLETED", "punch_out_time": <request.time>, ... }` | `existing().attendance_status == 'ACTIVE'` |
| 10 | **Cross-Employee Attendance Destruction** | `attendance` DELETE `att_FSTP-EMP-101_2026-11-13` | `deleteDoc(...)` | `allow delete: if false` |
| 11 | **1MB ID Poisoning Attack (Denial of Wallet)** | `attendance` GET / CREATE `'att_' + 'A'.repeat(1000)` | Document ID > 128 chars or containing invalid symbols `/` | `isValidId()` (`size() <= 128 && matches('^[a-zA-Z0-9_\\-]+$')`) |
| 12 | **Unbounded Scraped List Query** | `attendance` LIST without limit | `getDocs(collection(db, 'attendance'))` with unbounded limit | `request.query.limit <= 500` |
