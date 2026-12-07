import React, { useState } from 'react';
import {
  Globe,
  Users,
  FileText,
  Mail,
  Phone,
  Search,
  Filter,
  Download,
  CheckCircle2,
  Clock,
  Zap,
  Shield,
  MapPin,
  ExternalLink,
  Eye,
  Send,
  MessageCircle,
  Building
} from 'lucide-react';
import { db } from '../../services/db';
import { WebsiteLead, WebsiteVisitorLog } from '../../types';
import { ExportImportToolbar } from '../ui/ExportImportToolbar';

interface WebsiteActivityManagerProps {
  onToast: (msg: string) => void;
}

export const WebsiteActivityManager: React.FC<WebsiteActivityManagerProps> = ({ onToast }) => {
  const [activeSubTab, setActiveSubTab] = useState<'leads' | 'visitors' | 'emails' | 'audits'>('leads');
  const [leads, setLeads] = useState<WebsiteLead[]>(db.getWebsiteLeads());
  const [visitorLogs, setVisitorLogs] = useState<WebsiteVisitorLog[]>(db.getWebsiteVisitorLogs());
  const [auditLogs, setAuditLogs] = useState(db.getAuditLogs().filter(l => l.action.includes('WEBSITE') || l.action.includes('QUOTATION') || l.action.includes('MEDIA')));
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<WebsiteLead | null>(null);

  const refreshData = () => {
    setLeads(db.getWebsiteLeads());
    setVisitorLogs(db.getWebsiteVisitorLogs());
    setAuditLogs(db.getAuditLogs().filter(l => l.action.includes('WEBSITE') || l.action.includes('QUOTATION') || l.action.includes('MEDIA')));
  };

  const handleStatusChange = (id: string, newStatus: WebsiteLead['status']) => {
    db.updateWebsiteLeadStatus(id, newStatus);
    refreshData();
    onToast(`Lead status updated to "${newStatus}".`);
  };

  const leadHeaders = ['ID', 'Company Name', 'Contact Person', 'Phone', 'Email', 'City', 'Capacity (kWp)', 'Annual Savings (INR)', 'Status', 'Submitted At'];
  const leadRows = leads.map(l => [l.id, l.companyName, l.contactPerson, l.phone, l.email, l.city, l.estimatedCapacityKWp, l.estimatedAnnualSavingsINR, l.status, l.submittedAt]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400 mb-1">
            <Globe className="w-3.5 h-3.5" />
            <span>Visitor Intelligence & Operations Audit</span>
            <span>·</span>
            <span>Real-time Tracking</span>
          </div>
          <h2 className="text-2xl font-extrabold font-outfit text-[#20252B] dark:text-slate-50">
            Website Activity & Quotation Inquiries
          </h2>
          <p className="text-xs text-neutral-600 dark:text-slate-400 mt-1">
            Monitor public visitors, track quotation and solar sizing requests, inspect email dispatches, and manage client follow-up statuses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportImportToolbar
            title="Website Quotations & Feasibility Leads"
            filename="Website_Leads_Report"
            headers={leadHeaders}
            rows={leadRows}
            onImportSuccess={(count) => {
              onToast(`Successfully imported ${count} lead records.`);
              refreshData();
            }}
            onToast={onToast}
          />
        </div>
      </div>

      {/* Subtab Navigation */}
      <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-1.5 shadow-2xs flex items-center gap-2 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveSubTab('leads')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-bold transition-all ${
            activeSubTab === 'leads'
              ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] shadow-xs'
              : 'text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800'
          }`}
        >
          <Zap className="w-4 h-4 text-[#E9A923] dark:text-[#20252B]" />
          <span>Quotation & Feasibility Requests ({leads.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('visitors')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-bold transition-all ${
            activeSubTab === 'visitors'
              ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] shadow-xs'
              : 'text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4 text-[#E9A923] dark:text-[#20252B]" />
          <span>Website Visitor Telemetry ({visitorLogs.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('emails')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-bold transition-all ${
            activeSubTab === 'emails'
              ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] shadow-xs'
              : 'text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800'
          }`}
        >
          <Mail className="w-4 h-4 text-[#E9A923] dark:text-[#20252B]" />
          <span>Email & WhatsApp Inquiries</span>
        </button>

        <button
          onClick={() => setActiveSubTab('audits')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-bold transition-all ${
            activeSubTab === 'audits'
              ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] shadow-xs'
              : 'text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800'
          }`}
        >
          <Shield className="w-4 h-4 text-[#E9A923] dark:text-[#20252B]" />
          <span>CMS Publishing & Security Audits</span>
        </button>
      </div>

      {/* SUBTAB 1: QUOTATION & FEASIBILITY LEADS */}
      {activeSubTab === 'leads' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                Incoming Solar Quotation & Sizing Inquiries
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Prospective industrial clients requesting rooftop feasibility quotes, power generation estimates, and DPR consultations.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search company, city, contact..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-3.5 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3">Company & Contact</th>
                  <th className="px-4 py-3">Location & Area</th>
                  <th className="px-4 py-3">Sizing & Savings</th>
                  <th className="px-4 py-3">Mounting Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted At</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                {leads
                  .filter(l => l.companyName.toLowerCase().includes(searchTerm.toLowerCase()) || l.city.toLowerCase().includes(searchTerm.toLowerCase()) || l.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map((lead) => (
                    <tr key={lead.id} className="hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-slate-100">
                        {lead.companyName}
                        <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-normal">
                          {lead.contactPerson} · <a href={`tel:${lead.phone}`} className="text-[#0274B3] dark:text-sky-400 hover:underline">{lead.phone}</a>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-slate-300">
                        <div>{lead.city}</div>
                        <div className="text-neutral-500 dark:text-slate-400 text-[11px]">{lead.rooftopAreaSqFt} sq.ft</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#E9A923]">~{lead.estimatedCapacityKWp} kWp</div>
                        <div className="text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">₹{(lead.estimatedAnnualSavingsINR / 100000).toFixed(1)}L / yr savings</div>
                      </td>
                      <td className="px-4 py-3 text-neutral-600 dark:text-slate-300 font-medium">{lead.mountingType}</td>
                      <td className="px-4 py-3">
                        <select
                          value={lead.status}
                          onChange={(e) => handleStatusChange(lead.id, e.target.value as any)}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                            lead.status === 'Converted' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300' :
                            lead.status === 'DPR Dispatched' ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border-blue-300' :
                            lead.status === 'Quotation Sent' ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border-amber-300' :
                            lead.status === 'Contacted' ? 'bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-300 border-purple-300' :
                            'bg-neutral-100 dark:bg-slate-800 text-neutral-800 dark:text-slate-200 border-neutral-300'
                          }`}
                        >
                          <option value="New Inquiry">New Inquiry</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Quotation Sent">Quotation Sent</option>
                          <option value="DPR Dispatched">DPR Dispatched</option>
                          <option value="Converted">Converted to EPC Project</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-neutral-500 dark:text-slate-400 text-[11px]">
                        {new Date(lead.submittedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelectedLead(lead)}
                          className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-slate-800 text-neutral-800 dark:text-slate-200 font-bold hover:bg-neutral-200 dark:hover:bg-slate-700"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: VISITOR TELEMETRY */}
      {activeSubTab === 'visitors' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Live Website Visitor Telemetry & Action Logs
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Real-time records of visitors, device types, IP proxies, entry sources, and page interactions.
            </p>
          </div>

          <div className="space-y-3">
            {visitorLogs.map((log) => (
              <div key={log.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#1A2438]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E9A923]/15 text-[#E9A923] flex items-center justify-center font-bold shrink-0 mt-0.5">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-neutral-900 dark:text-slate-100">{log.ipAddress}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-neutral-200 dark:bg-slate-700 text-neutral-700 dark:text-slate-300">{log.actionType}</span>
                    </div>
                    <p className="text-neutral-600 dark:text-slate-300 mt-1">{log.details}</p>
                    <div className="text-[11px] text-neutral-400 dark:text-slate-500 mt-1">
                      Browser: {log.browser} · Device: {log.device} · Entry: {log.entryPoint}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 text-neutral-500 dark:text-slate-400 text-[11px] font-mono">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: EMAIL & WHATSAPP INQUIRIES */}
      {activeSubTab === 'emails' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Corporate Email & WhatsApp Communications Log
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Inquiries and messages dispatched to corporate emails (<strong className="dark:text-slate-200">alishamsher1975@gmail.com</strong> / <strong className="dark:text-slate-200">aayanmalik3114@gmail.com</strong>) and direct WhatsApp interactions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold font-outfit text-sm text-[#20252B] dark:text-slate-50 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#E9A923]" />
                  <span>Primary Email Inbox</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">Active MX Sync</span>
              </div>
              <p className="text-neutral-600 dark:text-slate-300">
                All contact form submissions, resume applications, and direct mail inquiries are auto-routed to managing director Shamsher Ali and system admin Aayan Malik.
              </p>
              <div className="pt-2 border-t border-neutral-100 dark:border-slate-700 flex justify-between text-[11px] text-neutral-500">
                <span>Total Dispatches Tracked: 28</span>
                <a href="mailto:alishamsher1975@gmail.com" className="text-[#E9A923] hover:underline font-semibold">Open Mailbox &rarr;</a>
              </div>
            </div>

            <div className="p-5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold font-outfit text-sm text-[#20252B] dark:text-slate-50 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-500" />
                  <span>Direct WhatsApp Line</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">+91 9548833701</span>
              </div>
              <p className="text-neutral-600 dark:text-slate-300">
                Direct client chat inquiries initiated from floating WhatsApp widgets and contact section buttons on the corporate homepage.
              </p>
              <div className="pt-2 border-t border-neutral-100 dark:border-slate-700 flex justify-between text-[11px] text-neutral-500">
                <span>Active Chat Sessions Today: 14</span>
                <a href="https://wa.me/919548833701" target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:underline font-semibold">Open WhatsApp &rarr;</a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: CMS PUBLISHING & SECURITY AUDITS */}
      {activeSubTab === 'audits' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              CMS Publishing & Website Security Audit Trail
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Immutable log of all website edits, section reorders, media uploads, and live publish events.
            </p>
          </div>

          <div className="space-y-3">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#1A2438]/70 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#E9A923]/20 text-[#E9A923] flex items-center justify-center font-bold">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-neutral-900 dark:text-slate-100">{log.action} <span className="font-normal text-neutral-500">by {log.actor_name}</span></div>
                    <div className="text-neutral-600 dark:text-slate-300 text-[11px] mt-0.5">{log.details}</div>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-neutral-400 shrink-0">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lead Detail Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedLead(null)}>
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-neutral-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">{selectedLead.companyName}</h3>
              <button onClick={() => setSelectedLead(null)} className="text-neutral-500 hover:text-black dark:hover:text-white font-bold text-sm">✕</button>
            </div>

            <div className="space-y-2 text-xs">
              <div>Contact Person: <strong className="text-neutral-900 dark:text-slate-100">{selectedLead.contactPerson}</strong></div>
              <div>Phone / WhatsApp: <strong className="text-[#0274B3] dark:text-sky-400">{selectedLead.phone}</strong></div>
              <div>Email Address: <strong className="text-neutral-900 dark:text-slate-100">{selectedLead.email}</strong></div>
              <div>Plant City / Location: <strong className="text-neutral-900 dark:text-slate-100">{selectedLead.city}</strong></div>
              <div>Rooftop Area: <strong className="text-neutral-900 dark:text-slate-100">{selectedLead.rooftopAreaSqFt} sq.ft</strong></div>
              <div>Avg Monthly Electricity Bill: <strong className="text-neutral-900 dark:text-slate-100">₹{parseFloat(selectedLead.monthlyElectricityBill || '0').toLocaleString()}</strong></div>
              <div>Mounting Structure Type: <strong className="text-neutral-900 dark:text-slate-100">{selectedLead.mountingType}</strong></div>
              <div className="p-3 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/40 space-y-1">
                <div>Estimated Feasible Capacity: <strong className="text-[#E9A923] text-sm">~{selectedLead.estimatedCapacityKWp} kWp</strong></div>
                <div>Projected Annual Savings: <strong className="text-emerald-700 dark:text-emerald-400 font-bold">₹{selectedLead.estimatedAnnualSavingsINR.toLocaleString()} / year</strong></div>
              </div>
              <div>Inquiry Status: <strong className="text-neutral-900 dark:text-slate-100">{selectedLead.status}</strong></div>
              {selectedLead.notes && (
                <div>Internal Notes: <p className="mt-1 text-neutral-600 dark:text-slate-300 italic bg-neutral-50 dark:bg-[#1A2438] p-2 rounded">{selectedLead.notes}</p></div>
              )}
            </div>

            <div className="pt-3 border-t border-neutral-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedLead(null)}
                className="px-4 py-2 rounded-lg bg-[#E9A923] text-[#20252B] font-bold text-xs uppercase"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
