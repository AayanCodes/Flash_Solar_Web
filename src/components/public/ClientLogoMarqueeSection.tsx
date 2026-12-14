import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { HomepageClientItem, HomepageClientsConfig } from '../../types';

interface ClientLogoMarqueeSectionProps {
  config: HomepageClientsConfig;
  clients: HomepageClientItem[];
  onViewAll?: () => void;
  isPreview?: boolean;
  compact?: boolean;
}

export const ClientLogoMarqueeSection: React.FC<ClientLogoMarqueeSectionProps> = ({
  config,
  clients,
  onViewAll,
  isPreview = false,
  compact = false
}) => {
  // Display ONLY active clients that have an actual uploaded official logo
  const activeLogoClients = useMemo(
    () =>
      [...clients]
        .filter(c => c.is_active === true && Boolean((c.logo_url || '').trim()))
        .sort((a, b) => {
          if (a.order_index !== b.order_index) return a.order_index - b.order_index;
          return (a.name || '').localeCompare(b.name || '');
        }),
    [clients]
  );

  // Repeat the active sequence enough times inside one half-track so wide 1920px–2560px viewports never show empty gaps
  const halfTrackItems = useMemo(() => {
    if (activeLogoClients.length === 0) return [];
    const minItemsPerHalf = 12;
    const repeats = Math.max(1, Math.ceil(minItemsPerHalf / activeLogoClients.length));
    const list: { key: string; client: HomepageClientItem }[] = [];
    for (let r = 0; r < repeats; r++) {
      activeLogoClients.forEach((client, idx) => {
        list.push({ key: `r${r}-${client.id}-${idx}`, client });
      });
    }
    return list;
  }, [activeLogoClients]);

  // Smooth, executive pace proportional to the half-track item count
  const durationSeconds = Math.max(24, Math.round(halfTrackItems.length * 3.0));

  if (!config.is_enabled && !compact) return null;

  const emptyRail = (
    <div className="bg-slate-50/70 border border-dashed border-slate-300 rounded-sm px-6 py-10 text-center">
      <p className="text-sm font-semibold text-[#0F172A]">
        {isPreview || compact
          ? 'No active client logos published yet'
          : 'Client Partner Showcase'}
      </p>
      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
        {isPreview || compact
          ? 'Upload official company logos (PNG, SVG, WebP, or JPG) and enable visibility in Client Logo Management to display the scrolling homepage marquee.'
          : 'Official client partner logos will appear here automatically once published.'}
      </p>
    </div>
  );

  if (activeLogoClients.length === 0 && compact) {
    return emptyRail;
  }

  const marqueeStrip = (
    <div
      className="client-marquee-viewport relative overflow-hidden select-none"
      aria-label="Our Clients Logo Showcase"
    >
      {/* Subtle edge gradients blending seamlessly into the corporate canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 lg:w-28 z-10 bg-gradient-to-r from-white via-white/85 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 lg:w-28 z-10 bg-gradient-to-l from-white via-white/85 to-transparent"
      />

      <div
        className="client-marquee-track items-center"
        style={{ ['--marquee-duration' as string]: `${durationSeconds}s` }}
      >
        {/* First half of the seamless infinite track */}
        <div className="flex items-center shrink-0">
          {halfTrackItems.map(({ key, client }) => (
            <div
              key={`track-a-${key}`}
              className="flex items-center justify-center shrink-0 px-7 sm:px-10 md:px-12 py-4"
            >
              <img
                src={client.logo_url}
                alt={client.name}
                title={client.name}
                loading="lazy"
                draggable={false}
                className={`${
                  compact
                    ? 'h-10 sm:h-12 max-w-[140px] sm:max-w-[165px]'
                    : 'h-12 sm:h-14 md:h-16 max-w-[160px] sm:max-w-[190px] md:max-w-[210px]'
                } w-auto object-contain transition-transform duration-300 hover:scale-[1.04]`}
              />
            </div>
          ))}
        </div>

        {/* Exact duplicate half for seamless wrap-around without visual jump */}
        <div className="flex items-center shrink-0" aria-hidden="true">
          {halfTrackItems.map(({ key, client }) => (
            <div
              key={`track-b-${key}`}
              className="flex items-center justify-center shrink-0 px-7 sm:px-10 md:px-12 py-4"
            >
              <img
                src={client.logo_url}
                alt=""
                loading="lazy"
                draggable={false}
                className={`${
                  compact
                    ? 'h-10 sm:h-12 max-w-[140px] sm:max-w-[165px]'
                    : 'h-12 sm:h-14 md:h-16 max-w-[160px] sm:max-w-[190px] md:max-w-[210px]'
                } w-auto object-contain transition-transform duration-300 hover:scale-[1.04]`}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className="bg-white border border-slate-200 rounded-md py-4 overflow-hidden">
        {marqueeStrip}
      </div>
    );
  }

  return (
    <section className="bg-white border-b border-slate-200 py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-600">Industrial Partners</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {config.heading || 'Our Clients'}
            </h2>
            {config.subtitle && (
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                {config.subtitle}
              </p>
            )}
          </div>

          {config.show_view_all && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[#b87e0e] transition-colors cursor-pointer self-start md:self-auto"
            >
              <span>{config.view_all_text || 'View All Clients'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Full-width breathable corporate logo rail */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {activeLogoClients.length > 0 ? (
          <div className="border-y border-slate-200/90 py-6 sm:py-8 bg-white">
            {marqueeStrip}
          </div>
        ) : (
          emptyRail
        )}
      </div>
    </section>
  );
};
