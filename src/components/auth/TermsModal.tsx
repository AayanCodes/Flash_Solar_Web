import React from 'react';
import { X, ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';
import { TermsVersion } from '../../types';

interface TermsModalProps {
  terms: TermsVersion | null;
  isOpen?: boolean;
  onClose: () => void;
  onAccept?: () => void;
  showAcceptButton?: boolean;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  terms,
  isOpen = true,
  onClose,
  onAccept,
  showAcceptButton = false
}) => {
  if (!isOpen || !terms) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="relative bg-white dark:bg-[#131B2B] rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border-b border-[#E9A923]/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400">
                Statutory Employment Policy · Version {terms.version_number}.0
              </div>
              <h3 className="font-outfit font-bold text-lg sm:text-xl text-[#20252B] dark:text-slate-50">
                {terms.title}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 hover:bg-neutral-100 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-4 text-xs sm:text-sm text-neutral-700 dark:text-slate-300 leading-relaxed font-sans">
          <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 text-xs flex items-center justify-between">
            <span>Published By: <strong className="text-neutral-800 dark:text-slate-100">{terms.published_by}</strong></span>
            <span>Effective Date: <strong className="text-neutral-800 dark:text-slate-100">{new Date(terms.published_at || terms.created_at).toLocaleDateString()}</strong></span>
          </div>

          <div className="prose prose-sm max-w-none space-y-4">
            {terms.content.split('\n\n').map((paragraph: string, index: number) => {
              if (paragraph.trim().startsWith('###')) {
                return (
                  <h4 key={index} className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50 pt-3 border-t border-neutral-100 dark:border-slate-800">
                    {paragraph.replace('###', '').trim()}
                  </h4>
                );
              }
              if (paragraph.trim().startsWith('-')) {
                return (
                  <ul key={index} className="list-disc pl-5 space-y-1.5 text-neutral-600 dark:text-slate-300">
                    {paragraph.split('\n').map((line: string, liIdx: number) => (
                      <li key={liIdx}>{line.replace('-', '').trim()}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={index} className="text-neutral-600 dark:text-slate-300">
                  {paragraph}
                </p>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-6 bg-neutral-50 dark:bg-[#0F1623] border-t border-neutral-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-slate-400 hover:text-[#20252B] dark:hover:text-slate-100 cursor-pointer"
          >
            Close Document
          </button>

          {showAcceptButton && onAccept && (
            <button
              onClick={() => {
                onAccept();
                onClose();
              }}
              className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>I Have Read & Accept These Terms</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
