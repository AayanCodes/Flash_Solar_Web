import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  ShieldCheck,
  Zap,
  Clock,
  Wrench,
  BarChart3,
  Factory,
  CheckCircle2,
  HardHat,
  Compass,
  Building2
} from 'lucide-react';
import {
  WebsiteContent,
  CompanyService,
  CompanyProject,
  HomepageStrengthIcon,
  HomepageSectionKey
} from '../../types';
import { HeroSection } from './HeroSection';
import { ProjectDetailModal } from './ProjectDetailModal';

interface HomePageProps {
  websiteContent: WebsiteContent;
  services: CompanyService[];
  projects: CompanyProject[];
  onNavigate: (page: string) => void;
  onOpenQuoteModal: () => void;
  isPreview?: boolean;
}

const STRENGTH_ICON_MAP: Record<HomepageStrengthIcon, React.ComponentType<{ className?: string }>> = {
  ShieldCheck,
  Zap,
  Clock,
  Wrench,
  BarChart3,
  Factory,
  CheckCircle2,
  HardHat,
  Compass,
  Building2
};

const DEFAULT_SERVICE_IMAGES = [
  '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
  '/assets/images/project_solar_ground_plant_1794194811465.jpg',
  '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
  '/assets/images/hero_solar_substation_grid_1796735824919.jpg'
];

export const HomePage: React.FC<HomePageProps> = ({
  websiteContent,
  services,
  projects,
  onNavigate,
  onOpenQuoteModal,
  isPreview = false
}) => {
  const [selectedProject, setSelectedProject] = useState<CompanyProject | null>(null);
  const homepage = websiteContent.homepage;

  if (!homepage) return null;

  const handleAction = (target: string) => {
    if (isPreview) return;
    if (!target) return;
    if (target === 'quote_modal') {
      onOpenQuoteModal();
      return;
    }
    if (target.startsWith('http://') || target.startsWith('https://')) {
      window.location.href = target;
      return;
    }
    const cleanTarget = target.replace(/^\/+/, '');
    const validPages = ['home', 'about', 'services', 'projects', 'clients', 'gallery', 'careers', 'contact'];
    if (validPages.includes(cleanTarget)) {
      onNavigate(cleanTarget);
    } else {
      onNavigate('contact');
    }
  };

  // Resolve selected featured services in exact admin-configured order
  const featuredServices = homepage.services.selected_service_ids
    .map(id => services.find(s => s.id === id))
    .filter((s): s is CompanyService => Boolean(s));

  const displayServices = featuredServices.length > 0 ? featuredServices : services.slice(0, 4);

  // Resolve selected featured projects in exact admin-configured order, bounded by max_count
  const maxProjects = Math.max(1, Math.min(6, Number(homepage.projects.max_count) || 3));
  const selectedProjects = homepage.projects.selected_project_ids
    .map(id => projects.find(p => p.id === id))
    .filter((p): p is CompanyProject => Boolean(p))
    .slice(0, maxProjects);

  const displayProjects =
    selectedProjects.length > 0 ? selectedProjects : projects.slice(0, maxProjects);

  const activeClients = [...homepage.clients.clients]
    .filter(c => c.is_active)
    .sort((a, b) => a.order_index - b.order_index);

  const orderedStrengths = [...homepage.why_choose.items].sort(
    (a, b) => a.order_index - b.order_index
  );

  const orderedSections = [...homepage.section_order].sort(
    (a, b) => a.order_index - b.order_index
  );

  const renderSection = (key: HomepageSectionKey) => {
    switch (key) {
      case 'hero':
        return (
          <HeroSection
            key="hero"
            heroConfig={homepage.hero}
            onAction={handleAction}
          />
        );

      case 'overview':
        if (!homepage.overview.is_enabled) return null;
        return (
          <section
            key="overview"
            className="bg-white border-b border-slate-200 py-20 lg:py-28"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                <div className="lg:col-span-5">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-600">
                      {homepage.overview.kicker || 'Company Overview'}
                    </span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight leading-[1.18]">
                    {homepage.overview.heading}
                  </h2>
                  <p className="mt-5 text-base text-slate-600 leading-relaxed">
                    {homepage.overview.description}
                  </p>
                  <div className="mt-8">
                    <button
                      type="button"
                      onClick={() => handleAction(homepage.overview.button_target || 'about')}
                      className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
                    >
                      <span>{homepage.overview.button_text || 'Read More'}</span>
                      <ArrowRight className="w-4 h-4 text-[#E9A923]" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="overflow-hidden rounded-sm border border-slate-200 bg-slate-100">
                    <img
                      src={homepage.overview.image_url}
                      alt={homepage.overview.image_alt || homepage.overview.heading}
                      loading="lazy"
                      className="w-full aspect-[16/10] object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'services':
        if (!homepage.services.is_enabled || displayServices.length === 0) return null;
        return (
          <section
            key="services"
            className="bg-[#F7F7F5] border-b border-slate-200 py-20 lg:py-28"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-slate-200">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-600">Capabilities</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
                    {homepage.services.heading}
                  </h2>
                  {homepage.services.subtitle && (
                    <p className="mt-3 text-base text-slate-600 leading-relaxed">
                      {homepage.services.subtitle}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleAction(homepage.services.view_all_target || 'services')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0F172A] text-[#0F172A] hover:bg-[#0F172A] hover:text-white text-sm font-semibold rounded-sm transition-colors self-start md:self-auto cursor-pointer"
                >
                  <span>{homepage.services.view_all_text || 'View All Services'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div
                className={`mt-12 grid grid-cols-1 gap-x-8 gap-y-12 ${
                  displayServices.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
                }`}
              >
                {displayServices.map((srv, idx) => {
                  const imgUrl =
                    homepage.services.image_overrides?.[srv.id] ||
                    DEFAULT_SERVICE_IMAGES[idx % DEFAULT_SERVICE_IMAGES.length];
                  const shortDesc =
                    homepage.services.description_overrides?.[srv.id] || srv.description;

                  return (
                    <article
                      key={srv.id}
                      onClick={() => handleAction('services')}
                      className="group cursor-pointer flex flex-col bg-white border border-slate-200 rounded-sm overflow-hidden hover:border-slate-400 transition-colors"
                    >
                      <div className="overflow-hidden bg-slate-100 aspect-[16/9]">
                        <img
                          src={imgUrl}
                          alt={srv.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-xs font-mono font-semibold text-slate-500">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="w-5 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                          </div>
                          <h3 className="text-xl font-bold text-[#0F172A] tracking-tight group-hover:text-[#1E3A5F] transition-colors">
                            {srv.title}
                          </h3>
                          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed line-clamp-3">
                            {shortDesc}
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#b87e0e] transition-colors">
                            View Details
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F172A] transition-colors" />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'projects':
        if (!homepage.projects.is_enabled || displayProjects.length === 0) return null;
        return (
          <section
            key="projects"
            className="bg-white border-b border-slate-200 py-20 lg:py-28"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-slate-200">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-600">Portfolio</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
                    {homepage.projects.heading}
                  </h2>
                  {homepage.projects.subtitle && (
                    <p className="mt-3 text-base text-slate-600 leading-relaxed">
                      {homepage.projects.subtitle}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleAction(homepage.projects.view_all_target || 'projects')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0F172A] text-[#0F172A] hover:bg-[#0F172A] hover:text-white text-sm font-semibold rounded-sm transition-colors self-start md:self-auto cursor-pointer"
                >
                  <span>{homepage.projects.view_all_text || 'View All Projects'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Asymmetric Lead + Grid Portfolio Showcase */}
              {displayProjects.length === 3 ? (
                <div className="mt-12 space-y-8">
                  {/* Lead Flagship Project */}
                  <article
                    onClick={() => !isPreview && setSelectedProject(displayProjects[0])}
                    className="group cursor-pointer grid grid-cols-1 lg:grid-cols-12 border border-slate-200 rounded-sm overflow-hidden hover:border-slate-400 transition-colors"
                  >
                    <div className="lg:col-span-7 overflow-hidden bg-slate-100">
                      <img
                        src={displayProjects[0].image_url}
                        alt={displayProjects[0].title}
                        loading="lazy"
                        className="w-full h-full min-h-[280px] lg:min-h-[380px] object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                    </div>
                    <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between bg-white">
                      <div>
                        <div className="flex items-center justify-between gap-3 text-xs font-medium text-slate-500 pb-4 border-b border-slate-100">
                          <span>{displayProjects[0].type}</span>
                          <span className="font-mono font-semibold text-[#0F172A]">
                            {displayProjects[0].capacity}
                          </span>
                        </div>
                        <h3 className="mt-5 text-2xl font-bold text-[#0F172A] tracking-tight group-hover:text-[#1E3A5F] transition-colors">
                          {displayProjects[0].title}
                        </h3>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          <span>{displayProjects[0].location}</span>
                        </p>
                        <p className="mt-4 text-sm text-slate-600 leading-relaxed line-clamp-3">
                          {displayProjects[0].description}
                        </p>
                      </div>

                      <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          View Project Specifications
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F172A] transition-colors" />
                      </div>
                    </div>
                  </article>

                  {/* Secondary 2 Projects */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {displayProjects.slice(1).map(proj => (
                      <article
                        key={proj.id}
                        onClick={() => !isPreview && setSelectedProject(proj)}
                        className="group cursor-pointer border border-slate-200 rounded-sm overflow-hidden bg-white hover:border-slate-400 transition-colors flex flex-col"
                      >
                        <div className="overflow-hidden bg-slate-100 aspect-[16/10]">
                          <img
                            src={proj.image_url}
                            alt={proj.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                          />
                        </div>
                        <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pb-3 border-b border-slate-100">
                              <span>{proj.type}</span>
                              <span className="font-mono font-semibold text-[#0F172A]">
                                {proj.capacity}
                              </span>
                            </div>
                            <h3 className="mt-4 text-xl font-bold text-[#0F172A] tracking-tight group-hover:text-[#1E3A5F] transition-colors">
                              {proj.title}
                            </h3>
                            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                              <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                              <span>{proj.location}</span>
                            </p>
                          </div>

                          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#0F172A]">
                              Project Details
                            </span>
                            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F172A] transition-colors" />
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {displayProjects.map(proj => (
                    <article
                      key={proj.id}
                      onClick={() => !isPreview && setSelectedProject(proj)}
                      className="group cursor-pointer border border-slate-200 rounded-sm overflow-hidden bg-white hover:border-slate-400 transition-colors flex flex-col"
                    >
                      <div className="overflow-hidden bg-slate-100 aspect-[16/10]">
                        <img
                          src={proj.image_url}
                          alt={proj.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pb-3 border-b border-slate-100">
                            <span>{proj.type}</span>
                            <span className="font-mono font-semibold text-[#0F172A]">
                              {proj.capacity}
                            </span>
                          </div>
                          <h3 className="mt-4 text-lg font-bold text-[#0F172A] tracking-tight">
                            {proj.title}
                          </h3>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            <span>{proj.location}</span>
                          </p>
                        </div>

                        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0F172A]">
                            Project Details
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F172A] transition-colors" />
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'why_choose':
        if (!homepage.why_choose.is_enabled || orderedStrengths.length === 0) return null;
        return (
          <section
            key="why_choose"
            className="bg-[#F7F7F5] border-b border-slate-200 py-20 lg:py-28"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-12">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-600">Execution Standards</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
                  {homepage.why_choose.heading}
                </h2>
                {homepage.why_choose.subtitle && (
                  <p className="mt-3 text-base text-slate-600 leading-relaxed">
                    {homepage.why_choose.subtitle}
                  </p>
                )}
              </div>

              <div
                className={`grid grid-cols-1 md:grid-cols-2 ${
                  orderedStrengths.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
                } border-t border-l border-slate-200 bg-white`}
              >
                {orderedStrengths.map((item, idx) => {
                  const IconComp = STRENGTH_ICON_MAP[item.icon] || ShieldCheck;
                  return (
                    <div
                      key={item.id}
                      className="p-7 sm:p-8 border-r border-b border-slate-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-6">
                          <IconComp className="w-5 h-5 text-[#0F172A]" />
                          <span className="text-xs font-mono text-slate-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-[#0F172A] tracking-tight">
                          {item.title}
                        </h3>
                        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <div className="mt-6 w-8 h-[2px] bg-[#E9A923]/80" aria-hidden="true" />
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'clients':
        if (!homepage.clients.is_enabled || activeClients.length === 0) return null;
        return (
          <section
            key="clients"
            className="bg-white border-b border-slate-200 py-20 lg:py-24"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-600">Industrial Partners</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
                    {homepage.clients.heading}
                  </h2>
                  {homepage.clients.subtitle && (
                    <p className="mt-3 text-base text-slate-600 leading-relaxed">
                      {homepage.clients.subtitle}
                    </p>
                  )}
                </div>

                {homepage.clients.show_view_all && (
                  <button
                    type="button"
                    onClick={() => handleAction('clients')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#b87e0e] transition-colors cursor-pointer self-start md:self-auto"
                  >
                    <span>{homepage.clients.view_all_text || 'View All Clients'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-slate-200">
                {activeClients.map(client => (
                  <div
                    key={client.id}
                    className="border-r border-b border-slate-200 p-6 sm:p-7 bg-white hover:bg-[#F7F7F5] transition-colors flex flex-col justify-center min-h-[124px]"
                  >
                    {client.logo_url ? (
                      <div className="mb-3 h-10 flex items-center">
                        <img
                          src={client.logo_url}
                          alt={client.name}
                          loading="lazy"
                          className="max-h-10 max-w-[160px] object-contain"
                        />
                      </div>
                    ) : null}
                    <h3 className="text-base font-bold text-[#0F172A] leading-snug">
                      {client.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {client.sector}
                      {client.location ? ` · ${client.location}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'final_cta':
        return null;

      default:
        return null;
    }
  };

  return (
    <div className="bg-white text-[#0F172A]">
      {orderedSections
        .filter(sec => sec.is_enabled)
        .map(sec => renderSection(sec.key))}

      {!isPreview && selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
};
