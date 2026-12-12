import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, ArrowRight, CheckCircle2, Clock, Compass, X } from 'lucide-react';
import { CompanyProject } from '../../types';
import { ProjectDetailModal } from './ProjectDetailModal';
import { isProjectPubliclyVisible } from '../../services/projectGeo';

interface ProjectsSectionProps {
  projects: CompanyProject[];
  highlightedProjectId?: string | null;
  onClearHighlight?: () => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  projects,
  highlightedProjectId = null,
  onClearHighlight
}) => {
  const [activeFilter, setActiveFilter] = useState<'All' | 'Industrial Rooftop' | 'Ground-Mounted'>('All');
  const [selectedProject, setSelectedProject] = useState<CompanyProject | null>(null);

  // Defensively ensure only published/visible projects render publicly
  const visibleProjects = useMemo(
    () => projects.filter(isProjectPubliclyVisible),
    [projects]
  );

  // When navigated from the Homepage India Map, ensure the target project is visible and smoothly scroll directly to its card
  useEffect(() => {
    if (!highlightedProjectId) return;
    const targetProject = visibleProjects.find(p => p.id === highlightedProjectId);
    if (!targetProject) return;

    if (activeFilter !== 'All' && targetProject.type !== activeFilter) {
      setActiveFilter('All');
    }

    const timer = window.setTimeout(() => {
      const cardEl = document.getElementById(`project-card-${highlightedProjectId}`);
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [highlightedProjectId, visibleProjects, activeFilter]);

  const filteredProjects = activeFilter === 'All'
    ? visibleProjects
    : visibleProjects.filter(p => p.type === activeFilter);

  return (
    <section id="projects" className="py-20 bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] dark:text-[#38BDF8] mb-2">
              <span>Track Record</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
              <span className="text-[#15803D] dark:text-emerald-400">Industrial Execution</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 dark:text-slate-50 tracking-tight">
              Flagship Industrial Solar Installations
            </h2>
            <p className="mt-3 text-base text-neutral-600 dark:text-slate-300">
              Trusted by leading tire manufacturers, automotive giants, heavy engineering PSUs, and multinational corporations.
            </p>
          </div>

          {/* Filter Tabs (Functional segmented buttons) */}
          <div className="inline-flex items-center p-1 bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-lg shrink-0">
            {(['All', 'Industrial Rooftop', 'Ground-Mounted'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === tab
                    ? 'bg-[#E9A923] text-[#20252B] shadow-sm'
                    : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab === 'All' ? 'All Projects' : tab}
              </button>
            ))}
          </div>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProjects.map((project) => {
            const isHighlighted = highlightedProjectId === project.id;
            const formattedLocation =
              [project.city, project.state].filter(Boolean).join(', ') || project.location;

            return (
              <div
                key={project.id}
                id={`project-card-${project.id}`}
                onClick={() => setSelectedProject(project)}
                className={`bg-white dark:bg-[#131B2B] rounded-xl border overflow-hidden transition-all duration-300 cursor-pointer group flex flex-col justify-between scroll-mt-32 ${
                  isHighlighted
                    ? 'border-[#15803D] ring-2 ring-[#15803D] ring-offset-4 ring-offset-white dark:ring-offset-[#0B0F17] shadow-[0_18px_40px_-14px_rgba(21,128,61,0.28)]'
                    : 'border-neutral-200 dark:border-slate-800 hover:border-[#E9A923] dark:hover:border-[#E9A923] hover:shadow-lg'
                }`}
              >
                <div>
                  {/* Highlight Banner when navigated from Homepage India Map */}
                  {isHighlighted && (
                    <div className="px-4 py-2 bg-[#0F172A] text-white flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-[#86EFAC]">
                        <Compass className="w-3.5 h-3.5" />
                        Selected from India Map
                      </span>
                      {onClearHighlight && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClearHighlight();
                          }}
                          aria-label="Clear highlight"
                          className="text-slate-300 hover:text-white p-0.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Project Image */}
                  <div className="relative h-56 w-full overflow-hidden bg-neutral-100 dark:bg-slate-900">
                    <img
                      src={project.image_url}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    
                    {/* Subtle status badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md backdrop-blur-md ${
                        project.status === 'Commissioned'
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                      }`}>
                        {project.status === 'Commissioned' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Clock className="w-3 h-3 text-amber-400" />
                        )}
                        <span>{project.status}</span>
                      </span>
                    </div>

                    {/* Capacity Ribbon */}
                    <div className="absolute bottom-3 left-3">
                      <span className="px-3 py-1 bg-white/95 dark:bg-[#0B0F17]/90 backdrop-blur-md rounded-md text-xs font-bold font-outfit text-[#20252B] dark:text-[#F6C65B] border border-transparent dark:border-[#E9A923]/30 shadow-sm">
                        {project.capacity}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    {/* Metadata line without pills */}
                    <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-slate-400 mb-2">
                      <span>{project.type}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.completion_year}</span>
                    </div>

                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50 group-hover:text-[#E9A923] transition-colors line-clamp-1">
                      {project.title}
                    </h3>

                    <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-slate-300 mt-2">
                      <MapPin className="w-3.5 h-3.5 text-[#15803D] dark:text-[#E9A923] shrink-0" />
                      <span className="truncate">{formattedLocation}</span>
                    </div>

                    <p className="mt-3 text-xs sm:text-sm text-neutral-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-6 pb-6 pt-2 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400">
                  <span className="truncate max-w-[170px]">Client: {project.client}</span>
                  <span className="font-semibold text-[#20252B] dark:text-slate-100 group-hover:text-[#E9A923] inline-flex items-center gap-1 transition-colors shrink-0">
                    Specs <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Technical Detail Modal */}
      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
};
