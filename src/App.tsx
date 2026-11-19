import React, { useState, useEffect } from 'react';
import { db, UserSession } from './services/db';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/public/HeroSection';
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

  // Modals
  const [employeeLoginOpen, setEmployeeLoginOpen] = useState(false);
  const [employeeAuthMode, setEmployeeAuthMode] = useState<'login' | 'track'>('login');
  const [initialTrackingCode, setInitialTrackingCode] = useState('');
  const [employeeRegisterOpen, setEmployeeRegisterOpen] = useState(false);
  const [managerLoginOpen, setManagerLoginOpen] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);

  // Live database state
  const [companyInfo, setCompanyInfo] = useState(db.getCompanyInfo());
  const [executives, setExecutives] = useState(db.getExecutives());
  const [projects, setProjects] = useState(db.getProjects());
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

  useEffect(() => {
    return db.subscribe(() => {
      setCurrentSession(db.getSession());
      setCompanyInfo(db.getCompanyInfo());
      setExecutives(db.getExecutives());
      setProjects(db.getProjects());
      setServices(db.getServices());
      setDepartments(db.getDepartments());
      setLatestTerms(db.getLatestTerms());
      setWebsiteContent(db.getWebsiteContent());
    });
  }, []);

  const handleOpenEmployeeAuth = (mode: 'login' | 'track' = 'login') => {
    setEmployeeAuthMode(mode);
    setEmployeeLoginOpen(true);
  };

  const handleOpenManagerAuth = () => {
    setManagerLoginOpen(true);
  };

  const handleLogout = () => {
    db.logout();
    setCurrentSession(null);
    setActiveView('home');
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
          onNavigateHome={() => setActiveView('home')}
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
          onNavigateHome={() => setActiveView('home')}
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
          if (view === 'home') setActiveView('home');
          else if (view === 'employee-portal') setActiveView('employee-portal');
          else if (view === 'manager-erp') setActiveView('manager-erp');
        }}
        onOpenEmployeeAuth={handleOpenEmployeeAuth}
        onOpenEmployeeRegistration={() => setEmployeeRegisterOpen(true)}
        onOpenManagerAuth={handleOpenManagerAuth}
        onLogout={handleLogout}
        activeView={activeView}
      />

      {/* Main Corporate Homepage Sections */}
      <main className="flex-1">
        {/* Hero Section */}
        <HeroSection
          companyInfo={companyInfo}
          heroContent={websiteContent?.hero}
          onExploreProjects={() => {
            const el = document.getElementById('projects');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onJoinTeam={() => {
            setEmployeeRegisterOpen(true);
          }}
        />

        {/* About Section */}
        <AboutSection companyInfo={companyInfo} />

        {/* Key Executive Leadership Section (Matching Reference Design) */}
        <ExecutiveLeadershipSection
          executives={executives}
        />

        {/* 6 Services Section */}
        <ServicesSection
          services={services}
          onContactClick={() => {
            const el = document.getElementById('contact');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* 7 Flagship Projects Section */}
        <ProjectsSection projects={projects} />

        {/* Why Choose Us Section */}
        <WhyChooseUsSection companyInfo={companyInfo} />

        {/* Our Work Process Section */}
        <ProcessSection />

        {/* Technical Divisions & Engineering Workforce Section */}
        <CareersSection
          departments={departments}
          onContactClick={() => {
            const el = document.getElementById('contact');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onOpenRegistration={() => setEmployeeRegisterOpen(true)}
        />

        {/* Contact & Technical Proposal Section (Matching Blueprint Card Design) */}
        <ContactSection companyInfo={companyInfo} />
      </main>

      {/* Footer */}
      <Footer
        companyInfo={companyInfo}
        onOpenTerms={() => setTermsModalOpen(true)}
        onOpenEmployeeAuth={handleOpenEmployeeAuth}
        onOpenManagerAuth={handleOpenManagerAuth}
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
          setActiveView('employee-portal');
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
          setActiveView('manager-erp');
        }}
      />

      {/* Statutory Terms & Conditions Modal */}
      <TermsModal
        terms={latestTerms}
        isOpen={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
      />

    </div>
  );
}
