import React, { useState } from 'react';
import { Sun, Menu, X, Shield, User, UserPlus, ArrowRight, HardHat, Search } from 'lucide-react';
import { UserSession } from '../../services/db';
import { ThemeToggle } from '../ui/ThemeToggle';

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
    <header className="absolute top-0 left-0 right-0 z-40 bg-transparent transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="flex items-center justify-between h-16 gap-4 bg-white/10 dark:bg-black/40 backdrop-blur-md border border-white/20 dark:border-white/10 rounded-2xl px-4 sm:px-6 shadow-xl">
          
          {/* Brand Wordmark (Clean single-element zone) */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2.5 text-left focus:outline-none group shrink-0 py-1"
          >
            <div className="h-10 w-10 rounded-xl bg-white/20 dark:bg-white/10 border border-white/30 shadow-xs flex items-center justify-center p-1 shrink-0 group-hover:scale-105 transition-transform overflow-hidden backdrop-blur-sm">
              <img src="/logo_emblem.png" alt="Flash Solar Logo Emblem" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col justify-center">
              <span className="font-outfit font-extrabold text-[13px] sm:text-sm tracking-wide text-white drop-shadow-sm leading-none uppercase">
                SHAMSHER ALI
              </span>
              <span className="font-sans font-black text-[9px] sm:text-[10px] tracking-tight text-white/90 uppercase leading-tight mt-0.5 drop-shadow-xs">
                FLASH SOLAR TECHNOLOGY PROJECT
              </span>
              <span className="font-sans font-bold text-[8px] sm:text-[9px] tracking-tight text-white/75 uppercase leading-none">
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
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-white/15 dark:bg-black/30 hover:bg-white/25 border border-white/30 rounded-xl transition-all focus:outline-none cursor-pointer backdrop-blur-md shadow-sm"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 text-[#E9A923]" /> : <Menu className="w-4 h-4 text-[#E9A923]" />}
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Drawer Menu (Transparent Glassmorphic Panel) */}
      {mobileMenuOpen && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-2">
          <div className="bg-white/15 dark:bg-black/75 backdrop-blur-2xl border border-white/25 dark:border-white/15 rounded-2xl px-4 sm:px-8 pt-4 pb-6 space-y-4 shadow-2xl animate-in slide-in-from-top-2 duration-200">
            <div className="flex flex-col space-y-1 text-sm font-medium text-white">
              <button
                onClick={() => handleNavClick('home')}
                className="text-left px-3.5 py-2.5 rounded-xl hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>Home</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </button>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>About Us</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </a>
              <a
                href="#leadership"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl font-semibold text-[#E9A923] hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>Leadership</span>
                <ArrowRight className="w-4 h-4 text-[#E9A923]" />
              </a>
              <a
                href="#services"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>Our Services</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </a>
              <a
                href="#projects"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>Projects</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </a>
              <a
                href="#careers"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>Careers</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-white/15 dark:hover:bg-white/10 transition-colors flex items-center justify-between"
              >
                <span>Contact</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </a>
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
                    <span>Track Application</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenEmployeeRegistration();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-emerald-200 bg-emerald-900/40 hover:bg-emerald-900/60 border border-emerald-500/40 rounded-xl shadow-2xs backdrop-blur-sm"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-300" />
                    <span>Employee Register</span>
                  </button>
                  <button
                    onClick={() => {
                      onOpenEmployeeAuth('login');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-sm"
                  >
                    <User className="w-4 h-4 text-[#20252B]" />
                    <span>Employee Login</span>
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
