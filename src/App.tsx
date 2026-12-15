import React, { useState, useEffect, useMemo } from 'react';
import { db, UserSession } from './services/db';
import { isProjectPubliclyVisible } from './services/projectGeo';
import { visitorAnalytics } from './services/analytics';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './components/public/HomePage';
import { FreeQuoteModal } from './components/public/FreeQuoteModal';
import { AboutSection } from './components/public/AboutSection';
import { ExecutiveLeadershipSection } from './components/public/ExecutiveLeadershipSection';
import { ServicesSection } from './components/public/ServicesSection';
import { ProjectsSection } from './components/public/ProjectsSection';
import { ProcessSection } from './components/public/ProcessSection';
import { WhyChooseUsSection } from './components/public/WhyChooseUsSection';
import { CareersSection } from './components/public/CareersSection';
import { ContactSection } from './components/public/ContactSection';
import { EmployeeLoginForm } from './components/auth/EmployeeLoginForm';
import { EmployeeRegistrationModal } from './components/auth/EmployeeRegistrationModal';
import { ManagerLoginForm } from './components/auth/ManagerLoginForm';
import { TermsModal } from './components/auth/TermsModal';
import { EmployeeDashboard } from './components/employee/EmployeeDashboard';
import { ManagerERP } from './components/manager/ManagerERP';

export default function App() {
  const [currentSession, setCurrentSession] = useState<UserSession | null>(db.getSession());
  const [activeView, setActiveView] = useState<'home' | 'employee-portal' | 'manager-erp'>('home');
  const [activePublicPage, setActivePublicPage] = useState<string>('home');
  const [highlightedProjectId, setHighlightedProjectId] = useState<string | null>(null);
  const [managerDeepLink, setManagerDeepLink] = useState<{ module?: string; leadId?: string }>({});

  // Modals
  const [employeeLoginOpen, setEmployeeLoginOpen] = useState(false);
  const [employeeAuthMode, setEmployeeAuthMode] = useState<'login' | 'track'>('login');
  const [initialTrackingCode, setInitialTrackingCode] = useState('');
  const [employeeRegisterOpen, setEmployeeRegisterOpen] = useState(false);
  const [managerLoginOpen, setManagerLoginOpen] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  // Live database state
  const [companyInfo, setCompanyInfo] = useState(db.getCompanyInfo());
  const [executives, setExecutives] = useState(db.getExecutives());
  const [projects, setProjects] = useState(db.getProjects());
  const [indiaMapEntries, setIndiaMapEntries] = useState(db.getIndiaMapEntries());
  const [clientLogos, setClientLogos] = useState(db.getClientLogos());
  const [services, setServices] = useState(db.getServices());
  const [departments, setDepartments] = useState(db.getDepartments());
  const [latestTerms, setLatestTerms] = useState(db.getLatestTerms());
  const [websiteContent, setWebsiteContent] = useState(db.getWebsiteContent());
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Support deep links from lead notification emails & direct ?project=<id> project links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal');
    const moduleParam = params.get('module') || undefined;
    const leadParam = params.get('lead') || undefined;
    const projectParam = params.get('project') || undefined;
    if (portal === 'manager') {
      setManagerDeepLink({ module: moduleParam, leadId: leadParam });
      const existingSession = db.getSession();
      if (existingSession && existingSession.user.role !== 'employee') {
        setActiveView('manager-erp');
      } else {
        setManagerLoginOpen(true);
      }
    } else if (projectParam) {
      setHighlightedProjectId(projectParam);
      setActivePublicPage('gallery');
    }
  }, []);

  // Privacy-conscious anonymous visitor session & public page tracking
  useEffect(() => {
    if (activeView === 'home') {
      visitorAnalytics.trackPageView(activePublicPage);
    }
  }, [activeView, activePublicPage]);

  useEffect(() => {
    const handleFlush = () => visitorAnalytics.flushCurrentPageEngagement();
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        visitorAnalytics.flushCurrentPageEngagement();
      }
    };
    window.addEventListener('beforeunload', handleFlush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (employeeLoginOpen) { setEmployeeLoginOpen(false); return; }
      if (employeeRegisterOpen) { setEmployeeRegisterOpen(false); return; }
      if (managerLoginOpen) { setManagerLoginOpen(false); return; }
      if (termsModalOpen) { setTermsModalOpen(false); return; }
      if (quoteModalOpen) { setQuoteModalOpen(false); return; }
      if (activeView !== 'home') {
        setActiveView('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeView, employeeLoginOpen, employeeRegisterOpen, managerLoginOpen, termsModalOpen, quoteModalOpen]);

  const publicProjects = useMemo(
    () => projects.filter(isProjectPubliclyVisible),
    [projects]
  );

  const clearProjectQueryParam = () => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('project')) {
        url.searchParams.delete('project');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore URL edge cases
    }
  };

  const handleSelectPublicPage = (page: string) => {
    setHighlightedProjectId(null);
    clearProjectQueryParam();
    setActivePublicPage(page === 'projects' ? 'gallery' : page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewProjectFromMap = (projectId: string) => {
    setHighlightedProjectId(projectId);
    setActivePublicPage('gallery');
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('project', projectId);
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch {
      // ignore URL edge cases
    }
  };

  const navigateToView = (view: 'home' | 'employee-portal' | 'manager-erp') => {
    if (view !== activeView) {
      window.history.pushState({ view }, '', window.location.href);
      setActiveView(view);
    }
  };

  useEffect(() => {
    return db.subscribe(() => {
      setCurrentSession(db.getSession());
      setCompanyInfo(db.getCompanyInfo());
      setExecutives(db.getExecutives());
      setProjects(db.getProjects());
      setIndiaMapEntries(db.getIndiaMapEntries());
      setClientLogos(db.getClientLogos());
      setServices(db.getServices());
      setDepartments(db.getDepartments());
      setLatestTerms(db.getLatestTerms());
      setWebsiteContent(db.getWebsiteContent());
    });
  }, []);

  const handleOpenEmployeeAuth = (mode?: 'login' | 'track') => {
    const safeMode: 'login' | 'track' = mode === 'track' ? 'track' : 'login';
    setEmployeeAuthMode(safeMode);
    setEmployeeLoginOpen(true);
  };

  const handleOpenManagerAuth = () => {
    setManagerLoginOpen(true);
  };

  const handleLogout = () => {
    db.logout();
    setCurrentSession(null);
    navigateToView('home');
  };

  const mapsQuotaBanner = mapsQuotaExceeded ? (
    <div className="bg-amber-50 dark:bg-amber-950/90 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  // If user is viewing the Employee Portal
  if (activeView === 'employee-portal' && currentSession?.user.role === 'employee') {
    return (
      <>
        {mapsQuotaBanner}
        <EmployeeDashboard
          session={currentSession}
          onLogout={handleLogout}
          onNavigateHome={() => navigateToView('home')}
        />
      </>
    );
  }

  // If user is viewing the Manager ERP
  if (activeView === 'manager-erp' && currentSession?.user.role && currentSession.user.role !== 'employee') {
    return (
      <>
        {mapsQuotaBanner}
        <ManagerERP
          session={currentSession}
          onLogout={handleLogout}
          onNavigateHome={() => navigateToView('home')}
          initialModule={managerDeepLink.module}
          initialLeadId={managerDeepLink.leadId}
        />
      </>
    );
  }

  // DEFAULT VIEW: Corporate Homepage
  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F17] text-[#20252B] dark:text-slate-100 selection:bg-[#E9A923]/30 flex flex-col font-sans transition-colors duration-200">
      {mapsQuotaBanner}
      
      {/* Top Navbar */}
      <Navbar
        currentSession={currentSession}
        onNavigate={(view) => {
          navigateToView(view as any);
        }}
        onOpenEmployeeAuth={handleOpenEmployeeAuth}
        onOpenEmployeeRegistration={() => setEmployeeRegisterOpen(true)}
        onOpenManagerAuth={handleOpenManagerAuth}
        onLogout={handleLogout}
        activeView={activeView}
        activePublicPage={activePublicPage}
        onSelectPublicPage={handleSelectPublicPage}
      />

      {/* Main Corporate Page Sections */}
      <main className="flex-1">
        {activePublicPage === 'home' && (
          <HomePage
            websiteContent={websiteContent}
            services={services}
            projects={publicProjects}
            indiaMapEntries={indiaMapEntries}
            clientLogos={clientLogos}
            onNavigate={handleSelectPublicPage}
            onOpenQuoteModal={() => setQuoteModalOpen(true)}
            onViewProject={handleViewProjectFromMap}
          />
        )}

        {activePublicPage === 'about' && (
          <div className="space-y-12">
            <div className="bg-[#20252B] dark:bg-[#0B0F17] text-white pt-32 pb-14 border-b border-[#E9A923]/30">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  Corporate Overview
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold font-outfit text-white tracking-tight">
                  About Flash Solar Technology Projects
                </h1>
                <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                  Leading industrial solar EPC engineering, procurement, and execution partner across India.
                </p>
              </div>
            </div>
            <AboutSection companyInfo={companyInfo} />
            <ExecutiveLeadershipSection executives={executives} />
            <WhyChooseUsSection companyInfo={companyInfo} />
          </div>
        )}

        {activePublicPage === 'services' && (
          <div className="space-y-12">
            <div className="bg-[#20252B] dark:bg-[#0B0F17] text-white pt-32 pb-14 border-b border-[#E9A923]/30">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  Core Capabilities
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold font-outfit text-white tracking-tight">
                  Our Industrial Solar Installation Services
                </h1>
                <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                  Structured industrial solar installation execution for EPC contractors, project partners, and manufacturing facilities.
                </p>
              </div>
            </div>
            <ServicesSection
              services={services}
              onContactClick={() => handleSelectPublicPage('contact')}
              onOpenQuoteModal={() => setQuoteModalOpen(true)}
            />
            <ProcessSection onDiscussClick={() => setQuoteModalOpen(true)} />
          </div>
        )}

        {activePublicPage === 'clients' && (
          <div className="space-y-12">
            <div className="bg-[#20252B] dark:bg-[#0B0F17] text-white pt-32 pb-14 border-b border-[#E9A923]/30">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  Trusted Partnerships
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold font-outfit text-white tracking-tight">
                  Our Valued Industrial Clients
                </h1>
                <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                  Trusted by tier-1 automotive giants, tire manufacturers, heavy engineering corporations, and multinational enterprises.
                </p>
              </div>
            </div>
            <WhyChooseUsSection companyInfo={companyInfo} />
            <ProjectsSection projects={publicProjects} />
          </div>
        )}

        {activePublicPage === 'gallery' && (
          <div className="space-y-12">
            <div className="bg-[#20252B] dark:bg-[#0B0F17] text-white pt-32 pb-14 border-b border-[#E9A923]/30">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  Media & Portfolio
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold font-outfit text-white tracking-tight">
                  Project Gallery & Site Photos
                </h1>
                <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                  Visual highlights of our structural engineering, PV modules, inverter stations, and civil execution teams.
                </p>
              </div>
            </div>
            <ProjectsSection
              projects={publicProjects}
              highlightedProjectId={highlightedProjectId}
              onClearHighlight={() => {
                setHighlightedProjectId(null);
                clearProjectQueryParam();
              }}
            />
          </div>
        )}

        {activePublicPage === 'careers' && (
          <div className="space-y-12">
            <div className="bg-[#20252B] dark:bg-[#0B0F17] text-white pt-32 pb-14 border-b border-[#E9A923]/30">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  Join Our Engineering Team
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold font-outfit text-white tracking-tight">
                  Careers & Talent Divisions
                </h1>
                <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                  Build your career with Flash Solar. Explore open positions across electrical engineering, PVsyst modeling, and site execution.
                </p>
              </div>
            </div>
            <CareersSection
              departments={departments}
              onContactClick={() => handleSelectPublicPage('contact')}
              onOpenRegistration={() => setEmployeeRegisterOpen(true)}
            />
          </div>
        )}

        {activePublicPage === 'contact' && (
          <div>
            <div className="bg-[#20252B] dark:bg-[#0B0F17] text-white pt-32 pb-14 border-b border-[#E9A923]/30">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  Direct Contact Desk
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold font-outfit text-white tracking-tight">
                  Get in Touch With Us
                </h1>
                <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                  Reach out to our corporate headquarters in Najibabad, Bijnor or connect directly with Managing Director Shamsher Ali.
                </p>
              </div>
            </div>
            <ContactSection companyInfo={companyInfo} sourcePage="/contact" />
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer
        companyInfo={companyInfo}
        onOpenTerms={() => setTermsModalOpen(true)}
        onOpenEmployeeAuth={() => handleOpenEmployeeAuth('login')}
        onOpenManagerAuth={() => handleOpenManagerAuth()}
        onSelectPublicPage={handleSelectPublicPage}
        onOpenQuoteModal={() => setQuoteModalOpen(true)}
      />

      {/* Employee Registration Modal */}
      <EmployeeRegistrationModal
        isOpen={employeeRegisterOpen}
        onClose={() => setEmployeeRegisterOpen(false)}
        onOpenTerms={() => setTermsModalOpen(true)}
        onRegistrationSuccess={(applicationNumber) => {
          setEmployeeRegisterOpen(false);
          setEmployeeAuthMode('track');
          setInitialTrackingCode(applicationNumber);
          setEmployeeLoginOpen(true);
        }}
      />

      {/* Employee Login / Track Modal */}
      <EmployeeLoginForm
        isOpen={employeeLoginOpen}
        onClose={() => setEmployeeLoginOpen(false)}
        initialMode={employeeAuthMode}
        initialTrackingCode={initialTrackingCode}
        onLoginSuccess={() => {
          navigateToView('employee-portal');
        }}
        onOpenRegistration={() => {
          setEmployeeLoginOpen(false);
          setEmployeeRegisterOpen(true);
        }}
      />

      {/* Manager Login Modal */}
      <ManagerLoginForm
        isOpen={managerLoginOpen}
        onClose={() => setManagerLoginOpen(false)}
        onLoginSuccess={() => {
          navigateToView('manager-erp');
        }}
      />

      {/* Statutory Terms & Conditions Modal */}
      <TermsModal
        terms={latestTerms}
        isOpen={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
      />

      {/* Request a Solar Quote Modal */}
      <FreeQuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        sourcePage={activePublicPage === 'home' ? '/' : `/${activePublicPage}`}
      />

    </div>
  );
}
