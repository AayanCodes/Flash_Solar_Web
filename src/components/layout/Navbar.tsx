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
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md border-b border-neutral-200 dark:border-slate-800 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Wordmark (Clean single-element zone) */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2.5 text-left focus:outline-none group shrink-0 py-1"
          >
            <div className="h-10 w-10 rounded-xl bg-white dark:bg-slate-100 border border-neutral-200/80 dark:border-slate-700 shadow-2xs flex items-center justify-center p-1 shrink-0 group-hover:scale-105 transition-transform overflow-hidden">
              <img src="/logo_emblem.png" alt="Flash Solar Logo Emblem" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col justify-center">
              <span className="font-outfit font-extrabold text-[13px] sm:text-sm tracking-wide text-[#0274B3] dark:text-[#38BDF8] leading-none uppercase">
                SHAMSHER ALI
              </span>
              <span className="font-sans font-black text-[9px] sm:text-[10px] tracking-tight text-[#1A1D20] dark:text-slate-100 uppercase leading-tight mt-0.5">
                FLASH SOLAR TECHNOLOGY PROJECT
              </span>
              <span className="font-sans font-bold text-[8px] sm:text-[9px] tracking-tight text-[#1A1D20] dark:text-slate-400 uppercase leading-none opacity-85">
                (OPC) PRIVATE LIMITED
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#20252B] dark:text-slate-200">
          </nav>

          {/* Action Zone: Theme + Logins */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          </div>

          {/* Desktop & Mobile Menu Toggle Button */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-slate-200 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-colors focus:outline-none cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 text-[#E9A923]" /> : <Menu className="w-4 h-4 text-[#E9A923]" />}
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Drawer Menu (Desktop & Mobile) */}
      {mobileMenuOpen && (
        <div className="border-b border-neutral-200 dark:border-slate-800 bg-white/98 dark:bg-[#0B0F17]/98 backdrop-blur-xl px-4 sm:px-8 pt-4 pb-6 space-y-4 shadow-2xl animate-in slide-in-from-top-2 duration-200 max-w-7xl mx-auto">
          <div className="flex flex-col space-y-1 text-sm font-medium text-neutral-800 dark:text-slate-200">
            <button
              onClick={() => handleNavClick('home')}
              className="text-left px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>Home</span>
              <ArrowRight className="w-4 h-4 text-neutral-400" />
            </button>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>About Us</span>
              <ArrowRight className="w-4 h-4 text-neutral-400" />
            </a>
            <a
              href="#leadership"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-xl font-semibold text-[#E9A923] hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>Leadership</span>
              <ArrowRight className="w-4 h-4 text-[#E9A923]" />
            </a>
            <a
              href="#services"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>Our Services</span>
              <ArrowRight className="w-4 h-4 text-neutral-400" />
            </a>
            <a
              href="#projects"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>Projects</span>
              <ArrowRight className="w-4 h-4 text-neutral-400" />
            </a>
            <a
              href="#careers"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>Careers</span>
              <ArrowRight className="w-4 h-4 text-neutral-400" />
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between"
            >
              <span>Contact</span>
              <ArrowRight className="w-4 h-4 text-neutral-400" />
            </a>
          </div>

          <div className="pt-4 border-t border-neutral-200 dark:border-slate-800 space-y-2.5">
            {currentSession ? (
              <>
                <button
                  onClick={() => {
                    handleNavClick(currentSession.user.role === 'employee' ? 'employee-portal' : 'manager-erp');
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#20252B] dark:text-amber-100 bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923] rounded-xl shadow-sm"
                >
                  Open {currentSession.user.role === 'employee' ? 'Employee Portal' : 'Manager ERP'}
                </button>
                <button
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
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
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-neutral-800 dark:text-amber-200 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/60 dark:border-[#E9A923]/40 rounded-xl shadow-2xs"
                >
                  <Search className="w-4 h-4 text-[#E9A923]" />
                  <span>Track Application</span>
                </button>
                <button
                  onClick={() => {
                    onOpenEmployeeRegistration();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-[#236B48] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700/70 rounded-xl shadow-2xs"
                >
                  <UserPlus className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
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
      )}
    </header>
  );
};
