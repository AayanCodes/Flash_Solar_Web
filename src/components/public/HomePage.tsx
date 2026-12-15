import React from 'react';
import {
  ArrowRight,
  ArrowUpRight
} from 'lucide-react';
import {
  WebsiteContent,
  CompanyService,
  CompanyProject,
  IndiaMapEntry,
  HomepageClientItem,
  HomepageSectionKey
} from '../../types';
import { HeroSection } from './HeroSection';
import { OurPresenceMapSection } from './OurPresenceMapSection';
import { ClientLogoMarqueeSection } from './ClientLogoMarqueeSection';
import { HowWeWorkSection } from './HowWeWorkSection';
import { RealPortfolioHighlightSection } from './RealPortfolioHighlightSection';
import { WhyChooseUsSection } from './WhyChooseUsSection';
import { isMapEntryPublished } from '../../services/projectGeo';

interface HomePageProps {
  websiteContent: WebsiteContent;
  services: CompanyService[];
  projects: CompanyProject[];
  indiaMapEntries?: IndiaMapEntry[];
  clientLogos?: HomepageClientItem[];
  onNavigate: (page: string) => void;
  onOpenQuoteModal: () => void;
  onViewProject?: (projectId: string) => void;
  isPreview?: boolean;
}

const DEFAULT_SERVICE_IMAGES = [
  '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
  '/assets/images/project_solar_ground_plant_1794194811465.jpg',
  '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
  '/assets/images/hero_solar_substation_grid_1796735824919.jpg',
  '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
  '/assets/images/hero_commercial_solar_logistics_1796735824472.jpg'
];

export const HomePage: React.FC<HomePageProps> = ({
  websiteContent,
  services,
  projects,
  indiaMapEntries = [],
  clientLogos,
  onNavigate,
  onOpenQuoteModal,
  onViewProject,
  isPreview = false
}) => {
  const homepage = websiteContent.homepage;
  const publishedMapEntries = indiaMapEntries.filter(isMapEntryPublished);
  const existingProjectIds = new Set(projects.map(p => p.id));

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
    if (cleanTarget === 'projects') {
      onNavigate('services');
      return;
    }
    const validPages = ['home', 'about', 'services', 'clients', 'gallery', 'careers', 'contact'];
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

  const resolvedClients = clientLogos ?? homepage.clients.clients;

  const orderedSections = [...homepage.section_order].sort(
    (a, b) => a.order_index - b.order_index
  );

  const renderHowWeWork = () => (
    <HowWeWorkSection
      key="how_we_work_homepage"
      variant="homepage"
      onDiscussClick={() => handleAction('quote_modal')}
      onExploreServices={() => handleAction('services')}
      isPreview={isPreview}
    />
  );

  const renderPresenceAndPortfolio = (keySuffix: string) => (
    <React.Fragment key={`presence_portfolio_${keySuffix}`}>
      <OurPresenceMapSection
        entries={publishedMapEntries}
        existingProjectIds={existingProjectIds}
        onViewProject={onViewProject}
        isPreview={isPreview}
      />
      <RealPortfolioHighlightSection
        projects={projects}
        onViewProject={onViewProject}
        onExplorePortfolio={() => handleAction('gallery')}
        onDiscussProject={() => handleAction('quote_modal')}
        isPreview={isPreview}
      />
    </React.Fragment>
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
        return renderPresenceAndPortfolio('section');

      case 'why_choose':
        if (!homepage.why_choose.is_enabled) return null;
        return <WhyChooseUsSection key="why_choose" />;

      case 'clients':
        return (
          <ClientLogoMarqueeSection
            key="clients"
            config={homepage.clients}
            clients={resolvedClients}
            onViewAll={() => handleAction('clients')}
            isPreview={isPreview}
          />
        );

      case 'final_cta':
        return null;

      default:
        return null;
    }
  };

  const enabledSections = orderedSections.filter(sec => sec.is_enabled);
  const hasProjectsSectionEnabled = enabledSections.some(sec => sec.key === 'projects');
  const hasServicesSectionEnabled =
    enabledSections.some(sec => sec.key === 'services') &&
    homepage.services.is_enabled &&
    displayServices.length > 0;
  const hasOverviewSectionEnabled =
    enabledSections.some(sec => sec.key === 'overview') && homepage.overview.is_enabled;

  // Position "How We Deliver Solar Projects" right after the services section (or overview if services is hidden)
  const howWeWorkAnchor: HomepageSectionKey | null = hasServicesSectionEnabled
    ? 'services'
    : hasOverviewSectionEnabled
    ? 'overview'
    : null;

  return (
    <div className="bg-white text-[#0F172A]">
      {enabledSections.map(sec => {
        const rendered = renderSection(sec.key);
        const attachHowWeWork = howWeWorkAnchor === sec.key;
        const attachPresence = !hasProjectsSectionEnabled && sec.key === 'services';

        if (attachHowWeWork || attachPresence) {
          return (
            <React.Fragment key={`${sec.key}-bundle`}>
              {rendered}
              {attachHowWeWork && renderHowWeWork()}
              {attachPresence && renderPresenceAndPortfolio('after_services')}
            </React.Fragment>
          );
        }

        return rendered;
      })}

      {!howWeWorkAnchor && renderHowWeWork()}
      {!hasProjectsSectionEnabled && !enabledSections.some(sec => sec.key === 'services') &&
        renderPresenceAndPortfolio('fallback')}
    </div>
  );
};

