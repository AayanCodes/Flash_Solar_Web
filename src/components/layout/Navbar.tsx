import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, User, UserPlus, ArrowRight, Search } from 'lucide-react';
import { UserSession } from '../../services/db';

interface NavbarProps {
  currentSession: UserSession | null;
  onNavigate: (view: string) => void;
  onOpenEmployeeAuth: (mode?: 'login' | 'track') => void;
  onOpenEmployeeRegistration: () => void;
  onOpenManagerAuth: () => void;
  onLogout: () => void;
  activeView: string;
  activePublicPage?: string;
  onSelectPublicPage?: (page: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentSession,
  onNavigate,
  onOpenEmployeeAuth,
  onOpenEmployeeRegistration,
  onOpenManagerAuth,
  onLogout,
  activeView,
  activePublicPage = 'home',
  onSelectPublicPage
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activePublicPage]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (view: string) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const handlePageSelect = (pageKey: string) => {
    if (onSelectPublicPage) onSelectPublicPage(pageKey);
    onNavigate('home');
    setMobileMenuOpen(false);
  };

  const publicPages = [
    { key: 'home', label: 'Home' },
    { key: 'about', label: 'About Us' },
    { key: 'services', label: 'Services' },
    { key: 'clients', label: 'Our Clients' },
    { key: 'gallery', label: 'Gallery' },
    { key: 'careers', label: 'Careers' },
    { key: 'contact', label: 'Contact Us' }
  ];

  return (
    <header
      ref={headerRef}
      className="fixed top-0 left-0 right-0 z-50 bg-transparent transition-all duration-200"
    >
      <div className={`max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 transition-all duration-200 ${isScrolled ? 'pt-2.5 sm:pt-3' : 'pt-4'}`}>
        <div
          className={`flex items-center justify-between min-h-[68px] py-1.5 gap-2 sm:gap-4 rounded-2xl px-3 sm:px-6 overflow-hidden transition-all duration-200 backdrop-blur-lg ${
            isScrolled
              ? 'bg-white/75 dark:bg-slate-950/75 border border-slate-900/10 dark:border-white/15 shadow-lg'
              : 'bg-slate-950/30 dark:bg-black/35 border border-white/25 dark:border-white/15 shadow-xl'
          }`}
        >
          
          {/* Brand Wordmark (High-visibility emblem + crisp corporate title) */}
          <button
            onClick={() => handlePageSelect('home')}
            className="flex items-center gap-2.5 sm:gap-3 text-left focus:outline-none group shrink min-w-0 py-0.5 cursor-pointer"
          >
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-white/95 border border-slate-200/80 shadow-sm flex items-center justify-center p-1 shrink-0 group-hover:scale-105 transition-transform overflow-hidden">
              <img src="/logo_emblem.png" alt="Flash Solar Logo Emblem" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <span
                className={`font-outfit font-extrabold text-xs sm:text-sm tracking-wide leading-tight uppercase truncate transition-colors ${
                  isScrolled
                    ? 'text-[#0274B3] dark:text-[#77b7f6]'
                    : 'text-[#77b7f6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]'
                }`}
              >
                SHAMSHER ALI
              </span>
              <span
                className={`font-sans font-extrabold text-[10px] sm:text-xs tracking-tight uppercase leading-tight truncate transition-colors ${
                  isScrolled
                    ? 'text-slate-900 dark:text-white'
                    : 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                }`}
              >
                FLASH SOLAR TECHNOLOGY PROJECT
              </span>
              <span
                className={`font-sans font-bold text-[8.5px] sm:text-[10px] tracking-wide uppercase leading-tight truncate transition-colors ${
                  isScrolled
                    ? 'text-slate-600 dark:text-slate-300'
                    : 'text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                }`}
              >
                (OPC) PRIVATE LIMITED
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-white">
          </nav>

          {/* Action Zone: Theme + Logins */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          </div>

          {/* Desktop & Mobile Menu Toggle Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{ backgroundColor: '#4fe0ba' }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all focus:outline-none cursor-pointer backdrop-blur-md shadow-sm"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X style={{ color: '#0a0b0a' }} className="w-4 h-4" /> : <Menu style={{ color: '#0a0b0a' }} className="w-4 h-4" />}
              <span style={{ color: '#020805' }}>Menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Drawer Menu */}
      {mobileMenuOpen && (
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 mt-2 flex justify-end">
          <div className="w-full max-w-[290px] sm:max-w-[320px] bg-neutral-900/75 dark:bg-black/85 text-white backdrop-blur-2xl border border-white/15 rounded-2xl px-4 sm:px-5 pt-4 pb-5 space-y-4 shadow-2xl animate-in slide-in-from-top-2 duration-200">
            <div className="flex flex-col space-y-1 text-sm font-semibold text-white">
              {publicPages.map((page) => {
                const isActive = activeView === 'home' && activePublicPage === page.key;
                return (
                  <button
                    key={page.key}
                    onClick={() => handlePageSelect(page.key)}
                    className={`text-left px-3.5 py-2.5 rounded-xl transition-colors flex items-center justify-between ${
                      isActive
                        ? 'bg-neutral-800 text-[#E9A923] font-bold shadow-sm'
                        : 'hover:bg-white/10 text-neutral-200 font-semibold'
                    }`}
                  >
                    <span className={page.key === 'services' ? "font-['Courier_New'] font-bold not-italic text-[14px]" : "font-['Courier_New']"}>{page.label}</span>
                    <ArrowRight className={`w-4 h-4 ${isActive ? 'text-[#E9A923]' : 'text-neutral-500'}`} />
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/20 space-y-2.5">
              {currentSession ? (
                <>
                  <button
                    onClick={() => {
                      handleNavClick(currentSession.user.role === 'employee' ? 'employee-portal' : 'manager-erp');
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] border border-white/30 rounded-xl shadow-sm"
                  >
                    Open {currentSession.user.role === 'employee' ? 'Employee Portal' : 'Manager ERP'}
                  </button>
                  <button
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center px-4 py-2.5 text-xs font-medium text-red-200 hover:bg-red-500/20 rounded-xl transition-colors"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      onOpenEmployeeAuth('track');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/30 rounded-xl shadow-2xs backdrop-blur-sm"
                  >
                    <Search className="w-4 h-4 text-[#E9A923]" />
                    <span className="font-['Courier_New'] font-bold text-[14px]">Track Application</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenEmployeeRegistration();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-emerald-200 bg-emerald-900/40 hover:bg-emerald-900/60 border border-emerald-500/40 rounded-xl shadow-2xs backdrop-blur-sm"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-300" />
                    <span className="font-['Courier_New'] font-bold text-[14px]">Employee Register</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenEmployeeAuth('login');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-sm"
                  >
                    <User className="w-4 h-4 text-[#20252B]" />
                    <span className="font-['Courier_New'] font-bold text-[14px]">Employee Login</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
