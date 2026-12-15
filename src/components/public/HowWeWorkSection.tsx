import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowDown,
  ClipboardList,
  Users,
  ShieldCheck,
  Wrench,
  CheckCircle2,
  Check,
  CornerDownRight
} from 'lucide-react';

export interface HowWeWorkSectionProps {
  variant?: 'homepage' | 'services';
  onDiscussClick?: () => void;
  onExploreServices?: () => void;
  isPreview?: boolean;
}

interface ExecutionStage {
  stepNumber: string;
  shortLabel: string;
  title: string;
  image: string;
  imageAlt: string;
  icon: React.ComponentType<{ className?: string }>;
  points: string[];
}

const EXECUTION_STAGES: ExecutionStage[] = [
  {
    stepNumber: '01',
    shortLabel: 'Project Allocation',
    title: 'Project Allocation & Scope Understanding',
    image: '/assets/images/exec_step_scope_1797322895528.jpg',
    imageAlt:
      'Two solar site supervisors wearing hard hats and high-visibility vests reviewing printed installation drawings on an industrial factory rooftop',
    icon: ClipboardList,
    points: [
      'Receive projects from EPC companies and project partners',
      'Understand the assigned project scope',
      'Coordinate execution requirements'
    ]
  },
  {
    stepNumber: '02',
    shortLabel: 'Site Mobilisation',
    title: 'Site Handover & Team Mobilisation',
    image: '/assets/images/exec_step_mobilisation_1797322897643.jpg',
    imageAlt:
      'Industrial solar installation team in full PPE helmets, safety harnesses, and high-visibility vests mobilising tools at a ground-mounted solar site',
    icon: Users,
    points: [
      'Coordinate site access and readiness',
      'Arrange installation manpower',
      'Mobilise supervisors, tools and safety equipment'
    ]
  },
  {
    stepNumber: '03',
    shortLabel: 'Planning & Safety',
    title: 'Installation Planning & Safety',
    image: '/assets/images/exec_step_safety_1797322896137.jpg',
    imageAlt:
      'Solar site safety supervisor conducting a pre-work safety briefing and harness inspection with technicians on an industrial factory metal roof',
    icon: ShieldCheck,
    points: [
      'Organise installation activities',
      'Allocate workforce and supervisors',
      'Coordinate materials received for installation',
      'Follow applicable site safety procedures'
    ]
  },
  {
    stepNumber: '04',
    shortLabel: 'Solar Installation',
    title: 'Solar Installation Execution',
    image: '/assets/images/epc_step_installation_1797321632265.jpg',
    imageAlt:
      'Three industrial solar technicians wearing helmets, fall-arrest safety harnesses, and protective gloves installing solar modules onto factory roof rails',
    icon: Wrench,
    points: [
      'Mounting structure installation',
      'Solar module installation',
      'DC and AC electrical installation as assigned',
      'Cable routing and associated installation activities',
      'Execute work according to approved drawings and project specifications'
    ]
  },
  {
    stepNumber: '05',
    shortLabel: 'Inspection & Handover',
    title: 'Quality Inspection & Work Handover',
    image: '/assets/images/exec_step_inspection_1797322896798.jpg',
    imageAlt:
      'Solar site supervisor and electrical technician inspecting completed industrial rooftop solar arrays and DC junction terminations before handover',
    icon: CheckCircle2,
    points: [
      'Inspect completed installation work',
      'Check workmanship and installation quality',
      'Resolve identified observations',
      'Hand over completed assigned work to the principal EPC contractor or project partner'
    ]
  }
];

export const HowWeWorkSection: React.FC<HowWeWorkSectionProps> = ({
  variant = 'homepage',
  onDiscussClick,
  onExploreServices,
  isPreview = false
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [activeStageIndex, setActiveStageIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isHomepage = variant === 'homepage';
  const heading = isHomepage
    ? 'How We Execute Solar Installation Projects'
    : 'How We Work – Structured Solar Installation Execution';
  const subtitle =
    'As a dedicated industrial solar installation execution partner for EPC companies and project contractors, we deliver assigned rooftop and ground-mounted installation packages from site mobilisation to inspected work handover.';

  const handleStageJump = (idx: number) => {
    setActiveStageIndex(idx);
    const el = document.getElementById(`install-stage-${variant}-${idx + 1}`);
    if (el && !isPreview) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const renderStageCard = (
    stage: ExecutionStage,
    idx: number,
    showRightArrow: boolean,
    isFeaturedRow = false
  ) => {
    const IconComp = stage.icon;
    const isHighlighted = activeStageIndex === idx;
    const hasImageError = Boolean(failedImages[stage.stepNumber]);

    return (
      <div
        key={stage.stepNumber}
        id={`install-stage-${variant}-${idx + 1}`}
        className="relative flex flex-col h-full"
        style={{
          transitionDelay: isVisible ? `${Math.min(idx * 65, 280)}ms` : '0ms'
        }}
      >
        <article
          onMouseEnter={() => setActiveStageIndex(idx)}
          onMouseLeave={() => setActiveStageIndex(null)}
          className={`group relative flex flex-col h-full bg-white dark:bg-[#131B2B] border rounded-sm overflow-hidden transition-all duration-300 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          } ${
            isHighlighted
              ? 'border-[#0F172A] dark:border-[#E9A923] shadow-[0_14px_32px_-18px_rgba(15,23,42,0.28)] -translate-y-0.5'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
          }`}
        >
          {/* Large High-Resolution Industrial Installation Visual */}
          <div
            className={`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 ${
              isFeaturedRow ? 'aspect-[16/9]' : 'aspect-[16/10]'
            }`}
          >
            {!hasImageError ? (
              <img
                src={stage.image}
                alt={stage.imageAlt}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [stage.stepNumber]: true }))
                }
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white/90 p-6 text-center">
                <IconComp className="w-8 h-8 text-[#E9A923] mb-2" />
                <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                  Stage {stage.stepNumber} · {stage.shortLabel}
                </span>
              </div>
            )}

            {/* Minimal architectural step block */}
            <div className="absolute top-0 left-0 bg-[#0F172A]/95 text-white px-3.5 py-2 flex items-center gap-2 border-r border-b border-white/15">
              <span className="text-[11px] font-mono font-bold tracking-wider text-[#E9A923]">
                STAGE {stage.stepNumber}
              </span>
            </div>
          </div>

          {/* Stage Details */}
          <div className="p-6 flex-1 flex flex-col">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-sm bg-[#F7F7F5] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-[#0F172A] dark:text-[#E9A923] group-hover:bg-[#0F172A] group-hover:text-[#E9A923] transition-colors">
                <IconComp className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight leading-snug">
                {stage.title}
              </h3>
            </div>

            <ul className="space-y-2.5 flex-1">
              {stage.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                >
                  <Check
                    className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="font-mono font-medium text-slate-500 dark:text-slate-400">
                Stage {stage.stepNumber} of 05
              </span>
              <span className="text-[#15803D] dark:text-emerald-400 font-semibold">
                {stage.shortLabel}
              </span>
            </div>
          </div>
        </article>

        {/* Desktop horizontal directional arrow between cards */}
        {showRightArrow && (
          <div
            aria-hidden="true"
            className="hidden lg:flex absolute top-[26%] -right-[26px] z-10 w-8 h-8 rounded-sm bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 items-center justify-center text-[#0F172A] dark:text-[#E9A923] shadow-xs"
          >
            <ArrowRight className="w-4 h-4" />
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="how-we-work"
      aria-labelledby={`how-we-work-heading-${variant}`}
      className="bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 py-20 lg:py-28 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-emerald-400">
                How We Work · Installation Execution Partner
              </span>
            </div>
            <h2
              id={`how-we-work-heading-${variant}`}
              className="text-3xl sm:text-4xl font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight leading-[1.15]"
            >
              {heading}
            </h2>
            <p className="mt-3.5 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          </div>

          {isHomepage && onExploreServices && (
            <button
              type="button"
              onClick={() => {
                if (!isPreview) onExploreServices();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0F172A] dark:border-slate-600 text-[#0F172A] dark:text-slate-100 hover:bg-[#0F172A] hover:text-white dark:hover:bg-slate-800 text-sm font-semibold rounded-sm transition-colors self-start lg:self-auto cursor-pointer shrink-0"
            >
              <span>View Installation Services</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Desktop 5-Stage Progression Rail */}
        <div
          aria-label="Five-stage industrial solar installation workflow overview"
          className="hidden lg:flex items-center justify-between gap-2 py-4 px-5 mt-8 bg-[#F7F7F5] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-sm"
        >
          {EXECUTION_STAGES.map((stage, idx) => {
            const isHighlighted = activeStageIndex === idx;
            return (
              <React.Fragment key={stage.stepNumber}>
                <button
                  type="button"
                  onClick={() => handleStageJump(idx)}
                  onMouseEnter={() => setActiveStageIndex(idx)}
                  onMouseLeave={() => setActiveStageIndex(null)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-sm text-left transition-colors cursor-pointer ${
                    isHighlighted
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`text-xs font-mono font-bold ${
                      isHighlighted ? 'text-[#E9A923]' : 'text-[#15803D] dark:text-emerald-400'
                    }`}
                  >
                    {stage.stepNumber}
                  </span>
                  <span className="text-xs font-semibold whitespace-nowrap">
                    {stage.shortLabel}
                  </span>
                </button>
                {idx < EXECUTION_STAGES.length - 1 && (
                  <ArrowRight
                    className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Desktop Flow Grid: Row 1 (Stages 01 -> 02 -> 03) + Row 2 (Stages 04 -> 05) */}
        <div className="hidden lg:block mt-10">
          <div className="grid grid-cols-3 gap-x-9 gap-y-10">
            {EXECUTION_STAGES.slice(0, 3).map((stage, idx) =>
              renderStageCard(stage, idx, idx < 2, false)
            )}
          </div>

          {/* Row 1 to Row 2 Flow Continuation Indicator */}
          <div className="my-5 flex items-center justify-between px-4" aria-hidden="true">
            <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
            <div className="mx-4 inline-flex items-center gap-2 text-xs font-mono font-semibold text-slate-600 dark:text-slate-400">
              <CornerDownRight className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
              <span>Site Readiness to Field Installation & Handover (03 → 04 → 05)</span>
            </div>
            <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
          </div>

          <div className="grid grid-cols-2 gap-x-9 gap-y-10">
            {EXECUTION_STAGES.slice(3, 5).map((stage, idx) =>
              renderStageCard(stage, idx + 3, idx < 1, true)
            )}
          </div>
        </div>

        {/* Mobile & Tablet Vertical Step-by-Step Timeline */}
        <div className="lg:hidden mt-10 space-y-5">
          {EXECUTION_STAGES.map((stage, idx) => (
            <div key={stage.stepNumber} className="relative">
              {renderStageCard(stage, idx, false, false)}
              {idx < EXECUTION_STAGES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="flex flex-col items-center py-2.5 text-slate-400 dark:text-slate-500"
                >
                  <div className="w-px h-3 bg-slate-300 dark:bg-slate-700" />
                  <div className="w-7 h-7 rounded-sm border border-slate-200 dark:border-slate-700 bg-[#F7F7F5] dark:bg-[#131B2B] flex items-center justify-center text-[#0F172A] dark:text-[#E9A923]">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-px h-3 bg-slate-300 dark:bg-slate-700" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Partner Execution CTA Band */}
        <div className="mt-14 bg-[#0F172A] dark:bg-[#131B2B] border border-slate-800 rounded-sm p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-2.5">
              <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E9A923]">
                Installation Execution Enquiries
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold font-outfit text-white tracking-tight">
              Need an Industrial Solar Installation Partner?
            </h3>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
              Share your assigned project scope, site location, and installation timeline with our coordination team for structured manpower mobilisation and execution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!isPreview && onDiscussClick) {
                  onDiscussClick();
                }
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#E9A923] hover:bg-[#F59E0B] text-[#0F172A] text-sm font-bold rounded-sm transition-colors cursor-pointer"
            >
              <span>Discuss Your Requirements</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
