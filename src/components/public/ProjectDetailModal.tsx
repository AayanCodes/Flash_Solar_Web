import React from 'react';
import { X, MapPin, Zap, Building, Calendar, Leaf, Award, CheckCircle } from 'lucide-react';
import { CompanyProject } from '../../types';

interface ProjectDetailModalProps {
  project: CompanyProject | null;
  onClose: () => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ project, onClose }) => {
  if (!project) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="relative bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Image */}
        <div className="relative h-64 sm:h-72 w-full bg-neutral-900">
          <img
            src={project.image_url}
            alt={project.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition-colors focus:outline-none"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Overlay details */}
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F6C65B] uppercase tracking-wider mb-1">
              <span>{project.type}</span>
              <span aria-hidden="true">·</span>
              <span className={project.status === 'Commissioned' ? 'text-emerald-400' : 'text-amber-400'}>
                {project.status}
              </span>
            </div>
            <h3 className="font-outfit font-bold text-2xl text-white">
              {project.title}
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-neutral-300 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#E9A923]" />
              <span>{project.location}</span>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Capacity and Stats Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/30">
            <div>
              <span className="block text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                Capacity
              </span>
              <span className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50 tabular-nums">
                {project.capacity}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                Completion
              </span>
              <span className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50 tabular-nums">
                {project.completion_year}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                Est. Annual Yield
              </span>
              <span className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-100 tabular-nums">
                {project.annual_generation || 'Calculated on P50'}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">
                CO2 Offset
              </span>
              <span className="font-outfit font-bold text-sm text-[#236B48] dark:text-emerald-400 tabular-nums">
                {project.co2_reduction || 'Environmentally Certified'}
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-100 uppercase tracking-wider mb-2">
              Engineering Scope & Execution
            </h4>
            <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
              {project.description}
            </p>
          </div>

          {/* Equipment Specifications */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-700/80">
              <div className="flex items-center gap-1.5 font-semibold text-[#20252B] dark:text-slate-100 mb-1">
                <Zap className="w-4 h-4 text-[#E9A923]" />
                <span>Inverter Technology</span>
              </div>
              <p className="text-neutral-600 dark:text-slate-300">
                {project.inverter_spec || 'Multi-MPPT High-Efficiency Industrial String Inverters with Remote SCADA'}
              </p>
            </div>

            <div className="p-3.5 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-700/80">
              <div className="flex items-center gap-1.5 font-semibold text-[#20252B] dark:text-slate-100 mb-1">
                <Award className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
                <span>Photovoltaic Modules</span>
              </div>
              <p className="text-neutral-600 dark:text-slate-300">
                {project.module_spec || 'Tier-1 Mono PERC / TOPCon High-Yield Monocrystalline PV Modules'}
              </p>
            </div>
          </div>

          {/* Client & Verification info */}
          <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400">
            <div>
              Client: <span className="font-medium text-[#20252B] dark:text-slate-100">{project.client}</span>
            </div>
            <div className="flex items-center gap-1 text-[#236B48] dark:text-emerald-400 font-medium">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Flash Solar Turnkey Standard</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
