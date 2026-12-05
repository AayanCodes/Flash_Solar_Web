import React from 'react';
import { ArrowRight, HardHat, ShieldCheck, Zap, Award } from 'lucide-react';
import { CompanyInformation, WebsiteHeroContent } from '../../types';

interface HeroSectionProps {
  companyInfo: CompanyInformation;
  heroContent?: WebsiteHeroContent;
  onExploreProjects: () => void;
  onJoinTeam: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  companyInfo,
  heroContent,
  onExploreProjects,
  onJoinTeam
}) => {
  const bgImg = heroContent?.hero_image
    ? heroContent.hero_image.replace('/src/assets/', '/assets/')
    : "/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg";

  return (
    <section className="relative overflow-hidden bg-neutral-950 pt-28 pb-16 lg:pt-36 lg:pb-24 border-b border-neutral-800 dark:border-slate-800 text-white min-h-[640px] flex items-center">
      {/* Full-bleed Background Image with Lighter, High-Visibility Overlay */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={bgImg}
          alt="Industrial rooftop solar EPC installation by Flash Solar Technology Projects"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-105 brightness-110 opacity-90 sm:opacity-95"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/80 via-neutral-950/50 to-neutral-900/20" />
        <div className="absolute inset-0 bg-black/10" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        
        {/* Full-width Hero Layout */}
        <div className="max-w-3xl space-y-6">
          

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-outfit text-white tracking-tight leading-[1.08] text-balance drop-shadow-md">
            {heroContent?.headline || 'Powering Industries.'} <br />
            <span className="text-[#E9A923]">{heroContent?.headline_highlight || 'Building a Sustainable Future.'}</span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-neutral-200 max-w-2xl leading-relaxed drop-shadow-sm font-normal">
            {heroContent?.subtitle || 'Delivering reliable industrial solar EPC solutions through engineering, innovation and execution.'}
          </p>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap gap-4 items-center">
            <button
              onClick={onExploreProjects}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-md transition-all group cursor-pointer"
            >
              <span>{heroContent?.explore_btn_text || 'Explore Our Projects'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={onJoinTeam}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-lg transition-all cursor-pointer"
            >
              <HardHat className="w-4 h-4 text-[#E9A923]" />
              <span>{heroContent?.join_btn_text || 'Join Our Team'}</span>
            </button>
          </div>

          {/* Adjacency Trust Indicators */}
          <div className="pt-6 border-t border-white/15 grid grid-cols-3 gap-4 text-xs">
            <div>
              <div className="font-outfit font-bold text-xl sm:text-2xl text-white tabular-nums drop-shadow-xs">
                {companyInfo.total_installed_capacity}
              </div>
              <div className="text-neutral-300 font-medium">Delivered Capacity</div>
            </div>
            <div>
              <div className="font-outfit font-bold text-xl sm:text-2xl text-[#E9A923] tabular-nums drop-shadow-xs">
                6 MW
              </div>
              <div className="text-neutral-300 font-medium">Flagship Installation</div>
            </div>
            <div>
              <div className="font-outfit font-bold text-xl sm:text-2xl text-emerald-400 tabular-nums drop-shadow-xs">
                100%
              </div>
              <div className="text-neutral-300 font-medium">Safety Compliance</div>
            </div>
          </div>

        </div>

        {/* 4-Column Feature Strip */}
        <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-neutral-900/80 backdrop-blur-md text-[#E9A923] shrink-0 border border-white/10">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-white">Zero-Accident Safety</div>
              <div className="text-xs text-neutral-300 mt-0.5">Strict double-lanyard lifeline protocols</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-neutral-900/80 backdrop-blur-md text-[#E9A923] shrink-0 border border-white/10">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-white">Tier-1 Components</div>
              <div className="text-xs text-neutral-300 mt-0.5">Mono PERC & TOPCon high-yield solar modules</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-neutral-900/80 backdrop-blur-md text-[#E9A923] shrink-0 border border-white/10">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-white">Grid Synchronization</div>
              <div className="text-xs text-neutral-300 mt-0.5">Turnkey CEIG & DISCOM approvals</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-neutral-900/80 backdrop-blur-md text-emerald-400 shrink-0 border border-white/10">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-white">Certified Site Crews</div>
              <div className="text-xs text-neutral-300 mt-0.5">Expert electrical and structural engineers</div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
