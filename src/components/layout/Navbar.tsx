import React, { useState } from 'react';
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
    { key: 'projects', label: 'Projects' },
    { key: 'clients', label: 'Our Clients' },
    { key: 'gallery', label: 'Gallery' },
    { key: 'careers', label: 'Careers' },
    { key: 'contact', label: 'Contact Us' }
  ];

  return (
    <header className="absolute top-0 left-0 right-0 z-40 bg-transparent transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 pt-4">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4 bg-white/10 dark:bg-black/40 backdrop-blur-md border border-white/20 dark:border-white/10 rounded-2xl px-2.5 sm:px-6 shadow-xl overflow-hidden">
          
          {/* Brand Wordmark (Clean single-element zone) */}
          <button
            onClick={() => handlePageSelect('home')}
            className="flex items-center gap-2 text-left focus:outline-none group shrink min-w-0 py-1"
          >
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-white/20 dark:bg-white/10 border border-white/30 shadow-xs flex items-center justify-center p-1 shrink-0 group-hover:scale-105 transition-transform overflow-hidden backdrop-blur-sm">
              <img src="/logo_emblem.png" alt="Flash Solar Logo Emblem" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <span style={{ color: '#77b7f6' }} className="font-outfit font-extrabold text-[11px] sm:text-sm tracking-wide drop-shadow-sm leading-none uppercase truncate">
                SHAMSHER ALI
              </span>
              <span className="font-sans font-black text-[8px] sm:text-[10px] tracking-tight text-white/90 uppercase leading-tight mt-0.5 drop-shadow-xs truncate">
                FLASH SOLAR TECHNOLOGY PROJECT
              </span>
              <span className="font-sans font-bold text-[7px] sm:text-[9px] tracking-tight text-white/75 uppercase leading-none truncate">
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
