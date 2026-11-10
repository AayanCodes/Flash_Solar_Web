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
  return (
    <section className="relative overflow-hidden bg-white pt-8 pb-16 lg:pt-14 lg:pb-24 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Two-column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Headlines & Call to Actions */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Editorial Kicker */}
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48]">
              <span className="w-2 h-2 rounded-full bg-[#236B48]" />
              <span>{heroContent?.kicker || 'Turnkey Industrial Solar EPC Partner'}</span>
              <span className="text-neutral-300">|</span>
              <span className="text-neutral-600 font-normal">{heroContent?.kicker_locations || 'Uttar Pradesh · Haryana · Rajasthan · Uttarakhand'}</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-outfit text-[#20252B] tracking-tight leading-[1.08] text-balance">
              {heroContent?.headline || 'Powering Industries.'} <br />
              <span className="text-[#E9A923]">{heroContent?.headline_highlight || 'Building a Sustainable Future.'}</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-neutral-600 max-w-2xl leading-relaxed">
              {heroContent?.subtitle || 'Delivering reliable industrial solar EPC solutions through engineering, innovation and execution.'}
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap gap-4 items-center">
              <button
                onClick={onExploreProjects}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all group"
              >
                <span>{heroContent?.explore_btn_text || 'Explore Our Projects'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onJoinTeam}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#20252B] bg-white hover:bg-[#FFF9EB] border border-neutral-300 hover:border-[#E9A923] rounded-lg transition-all"
              >
                <HardHat className="w-4 h-4 text-[#E9A923]" />
                <span>{heroContent?.join_btn_text || 'Join Our Team'}</span>
              </button>
            </div>

            {/* Adjacency Trust Indicators */}
            <div className="pt-6 border-t border-neutral-100 grid grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-outfit font-bold text-lg text-[#20252B] tabular-nums">
                  {companyInfo.total_installed_capacity}
                </div>
                <div className="text-neutral-500 font-medium">Delivered Capacity</div>
              </div>
              <div>
                <div className="font-outfit font-bold text-lg text-[#20252B] tabular-nums">
                  6 MW
                </div>
                <div className="text-neutral-500 font-medium">Flagship Installation</div>
              </div>
              <div>
                <div className="font-outfit font-bold text-lg text-[#236B48] tabular-nums">
                  100%
                </div>
                <div className="text-neutral-500 font-medium">Safety Compliance</div>
              </div>
            </div>

          </div>

          {/* Right Column: Hero Visual Asset */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl overflow-hidden border border-neutral-200 shadow-xl bg-neutral-100 group">
              <img
                src={heroContent?.hero_image ? heroContent.hero_image.replace('/src/assets/', '/assets/') : "/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg"}
                alt="Industrial rooftop solar EPC installation by Flash Solar Technology Projects"
                referrerPolicy="no-referrer"
                className="w-full h-[360px] sm:h-[420px] object-cover group-hover:scale-102 transition-transform duration-700"
              />
              {/* Clean Bottom Overlay */}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F6C65B] uppercase tracking-wider mb-1">
                  <Zap className="w-3.5 h-3.5" />
                  <span>High-Capacity Industrial Rooftop</span>
                </div>
                <div className="font-outfit font-semibold text-base sm:text-lg text-white">
                  Turnkey EPC Solutions for Heavy Manufacturing
                </div>
                <div className="text-xs text-neutral-300 mt-0.5">
                  Non-penetrative clamp mounting with Tier-1 components
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* 4-Column Feature Strip */}
        <div className="mt-14 pt-8 border-t border-neutral-200 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[#FFF9EB] text-[#E9A923] shrink-0 border border-[#E9A923]/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-[#20252B]">Zero-Accident Safety</div>
              <div className="text-xs text-neutral-500 mt-0.5">Strict double-lanyard lifeline protocols</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[#FFF9EB] text-[#E9A923] shrink-0 border border-[#E9A923]/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-[#20252B]">Tier-1 Components</div>
              <div className="text-xs text-neutral-500 mt-0.5">Mono PERC & TOPCon high-yield solar modules</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[#FFF9EB] text-[#E9A923] shrink-0 border border-[#E9A923]/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-[#20252B]">Grid Synchronization</div>
              <div className="text-xs text-neutral-500 mt-0.5">Turnkey CEIG & DISCOM approvals</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[#FFF9EB] text-[#236B48] shrink-0 border border-[#236B48]/20">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <div className="font-outfit font-bold text-[#20252B]">Certified Site Crews</div>
              <div className="text-xs text-neutral-500 mt-0.5">Expert electrical and structural engineers</div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
