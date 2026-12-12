import React from 'react';
import type { InvoiceRecord } from '../../../types/documents';
import {
  calculateInvoiceTotals,
  formatDisplayDate,
  formatINR,
  normalizeLineItems
} from '../../../services/documentMath';

interface InvoicePreviewSheetProps {
  invoice: InvoiceRecord;
}

/**
 * Live A4 Visual Preview of the Flash Solar Corporate Invoice
 * Directly modeled on Flash Solar Technology Projects Private Limited (OPC)'s
 * corporate Work Invoice PDF layout (teal CIN/GSTIN header bar, angled solar
 * green corner swoosh, structured work table, tax breakdown, and dual signatory block).
 */
export const InvoicePreviewSheet: React.FC<InvoicePreviewSheetProps> = ({ invoice }) => {
  const items = normalizeLineItems(invoice.items || []);
  const calc = calculateInvoiceTotals({
    items,
    discount_type: invoice.discount_type,
    discount_value: invoice.discount_value,
    gst_applicable: invoice.gst_applicable,
    gst_confirmed_by_admin: invoice.gst_confirmed_by_admin,
    gst_mode: invoice.gst_mode,
    gst_rate: invoice.gst_rate,
    payments: invoice.payments || []
  });

  const projectHeadline = [invoice.project.project_name, invoice.project.project_location]
    .filter(Boolean)
    .join(' — ');

  const hasBankInfo =
    invoice.company.bank_name ||
    invoice.company.bank_account_number ||
    invoice.company.bank_ifsc ||
    invoice.company.upi_id;

  return (
    <div className="w-full bg-white text-[#0F172A] border border-slate-300 shadow-lg rounded-xs overflow-hidden text-[12px] leading-snug select-text">
      {/* Top Corporate Teal Banner (CIN & GSTIN) */}
      <div className="bg-[#328E9F] text-white px-5 sm:px-7 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tracking-wide">
        <span>CIN : {invoice.company.cin || 'U35105UP2024OPC212070'}</span>
        <span>GSTIN : {invoice.company.gstin || '09AAGCF1358P1Z3'}</span>
      </div>

      {/* Letterhead with Angled Solar Green Corner Accent */}
      <div className="relative px-5 sm:px-7 pt-5 pb-4 border-b border-slate-200 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-28 sm:w-36 h-14 bg-[#66B242]"
          style={{ clipPath: 'polygon(30% 0, 100% 0, 100% 100%, 62% 100%)' }}
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-10 sm:pr-20">
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#0F172A] uppercase leading-tight">
              {invoice.company.company_name || 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)'}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#F0FDF4] text-[#15803D] border border-[#86EFAC] rounded-xs">
                {invoice.invoice_type}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {invoice.document_status} · {calc.payment_status}
              </span>
            </div>
          </div>

          {invoice.company.logo_url && (
            <img
              src={invoice.company.logo_url}
              alt="Flash Solar Logo"
              referrerPolicy="no-referrer"
              className="h-14 sm:h-16 w-auto max-w-[140px] object-contain shrink-0"
            />
          )}
        </div>
      </div>

      {/* Main A4 Body */}
      <div className="px-5 sm:px-7 py-5 space-y-4">
        {/* Prominent Centered Project Banner */}
        {projectHeadline && (
          <div className="bg-slate-50 border border-slate-300 px-4 py-2.5 text-center">
            <p className="text-sm sm:text-[15px] font-extrabold text-[#0F172A] uppercase tracking-wide">
              {projectHeadline}
            </p>
            {(invoice.project.project_capacity ||
              invoice.project.total_modules ||
              invoice.project.work_description) && (
              <p className="mt-1 text-[11px] text-slate-600">
                {[
                  invoice.project.project_capacity ? `Capacity: ${invoice.project.project_capacity}` : '',
                  invoice.project.total_modules ? `Modules: ${invoice.project.total_modules}` : '',
                  invoice.project.work_description || ''
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </p>
            )}
          </div>
        )}

        {/* Two-Column Client & Invoice Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Bill To */}
          <div className="border border-slate-300">
            <div className="bg-[#328E9F] text-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider">
              Bill To / Client Details
            </div>
            <div className="p-3 space-y-1 text-[11.5px]">
              <p className="font-bold text-[#0F172A] text-[12.5px]">
                {invoice.client.company_name || '—'}
              </p>
              {invoice.client.contact_person && (
                <p className="text-slate-600">Attn: {invoice.client.contact_person}</p>
              )}
              {invoice.client.billing_address && (
                <p className="text-slate-600 whitespace-pre-line">{invoice.client.billing_address}</p>
              )}
              <div className="pt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
                {invoice.client.state && <span>State: <strong className="text-[#0F172A]">{invoice.client.state}</strong></span>}
                {invoice.client.gstin && <span>GSTIN: <strong className="font-mono text-[#0F172A]">{invoice.client.gstin}</strong></span>}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
                {invoice.client.phone && <span>Ph: {invoice.client.phone}</span>}
                {invoice.client.email && <span>Email: {invoice.client.email}</span>}
              </div>
            </div>
          </div>

          {/* Invoice Info */}
          <div className="border border-slate-300">
            <div className="bg-[#0F172A] text-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider">
              Invoice Details
            </div>
            <div className="p-3 space-y-1.5 text-[11.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-medium">Invoice No.:</span>
                <span className="font-mono font-bold text-[#0F172A]">{invoice.invoice_number}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-medium">Invoice Date:</span>
                <span className="font-medium text-[#0F172A] tabular-nums">{formatDisplayDate(invoice.invoice_date)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-medium">Due Date:</span>
                <span className="font-medium text-[#0F172A] tabular-nums">{formatDisplayDate(invoice.due_date)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-medium">Place of Supply:</span>
                <span className="font-medium text-[#0F172A]">{invoice.place_of_supply || invoice.client.state || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-medium">Payment Terms:</span>
                <span className="font-medium text-[#0F172A] text-right">{invoice.payment_terms || '—'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Work Items Table */}
        <div className="overflow-x-auto border border-slate-400">
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#0F172A] text-white">
                <th className="px-2.5 py-2 text-center border-r border-slate-600 w-12 font-semibold">S.No.</th>
                <th className="px-3 py-2 text-left border-r border-slate-600 font-semibold">Description of Work</th>
                <th className="px-3 py-2 text-right border-r border-slate-600 w-28 font-semibold">Qty / Capacity</th>
                <th className="px-3 py-2 text-right border-r border-slate-600 w-28 font-semibold">Rate (₹)</th>
                <th className="px-3 py-2 text-right w-32 font-semibold">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {items.length > 0 ? (
                items.map((item, idx) => (
                  <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                    <td className="px-2.5 py-2 text-center border-r border-slate-300 font-semibold tabular-nums">
                      {item.serial_no}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-300 text-[#0F172A] whitespace-pre-line">
                      {item.description || '—'}
                    </td>
                    <td className="px-3 py-2 text-right border-r border-slate-300 tabular-nums whitespace-nowrap">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-3 py-2 text-right border-r border-slate-300 tabular-nums whitespace-nowrap">
                      {formatINR(item.rate)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatINR(item.amount)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-3 py-5 text-center text-slate-400">
                    Add work items in the form to populate this invoice table.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals & Amount in Words Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          {/* Left: Amount in Words & Bank Details */}
          <div className="sm:col-span-7 space-y-3">
            <div className="bg-[#F0FDF4] border border-[#86EFAC] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                Amount in Words
              </p>
              <p className="mt-1 font-bold text-[#0F172A] text-[12px]">
                {calc.amount_in_words}
              </p>
            </div>

            {hasBankInfo && (
              <div className="bg-slate-50 border border-slate-300 p-3 space-y-0.5 text-[11px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#328E9F] mb-1">
                  Payment / Bank Information
                </p>
                {invoice.company.bank_account_name && (
                  <p><span className="text-slate-500">A/C Name:</span> <strong className="text-[#0F172A]">{invoice.company.bank_account_name}</strong></p>
                )}
                {invoice.company.bank_name && (
                  <p>
                    <span className="text-slate-500">Bank:</span> <strong className="text-[#0F172A]">{invoice.company.bank_name}</strong>
                    {invoice.company.bank_branch ? ` (${invoice.company.bank_branch})` : ''}
                  </p>
                )}
                {invoice.company.bank_account_number && (
                  <p>
                    <span className="text-slate-500">A/C No.:</span> <strong className="font-mono text-[#0F172A]">{invoice.company.bank_account_number}</strong>
                    {invoice.company.bank_ifsc ? `  ·  IFSC: ${invoice.company.bank_ifsc}` : ''}
                  </p>
                )}
                {invoice.company.upi_id && (
                  <p><span className="text-slate-500">UPI ID:</span> <strong className="font-mono text-[#0F172A]">{invoice.company.upi_id}</strong></p>
                )}
              </div>
            )}
          </div>

          {/* Right: Tax & Grand Total Breakdown */}
          <div className="sm:col-span-5 border border-slate-300 divide-y divide-slate-200 text-[11.5px]">
            <div className="px-3 py-1.5 flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-medium tabular-nums">{formatINR(calc.subtotal)}</span>
            </div>
            {calc.discount_amount > 0 && (
              <div className="px-3 py-1.5 flex justify-between text-amber-800">
                <span>
                  Discount {invoice.discount_type === 'percent' ? `(${invoice.discount_value}%)` : ''}
                </span>
                <span className="font-medium tabular-nums">- {formatINR(calc.discount_amount)}</span>
              </div>
            )}
            <div className="px-3 py-1.5 flex justify-between bg-slate-50 font-semibold">
              <span>Taxable Amount</span>
              <span className="tabular-nums">{formatINR(calc.taxable_amount)}</span>
            </div>

            {calc.gst_applied ? (
              invoice.gst_mode === 'intra_state' ? (
                <>
                  <div className="px-3 py-1.5 flex justify-between">
                    <span className="text-slate-600">CGST ({calc.cgst_rate}%)</span>
                    <span className="font-medium tabular-nums">{formatINR(calc.cgst_amount)}</span>
                  </div>
                  <div className="px-3 py-1.5 flex justify-between">
                    <span className="text-slate-600">SGST ({calc.sgst_rate}%)</span>
                    <span className="font-medium tabular-nums">{formatINR(calc.sgst_amount)}</span>
                  </div>
                </>
              ) : (
                <div className="px-3 py-1.5 flex justify-between">
                  <span className="text-slate-600">IGST ({calc.igst_rate}%)</span>
                  <span className="font-medium tabular-nums">{formatINR(calc.igst_amount)}</span>
                </div>
              )
            ) : (
              <div className="px-3 py-1.5 flex justify-between text-slate-500">
                <span>GST (Not Applied)</span>
                <span className="tabular-nums">₹0.00</span>
              </div>
            )}

            <div className="px-3 py-2 flex justify-between bg-[#15803D] text-white font-bold text-[12.5px]">
              <span>GRAND TOTAL</span>
              <span className="tabular-nums">{formatINR(calc.grand_total)}</span>
            </div>

            {calc.amount_paid > 0 && (
              <>
                <div className="px-3 py-1.5 flex justify-between text-[#15803D] font-medium">
                  <span>Amount Paid</span>
                  <span className="tabular-nums">{formatINR(calc.amount_paid)}</span>
                </div>
                <div className="px-3 py-1.5 flex justify-between bg-amber-50 font-bold text-[#0F172A]">
                  <span>Balance Due</span>
                  <span className="tabular-nums">{formatINR(calc.balance_due)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Note Box (matching reference PDF Note:- box) */}
        {invoice.notes && invoice.notes.trim() && (
          <div className="grid grid-cols-12 border border-slate-300 text-[11px]">
            <div className="col-span-3 sm:col-span-2 bg-slate-50 border-r border-slate-300 p-2.5 flex items-center justify-center font-bold text-[#0F172A]">
              Note:-
            </div>
            <div className="col-span-9 sm:col-span-10 p-2.5 whitespace-pre-line text-slate-700 leading-relaxed">
              {invoice.notes}
            </div>
          </div>
        )}

        {/* Dual Signature Section */}
        <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
          <div className="space-y-1 text-[11px]">
            <p className="font-bold text-[#0F172A] uppercase">
              {invoice.client.company_name || 'CLIENT ACKNOWLEDGEMENT'}
            </p>
            {invoice.client.email && <p className="text-slate-600">Email: {invoice.client.email}</p>}
            {invoice.client.phone && <p className="text-slate-600">Contact No.: {invoice.client.phone}</p>}
            <div className="pt-8">
              <div className="w-44 border-t border-slate-400 pt-1 font-semibold text-slate-700">
                Client Authorised Signatory
              </div>
            </div>
          </div>

          <div className="sm:text-right space-y-1 text-[11px]">
            <p className="font-bold text-[#0F172A]">
              For FLASH SOLAR TECHNOLOGY PROJECTS (OPC) PVT. LTD.
            </p>
            <p className="text-slate-600">
              {invoice.company.signatory_designation || 'Director'} Sign:-
            </p>
            <div className="h-12 flex items-center sm:justify-end">
              {invoice.company.signature_url ? (
                <img
                  src={invoice.company.signature_url}
                  alt="Authorised Signature"
                  referrerPolicy="no-referrer"
                  className="max-h-12 max-w-[150px] object-contain"
                />
              ) : (
                <span className="italic font-serif text-base text-[#0F172A]">
                  {invoice.company.signatory_name || 'Shamsher Ali'}
                </span>
              )}
            </div>
            <div className="sm:ml-auto w-48 border-t border-slate-400 pt-1 font-semibold text-[#0F172A]">
              {invoice.company.signatory_name || 'Shamsher Ali'} ({invoice.company.signatory_designation || 'Director'})
            </div>
          </div>
        </div>
      </div>

      {/* Corporate Address & Contact Footer + Bottom Green/Teal Bar */}
      <div className="mt-2 border-t border-slate-300 px-5 sm:px-7 py-3 flex flex-col sm:flex-row justify-between gap-2 text-[10.5px] text-slate-600">
        <div className="max-w-md">
          <strong className="text-[#0F172A]">Address:</strong> {invoice.company.address}
        </div>
        <div className="sm:text-right shrink-0 space-y-0.5 text-[#0F172A] font-medium">
          <div>{invoice.company.email}</div>
          <div>{invoice.company.phone}</div>
        </div>
      </div>
      <div className="relative h-3 bg-[#328E9F]">
        <div className="absolute left-0 bottom-0 h-4 w-28 bg-[#66B242]" />
      </div>
    </div>
  );
};
