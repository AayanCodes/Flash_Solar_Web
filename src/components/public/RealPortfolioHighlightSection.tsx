import React from 'react';
import { ArrowRight, ArrowUpRight, MapPin, Building2, CheckCircle2, Clock } from 'lucide-react';
import { CompanyProject } from '../../types';
import { isProjectPubliclyVisible } from '../../services/projectGeo';

interface RealPortfolioHighlightSectionProps {
  projects: CompanyProject[];
  onViewProject?: (projectId: string) => void;
  onExplorePortfolio: () => void;
  onDiscussProject?: () => void;
  isPreview?: boolean;
}

interface VerifiedPortfolioRow {
  id: string;
  projectId?: string;
  clientName: string;
  capacity: string;
  location: string;
  systemType: string;
  status: 'Commissioned' | 'Ongoing';
}

const VERIFIED_CORE_PORTFOLIO: VerifiedPortfolioRow[] = [
  {
    id: 'core-cavendish',
    projectId: 'proj-1',
    clientName: 'Cavendish Industries Limited',
    capacity: '6 MW',
    location: 'Laksar, Uttarakhand',
    systemType: 'Industrial Rooftop',
    status: 'Commissioned'
  },
  {
    id: 'core-bhel',
    projectId: 'proj-2',
    clientName: 'BHEL Haridwar',
    capacity: '6 MW',
    location: 'Haridwar, Uttarakhand',
    systemType: 'Ground-Mounted',
    status: 'Commissioned'
  },
  {
    id: 'core-honda',
    projectId: 'proj-3',
    clientName: 'Honda Cars India',
    capacity: '1,808 kWp',
    location: 'Tapukara, Rajasthan',
    systemType: 'Industrial Rooftop',
    status: 'Ongoing'
  },
  {
    id: 'core-kai',
    projectId: 'proj-4',
    clientName: 'Kai Company',
    capacity: '740 kWp',
    location: 'Neemrana, Rajasthan',
    systemType: 'Industrial Rooftop',
    status: 'Commissioned'
  },
  {
    id: 'core-dljm',
    projectId: 'proj-5',
    clientName: 'DLJM Houseware',
    capacity: '578 kWp',
    location: 'Rajasthan',
    systemType: 'Industrial Rooftop',
    status: 'Commissioned'
  },
  {
    id: 'core-ykk',
    projectId: 'proj-6',
    clientName: 'YKK India',
    capacity: '500 kWp',
    location: 'Bawal, Haryana',
    systemType: 'Industrial Rooftop',
    status: 'Commissioned'
  },
  {
    id: 'core-techno',
    projectId: 'proj-7',
    clientName: 'Techno Spring',
    capacity: '444 kWp',
    location: 'Faridabad, Haryana',
    systemType: 'Industrial Rooftop',
    status: 'Commissioned'
  }
];

export const RealPortfolioHighlightSection: React.FC<RealPortfolioHighlightSectionProps> = ({
  projects,
  onViewProject,
  onExplorePortfolio,
  onDiscussProject,
  isPreview = false
}) => {
  const publishedProjects = projects.filter(isProjectPubliclyVisible);
  const projectMap = new Map<string, CompanyProject>();
  publishedProjects.forEach((proj) => {
    projectMap.set(proj.id, proj);
  });

  // Merge verified core entries with live project status/records so Manager Portal edits stay synced
  const portfolioRows: VerifiedPortfolioRow[] = VERIFIED_CORE_PORTFOLIO.map((core) => {
    const live = core.projectId ? projectMap.get(core.projectId) : undefined;
    if (!live) return core;
    const isOngoing =
      live.status.toLowerCase().includes('ongoing') ||
      live.status.toLowerCase().includes('execution');
    return {
      ...core,
      projectId: live.id,
      systemType: live.type || core.systemType,
      status: isOngoing ? 'Ongoing' : 'Commissioned'
    };
  });

  // Append any additional manager-added published projects not already in core list
  const coreIds = new Set(portfolioRows.map((r) => r.projectId).filter(Boolean));
  publishedProjects.forEach((proj) => {
    if (!coreIds.has(proj.id)) {
      const isOngoing =
        proj.status.toLowerCase().includes('ongoing') ||
        proj.status.toLowerCase().includes('execution');
      portfolioRows.push({
        id: `live-${proj.id}`,
        projectId: proj.id,
        clientName: proj.client || proj.title,
        capacity: proj.capacity,
        location: [proj.city, proj.state].filter(Boolean).join(', ') || proj.location,
        systemType: proj.type,
        status: isOngoing ? 'Ongoing' : 'Commissioned'
      });
    }
  });

  const handleRowClick = (projectId?: string) => {
    if (isPreview) return;
    if (projectId && onViewProject && projectMap.has(projectId)) {
      onViewProject(projectId);
    } else {
      onExplorePortfolio();
    }
  };

  return (
    <section
      id="industrial-portfolio"
      className="bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 py-20 lg:py-24 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-emerald-400">
                Project Track Record
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight">
              Industrial Solar Installation Portfolio
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Selected rooftop and ground-mounted solar installation projects executed and currently underway for EPC partners and industrial facilities across Northern India.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!isPreview) onExplorePortfolio();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0F172A] dark:border-slate-600 text-[#0F172A] dark:text-slate-100 hover:bg-[#0F172A] hover:text-white dark:hover:bg-slate-800 text-sm font-semibold rounded-sm transition-colors cursor-pointer"
            >
              <span>View Project Gallery</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Architectural Portfolio Grid */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {portfolioRows.map((item, index) => {
            const isOngoing = item.status === 'Ongoing';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleRowClick(item.projectId)}
                className="group text-left bg-[#F7F7F5] dark:bg-[#131B2B] hover:bg-white dark:hover:bg-[#192338] border border-slate-200 dark:border-slate-800 hover:border-[#0F172A] dark:hover:border-[#E9A923] rounded-sm p-6 transition-all duration-200 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                    <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                      {String(index + 1).padStart(2, '0')} · {item.systemType}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isOngoing
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#15803D] dark:text-emerald-400'
                      }`}
                    >
                      {isOngoing ? (
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{isOngoing ? 'Ongoing' : 'Commissioned'}</span>
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <h3 className="text-lg font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight group-hover:text-[#1E3A5F] dark:group-hover:text-[#E9A923] transition-colors">
                      {item.clientName}
                    </h3>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div>
                      <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Plant Capacity
                      </span>
                      <span className="mt-0.5 block text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-white">
                        {item.capacity}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Location
                      </span>
                      <span className="mt-1 inline-flex items-center justify-end gap-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400 shrink-0" />
                        <span>{item.location}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:text-[#0F172A] dark:group-hover:text-[#E9A923] transition-colors">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>View Technical Details</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F172A] dark:group-hover:text-[#E9A923] transition-colors" />
                </div>
              </button>
            );
          })}
        </div>

        {onDiscussProject && (
          <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-300">
            <p>
              Looking for an experienced industrial solar installation execution team for your upcoming project?
            </p>
            <button
              type="button"
              onClick={() => {
                if (!isPreview) onDiscussProject();
              }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#E9A923] hover:text-[#15803D] transition-colors cursor-pointer shrink-0"
            >
              <span>Discuss Installation Scope</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
