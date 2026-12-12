/**
 * Secure Document Management Persistence Service
 * Flash Solar Technology Projects Private Limited (OPC)
 *
 * Strictly separates:
 *  - Invoice Management (`invoices` Firestore collection + `fstp_v3_invoices`)
 *  - Offer Letter Management (`offerLetters` Firestore collection + `fstp_v3_offer_letters`)
 *  - Shared Document Numbering & Letterhead Settings (`documentSettings` + `fstp_v3_document_settings`)
 *
 * Zero fake/demo records are seeded in production.
 * All Firestore reads & writes are restricted strictly to authenticated Manager/Admin accounts.
 */

import { collection, doc, getDocs, limit, onSnapshot, query, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db as firestoreDb } from '../firebase/config';
import { firebaseService } from '../firebase/firebaseService';
import { compressImageFile } from './imageUtils';
import { db } from './db';
import type {
  CompanyLetterheadProfile,
  DocumentHistoryEntry,
  DocumentSuiteSettings,
  InvoicePaymentEntry,
  InvoiceRecord,
  OfferLetterRecord,
  OfferLetterStatus
} from '../types/documents';
import {
  calculateInvoiceTotals,
  calculateOfferSalary,
  createDefaultDocumentSettings,
  formatDocumentNumber,
  normalizeLineItems
} from './documentMath';

const DOC_STORAGE_KEYS = {
  SETTINGS: 'fstp_v3_document_settings',
  INVOICES: 'fstp_v3_invoices',
  DELETED_INVOICES: 'fstp_v3_deleted_invoices',
  OFFER_LETTERS: 'fstp_v3_offer_letters',
  DELETED_OFFERS: 'fstp_v3_deleted_offer_letters'
};

const ADMIN_EMAILS = new Set([
  'aayanmalik3114@gmail.com',
  'alishamsher1975@gmail.com',
  'altaf8132@gmail.com',
  'hr@flashsolar.in',
  'projects@flashsolar.in',
  'admin@flashsolar.in',
  'manager@flashsolar.in',
  'accounts@flashsolar.in'
]);

function hasVerifiedFirebaseAdminAuth(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) return false;
  return ADMIN_EMAILS.has(user.email.toLowerCase());
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`Document storage write warning (${key}):`, err);
    return false;
  }
}

function sanitizeId(raw: string | undefined, prefix: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 2 && cleaned.length <= 128) return cleaned;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.slice(0, 128);
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function sanitizeCompanySnapshot(c: CompanyLetterheadProfile): CompanyLetterheadProfile {
  const defaults = createDefaultDocumentSettings().company;
  return {
    company_name: clampStr(c.company_name || defaults.company_name, 200) || defaults.company_name,
    cin: clampStr(c.cin || defaults.cin, 40),
    gstin: clampStr(c.gstin || defaults.gstin, 32),
    address: clampStr(c.address || defaults.address, 400),
    phone: clampStr(c.phone || defaults.phone, 40),
    email: clampStr(c.email || defaults.email, 160),
    website: clampStr(c.website || defaults.website || '', 120),
    logo_url: (c.logo_url || defaults.logo_url || '/logo.png').trim().slice(0, 300_000),
    signature_url: (c.signature_url || '').trim().slice(0, 300_000),
    signatory_name: clampStr(c.signatory_name || defaults.signatory_name, 120),
    signatory_designation: clampStr(c.signatory_designation || defaults.signatory_designation, 120),
    bank_name: clampStr(c.bank_name || '', 120),
    bank_account_name: clampStr(c.bank_account_name || '', 200),
    bank_account_number: clampStr(c.bank_account_number || '', 64),
    bank_ifsc: clampStr(c.bank_ifsc || '', 32),
    bank_branch: clampStr(c.bank_branch || '', 120),
    upi_id: clampStr(c.upi_id || '', 120)
  };
}

function createHistoryEntry(
  action: string,
  actorName: string,
  details: string,
  actorEmail?: string
): DocumentHistoryEntry {
  return {
    id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action: clampStr(action, 80),
    actor_name: clampStr(actorName || 'Manager', 120),
    actor_email: actorEmail ? clampStr(actorEmail, 160) : undefined,
    details: clampStr(details, 500),
    timestamp: new Date().toISOString()
  };
}

function mergeFreshById<T extends { id: string; updated_at?: string; created_at?: string }>(
  local: T[],
  remote: T[],
  deletedIds: Set<string>
): T[] {
  const byId = new Map<string, T>();
  local.forEach(item => {
    if (!deletedIds.has(item.id)) byId.set(item.id, item);
  });
  remote.forEach(item => {
    if (deletedIds.has(item.id)) return;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      return;
    }
    const prevTs = Date.parse(prev.updated_at || prev.created_at || '') || 0;
    const nextTs = Date.parse(item.updated_at || item.created_at || '') || 0;
    byId.set(item.id, nextTs >= prevTs ? item : prev);
  });
  return Array.from(byId.values()).sort((a, b) =>
    (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '')
  );
}

type DocListener = () => void;
const docListeners = new Set<DocListener>();
function emitDocChange() {
  docListeners.forEach(fn => {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  });
}

let activeUnsubs: Array<() => void> = [];

export const documentService = {
  subscribe(cb: DocListener): () => void {
    docListeners.add(cb);
    return () => docListeners.delete(cb);
  },

  /**
   * Starts manager-only Firestore listeners for invoices, offerLetters & documentSettings.
   * Call only from authenticated Manager Portal components.
   */
  connectManagerCloudSync(): () => void {
    activeUnsubs.forEach(u => u());
    activeUnsubs = [];

    if (!hasVerifiedFirebaseAdminAuth()) {
      return () => {};
    }

    try {
      const unsubInv = onSnapshot(
        query(collection(firestoreDb, 'invoices'), limit(500)),
        snap => {
          const remote = snap.docs.map(d => ({ ...(d.data() as InvoiceRecord), id: d.id }));
          const deleted = new Set(loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_INVOICES, []));
          const merged = mergeFreshById(this.getInvoices(), remote, deleted);
          saveJson(DOC_STORAGE_KEYS.INVOICES, merged);
          emitDocChange();
        },
        err => console.warn('Firestore invoices listener warning:', err.message)
      );

      const unsubOffers = onSnapshot(
        query(collection(firestoreDb, 'offerLetters'), limit(500)),
        snap => {
          const remote = snap.docs.map(d => ({ ...(d.data() as OfferLetterRecord), id: d.id }));
          const deleted = new Set(loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_OFFERS, []));
          const merged = mergeFreshById(this.getOfferLetters(), remote, deleted);
          saveJson(DOC_STORAGE_KEYS.OFFER_LETTERS, merged);
          emitDocChange();
        },
        err => console.warn('Firestore offerLetters listener warning:', err.message)
      );

      const unsubSettings = onSnapshot(
        query(collection(firestoreDb, 'documentSettings'), limit(10)),
        snap => {
          const found = snap.docs.find(d => d.id === 'default_settings');
          if (found) {
            const remote = { ...(found.data() as DocumentSuiteSettings), id: found.id };
            const local = this.getSettings();
            const localTs = Date.parse(local.updated_at || '') || 0;
            const remoteTs = Date.parse(remote.updated_at || '') || 0;
            if (remoteTs > localTs) {
              saveJson(DOC_STORAGE_KEYS.SETTINGS, remote);
              emitDocChange();
            }
          }
        },
        err => console.warn('Firestore documentSettings listener warning:', err.message)
      );

      activeUnsubs = [unsubInv, unsubOffers, unsubSettings];
    } catch (err) {
      console.warn('Unable to attach document cloud sync listeners:', err);
    }

    return () => {
      activeUnsubs.forEach(u => u());
      activeUnsubs = [];
    };
  },

  async refreshFromCloud(): Promise<void> {
    if (!hasVerifiedFirebaseAdminAuth()) return;
    try {
      const [invSnap, offerSnap] = await Promise.all([
        getDocs(query(collection(firestoreDb, 'invoices'), limit(500))),
        getDocs(query(collection(firestoreDb, 'offerLetters'), limit(500)))
      ]);
      const deletedInv = new Set(loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_INVOICES, []));
      const deletedOff = new Set(loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_OFFERS, []));
      saveJson(
        DOC_STORAGE_KEYS.INVOICES,
        mergeFreshById(
          this.getInvoices(),
          invSnap.docs.map(d => ({ ...(d.data() as InvoiceRecord), id: d.id })),
          deletedInv
        )
      );
      saveJson(
        DOC_STORAGE_KEYS.OFFER_LETTERS,
        mergeFreshById(
          this.getOfferLetters(),
          offerSnap.docs.map(d => ({ ...(d.data() as OfferLetterRecord), id: d.id })),
          deletedOff
        )
      );
      emitDocChange();
    } catch (err) {
      console.warn('Cloud refresh warning:', err);
    }
  },

  // =========================================================================
  // SETTINGS & BRANDING ASSETS
  // =========================================================================

  getSettings(): DocumentSuiteSettings {
    const defaults = createDefaultDocumentSettings();
    const stored = loadJson<Partial<DocumentSuiteSettings> | null>(DOC_STORAGE_KEYS.SETTINGS, null);
    if (!stored) return defaults;
    return {
      id: 'default_settings',
      company: { ...defaults.company, ...(stored.company || {}) },
      numbering: { ...defaults.numbering, ...(stored.numbering || {}) },
      default_invoice_payment_terms:
        stored.default_invoice_payment_terms ?? defaults.default_invoice_payment_terms,
      default_invoice_notes: stored.default_invoice_notes ?? defaults.default_invoice_notes,
      updated_at: stored.updated_at || defaults.updated_at,
      updated_by: stored.updated_by
    };
  },

  saveSettings(settings: DocumentSuiteSettings, actorName: string, actorEmail?: string): DocumentSuiteSettings {
    const clean: DocumentSuiteSettings = {
      id: 'default_settings',
      company: sanitizeCompanySnapshot(settings.company),
      numbering: {
        invoice_prefix: clampStr(settings.numbering.invoice_prefix || 'FSTP/INV', 32) || 'FSTP/INV',
        invoice_fy: clampStr(settings.numbering.invoice_fy || '2026-27', 16) || '2026-27',
        invoice_format: clampStr(settings.numbering.invoice_format || '{PREFIX}/{FY}/{SEQ}', 48) || '{PREFIX}/{FY}/{SEQ}',
        invoice_padding: Math.max(2, Math.min(6, Math.floor(Number(settings.numbering.invoice_padding) || 3))),
        invoice_next_seq: Math.max(1, Math.floor(Number(settings.numbering.invoice_next_seq) || 1)),

        offer_prefix: clampStr(settings.numbering.offer_prefix || 'FSTP/HR/OL', 32) || 'FSTP/HR/OL',
        offer_fy: clampStr(settings.numbering.offer_fy || '2026-27', 16) || '2026-27',
        offer_format: clampStr(settings.numbering.offer_format || '{PREFIX}/{FY}/{SEQ}', 48) || '{PREFIX}/{FY}/{SEQ}',
        offer_padding: Math.max(2, Math.min(6, Math.floor(Number(settings.numbering.offer_padding) || 3))),
        offer_next_seq: Math.max(1, Math.floor(Number(settings.numbering.offer_next_seq) || 1)),

        employee_id_prefix: clampStr(settings.numbering.employee_id_prefix || 'FSTP-EMP', 24) || 'FSTP-EMP',
        employee_id_next_seq: Math.max(1, Math.floor(Number(settings.numbering.employee_id_next_seq) || 105))
      },
      default_invoice_payment_terms: clampStr(settings.default_invoice_payment_terms || '', 160),
      default_invoice_notes: clampStr(settings.default_invoice_notes || '', 1500),
      updated_at: new Date().toISOString(),
      updated_by: clampStr(actorName || 'Manager', 120)
    };

    saveJson(DOC_STORAGE_KEYS.SETTINGS, clean);

    if (hasVerifiedFirebaseAdminAuth()) {
      setDoc(doc(firestoreDb, 'documentSettings', clean.id), stripUndefined(clean)).catch(err =>
        console.warn('Firestore documentSettings sync warning:', err instanceof Error ? err.message : err)
      );
    }

    db.logAction(
      actorName,
      actorEmail || 'admin@flashsolar.in',
      'DOCUMENT_SETTINGS_UPDATED',
      'DocumentSuiteSettings',
      clean.id,
      `Updated document letterhead & numbering config (Inv prefix: ${clean.numbering.invoice_prefix}, Offer prefix: ${clean.numbering.offer_prefix}).`
    );
    emitDocChange();
    return clean;
  },

  async uploadBrandAsset(file: File, kind: 'logo' | 'signature'): Promise<string> {
    const compressed = await compressImageFile(file, {
      maxWidth: kind === 'logo' ? 520 : 480,
      maxHeight: kind === 'logo' ? 280 : 220,
      maxDataUrlChars: 140_000,
      preserveTransparency: true
    });
    const uploadedUrl = await firebaseService.uploadFile(
      `document_branding/${kind}`,
      compressed.blob,
      file.name
    );
    return uploadedUrl || compressed.dataUrl;
  },

  // =========================================================================
  // MODULE 1: INVOICE MANAGEMENT (`invoices` collection)
  // =========================================================================

  getInvoices(): InvoiceRecord[] {
    const list = loadJson<InvoiceRecord[]>(DOC_STORAGE_KEYS.INVOICES, []);
    return [...list].sort((a, b) => (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || ''));
  },

  isInvoiceNumberDuplicate(invoiceNumber: string, excludeId?: string): boolean {
    const target = invoiceNumber.trim().toLowerCase();
    if (!target) return false;
    return this.getInvoices().some(
      inv => inv.id !== excludeId && inv.invoice_number.trim().toLowerCase() === target
    );
  },

  generateNextInvoiceNumber(): string {
    const settings = this.getSettings();
    const n = settings.numbering;
    let seq = Math.max(1, n.invoice_next_seq);
    let candidate = formatDocumentNumber(n.invoice_format, n.invoice_prefix, n.invoice_fy, seq, n.invoice_padding);
    let guard = 0;
    while (this.isInvoiceNumberDuplicate(candidate) && guard < 1000) {
      seq += 1;
      candidate = formatDocumentNumber(n.invoice_format, n.invoice_prefix, n.invoice_fy, seq, n.invoice_padding);
      guard += 1;
    }
    return candidate;
  },

  saveInvoice(
    input: InvoiceRecord,
    actorName: string,
    actorEmail?: string,
    options?: { allowFinalizedRevision?: boolean; revisionReason?: string }
  ): { ok: true; record: InvoiceRecord } | { ok: false; error: string } {
    const cleanNum = clampStr(input.invoice_number, 64);
    if (!cleanNum) {
      return { ok: false, error: 'Invoice Number is required.' };
    }
    if (!input.invoice_date) {
      return { ok: false, error: 'Invoice Date is required.' };
    }
    if (!clampStr(input.client.company_name, 200)) {
      return { ok: false, error: 'Client / Company Name is required.' };
    }

    const cleanId = sanitizeId(input.id, 'inv');
    if (this.isInvoiceNumberDuplicate(cleanNum, cleanId)) {
      return {
        ok: false,
        error: `Duplicate Invoice Number "${cleanNum}". Please choose a unique sequential invoice number.`
      };
    }

    const existingList = this.getInvoices();
    const existingIdx = existingList.findIndex(i => i.id === cleanId);
    const existing = existingIdx >= 0 ? existingList[existingIdx] : null;

    // Never silently overwrite finalized invoice records
    if (existing && existing.document_status === 'Finalized' && !options?.allowFinalizedRevision) {
      return {
        ok: false,
        error:
          'This invoice is already Finalized. To protect financial records, please use "Unlock Revision" (with a reason) or "Duplicate Invoice" instead of silently overwriting.'
      };
    }

    const normalizedItems = normalizeLineItems(input.items || []).slice(0, 100);
    if (normalizedItems.length === 0 || normalizedItems.every(i => !i.description.trim())) {
      return { ok: false, error: 'Please add at least one work item with a description.' };
    }

    const payments = (existing ? existing.payments : input.payments || []).slice(0, 50);
    const calc = calculateInvoiceTotals({
      items: normalizedItems,
      discount_type: input.discount_type || 'flat',
      discount_value: Number(input.discount_value) || 0,
      gst_applicable: Boolean(input.gst_applicable),
      gst_confirmed_by_admin: Boolean(input.gst_confirmed_by_admin),
      gst_mode: input.gst_mode === 'inter_state' ? 'inter_state' : 'intra_state',
      gst_rate: Number(input.gst_rate) || 0,
      payments
    });

    const nowIso = new Date().toISOString();
    const isFinalizingNow =
      input.document_status === 'Finalized' && existing?.document_status !== 'Finalized';

    const history: DocumentHistoryEntry[] = [...(existing?.history || input.history || [])];
    if (!existing) {
      history.unshift(
        createHistoryEntry(
          input.document_status === 'Finalized' ? 'CREATED_AND_FINALIZED' : 'DRAFT_CREATED',
          actorName,
          `Created ${input.invoice_type} ${cleanNum} for ${input.client.company_name} (Grand Total: ₹${calc.grand_total.toLocaleString('en-IN')}).`,
          actorEmail
        )
      );
    } else if (existing.document_status === 'Finalized' && options?.allowFinalizedRevision) {
      history.unshift(
        createHistoryEntry(
          'FINALIZED_REVISION',
          actorName,
          `Revision #${(existing.revision_number || 1) + 1} saved. Reason: ${options.revisionReason || 'Manager-authorized amendment'}.`,
          actorEmail
        )
      );
    } else if (isFinalizingNow) {
      history.unshift(
        createHistoryEntry(
          'INVOICE_FINALIZED',
          actorName,
          `Finalized ${cleanNum} (Grand Total: ₹${calc.grand_total.toLocaleString('en-IN')}).`,
          actorEmail
        )
      );
    } else {
      history.unshift(
        createHistoryEntry(
          'DRAFT_UPDATED',
          actorName,
          `Updated draft ${cleanNum} (Grand Total: ₹${calc.grand_total.toLocaleString('en-IN')}).`,
          actorEmail
        )
      );
    }

    const record: InvoiceRecord = {
      id: cleanId,
      invoice_number: cleanNum,
      invoice_date: clampStr(input.invoice_date, 32),
      due_date: clampStr(input.due_date || input.invoice_date, 32),
      invoice_type:
        input.invoice_type === 'Tax Invoice' ||
        input.invoice_type === 'Work Invoice' ||
        input.invoice_type === 'Proforma Invoice'
          ? input.invoice_type
          : 'Work Invoice',
      document_status: input.document_status === 'Finalized' ? 'Finalized' : 'Draft',
      payment_status: calc.payment_status,
      company: sanitizeCompanySnapshot(input.company),
      gst_applicable: Boolean(input.gst_applicable),
      gst_confirmed_by_admin: Boolean(input.gst_applicable && input.gst_confirmed_by_admin),
      gst_mode: input.gst_mode === 'inter_state' ? 'inter_state' : 'intra_state',
      gst_rate: Number(input.gst_rate) || 0,
      place_of_supply: clampStr(input.place_of_supply || input.client.state || '', 100),
      payment_terms: clampStr(input.payment_terms || '', 160),
      client: {
        company_name: clampStr(input.client.company_name, 200),
        contact_person: clampStr(input.client.contact_person || '', 120),
        phone: clampStr(input.client.phone || '', 40),
        email: clampStr(input.client.email || '', 160),
        billing_address: clampStr(input.client.billing_address || '', 400),
        gstin: clampStr(input.client.gstin || '', 32).toUpperCase(),
        state: clampStr(input.client.state || '', 80)
      },
      project: {
        project_name: clampStr(input.project.project_name || '', 200),
        project_location: clampStr(input.project.project_location || '', 160),
        project_capacity: clampStr(input.project.project_capacity || '', 80),
        total_modules: clampStr(input.project.total_modules || '', 80),
        work_description: clampStr(input.project.work_description || '', 400)
      },
      items: normalizedItems.map(it => ({
        ...it,
        id: sanitizeId(it.id, 'item'),
        description: clampStr(it.description, 400),
        unit: clampStr(String(it.unit || 'kWp'), 32)
      })),
      discount_type: input.discount_type === 'percent' ? 'percent' : 'flat',
      discount_value: Math.max(0, Number(input.discount_value) || 0),
      subtotal: calc.subtotal,
      discount_amount: calc.discount_amount,
      taxable_amount: calc.taxable_amount,
      cgst_rate: calc.cgst_rate,
      sgst_rate: calc.sgst_rate,
      igst_rate: calc.igst_rate,
      cgst_amount: calc.cgst_amount,
      sgst_amount: calc.sgst_amount,
      igst_amount: calc.igst_amount,
      total_gst_amount: calc.total_gst_amount,
      grand_total: calc.grand_total,
      amount_paid: calc.amount_paid,
      balance_due: calc.balance_due,
      amount_in_words: calc.amount_in_words,
      notes: clampStr(input.notes || '', 2000),
      payments,
      history: history.slice(0, 50),
      revision_number:
        existing && existing.document_status === 'Finalized' && options?.allowFinalizedRevision
          ? (existing.revision_number || 1) + 1
          : existing?.revision_number || 1,
      duplicated_from_number: input.duplicated_from_number
        ? clampStr(input.duplicated_from_number, 64)
        : undefined,
      created_by: existing?.created_by || clampStr(actorName || 'Manager', 120),
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso,
      finalized_at:
        recordFinalizedAt(input.document_status, existing?.finalized_at, nowIso)
    };

    const nextList =
      existingIdx >= 0
        ? existingList.map((i, idx) => (idx === existingIdx ? record : i))
        : [record, ...existingList];

    // Advance invoice sequence when a brand new invoice is created
    if (!existing) {
      const settings = this.getSettings();
      const seqMatch = cleanNum.match(/(\d+)\s*$/);
      const usedNum = seqMatch ? parseInt(seqMatch[1], 10) : settings.numbering.invoice_next_seq;
      if (usedNum >= settings.numbering.invoice_next_seq) {
        settings.numbering.invoice_next_seq = usedNum + 1;
        settings.updated_at = nowIso;
        saveJson(DOC_STORAGE_KEYS.SETTINGS, settings);
      }
    }

    const deletedIds = loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_INVOICES, []).filter(id => id !== record.id);
    saveJson(DOC_STORAGE_KEYS.DELETED_INVOICES, deletedIds);
    saveJson(DOC_STORAGE_KEYS.INVOICES, nextList);

    if (hasVerifiedFirebaseAdminAuth()) {
      setDoc(doc(firestoreDb, 'invoices', record.id), stripUndefined(record)).catch(err =>
        console.warn(`Firestore invoices/${record.id} sync warning:`, err instanceof Error ? err.message : err)
      );
    }

    db.logAction(
      actorName,
      actorEmail || 'admin@flashsolar.in',
      isFinalizingNow ? 'INVOICE_FINALIZED' : existing ? 'INVOICE_UPDATED' : 'INVOICE_CREATED',
      'InvoiceRecord',
      record.id,
      `${record.invoice_type} ${record.invoice_number} for ${record.client.company_name} — Grand Total ₹${record.grand_total.toLocaleString('en-IN')} [${record.document_status}].`
    );

    emitDocChange();
    return { ok: true, record };
  },

  recordInvoicePayment(
    invoiceId: string,
    payment: Omit<InvoicePaymentEntry, 'id' | 'recorded_by' | 'recorded_at'>,
    actorName: string,
    actorEmail?: string
  ): { ok: true; record: InvoiceRecord } | { ok: false; error: string } {
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Payment amount must be greater than ₹0.' };
    }
    if (!payment.payment_date) {
      return { ok: false, error: 'Payment date is required.' };
    }

    const list = this.getInvoices();
    const idx = list.findIndex(i => i.id === invoiceId);
    if (idx < 0) return { ok: false, error: 'Invoice not found.' };

    const inv = list[idx];
    const nowIso = new Date().toISOString();
    const newPayment: InvoicePaymentEntry = {
      id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      payment_date: clampStr(payment.payment_date, 32),
      amount,
      method: payment.method,
      reference: clampStr(payment.reference || '', 120),
      notes: clampStr(payment.notes || '', 300),
      recorded_by: clampStr(actorName || 'Manager', 120),
      recorded_at: nowIso
    };

    const nextPayments = [newPayment, ...(inv.payments || [])].slice(0, 50);
    const calc = calculateInvoiceTotals({
      items: inv.items,
      discount_type: inv.discount_type,
      discount_value: inv.discount_value,
      gst_applicable: inv.gst_applicable,
      gst_confirmed_by_admin: inv.gst_confirmed_by_admin,
      gst_mode: inv.gst_mode,
      gst_rate: inv.gst_rate,
      payments: nextPayments
    });

    const updated: InvoiceRecord = {
      ...inv,
      payments: nextPayments,
      amount_paid: calc.amount_paid,
      balance_due: calc.balance_due,
      payment_status: calc.payment_status,
      history: [
        createHistoryEntry(
          'PAYMENT_RECORDED',
          actorName,
          `Recorded ₹${amount.toLocaleString('en-IN')} via ${payment.method}${payment.reference ? ` (Ref: ${payment.reference})` : ''}. Balance Due: ₹${calc.balance_due.toLocaleString('en-IN')}.`,
          actorEmail
        ),
        ...(inv.history || [])
      ].slice(0, 50),
      updated_at: nowIso
    };

    const nextList = list.map((i, k) => (k === idx ? updated : i));
    saveJson(DOC_STORAGE_KEYS.INVOICES, nextList);

    if (hasVerifiedFirebaseAdminAuth()) {
      setDoc(doc(firestoreDb, 'invoices', updated.id), stripUndefined(updated)).catch(err =>
        console.warn(`Firestore invoices/${updated.id} payment sync warning:`, err instanceof Error ? err.message : err)
      );
    }

    db.logAction(
      actorName,
      actorEmail || 'admin@flashsolar.in',
      'INVOICE_PAYMENT_RECORDED',
      'InvoiceRecord',
      updated.id,
      `Recorded payment of ₹${amount.toLocaleString('en-IN')} against ${updated.invoice_number} (${updated.payment_status}).`
    );

    emitDocChange();
    return { ok: true, record: updated };
  },

  deleteInvoicePayment(
    invoiceId: string,
    paymentId: string,
    actorName: string,
    actorEmail?: string
  ): InvoiceRecord | null {
    const list = this.getInvoices();
    const idx = list.findIndex(i => i.id === invoiceId);
    if (idx < 0) return null;

    const inv = list[idx];
    const targetPay = inv.payments.find(p => p.id === paymentId);
    if (!targetPay) return null;

    const nextPayments = inv.payments.filter(p => p.id !== paymentId);
    const calc = calculateInvoiceTotals({
      items: inv.items,
      discount_type: inv.discount_type,
      discount_value: inv.discount_value,
      gst_applicable: inv.gst_applicable,
      gst_confirmed_by_admin: inv.gst_confirmed_by_admin,
      gst_mode: inv.gst_mode,
      gst_rate: inv.gst_rate,
      payments: nextPayments
    });

    const updated: InvoiceRecord = {
      ...inv,
      payments: nextPayments,
      amount_paid: calc.amount_paid,
      balance_due: calc.balance_due,
      payment_status: calc.payment_status,
      history: [
        createHistoryEntry(
          'PAYMENT_REVERSED',
          actorName,
          `Removed payment entry of ₹${targetPay.amount.toLocaleString('en-IN')} (${targetPay.payment_date}).`,
          actorEmail
        ),
        ...(inv.history || [])
      ].slice(0, 50),
      updated_at: new Date().toISOString()
    };

    saveJson(
      DOC_STORAGE_KEYS.INVOICES,
      list.map((i, k) => (k === idx ? updated : i))
    );
    if (hasVerifiedFirebaseAdminAuth()) {
      setDoc(doc(firestoreDb, 'invoices', updated.id), stripUndefined(updated)).catch(() => {});
    }
    emitDocChange();
    return updated;
  },

  duplicateInvoice(source: InvoiceRecord, actorName: string, actorEmail?: string): InvoiceRecord {
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const newNumber = this.generateNextInvoiceNumber();
    const draft: InvoiceRecord = {
      ...stripUndefined(source),
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      invoice_number: newNumber,
      invoice_date: today,
      due_date: today,
      document_status: 'Draft',
      payment_status: 'Unpaid',
      payments: [],
      amount_paid: 0,
      balance_due: source.grand_total,
      revision_number: 1,
      duplicated_from_number: source.invoice_number,
      finalized_at: undefined,
      history: [
        createHistoryEntry(
          'DUPLICATED_FROM_INVOICE',
          actorName,
          `Duplicated from Invoice ${source.invoice_number} as new Draft ${newNumber}.`,
          actorEmail
        )
      ],
      created_by: actorName,
      created_at: nowIso,
      updated_at: nowIso
    };
    const res = this.saveInvoice(draft, actorName, actorEmail);
    return res.ok ? res.record : draft;
  },

  deleteInvoice(invoiceId: string, actorName: string, actorEmail?: string): boolean {
    const list = this.getInvoices();
    const target = list.find(i => i.id === invoiceId);
    if (!target) return false;

    saveJson(
      DOC_STORAGE_KEYS.INVOICES,
      list.filter(i => i.id !== invoiceId)
    );
    const deleted = Array.from(
      new Set([...loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_INVOICES, []), invoiceId])
    );
    saveJson(DOC_STORAGE_KEYS.DELETED_INVOICES, deleted);

    if (hasVerifiedFirebaseAdminAuth()) {
      deleteDoc(doc(firestoreDb, 'invoices', invoiceId)).catch(err =>
        console.warn('Firestore invoices delete warning:', err instanceof Error ? err.message : err)
      );
    }

    db.logAction(
      actorName,
      actorEmail || 'admin@flashsolar.in',
      'INVOICE_DELETED',
      'InvoiceRecord',
      invoiceId,
      `Deleted invoice ${target.invoice_number} (${target.client.company_name}).`
    );
    emitDocChange();
    return true;
  },

  // =========================================================================
  // MODULE 2: OFFER LETTER MANAGEMENT (`offerLetters` collection)
  // =========================================================================

  getOfferLetters(): OfferLetterRecord[] {
    const list = loadJson<OfferLetterRecord[]>(DOC_STORAGE_KEYS.OFFER_LETTERS, []);
    return [...list].sort((a, b) =>
      (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '')
    );
  },

  getOfferLettersForEmployee(employeeKey: string): OfferLetterRecord[] {
    const q = employeeKey.trim().toLowerCase();
    if (!q) return [];
    return this.getOfferLetters().filter(
      o =>
        o.employee.employee_id.trim().toLowerCase() === q ||
        o.employee.email.trim().toLowerCase() === q ||
        o.employee.full_name.trim().toLowerCase() === q
    );
  },

  isOfferNumberDuplicate(offerNumber: string, excludeId?: string): boolean {
    const target = offerNumber.trim().toLowerCase();
    if (!target) return false;
    return this.getOfferLetters().some(
      o => o.id !== excludeId && o.offer_number.trim().toLowerCase() === target
    );
  },

  generateNextOfferNumber(): string {
    const settings = this.getSettings();
    const n = settings.numbering;
    let seq = Math.max(1, n.offer_next_seq);
    let candidate = formatDocumentNumber(n.offer_format, n.offer_prefix, n.offer_fy, seq, n.offer_padding);
    let guard = 0;
    while (this.isOfferNumberDuplicate(candidate) && guard < 1000) {
      seq += 1;
      candidate = formatDocumentNumber(n.offer_format, n.offer_prefix, n.offer_fy, seq, n.offer_padding);
      guard += 1;
    }
    return candidate;
  },

  generateNextOfferEmployeeId(): string {
    const settings = this.getSettings();
    const prefix = settings.numbering.employee_id_prefix || 'FSTP-EMP';
    const existingEmployees = db.getEmployees();
    const existingOffers = this.getOfferLetters();

    let maxSeq = Math.max(100, settings.numbering.employee_id_next_seq - 1);
    const regex = new RegExp(`${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)$`, 'i');

    existingEmployees.forEach(e => {
      const m = (e.employee_id || '').match(regex);
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
    });
    existingOffers.forEach(o => {
      const m = (o.employee.employee_id || '').match(regex);
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
    });

    return `${prefix}-${maxSeq + 1}`;
  },

  saveOfferLetter(
    input: OfferLetterRecord,
    actorName: string,
    actorEmail?: string
  ): { ok: true; record: OfferLetterRecord } | { ok: false; error: string } {
    const cleanNum = clampStr(input.offer_number, 64);
    if (!cleanNum) {
      return { ok: false, error: 'Offer Letter Reference Number is required.' };
    }
    if (!clampStr(input.employee.full_name, 120)) {
      return { ok: false, error: 'Employee Full Name is required.' };
    }
    if (!clampStr(input.employee.designation, 120)) {
      return { ok: false, error: 'Job Designation is required.' };
    }

    const cleanId = sanitizeId(input.id, 'offer');
    if (this.isOfferNumberDuplicate(cleanNum, cleanId)) {
      return {
        ok: false,
        error: `Duplicate Offer Letter Number "${cleanNum}". Please use a unique reference number.`
      };
    }

    const existingList = this.getOfferLetters();
    const existingIdx = existingList.findIndex(o => o.id === cleanId);
    const existing = existingIdx >= 0 ? existingList[existingIdx] : null;
    const nowIso = new Date().toISOString();

    const salary = calculateOfferSalary({
      monthly_salary: input.salary.monthly_salary,
      annual_ctc: input.salary.annual_ctc,
      basic_salary: input.salary.basic_salary,
      hra: input.salary.hra,
      other_allowances: input.salary.other_allowances,
      incentives: input.salary.incentives,
      deductions: input.salary.deductions,
      custom_components: (input.salary.custom_components || []).slice(0, 20)
    });

    const allowedStatuses: OfferLetterStatus[] = ['Draft', 'Finalized', 'Sent', 'Accepted', 'Rejected'];
    const nextStatus: OfferLetterStatus = allowedStatuses.includes(input.status) ? input.status : 'Draft';

    const history: DocumentHistoryEntry[] = [...(existing?.history || input.history || [])];
    if (!existing) {
      history.unshift(
        createHistoryEntry(
          nextStatus === 'Finalized' ? 'OFFER_FINALIZED' : 'OFFER_CREATED',
          actorName,
          `Created Offer Letter ${cleanNum} for ${input.employee.full_name} (${input.employee.designation}) — Annual CTC ₹${salary.annual_ctc.toLocaleString('en-IN')}.`,
          actorEmail
        )
      );
    } else if (existing.status !== nextStatus) {
      history.unshift(
        createHistoryEntry(
          'OFFER_STATUS_CHANGED',
          actorName,
          `Changed status of ${cleanNum} from ${existing.status} to ${nextStatus}.`,
          actorEmail
        )
      );
    } else {
      history.unshift(
        createHistoryEntry(
          'OFFER_UPDATED',
          actorName,
          `Updated Offer Letter ${cleanNum} for ${input.employee.full_name}.`,
          actorEmail
        )
      );
    }

    const record: OfferLetterRecord = {
      id: cleanId,
      offer_number: cleanNum,
      status: nextStatus,
      company: sanitizeCompanySnapshot(input.company),
      employee: {
        full_name: clampStr(input.employee.full_name, 120),
        father_name: clampStr(input.employee.father_name || '', 120),
        email: clampStr(input.employee.email || '', 160),
        phone: clampStr(input.employee.phone || '', 40),
        residential_address: clampStr(input.employee.residential_address || '', 400),
        employee_id: clampStr(input.employee.employee_id || this.generateNextOfferEmployeeId(), 40),
        designation: clampStr(input.employee.designation, 120),
        department: clampStr(input.employee.department || '', 120),
        employment_type: input.employee.employment_type || 'Full-Time',
        reporting_manager: clampStr(input.employee.reporting_manager || '', 120)
      },
      employment: {
        issue_date: clampStr(input.employment.issue_date || nowIso.slice(0, 10), 32),
        joining_date: clampStr(input.employment.joining_date || '', 32),
        work_location: clampStr(input.employment.work_location || '', 160),
        working_hours: clampStr(input.employment.working_hours || '', 120),
        probation_period: clampStr(input.employment.probation_period || '', 120),
        employment_terms: clampStr(input.employment.employment_terms || '', 600),
        notice_period: clampStr(input.employment.notice_period || '', 120),
        leave_policy: clampStr(input.employment.leave_policy || '', 400)
      },
      salary,
      sections: {
        subject: clampStr(input.sections.subject || 'Employment Offer Letter', 200),
        salutation: clampStr(input.sections.salutation || 'Dear {{employee_name}},', 120),
        opening_paragraph: clampStr(input.sections.opening_paragraph || '', 2000),
        position_and_duties: clampStr(input.sections.position_and_duties || '', 2000),
        compensation_clause: clampStr(input.sections.compensation_clause || '', 2000),
        terms_and_conditions: clampStr(input.sections.terms_and_conditions || '', 3000),
        confidentiality_clause: clampStr(input.sections.confidentiality_clause || '', 3000),
        acceptance_clause: clampStr(input.sections.acceptance_clause || '', 2000),
        closing_remarks: clampStr(input.sections.closing_remarks || '', 1000)
      },
      history: history.slice(0, 50),
      revision_number: existing ? (existing.revision_number || 1) + (existing.status === 'Finalized' ? 1 : 0) : 1,
      duplicated_from_number: input.duplicated_from_number
        ? clampStr(input.duplicated_from_number, 64)
        : undefined,
      created_by: existing?.created_by || clampStr(actorName || 'Manager', 120),
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso,
      finalized_at:
        nextStatus !== 'Draft' ? existing?.finalized_at || nowIso : existing?.finalized_at,
      sent_at: nextStatus === 'Sent' ? existing?.sent_at || nowIso : existing?.sent_at
    };

    const nextList =
      existingIdx >= 0
        ? existingList.map((o, idx) => (idx === existingIdx ? record : o))
        : [record, ...existingList];

    if (!existing) {
      const settings = this.getSettings();
      const seqMatch = cleanNum.match(/(\d+)\s*$/);
      const usedNum = seqMatch ? parseInt(seqMatch[1], 10) : settings.numbering.offer_next_seq;
      if (usedNum >= settings.numbering.offer_next_seq) {
        settings.numbering.offer_next_seq = usedNum + 1;
        settings.updated_at = nowIso;
        saveJson(DOC_STORAGE_KEYS.SETTINGS, settings);
      }
    }

    const deletedIds = loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_OFFERS, []).filter(id => id !== record.id);
    saveJson(DOC_STORAGE_KEYS.DELETED_OFFERS, deletedIds);
    saveJson(DOC_STORAGE_KEYS.OFFER_LETTERS, nextList);

    if (hasVerifiedFirebaseAdminAuth()) {
      setDoc(doc(firestoreDb, 'offerLetters', record.id), stripUndefined(record)).catch(err =>
        console.warn(`Firestore offerLetters/${record.id} sync warning:`, err instanceof Error ? err.message : err)
      );
    }

    db.logAction(
      actorName,
      actorEmail || 'admin@flashsolar.in',
      existing ? 'OFFER_LETTER_UPDATED' : 'OFFER_LETTER_CREATED',
      'OfferLetterRecord',
      record.id,
      `Offer Letter ${record.offer_number} for ${record.employee.full_name} (${record.employee.designation}) [${record.status}].`
    );

    emitDocChange();
    return { ok: true, record };
  },

  updateOfferLetterStatus(
    offerId: string,
    status: OfferLetterStatus,
    actorName: string,
    actorEmail?: string
  ): OfferLetterRecord | null {
    const target = this.getOfferLetters().find(o => o.id === offerId);
    if (!target) return null;
    const res = this.saveOfferLetter({ ...target, status }, actorName, actorEmail);
    return res.ok ? res.record : null;
  },

  duplicateOfferLetter(source: OfferLetterRecord, actorName: string, actorEmail?: string): OfferLetterRecord {
    const nowIso = new Date().toISOString();
    const newNumber = this.generateNextOfferNumber();
    const clone: OfferLetterRecord = {
      ...stripUndefined(source),
      id: `offer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      offer_number: newNumber,
      status: 'Draft',
      revision_number: 1,
      duplicated_from_number: source.offer_number,
      finalized_at: undefined,
      sent_at: undefined,
      employment: {
        ...source.employment,
        issue_date: nowIso.slice(0, 10)
      },
      history: [
        createHistoryEntry(
          'DUPLICATED_OFFER',
          actorName,
          `Duplicated from Offer Letter ${source.offer_number} as new Draft ${newNumber}.`,
          actorEmail
        )
      ],
      created_by: actorName,
      created_at: nowIso,
      updated_at: nowIso
    };
    const res = this.saveOfferLetter(clone, actorName, actorEmail);
    return res.ok ? res.record : clone;
  },

  deleteOfferLetter(offerId: string, actorName: string, actorEmail?: string): boolean {
    const list = this.getOfferLetters();
    const target = list.find(o => o.id === offerId);
    if (!target) return false;

    saveJson(
      DOC_STORAGE_KEYS.OFFER_LETTERS,
      list.filter(o => o.id !== offerId)
    );
    const deleted = Array.from(
      new Set([...loadJson<string[]>(DOC_STORAGE_KEYS.DELETED_OFFERS, []), offerId])
    );
    saveJson(DOC_STORAGE_KEYS.DELETED_OFFERS, deleted);

    if (hasVerifiedFirebaseAdminAuth()) {
      deleteDoc(doc(firestoreDb, 'offerLetters', offerId)).catch(err =>
        console.warn('Firestore offerLetters delete warning:', err instanceof Error ? err.message : err)
      );
    }

    db.logAction(
      actorName,
      actorEmail || 'admin@flashsolar.in',
      'OFFER_LETTER_DELETED',
      'OfferLetterRecord',
      offerId,
      `Deleted Offer Letter ${target.offer_number} for ${target.employee.full_name}.`
    );
    emitDocChange();
    return true;
  }
};

function recordFinalizedAt(
  status: 'Draft' | 'Finalized',
  existingFinalizedAt: string | undefined,
  nowIso: string
): string | undefined {
  if (status === 'Finalized') {
    return existingFinalizedAt || nowIso;
  }
  return existingFinalizedAt;
}
