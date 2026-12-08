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

  const { db } = await import('../src/services/db');
  const { escapeCsvCell, visitorAnalytics } = await import('../src/services/analytics');
  const { getSmtpConfigStatus, sendBusinessLeadNotification } = await import('../server/emailAdapter');

  console.log('Running Flash Solar Visitor Analytics, Leads & Email Adapter Verification Suite...');

  // 1. Privacy & Access Control: Logged-out users and employees must NOT read visitor or lead records
  db.logout();
  visitorAnalytics.trackPageView('home');
  visitorAnalytics.trackPageView('services');

  assert.equal(db.getVisitorSessions().length, 0, 'Logged-out user must not read visitor sessions');
  assert.equal(db.getPageViews().length, 0, 'Logged-out user must not read page views');
  assert.equal(db.getLeadRecords().length, 0, 'Logged-out user must not read lead records');

  // Create quote and contact leads while public/unauthenticated
  const quoteSave = db.createLeadRecord({
    id: 'lead_test_quote_1',
    enquiry_type: 'quote',
    customer_name: 'Rajesh Sharma',
    email: 'rajesh@apexindustrial.in',
    phone: '+91 98765 43210',
    company_name: 'Apex Industrial Works',
    project_location: 'Haridwar, UK',
    project_type: 'Industrial Metal Sheet Rooftop',
    required_capacity: '~250 kWp',
    message: 'Rooftop Area: 25000 sq ft',
    status: 'New',
    notes: [],
    status_history: [],
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    email_notification_status: 'pending_smtp_config',
    email_notification_detail: 'Pending SMTP config',
    dedup_hash: 'hash_quote_1'
  });
  assert.equal(quoteSave.created, true, 'Public quote lead creation should succeed');

  // Duplicate submission within 10 minutes must be suppressed
  const dupQuote = db.createLeadRecord({
    ...quoteSave.record,
    id: 'lead_test_quote_dup'
  });
  assert.equal(dupQuote.created, false);
  assert.equal(dupQuote.duplicate, true, 'Duplicate lead within 10 minutes must be blocked');

  const contactSave = db.createLeadRecord({
    id: 'lead_test_contact_1',
    enquiry_type: 'contact',
    customer_name: 'Meera Nair',
    email: 'meera@solarpark.co.in',
    phone: '+91 91234 56789',
    company_name: 'SolarPark India',
    project_location: 'Noida, UP',
    project_type: 'O&M / Annual Maintenance',
    required_capacity: '',
    message: 'Need annual O&M proposal for 2 MWp plant.',
    status: 'New',
    notes: [],
    status_history: [],
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    email_notification_status: 'pending_smtp_config',
    email_notification_detail: 'Pending SMTP config',
    dedup_hash: 'hash_contact_1'
  });
  assert.equal(contactSave.created, true, 'Public contact enquiry creation should succeed');

  // Employee login must NOT access visitor or lead records
  const firstEmp = db.getEmployees()[0];
  const empLogin = db.loginEmployee(firstEmp.employee_id, firstEmp.password || 'password123');
  assert.equal(empLogin.success, true);
  assert.equal(db.getLeadRecords().length, 0, 'Employee must not read lead records');
  assert.equal(db.getVisitorSessions().length, 0, 'Employee must not read visitor sessions');
  assert.equal(db.updateLeadStatus('lead_test_quote_1', 'Contacted', firstEmp.full_name), undefined);

  // 2. Authorized Manager Login -> Can inspect anonymous sessions, page views, and manage leads
  const firstMgr = db.getManagers()[0];
  const mgrLogin = db.loginManager(firstMgr.email, firstMgr.password || 'admin123');
  assert.equal(mgrLogin.success, true, `Expected manager login to succeed, got: ${mgrLogin.error}`);

  const sessions = db.getVisitorSessions();
  assert.ok(sessions.length >= 1, 'Manager should see recorded anonymous visitor session');
  assert.ok(sessions[0].visitor_id.startsWith('vis_'), 'Visitor must use anonymous ID');
  assert.ok(sessions[0].pages_visited.includes('/'), 'Session must track visited home page');
  assert.ok(sessions[0].pages_visited.includes('/services'), 'Session must track visited services page');

  const views = db.getPageViews();
  assert.ok(views.length >= 2, 'Manager should see recorded page views');

  const leads = db.getLeadRecords();
  assert.equal(leads.length, 2, 'Manager should see both quote and contact leads');

  // Update status & verify status_history audit entry
  const updatedLead = db.updateLeadStatus('lead_test_quote_1', 'In Discussion', 'HR Admin', 'hr@flashsolar.in');
  assert.equal(updatedLead?.status, 'In Discussion');
  assert.equal(updatedLead?.status_history.length, 1);
  assert.equal(updatedLead?.status_history[0].old_status, 'New');
  assert.equal(updatedLead?.status_history[0].new_status, 'In Discussion');

  // Add internal note
  const notedLead = db.addLeadNote('lead_test_quote_1', 'Scheduled technical site survey for Friday.', 'HR Admin', 'hr@flashsolar.in');
  assert.equal(notedLead?.notes.length, 1);
  assert.equal(notedLead?.notes[0].content, 'Scheduled technical site survey for Friday.');

  // 3. CSV Formula Injection Protection Check (CWE-1236)
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), `"'${'+SUM(A1:A2)'}"`);
  assert.equal(escapeCsvCell('-10+2'), `"'-10+2"`);
  assert.equal(escapeCsvCell('@evil'), `"'@evil"`);
  assert.equal(escapeCsvCell('Normal Solar Lead'), '"Normal Solar Lead"');

  // 4. Server Email Adapter Safety: Without SMTP env vars, must honestly report pending_smtp_config
  const smtpStatus = getSmtpConfigStatus();
  assert.equal(smtpStatus.toEmail, 'projects@flashsolar.in');
  if (!smtpStatus.configured) {
    assert.ok(smtpStatus.missingVars.length > 0, 'Unconfigured SMTP must report missing env vars');
    const delivery = await sendBusinessLeadNotification({
      leadId: 'lead_test_quote_1',
      enquiryType: 'quote',
      customerName: 'Rajesh Sharma',
      email: 'rajesh@apexindustrial.in',
      phone: '+91 98765 43210',
      companyName: 'Apex Industrial Works',
      projectLocation: 'Haridwar, UK',
      projectType: 'Industrial Metal Sheet Rooftop',
      requiredCapacity: '~250 kWp',
      message: 'Test check',
      submittedAt: new Date().toISOString()
    });
    assert.equal(delivery.status, 'pending_smtp_config', 'Must keep email delivery pending when SMTP creds are absent');
  }

  console.log('All Flash Solar Visitor Analytics, Leads & Email Adapter tests PASSED!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Analytics & Leads test suite failed:', err);
  process.exit(1);
});
