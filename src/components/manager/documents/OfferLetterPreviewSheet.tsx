import React from 'react';
import type { OfferLetterRecord } from '../../../types/documents';
import {
  calculateOfferSalary,
  DEFAULT_WORKING_SCHEDULE,
  formatDisplayDate,
  formatOfferINR,
  sanitizeOfferField
} from '../../../services/documentMath';

interface OfferLetterPreviewSheetProps {
  offer: OfferLetterRecord;
  compact?: boolean;
}

function formatCompanyNameForProse(rawName?: string): string {
  const clean = sanitizeOfferField(rawName);
  if (!clean) return 'Flash Solar Technology Projects Private Limited (OPC)';
  if (clean.toUpperCase() === 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)') {
    return 'Flash Solar Technology Projects Private Limited (OPC)';
  }
  return clean;
}

export const OfferLetterPreviewSheet: React.FC<OfferLetterPreviewSheetProps> = ({
  offer,
  compact = false
}) => {
  const salary = calculateOfferSalary({
    monthly_salary: offer.salary.monthly_salary,
    annual_ctc: offer.salary.annual_ctc,
    basic_salary: offer.salary.basic_salary,
    hra: offer.salary.hra,
    other_allowances: offer.salary.other_allowances,
    incentives: offer.salary.incentives,
    deductions: offer.salary.deductions,
    custom_components: offer.salary.custom_components || []
  });

  const companyUpper = (
    sanitizeOfferField(offer.company.company_name) ||
    'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)'
  ).toUpperCase();
  const companyProse = formatCompanyNameForProse(offer.company.company_name);
  const companyCin = sanitizeOfferField(offer.company.cin);
  const companyGstin = sanitizeOfferField(offer.company.gstin);
  const companyAddress = sanitizeOfferField(offer.company.address);
  const companyEmail = sanitizeOfferField(offer.company.email);
  const companyPhone = sanitizeOfferField(offer.company.phone);
  const signatoryName = sanitizeOfferField(offer.company.signatory_name) || 'Shamsher Ali';
  const signatoryDesignation = sanitizeOfferField(offer.company.signatory_designation) || 'Director';

  const offerRef = sanitizeOfferField(offer.offer_number);
  const issueDateStr = sanitizeOfferField(offer.employment.issue_date)
    ? formatDisplayDate(offer.employment.issue_date)
    : '';
  const empName = sanitizeOfferField(offer.employee.full_name);
  const empAddress = sanitizeOfferField(offer.employee.residential_address);
  const empId = sanitizeOfferField(offer.employee.employee_id);
  const designation = sanitizeOfferField(offer.employee.designation);
  const department = sanitizeOfferField(offer.employee.department);
  const joiningDateStr = sanitizeOfferField(offer.employment.joining_date)
    ? formatDisplayDate(offer.employment.joining_date)
    : '';
  const empType = sanitizeOfferField(offer.employee.employment_type) || 'Full-Time';
  const workLocation = sanitizeOfferField(offer.employment.work_location);
  const monthlySalaryStr = formatOfferINR(salary.monthly_salary);
  const annualCtcStr = formatOfferINR(salary.annual_ctc);
  const probationPeriod = sanitizeOfferField(offer.employment.probation_period);
  const noticePeriod = sanitizeOfferField(offer.employment.notice_period);
  const workingSchedule =
    sanitizeOfferField(offer.employment.working_hours) || DEFAULT_WORKING_SCHEDULE;

  const detailRows: Array<[string, string]> = [];
  if (empId) detailRows.push(['Employee ID', empId]);
  if (designation) detailRows.push(['Designation', designation]);
  if (department) detailRows.push(['Department', department]);
  if (joiningDateStr) detailRows.push(['Date of Joining', joiningDateStr]);
  if (empType) detailRows.push(['Employment Type', empType]);
  if (workLocation) detailRows.push(['Work Location', workLocation]);
  if (monthlySalaryStr) detailRows.push(['Monthly Salary', monthlySalaryStr]);
  if (annualCtcStr) detailRows.push(['Annual CTC', annualCtcStr]);

  const termBullets: Array<{ label: string; value: string }> = [];
  if (probationPeriod) termBullets.push({ label: 'Probation Period', value: probationPeriod });
  if (noticePeriod) termBullets.push({ label: 'Notice Period', value: noticePeriod });
  termBullets.push({ label: 'Working Schedule', value: workingSchedule });

  const contactLine = [
    companyEmail ? `Email: ${companyEmail}` : '',
    companyPhone ? `Phone: ${companyPhone}` : ''
  ]
    .filter(Boolean)
    .join('  |  ');

  return (
    <div
      className={`bg-white text-[#0F172A] border border-slate-300 shadow-md mx-auto flex flex-col justify-between overflow-hidden ${
        compact ? 'text-[11px]' : 'text-[12.5px]'
      }`}
      style={{
        width: '100%',
        maxWidth: '794px',
        aspectRatio: '210 / 297'
      }}
    >
      {/* TOP DUAL-BRAND ACCENT RULE */}
      <div>
        <div className="flex h-[5px] w-full">
          <div className="w-[72%] bg-[#328E9F]" />
          <div className="w-[28%] bg-[#15803D]" />
        </div>

        {/* PAGE CONTENT */}
        <div className={compact ? 'px-8 pt-6 pb-4 space-y-4' : 'px-12 pt-8 pb-5 space-y-5'}>
          {/* A. COMPANY HEADER */}
          <header className="pb-3.5 border-b-[1.5px] border-[#328E9F] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {offer.company.logo_url && (
                <img
                  src={offer.company.logo_url}
                  alt="Flash Solar Logo"
                  referrerPolicy="no-referrer"
                  className={compact ? 'h-11 w-auto max-w-[82px] object-contain shrink-0' : 'h-14 w-auto max-w-[96px] object-contain shrink-0'}
                />
              )}
              <div className="min-w-0">
                <h2
                  className={`font-bold text-[#0F172A] tracking-tight uppercase leading-snug ${
                    compact ? 'text-[12.5px]' : 'text-[14.5px]'
                  }`}
                >
                  {companyUpper}
                </h2>
                <p
                  className={`font-semibold text-[#15803D] mt-0.5 ${
                    compact ? 'text-[10.5px]' : 'text-[12px]'
                  }`}
                >
                  Employment Offer Letter
                </p>
              </div>
            </div>

            {(companyCin || companyGstin) && (
              <div className="text-right text-[9.5px] text-slate-500 leading-relaxed shrink-0 font-mono tabular-nums">
                {companyCin && <div>CIN: {companyCin}</div>}
                {companyGstin && <div>GSTIN: {companyGstin}</div>}
              </div>
            )}
          </header>

          {/* B. REFERENCE DETAILS (Same horizontal line) */}
          {(offerRef || issueDateStr) && (
            <div className="flex items-center justify-between gap-4 font-semibold text-[#0F172A] text-[11.5px]">
              <span>{offerRef ? `Offer Ref: ${offerRef}` : ''}</span>
              <span className="tabular-nums">{issueDateStr ? `Issue Date: ${issueDateStr}` : ''}</span>
            </div>
          )}

          {/* C. CANDIDATE INFORMATION */}
          <div className="leading-snug space-y-0.5">
            <p className="text-slate-600">To,</p>
            {empName && (
              <p className="font-bold text-[#0F172A] text-[13px]">{empName}</p>
            )}
            {empAddress && (
              <p className="text-slate-600 max-w-[70%] whitespace-pre-line">{empAddress}</p>
            )}
          </div>

          {/* D. SUBJECT */}
          <div className="pb-2 border-b border-slate-200 font-bold text-[#0F172A]">
            {designation ? `Subject: Employment Offer – ${designation}` : 'Subject: Employment Offer'}
          </div>

          {/* E. OFFER PARAGRAPH */}
          <div className="space-y-2 leading-relaxed text-slate-800">
            <p className="font-semibold text-[#0F172A]">
              {empName ? `Dear ${empName},` : 'Dear Candidate,'}
            </p>
            <p>
              We are pleased to offer you the position of{' '}
              <span className="font-semibold text-[#0F172A]">
                {designation || 'the offered role'}
              </span>{' '}
              at {companyProse}. Your employment will be on a {empType} basis
              {joiningDateStr ? `, commencing from ${joiningDateStr}` : ''}.
            </p>
          </div>

          {/* F. EMPLOYMENT DETAILS TABLE */}
          {detailRows.length > 0 && (
            <table className="w-full border-collapse border border-slate-300 text-[11.5px]">
              <thead>
                <tr className="bg-[#328E9F] text-white">
                  <th className="border border-[#328E9F] px-3 py-1.5 text-left font-semibold w-[34%]">
                    Particulars
                  </th>
                  <th className="border border-[#328E9F] px-3 py-1.5 text-left font-semibold">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {detailRows.map(([label, value]) => {
                  const emphasize =
                    label === 'Designation' || label === 'Monthly Salary' || label === 'Annual CTC';
                  return (
                    <tr key={label}>
                      <td className="border border-slate-300 bg-slate-50/90 px-3 py-1.5 font-semibold text-slate-600">
                        {label}
                      </td>
                      <td
                        className={`border border-slate-300 bg-white px-3 py-1.5 text-[#0F172A] tabular-nums ${
                          emphasize ? 'font-semibold' : 'font-normal'
                        }`}
                      >
                        {value}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* G. EMPLOYMENT TERMS */}
          <div className="space-y-2">
            <h3 className="font-bold text-[#0F172A]">Employment Terms</h3>
            <ul className="space-y-1 pl-4 list-disc text-slate-800 leading-snug">
              {termBullets.map(item => (
                <li key={item.label}>
                  <span className="font-semibold text-[#0F172A]">{item.label}:</span> {item.value}
                </li>
              ))}
            </ul>
            <p className="text-slate-800 leading-relaxed pt-0.5">
              You are expected to perform your responsibilities sincerely and maintain
              confidentiality regarding company information, client details and project-related
              records.
            </p>
          </div>

          {/* H. CLOSING STATEMENT */}
          <div className="space-y-1.5 text-slate-800 leading-relaxed">
            <p>Please sign below as confirmation of your acceptance of this employment offer.</p>
            <p>We look forward to welcoming you to our team.</p>
          </div>

          {/* I. AUTHORIZATION AND ACCEPTANCE */}
          <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-8 items-start">
            {/* LEFT SIDE */}
            <div className="space-y-0.5">
              <p className="font-bold text-[#0F172A] text-[10.5px] uppercase leading-snug">
                For {companyUpper}
              </p>

              <div className={compact ? 'h-12 flex items-end pb-1' : 'h-14 flex items-end pb-1'}>
                {offer.company.signature_url && (
                  <img
                    src={offer.company.signature_url}
                    alt="Authorized Signature"
                    referrerPolicy="no-referrer"
                    className="max-h-12 max-w-[150px] object-contain"
                  />
                )}
              </div>

              <div className="w-48 border-t border-slate-300 pt-1">
                <p className="text-[10px] text-slate-500">Authorized Signatory</p>
                <p className="font-bold text-[#0F172A] text-[11.5px] mt-0.5">{signatoryName}</p>
                <p className="text-[10.5px] text-slate-600">{signatoryDesignation}</p>
              </div>
            </div>

            {/* RIGHT SIDE */}
            <div className="space-y-2">
              <div>
                <p className="font-bold text-[#0F172A] text-[10.5px] uppercase tracking-wide">
                  EMPLOYEE ACCEPTANCE
                </p>
                <p className="text-[10.5px] text-slate-600 mt-0.5">
                  I accept the above employment offer.
                </p>
              </div>

              <div className="space-y-3 pt-1.5 text-[10.5px] text-[#0F172A]">
                <div className="flex items-end gap-2">
                  <span className="shrink-0">Employee Name:</span>
                  <span className="flex-1 border-b border-slate-400" />
                </div>
                <div className="flex items-end gap-2">
                  <span className="shrink-0">Signature:</span>
                  <span className="flex-1 border-b border-slate-400" />
                </div>
                <div className="flex items-end gap-2">
                  <span className="shrink-0">Date:</span>
                  <span className="flex-1 border-b border-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* J. CLEAN FOOTER (No page numbers) */}
      <div>
        <footer className={compact ? 'px-8 py-2.5 border-t border-slate-200 text-center space-y-0.5 text-[9.5px]' : 'px-12 py-3 border-t border-slate-200 text-center space-y-0.5 text-[10px]'}>
          {companyAddress && (
            <p className="text-slate-500 leading-snug">Registered Office: {companyAddress}</p>
          )}
          {contactLine && <p className="text-slate-700 font-medium">{contactLine}</p>}
        </footer>
        <div className="flex h-[5px] w-full">
          <div className="w-[72%] bg-[#328E9F]" />
          <div className="w-[28%] bg-[#15803D]" />
        </div>
      </div>
    </div>
  );
};
