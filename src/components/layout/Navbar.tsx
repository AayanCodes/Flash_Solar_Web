import React, { useState } from 'react';
import { Sun, Menu, X, Shield, User, UserPlus, ArrowRight, HardHat, Search } from 'lucide-react';
import { UserSession } from '../../services/db';

interface NavbarProps {
  currentSession: UserSession | null;
  onNavigate: (view: string) => void;
  onOpenEmployeeAuth: (mode?: 'login' | 'track') => void;
  onOpenEmployeeRegistration: () => void;
  onOpenManagerAuth: () => void;
  onLogout: () => void;
  activeView: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentSession,
  onNavigate,
  onOpenEmployeeAuth,
  onOpenEmployeeRegistration,
  onOpenManagerAuth,
  onLogout,
  activeView
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: string) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-6">
          
          {/* Brand Wordmark (Clean single-element zone) */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 text-left focus:outline-none group shrink-0 py-1"
          >
            <div className="h-11 w-11 rounded-xl bg-white border border-neutral-200/80 shadow-2xs flex items-center justify-center p-1 shrink-0 group-hover:scale-105 transition-transform overflow-hidden">
              <img src="/logo_emblem.png" alt="Flash Solar Logo Emblem" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col justify-center">
              <span className="font-outfit font-extrabold text-sm sm:text-[15px] tracking-wide text-[#0274B3] leading-none uppercase">
                SHAMSHER ALI
              </span>
              <span className="font-sans font-black text-[10px] sm:text-[11px] tracking-tight text-[#1A1D20] uppercase leading-tight mt-0.5">
                FLASH SOLAR TECHNOLOGY PROJECT
              </span>
              <span className="font-sans font-bold text-[9px] sm:text-[10px] tracking-tight text-[#1A1D20] uppercase leading-none opacity-85">
                (OPC) PRIVATE LIMITED
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#20252B]">
            <button
              onClick={() => handleNavClick('home')}
              className={`hover:text-[#E9A923] transition-colors whitespace-nowrap ${
                activeView === 'home' ? 'text-[#E9A923] font-semibold' : 'text-neutral-700'
              }`}
            >
              Home
            </button>
            <a
              href="#about"
              onClick={() => handleNavClick('home')}
              className="text-neutral-700 hover:text-[#E9A923] transition-colors whitespace-nowrap"
            >
              About Us
            </a>
            <a
              href="#leadership"
              onClick={() => handleNavClick('home')}
              className="text-neutral-700 hover:text-[#E9A923] font-semibold transition-colors whitespace-nowrap"
            >
              Leadership
            </a>
            <a
              href="#services"
              onClick={() => handleNavClick('home')}
              className="text-neutral-700 hover:text-[#E9A923] transition-colors whitespace-nowrap"
            >
              Our Services
            </a>
            <a
              href="#projects"
              onClick={() => handleNavClick('home')}
              className="text-neutral-700 hover:text-[#E9A923] transition-colors whitespace-nowrap"
            >
              Projects
            </a>
            <a
              href="#careers"
              onClick={() => handleNavClick('home')}
              className="text-neutral-700 hover:text-[#E9A923] transition-colors whitespace-nowrap"
            >
              Careers
            </a>
            <a
              href="#contact"
              onClick={() => handleNavClick('home')}
              className="text-neutral-700 hover:text-[#E9A923] transition-colors whitespace-nowrap"
            >
              Contact
            </a>
          </nav>

          {/* Action Zone: Logins */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            {currentSession ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onNavigate(currentSession.user.role === 'employee' ? 'employee-portal' : 'manager-erp')}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#20252B] bg-[#FFF9EB] border border-[#E9A923]/40 rounded-lg hover:border-[#E9A923] transition-all"
                >
                  {currentSession.user.role === 'employee' ? (
                    <User className="w-3.5 h-3.5 text-[#E9A923]" />
                  ) : (
                    <Shield className="w-3.5 h-3.5 text-[#236B48]" />
                  )}
                  <span>{currentSession.user.role === 'employee' ? 'Employee Portal' : 'Company ERP'}</span>
                </button>
                <button
                  onClick={onLogout}
                  className="px-3 py-2 text-xs font-medium text-neutral-600 hover:text-red-600 transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => onOpenEmployeeAuth('track')}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-neutral-800 bg-[#FFF9EB] hover:bg-[#F6C65B]/30 border border-[#E9A923]/60 transition-colors rounded-lg shadow-2xs whitespace-nowrap cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-[#E9A923]" />
                  <span>Track Application</span>
                </button>

                <button
                  onClick={onOpenEmployeeRegistration}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#236B48] bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-300 transition-colors rounded-lg shadow-2xs whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#236B48]" />
                  <span>Employee Register</span>
                </button>

                <button
                  onClick={() => onOpenEmployeeAuth('login')}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] transition-colors rounded-lg shadow-sm whitespace-nowrap cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#20252B]" />
                  <span>Employee Login</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex sm:hidden items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-neutral-700 hover:text-black rounded-lg focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-b border-neutral-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium text-neutral-800">
            <button
              onClick={() => handleNavClick('home')}
              className="text-left px-3 py-2 rounded-md hover:bg-neutral-50"
            >
              Home
            </button>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-neutral-50"
            >
              About Us
            </a>
            <a
              href="#leadership"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md font-semibold text-[#E9A923] hover:bg-neutral-50"
            >
              Leadership
            </a>
            <a
              href="#services"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-neutral-50"
            >
              Our Services
            </a>
            <a
              href="#projects"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-neutral-50"
            >
              Projects
            </a>
            <a
              href="#careers"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-neutral-50"
            >
              Careers
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md hover:bg-neutral-50"
            >
              Contact
            </a>
          </div>

          <div className="pt-4 border-t border-neutral-200 space-y-2">
            {currentSession ? (
              <>
                <button
                  onClick={() => {
                    handleNavClick(currentSession.user.role === 'employee' ? 'employee-portal' : 'manager-erp');
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#20252B] bg-[#FFF9EB] border border-[#E9A923] rounded-lg"
                >
                  Open {currentSession.user.role === 'employee' ? 'Employee Portal' : 'Manager ERP'}
                </button>
                <button
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center px-4 py-2 text-xs font-medium text-red-600"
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
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#20252B] bg-[#FFF9EB] border border-[#E9A923]/60 rounded-lg shadow-2xs"
                >
                  <Search className="w-4 h-4 text-[#E9A923]" />
                  <span>Track Application Code</span>
                </button>
                <button
                  onClick={() => {
                    onOpenEmployeeRegistration();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#236B48] bg-emerald-50 border border-emerald-300 rounded-lg shadow-2xs"
                >
                  <UserPlus className="w-4 h-4 text-[#236B48]" />
                  <span>Employee Register</span>
                </button>
                <button
                  onClick={() => {
                    onOpenEmployeeAuth('login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm"
                >
                  <User className="w-4 h-4 text-[#20252B]" />
                  <span>Employee Login</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
