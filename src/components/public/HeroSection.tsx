import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { HomepageHeroConfig, HeroSlide } from '../../types';

interface HeroSectionProps {
  heroConfig: HomepageHeroConfig;
  onAction: (target: string) => void;
  compact?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  heroConfig,
  onAction,
  compact = false
}) => {
  const activeSlides: HeroSlide[] = React.useMemo(() => {
    const enabled = (heroConfig.slides || [])
      .filter(slide => slide.is_active && slide.image_url)
      .sort((a, b) => a.order_index - b.order_index);

    if (enabled.length > 0) return enabled;

    return [
      {
        id: 'fallback-slide',
        image_url: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
        alt: 'Industrial manufacturing rooftop solar power installation',
        category: 'Industrial Solar EPC',
        is_active: true,
        order_index: 1
      }
    ];
  }, [heroConfig.slides]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Detect prefers-reduced-motion for accessibility
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Clamp current index when slides list changes
  useEffect(() => {
    if (currentIndex >= activeSlides.length) {
      setCurrentIndex(0);
    }
  }, [activeSlides.length, currentIndex]);

  // Preload all active slide images for flicker-free crossfades
  useEffect(() => {
    activeSlides.forEach(slide => {
      const img = new Image();
      img.src = slide.image_url;
    });
  }, [activeSlides]);

  const intervalMs = Math.max(3, Math.min(15, Number(heroConfig.interval_seconds) || 5)) * 1000;

  useEffect(() => {
    if (activeSlides.length <= 1 || isHovering || prefersReducedMotion) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % activeSlides.length);
    }, intervalMs);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [activeSlides.length, intervalMs, isHovering, prefersReducedMotion]);

  const overlayOpacity = Math.max(25, Math.min(85, Number(heroConfig.overlay_opacity ?? 58))) / 100;

  return (
    <section
      aria-label="Flash Solar Industrial EPC Showcase"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onFocus={() => setIsHovering(true)}
      onBlur={() => setIsHovering(false)}
      className={`relative w-full overflow-hidden bg-[#0F172A] ${
        compact
          ? 'min-h-[420px] flex items-end'
          : 'min-h-[640px] sm:min-h-[700px] lg:min-h-[780px] flex flex-col justify-between pt-28 sm:pt-32'
      }`}
    >
      {/* Background Automatic Crossfade Image Layers */}
      <div className="absolute inset-0 z-0 select-none">
        {activeSlides.map((slide, idx) => {
          const isCurrent = idx === currentIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-opacity ease-in-out ${
                prefersReducedMotion ? 'duration-0' : 'duration-1000'
              } ${isCurrent ? 'opacity-100 z-[1]' : 'opacity-0 z-0'}`}
            >
              <img
                src={slide.image_url}
                alt={slide.alt}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>
          );
        })}

        {/* Controlled Corporate Navy Directional Scrim for Text Contrast */}
        <div
          className="absolute inset-0 z-[2] pointer-events-none"
          style={{
            background: `linear-gradient(90deg, rgba(15, 23, 42, ${Math.min(0.92, overlayOpacity + 0.24)}) 0%, rgba(15, 23, 42, ${Math.min(0.84, overlayOpacity + 0.08)}) 52%, rgba(15, 23, 42, ${Math.max(0.22, overlayOpacity - 0.18)}) 100%)`
          }}
        />
        <div
          className="absolute inset-0 z-[2] pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(15, 23, 42, 0.52) 0%, rgba(15, 23, 42, 0.05) 30%, rgba(15, 23, 42, 0.72) 100%)`
          }}
        />
      </div>

      {/* Fixed Editorial Hero Foreground Content */}
      <div
        className={`relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-10' : 'my-auto py-14 sm:py-20 lg:py-24'
        }`}
      >
        <div className="max-w-3xl">
          {/* Fixed H1 Headline */}
          {compact ? (
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-[1.15]">
              {heroConfig.heading}
            </h2>
          ) : (
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white tracking-tight leading-[1.1]">
              {heroConfig.heading}
            </h1>
          )}

          {/* Fixed Supporting Statement */}
          <p
            className={`mt-5 text-slate-200 font-normal leading-relaxed max-w-2xl ${
              compact ? 'text-sm' : 'text-base sm:text-lg lg:text-xl'
            }`}
          >
            {heroConfig.description}
          </p>

          {/* Fixed Rectangular Corporate CTAs */}
          <div className="mt-8 sm:mt-10 flex flex-wrap items-center gap-3.5">
            {heroConfig.primary_btn_text && (
              <button
                type="button"
                onClick={() => onAction(heroConfig.primary_btn_target === 'projects' ? 'services' : (heroConfig.primary_btn_target || 'services'))}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#E9A923] hover:bg-[#d89a1a] text-[#0F172A] text-sm font-semibold rounded-sm transition-colors cursor-pointer"
              >
                <span>{heroConfig.primary_btn_text}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {heroConfig.secondary_btn_text && (
              <button
                type="button"
                onClick={() => onAction(heroConfig.secondary_btn_target || 'quote_modal')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-transparent hover:bg-white/10 text-white border border-white/60 hover:border-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
              >
                <span>{heroConfig.secondary_btn_text}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
