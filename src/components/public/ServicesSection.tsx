import React, { useState } from 'react';
import {
  Factory,
  Sun,
  Wrench,
  Grid,
  Zap,
  HardHat,
  ArrowRight,
  X,
  Check
} from 'lucide-react';
import { CompanyService } from '../../types';

interface ServicesSectionProps {
  services: CompanyService[];
  onContactClick: () => void;
  onOpenQuoteModal?: () => void;
}

interface InstallationServiceCard {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  icon: 'Factory' | 'Sun' | 'Wrench' | 'Grid' | 'Zap' | 'HardHat';
  image: string;
  imageAlt: string;
  idealFor: string;
  scopeOverview: string;
}

// Six distinct, authentic industrial solar installation photographs
// Zero office meetings, zero CAD screens, zero warehouse shots, zero control rooms, zero repeats
const INSTALLATION_SERVICES: InstallationServiceCard[] = [
  {
    id: 'inst-rooftop',
    title: 'Industrial Rooftop Solar Installation',
    subtitle: 'Factory sheds, corrugated metal & RCC roofs',
    description:
      'Disciplined rooftop solar installation executed on industrial manufacturing sheds, warehouses, and RCC roofs strictly according to approved drawings and site safety procedures.',
    idealFor: 'EPC contractors and project partners executing factory & warehouse rooftop solar plants',
    scopeOverview:
      'We deploy trained rooftop installation crews equipped with full PPE, fall-arrest harnesses, and specialized tools to execute assigned rooftop solar installations safely without disrupting industrial operations.',
    deliverables: [
      'Rooftop layout marking per approved partner drawings',
      'Metal sheet and RCC mounting structure installation',
      'Solar module placement, alignment, and torquing',
      'Walkway, lifeline, and rooftop DC cable routing as assigned'
    ],
    icon: 'Factory',
    image: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
    imageAlt:
      'Large industrial factory rooftop equipped with neatly aligned solar photovoltaic installations'
  },
  {
    id: 'inst-ground',
    title: 'Ground-Mounted Solar Installation',
    subtitle: 'Megawatt-scale industrial ground arrays',
    description:
      'Structured field execution for industrial ground-mounted solar plants—covering manpower mobilisation, table erection, module mounting, and site coordination.',
    idealFor: 'Utility and captive ground-mounted solar plant contractors requiring reliable site manpower',
    scopeOverview:
      'Our ground-mounted installation teams execute large-scale solar plant construction packages efficiently across industrial land parcels, maintaining consistent alignment, torque accuracy, and daily progress reporting.',
    deliverables: [
      'Module mounting table assembly and alignment',
      'Large-scale photovoltaic module installation',
      'String cabling, trench routing, and junction termination as assigned',
      'Pre-handover workmanship checks and snag rectification'
    ],
    icon: 'Sun',
    image: '/assets/images/project_solar_ground_plant_1794194811465.jpg',
    imageAlt:
      'Industrial ground-mounted solar power plant construction showing rows of mounted solar arrays'
  },
  {
    id: 'inst-mms',
    title: 'Mounting Structure Installation',
    subtitle: 'Galvanized steel & aluminum rail systems',
    description:
      'Accurate erection of non-penetrative rooftop purlin clamps, elevated structures, and ground-mounted galvanized steel framing strictly as per structural specifications.',
    idealFor: 'Projects requiring precise mechanical assembly before solar module placement',
    scopeOverview:
      'We execute mechanical structure installation using calibrated torque tools and quality checklists, ensuring clean alignment, roof-sheet protection, and secure fastening across every bay.',
    deliverables: [
      'Non-penetrative standing seam & trapezoidal clamp installation',
      'Aluminum rail alignment and splice assembly',
      'Ground-mount steel column, rafter, and purlin erection',
      'Fastener torque verification and alignment checks'
    ],
    icon: 'Wrench',
    image: '/assets/images/srv_mounting_structure_1797322898212.jpg',
    imageAlt:
      'Solar installation workers in full PPE bolting galvanized aluminum mounting rails onto an industrial metal factory roof'
  },
  {
    id: 'inst-modules',
    title: 'Solar Module Installation',
    subtitle: 'Careful handling, mounting & array alignment',
    description:
      'Safe material handling, careful lifting, clamping, and string interconnection of industrial solar PV modules with strict attention to alignment and zero panel damage.',
    idealFor: 'High-volume rooftop and ground-mount PV arrays requiring fast, damage-free installation',
    scopeOverview:
      'Our module installation crews follow structured panel handling and clamping protocols—protecting glass and backsheets while maintaining uniform row alignment and verified electrical continuity.',
    deliverables: [
      'Safe module shifting and rooftop material handling',
      'Precise mid-clamp and end-clamp torque fastening',
      'MC4 connector crimping and string interconnection',
      'Visual inspection for alignment, spacing, and panel integrity'
    ],
    icon: 'Grid',
    image: '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
    imageAlt:
      'Rows of newly installed monocrystalline solar modules across an industrial manufacturing rooftop'
  },
  {
    id: 'inst-electrical',
    title: 'DC & AC Electrical Installation',
    subtitle: 'Cable routing, trays, inverters & terminations',
    description:
      'Assigned DC and AC solar electrical installation including cable tray erection, armored cable laying, inverter mounting, combiner box termination, and earthing work.',
    idealFor: 'EPC project packages covering DC string cabling, inverter stations, and AC interconnection',
    scopeOverview:
      'Experienced industrial electrical technicians execute assigned DC and AC cabling, dressing, glanding, earthing strip connections, and inverter installation in accordance with approved electrical schematics.',
    deliverables: [
      'Galvanized cable tray installation and neat DC/AC cable routing',
      'String inverter mounting and ACDB/DCDB termination',
      'Earthing and lightning arrestor installation as assigned',
      'Continuity, polarity, and insulation readiness checks'
    ],
    icon: 'Zap',
    image: '/assets/images/srv_electrical_dc_ac_1797322899584.jpg',
    imageAlt:
      'Certified industrial solar electrical technicians in PPE and insulated gloves routing DC and AC cables in galvanized trays and connecting string inverters'
  },
  {
    id: 'inst-coordination',
    title: 'Project Execution & Site Coordination',
    subtitle: 'Skilled manpower, supervision & quality handover',
    description:
      'Dedicated site supervision, installation workforce allocation, coordination of partner-supplied materials, safety compliance, and organised handover of completed work.',
    idealFor: 'EPC contractors seeking a dependable execution partner with disciplined on-site leadership',
    scopeOverview:
      'From initial site handover to final quality inspection, our resident supervisors coordinate daily work fronts, safety compliance, material tracking on site, and observation closure with the principal EPC team.',
    deliverables: [
      'Dedicated site supervisors and skilled installation manpower',
      'Coordination of materials received on site for installation',
      'Daily progress tracking and adherence to site safety protocols',
      'Joint quality inspection and formal work handover to EPC partners'
    ],
    icon: 'HardHat',
    image: '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
    imageAlt:
      'Solar site supervisors wearing hard hats and high-visibility vests coordinating rooftop installation execution on an industrial site'
  }
];

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onContactClick,
  onOpenQuoteModal
}) => {
  const [selectedService, setSelectedService] = useState<InstallationServiceCard | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const getIcon = (iconName: InstallationServiceCard['icon']) => {
    switch (iconName) {
      case 'Factory':
        return Factory;
      case 'Sun':
        return Sun;
      case 'Wrench':
        return Wrench;
      case 'Grid':
        return Grid;
      case 'Zap':
        return Zap;
      case 'HardHat':
        return HardHat;
    }
  };

  const handleConsultAction = () => {
    setSelectedService(null);
    if (onOpenQuoteModal) {
      onOpenQuoteModal();
    } else {
      onContactClick();
    }
  };

  return (
    <section
      id="services"
      className="py-20 lg:py-24 bg-[#F7F7F5] dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-emerald-400">
                Core Installation Services
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight">
              Industrial Solar Installation Capabilities
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              We partner with EPC companies and project contractors to execute assigned industrial solar installation scopes with skilled manpower, safety discipline, and reliable workmanship.
            </p>
          </div>

          <button
            type="button"
            onClick={handleConsultAction}
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#E9A923] dark:hover:bg-[#F59E0B] text-white dark:text-[#0F172A] text-sm font-semibold rounded-sm transition-colors cursor-pointer self-start lg:self-auto shrink-0"
          >
            <span>Discuss Your Requirements</span>
            <ArrowRight className="w-4 h-4 text-[#E9A923] dark:text-[#0F172A]" />
          </button>
        </div>

        {/* 6-Card Services Grid with Unique On-Site Installation Photography */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {INSTALLATION_SERVICES.map((srv, idx) => {
            const IconComp = getIcon(srv.icon);
            const hasImageError = Boolean(failedImages[srv.id]);

            return (
              <article
                key={srv.id}
                className="group bg-white dark:bg-[#131B2B] rounded-sm border border-slate-200 dark:border-slate-800 hover:border-[#0F172A] dark:hover:border-[#E9A923] overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(15,23,42,0.28)] flex flex-col justify-between"
              >
                <div>
                  {/* Unique 16:9 Installation Photograph */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                    {!hasImageError ? (
                      <img
                        src={srv.image}
                        alt={srv.imageAlt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [srv.id]: true }))
                        }
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white p-6">
                        <IconComp className="w-8 h-8 text-[#E9A923] mb-2" />
                        <span className="text-xs font-mono text-slate-300">
                          Service {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                    )}

                    <div className="absolute top-0 left-0 bg-[#0F172A]/95 text-white px-3 py-1.5 border-r border-b border-white/15">
                      <span className="text-[11px] font-mono font-bold text-[#E9A923]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6">
                    <div className="flex items-center gap-2.5 mb-3">
                      <div className="w-9 h-9 rounded-sm bg-[#F7F7F5] dark:bg-slate-800 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-[#0F172A] dark:text-[#E9A923] shrink-0 group-hover:bg-[#0F172A] group-hover:text-[#E9A923] transition-colors">
                        <IconComp className="w-4 h-4" />
                      </div>
                      <h3 className="text-lg font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight leading-snug">
                        {srv.title}
                      </h3>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {srv.description}
                    </p>

                    <ul className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      {srv.deliverables.slice(0, 3).map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                        >
                          <Check
                            className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Card Footer: Learn More Button */}
                <div className="px-6 py-4 bg-[#F7F7F5]/60 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setSelectedService(srv)}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-white hover:text-[#15803D] dark:hover:text-[#E9A923] transition-colors cursor-pointer"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#E9A923]" />
                  </button>

                  <button
                    type="button"
                    onClick={handleConsultAction}
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Enquire
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-detail-modal-title"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-sm max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/8] w-full bg-slate-900 overflow-hidden border-b border-slate-200 dark:border-slate-800">
              <img
                src={selectedService.image}
                alt={selectedService.imageAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close service details"
                className="absolute top-3 right-3 w-9 h-9 rounded-sm bg-[#0F172A]/90 hover:bg-[#0F172A] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-2">
                <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-emerald-400">
                  Solar Installation Execution Scope
                </span>
              </div>

              <h3
                id="service-detail-modal-title"
                className="text-2xl font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight"
              >
                {selectedService.title}
              </h3>

              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedService.scopeOverview}
              </p>

              <div className="mt-5 p-4 bg-[#F7F7F5] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-sm">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Best Suited For
                </span>
                <p className="mt-1 text-sm font-medium text-[#0F172A] dark:text-slate-200">
                  {selectedService.idealFor}
                </p>
              </div>

              <div className="mt-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-white mb-3">
                  Key Execution Activities
                </h4>
                <ul className="space-y-2.5">
                  {selectedService.deliverables.map((del) => (
                    <li
                      key={del}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                    >
                      <Check className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{del}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="px-4 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold rounded-sm transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleConsultAction}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#E9A923] dark:hover:bg-[#F59E0B] text-white dark:text-[#0F172A] text-sm font-semibold rounded-sm transition-colors cursor-pointer"
                >
                  <span>Discuss Your Requirements</span>
                  <ArrowRight className="w-4 h-4 text-[#E9A923] dark:text-[#0F172A]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
