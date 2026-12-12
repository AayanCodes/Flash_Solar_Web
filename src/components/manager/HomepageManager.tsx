import React, { useState, useEffect, useRef } from 'react';
import {
  Images,
  Building2,
  Briefcase,
  FolderKanban,
  ShieldCheck,
  Users,
  PhoneCall,
  ListOrdered,
  Eye,
  Save,
  Upload,
  Trash2,
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Send,
  Image as ImageIcon,
  X,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink
} from 'lucide-react';
import { db } from '../../services/db';
import { firebaseService } from '../../firebase/firebaseService';
import { compressImageFile } from '../../services/imageUtils';
import {
  WebsiteContent,
  WebsiteHomepageConfig,
  WebsiteMediaItem,
  CompanyService,
  CompanyProject,
  HeroSlide,
  HomepageStrengthIcon,
  HomepageStrengthItem,
  HomepageClientItem,
  HomepageSectionOrderItem
} from '../../types';
import { HeroSection } from '../public/HeroSection';
import { HomePage } from '../public/HomePage';

interface HomepageManagerProps {
  managerName: string;
  onPreviewLive: () => void;
}

type ManagerPanel =
  | 'hero'
  | 'overview'
  | 'services'
  | 'projects'
  | 'why_choose'
  | 'clients'
  | 'final_cta'
  | 'order'
  | 'preview';

const TARGET_OPTIONS = [
  { value: 'projects', label: 'Projects Page (/projects)' },
  { value: 'quote_modal', label: 'Open Request Quote Modal' },
  { value: 'contact', label: 'Contact Page (/contact)' },
  { value: 'services', label: 'Services Page (/services)' },
  { value: 'about', label: 'About Us Page (/about)' },
  { value: 'clients', label: 'Clients Page (/clients)' },
  { value: 'gallery', label: 'Gallery Page (/gallery)' },
  { value: 'careers', label: 'Careers Page (/careers)' }
];

const STRENGTH_ICONS: HomepageStrengthIcon[] = [
  'Compass',
  'ShieldCheck',
  'Zap',
  'Clock',
  'Wrench',
  'BarChart3',
  'Factory',
  'CheckCircle2',
  'HardHat',
  'Building2'
];

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

function reorderArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export const HomepageManager: React.FC<HomepageManagerProps> = ({
  managerName,
  onPreviewLive
}) => {
  const [activePanel, setActivePanel] = useState<ManagerPanel>('hero');
  const [draft, setDraft] = useState<WebsiteContent>(() => db.getWebsiteDraft());
  const [media, setMedia] = useState<WebsiteMediaItem[]>(() => db.getWebsiteMedia());
  const [services, setServices] = useState<CompanyService[]>(() => db.getServices());
  const [projects, setProjects] = useState<CompanyProject[]>(() => db.getProjects());
  const [hasUnsavedLocal, setHasUnsavedLocal] = useState(false);

  // Notifications & Modals
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Media Picker Modal
  const [mediaPickerCallback, setMediaPickerCallback] = useState<((url: string, name: string) => void) | null>(null);

  // Preview viewport mode
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Drag state
  const dragIndexRef = useRef<number | null>(null);
  const dragGroupRef = useRef<string | null>(null);

  useEffect(() => {
    return db.subscribe(() => {
      setMedia(db.getWebsiteMedia());
      setServices(db.getServices());
      setProjects(db.getProjects());
    });
  }, []);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const hp: WebsiteHomepageConfig = draft.homepage!;

  const updateHomepage = (updater: (current: WebsiteHomepageConfig) => WebsiteHomepageConfig) => {
    setDraft(prev => ({
      ...prev,
      is_draft_modified: true,
      homepage: updater(prev.homepage!)
    }));
    setHasUnsavedLocal(true);
  };

  const handleSaveDraft = () => {
    db.updateWebsiteDraft(() => draft);
    setHasUnsavedLocal(false);
    showNotice('success', 'Draft saved. Live public homepage remains unchanged until you publish.');
  };

  const handleConfirmPublish = () => {
    db.updateWebsiteDraft(() => draft);
    const result = db.publishWebsiteChanges(managerName);
    setDraft(db.getWebsiteDraft());
    setHasUnsavedLocal(false);
    setPublishConfirmOpen(false);
    showNotice(
      'success',
      `Homepage published live at ${new Date(result.publishedAt).toLocaleTimeString()}.`
    );
  };

  const handleConfirmDiscard = () => {
    db.discardWebsiteDraft();
    setDraft(db.getWebsiteDraft());
    setHasUnsavedLocal(false);
    setDiscardConfirmOpen(false);
    showNotice('success', 'Draft discarded and reset to currently published homepage.');
  };

  // Validated & compressed image upload helper (web-optimized compression + optional Firebase Storage + Media Library)
  const processImageFile = async (
    file: File,
    category: WebsiteMediaItem['category'],
    uploadId: string,
    onSuccess: (url: string, fileName: string) => void
  ) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showNotice('error', 'Unsupported format. Upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      showNotice('error', 'Image exceeds 5 MB limit. Please choose a smaller image.');
      return;
    }

    setUploadingKey(uploadId);
    try {
      const isLogo = category === 'Clients' || category === 'Icons' || category === 'General';
      const compressed = await compressImageFile(file, {
        maxWidth: isLogo ? 720 : 1280,
        maxHeight: isLogo ? 720 : 900,
        maxDataUrlChars: isLogo ? 140_000 : 220_000,
        preserveTransparency: isLogo
      });

      const uploadedUrl = await firebaseService.uploadFile(
        `homepage/${category.toLowerCase()}`,
        compressed.blob,
        file.name
      );
      const resolvedUrl = uploadedUrl || compressed.dataUrl;

      db.addWebsiteMedia({
        name: file.name.replace(/\.[^/.]+$/, ''),
        category,
        url: resolvedUrl,
        file_size: `${compressed.sizeKB} KB`,
        dimensions: `${compressed.width}x${compressed.height}`
      });

      onSuccess(resolvedUrl, file.name);
      showNotice('success', `Uploaded "${file.name}" (${compressed.sizeKB} KB) and added to Media Library.`);
    } catch (err: any) {
      showNotice('error', err?.message || 'Image upload failed.');
    } finally {
      setUploadingKey(null);
    }
  };

  const openMediaPicker = (cb: (url: string, name: string) => void) => {
    setMediaPickerCallback(() => cb);
  };

  // Drag handlers
  const handleDragStart = (group: string, index: number) => {
    dragGroupRef.current = group;
    dragIndexRef.current = index;
  };

  const handleDrop = (group: string, targetIndex: number, onReorder: (from: number, to: number) => void) => {
    if (dragGroupRef.current !== group || dragIndexRef.current === null) return;
    onReorder(dragIndexRef.current, targetIndex);
    dragGroupRef.current = null;
    dragIndexRef.current = null;
  };

  const navItems: { id: ManagerPanel; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'hero', label: 'Hero Slider', icon: <Images className="w-4 h-4" />, badge: `${hp.hero.slides.filter(s => s.is_active).length}` },
    { id: 'overview', label: 'Company Overview', icon: <Building2 className="w-4 h-4" /> },
    { id: 'services', label: 'Featured Services', icon: <Briefcase className="w-4 h-4" />, badge: `${hp.services.selected_service_ids.length}` },
    { id: 'projects', label: 'Featured Projects', icon: <FolderKanban className="w-4 h-4" />, badge: `${hp.projects.selected_project_ids.length}` },
    { id: 'why_choose', label: 'Why Choose Us', icon: <ShieldCheck className="w-4 h-4" />, badge: `${hp.why_choose.items.length}` },
    { id: 'clients', label: 'Our Clients', icon: <Users className="w-4 h-4" />, badge: `${hp.clients.clients.filter(c => c.is_active).length}` },
    { id: 'final_cta', label: 'Final Enquiry CTA', icon: <PhoneCall className="w-4 h-4" /> },
    { id: 'order', label: 'Section Ordering', icon: <ListOrdered className="w-4 h-4" /> },
    { id: 'preview', label: 'Preview Changes', icon: <Eye className="w-4 h-4" /> }
  ];

  // Helpers for Hero Slides
  const sortedSlides = [...hp.hero.slides].sort((a, b) => a.order_index - b.order_index);

  const reorderSlides = (from: number, to: number) => {
    updateHomepage(cur => {
      const ordered = [...cur.hero.slides].sort((a, b) => a.order_index - b.order_index);
      const next = reorderArray(ordered, from, to).map((s, idx) => ({ ...s, order_index: idx + 1 }));
      return { ...cur, hero: { ...cur.hero, slides: next } };
    });
  };

  const addHeroSlide = (url: string, alt: string, category = 'Industrial Solar EPC') => {
    updateHomepage(cur => {
      const nextSlide: HeroSlide = {
        id: `slide-${Date.now()}`,
        image_url: url,
        alt: alt || 'Industrial solar installation',
        category,
        is_active: true,
        order_index: cur.hero.slides.length + 1
      };
      return { ...cur, hero: { ...cur.hero, slides: [...cur.hero.slides, nextSlide] } };
    });
  };

  // Helpers for Section Ordering
  const sortedSections = [...hp.section_order].sort((a, b) => a.order_index - b.order_index);

  const reorderHomepageSections = (from: number, to: number) => {
    updateHomepage(cur => {
      const ordered = [...cur.section_order].sort((a, b) => a.order_index - b.order_index);
      const next: HomepageSectionOrderItem[] = reorderArray(ordered, from, to).map((s, idx) => ({
        ...s,
        order_index: idx + 1
      }));
      return { ...cur, section_order: next };
    });
  };

  // Helpers for Why Choose Us
  const sortedStrengths = [...hp.why_choose.items].sort((a, b) => a.order_index - b.order_index);

  const reorderStrengths = (from: number, to: number) => {
    updateHomepage(cur => {
      const ordered = [...cur.why_choose.items].sort((a, b) => a.order_index - b.order_index);
      const next: HomepageStrengthItem[] = reorderArray(ordered, from, to).map((item, idx) => ({
        ...item,
        order_index: idx + 1
      }));
      return { ...cur, why_choose: { ...cur.why_choose, items: next } };
    });
  };

  // Helpers for Clients
  const sortedClients = [...hp.clients.clients].sort((a, b) => a.order_index - b.order_index);

  const reorderClients = (from: number, to: number) => {
    updateHomepage(cur => {
      const ordered = [...cur.clients.clients].sort((a, b) => a.order_index - b.order_index);
      const next: HomepageClientItem[] = reorderArray(ordered, from, to).map((c, idx) => ({
        ...c,
        order_index: idx + 1
      }));
      return { ...cur, clients: { ...cur.clients, clients: next } };
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Control Header */}
      <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white tracking-tight">
              Homepage Management
            </h2>
            {draft.is_draft_modified || hasUnsavedLocal ? (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-sm bg-amber-100 text-amber-900 border border-amber-300">
                Unpublished Draft
              </span>
            ) : (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-800 border border-emerald-200">
                Synchronized Live
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Control hero slider imagery, featured services, featured projects, section order, and publishing. Last published:{' '}
            <span className="font-mono text-slate-700 dark:text-slate-300">
              {draft.last_published_at ? new Date(draft.last_published_at).toLocaleString() : 'Never'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-sm transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => setActivePanel('preview')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-sm transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview Changes
          </button>

          {(draft.is_draft_modified || hasUnsavedLocal) && (
            <button
              type="button"
              onClick={() => setDiscardConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Discard Draft
            </button>
          )}

          <button
            type="button"
            onClick={() => setPublishConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] hover:bg-[#1E293B] text-white border border-[#0F172A] rounded-sm transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#E9A923]" />
            Publish Changes
          </button>

          <button
            type="button"
            onClick={onPreviewLive}
            title="View currently published live homepage"
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Live Site
          </button>
        </div>
      </div>

      {/* Inline Notification Banner */}
      {toast && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-sm border text-xs font-medium ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="p-0.5 hover:opacity-70 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Workspace Grid: Left Sub-Navigation + Right Editor Surface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation Panel */}
        <aside className="lg:col-span-3 bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Homepage Sections
            </span>
          </div>
          <nav className="p-2 space-y-1">
            {navItems.map(item => {
              const isActive = activePanel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePanel(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-[#E9A923]' : 'text-slate-400'}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm ${
                        isActive ? 'bg-white/15 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Editor Surface */}
        <div className="lg:col-span-9 space-y-6">
          {/* ========================================================== */}
          {/* PANEL A: HERO SLIDER MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'hero' && (
            <div className="space-y-6">
              {/* Live Mini Hero Preview */}
              <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Live Hero Preview (Automatic Slider · {hp.hero.interval_seconds}s Interval)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {sortedSlides.filter(s => s.is_active).length} active slides
                  </span>
                </div>
                <HeroSection heroConfig={hp.hero} onAction={() => {}} compact />
              </div>

              {/* Hero Copy & CTA Controls */}
              <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-5">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                  Fixed Hero Text & Slider Behaviour
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Hero Main Heading (H1)
                    </label>
                    <input
                      type="text"
                      value={hp.hero.heading}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, hero: { ...cur.hero, heading: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Hero Description
                    </label>
                    <textarea
                      rows={2}
                      value={hp.hero.description}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, hero: { ...cur.hero, description: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Primary Button Text
                    </label>
                    <input
                      type="text"
                      value={hp.hero.primary_btn_text}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, hero: { ...cur.hero, primary_btn_text: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Primary Button Destination
                    </label>
                    <select
                      value={hp.hero.primary_btn_target}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, hero: { ...cur.hero, primary_btn_target: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {TARGET_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Secondary Button Text
                    </label>
                    <input
                      type="text"
                      value={hp.hero.secondary_btn_text}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, hero: { ...cur.hero, secondary_btn_text: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Secondary Button Destination
                    </label>
                    <select
                      value={hp.hero.secondary_btn_target}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, hero: { ...cur.hero, secondary_btn_target: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {TARGET_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Slide Auto-Advance Interval: <span className="font-mono">{hp.hero.interval_seconds}s</span>
                    </label>
                    <input
                      type="range"
                      min={3}
                      max={10}
                      step={1}
                      value={hp.hero.interval_seconds}
                      onChange={e =>
                        updateHomepage(cur => ({
                          ...cur,
                          hero: { ...cur.hero, interval_seconds: Number(e.target.value) }
                        }))
                      }
                      className="w-full accent-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Overlay Darkness Intensity: <span className="font-mono">{hp.hero.overlay_opacity}%</span>
                    </label>
                    <input
                      type="range"
                      min={25}
                      max={85}
                      step={1}
                      value={hp.hero.overlay_opacity}
                      onChange={e =>
                        updateHomepage(cur => ({
                          ...cur,
                          hero: { ...cur.hero, overlay_opacity: Number(e.target.value) }
                        }))
                      }
                      className="w-full accent-[#0F172A]"
                    />
                  </div>
                </div>
              </div>

              {/* Hero Slides List + Drag-and-Drop Reorder */}
              <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      Hero Slider Images ({sortedSlides.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Drag rows to reorder slides. Accepted formats: JPEG, PNG, WebP (max 5 MB).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-[#1E293B] text-white rounded-sm cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#E9A923]" />
                      <span>{uploadingKey === 'new-slide' ? 'Uploading...' : 'Upload Slide'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            processImageFile(file, 'Hero', 'new-slide', (url, name) =>
                              addHeroSlide(url, name.replace(/\.[^/.]+$/, ''))
                            );
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        openMediaPicker((url, name) => addHeroSlide(url, name, 'Industrial Solar'))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-sm cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Add from Library
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {sortedSlides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      draggable
                      onDragStart={() => handleDragStart('hero_slides', idx)}
                      onDragOver={e => e.preventDefault()}
                      onDrop={() => handleDrop('hero_slides', idx, reorderSlides)}
                      className={`grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-3.5 border rounded-sm transition-colors ${
                        slide.is_active
                          ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/20 opacity-65'
                      }`}
                    >
                      <div className="md:col-span-3 flex items-center gap-2.5">
                        <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                        <div className="w-28 h-16 rounded-sm overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                          <img
                            src={slide.image_url}
                            alt={slide.alt}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Category Label
                          </label>
                          <input
                            type="text"
                            value={slide.category}
                            onChange={e =>
                              updateHomepage(cur => ({
                                ...cur,
                                hero: {
                                  ...cur.hero,
                                  slides: cur.hero.slides.map(s =>
                                    s.id === slide.id ? { ...s, category: e.target.value } : s
                                  )
                                }
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Image Alt Text (SEO)
                          </label>
                          <input
                            type="text"
                            value={slide.alt}
                            onChange={e =>
                              updateHomepage(cur => ({
                                ...cur,
                                hero: {
                                  ...cur.hero,
                                  slides: cur.hero.slides.map(s =>
                                    s.id === slide.id ? { ...s, alt: e.target.value } : s
                                  )
                                }
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-1.5">
                        <label
                          title="Replace image from computer"
                          className="px-2 py-1 text-[11px] font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-50 rounded-sm cursor-pointer"
                        >
                          Replace
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={e => {
                              const file = e.target.files?.[0];
                              if (file) {
                                processImageFile(file, 'Hero', `replace-${slide.id}`, url => {
                                  updateHomepage(cur => ({
                                    ...cur,
                                    hero: {
                                      ...cur.hero,
                                      slides: cur.hero.slides.map(s =>
                                        s.id === slide.id ? { ...s, image_url: url } : s
                                      )
                                    }
                                  }));
                                });
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            openMediaPicker(url => {
                              updateHomepage(cur => ({
                                ...cur,
                                hero: {
                                  ...cur.hero,
                                  slides: cur.hero.slides.map(s =>
                                    s.id === slide.id ? { ...s, image_url: url } : s
                                  )
                                }
                              }));
                            })
                          }
                          className="px-2 py-1 text-[11px] font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-50 rounded-sm cursor-pointer"
                        >
                          Library
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateHomepage(cur => ({
                              ...cur,
                              hero: {
                                ...cur.hero,
                                slides: cur.hero.slides.map(s =>
                                  s.id === slide.id ? { ...s, is_active: !s.is_active } : s
                                )
                              }
                            }))
                          }
                          className={`px-2 py-1 text-[11px] font-semibold rounded-sm border cursor-pointer ${
                            slide.is_active
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-100 border-slate-300 text-slate-600'
                          }`}
                        >
                          {slide.is_active ? 'Active' : 'Hidden'}
                        </button>

                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderSlides(idx, idx - 1)}
                          aria-label="Move slide up"
                          className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedSlides.length - 1}
                          onClick={() => reorderSlides(idx, idx + 1)}
                          aria-label="Move slide down"
                          className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={sortedSlides.length <= 1}
                          onClick={() =>
                            updateHomepage(cur => ({
                              ...cur,
                              hero: {
                                ...cur.hero,
                                slides: cur.hero.slides
                                  .filter(s => s.id !== slide.id)
                                  .map((s, i) => ({ ...s, order_index: i + 1 }))
                              }
                            }))
                          }
                          aria-label="Delete slide"
                          className="p-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-sm disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL B: COMPANY OVERVIEW MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'overview' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Company Overview Section
                  </h3>
                  <p className="text-xs text-slate-500">
                    Keep this introduction concise (2–3 lines) and link to the full About Us page.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hp.overview.is_enabled}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        overview: { ...cur.overview, is_enabled: e.target.checked }
                      }))
                    }
                    className="accent-[#0F172A]"
                  />
                  <span>Section Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Eyebrow Label
                  </label>
                  <input
                    type="text"
                    value={hp.overview.kicker}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, overview: { ...cur.overview, kicker: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={hp.overview.heading}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, overview: { ...cur.overview, heading: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Short Description
                  </label>
                  <textarea
                    rows={3}
                    value={hp.overview.description}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, overview: { ...cur.overview, description: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Read More Button Text
                  </label>
                  <input
                    type="text"
                    value={hp.overview.button_text}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, overview: { ...cur.overview, button_text: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Button Destination
                  </label>
                  <select
                    value={hp.overview.button_target}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, overview: { ...cur.overview, button_target: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  >
                    {TARGET_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-5">
                  <div className="aspect-[16/10] rounded-sm overflow-hidden border border-slate-200 bg-slate-100">
                    <img
                      src={hp.overview.image_url}
                      alt={hp.overview.image_alt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="md:col-span-7 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Overview Image Alt Text
                    </label>
                    <input
                      type="text"
                      value={hp.overview.image_alt}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, overview: { ...cur.overview, image_alt: e.target.value } }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-sm cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#E9A923]" />
                      {uploadingKey === 'overview-img' ? 'Uploading...' : 'Upload New Image'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            processImageFile(file, 'General', 'overview-img', url => {
                              updateHomepage(cur => ({
                                ...cur,
                                overview: { ...cur.overview, image_url: url }
                              }));
                            });
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        openMediaPicker((url, name) =>
                          updateHomepage(cur => ({
                            ...cur,
                            overview: { ...cur.overview, image_url: url, image_alt: name || cur.overview.image_alt }
                          }))
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-sm hover:bg-slate-50 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Choose from Media Library
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL C: FEATURED SERVICES MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'services' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Featured Services Selection
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select 3–4 existing services from the Services directory (no duplicate records created).
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hp.services.is_enabled}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        services: { ...cur.services, is_enabled: e.target.checked }
                      }))
                    }
                    className="accent-[#0F172A]"
                  />
                  <span>Section Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={hp.services.heading}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, services: { ...cur.services, heading: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    View All Button Text
                  </label>
                  <input
                    type="text"
                    value={hp.services.view_all_text}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, services: { ...cur.services, view_all_text: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Subtitle
                  </label>
                  <input
                    type="text"
                    value={hp.services.subtitle}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, services: { ...cur.services, subtitle: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Available Services Picker */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Toggle Services to Feature on Homepage
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {services.map(srv => {
                    const isSelected = hp.services.selected_service_ids.includes(srv.id);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          updateHomepage(cur => {
                            const existing = cur.services.selected_service_ids;
                            const nextIds = existing.includes(srv.id)
                              ? existing.filter(id => id !== srv.id)
                              : [...existing, srv.id];
                            return { ...cur, services: { ...cur.services, selected_service_ids: nextIds } };
                          });
                        }}
                        className={`text-left p-3 border rounded-sm flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#0F172A] bg-slate-50 dark:bg-slate-800/60'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-[#0F172A] dark:text-white">{srv.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{srv.subtitle}</div>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-sm shrink-0 ${
                            isSelected ? 'bg-[#0F172A] text-[#E9A923]' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Add'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ordered Selected Services with Homepage Overrides */}
              {hp.services.selected_service_ids.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Selected Order & Homepage Short Description / Image Overrides (Drag to Reorder)
                  </h4>
                  {hp.services.selected_service_ids.map((srvId, idx) => {
                    const srv = services.find(s => s.id === srvId);
                    if (!srv) return null;
                    const overrideDesc = hp.services.description_overrides?.[srvId] ?? '';
                    const overrideImg = hp.services.image_overrides?.[srvId] ?? '';

                    return (
                      <div
                        key={srvId}
                        draggable
                        onDragStart={() => handleDragStart('featured_services', idx)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() =>
                          handleDrop('featured_services', idx, (from, to) =>
                            updateHomepage(cur => ({
                              ...cur,
                              services: {
                                ...cur.services,
                                selected_service_ids: reorderArray(cur.services.selected_service_ids, from, to)
                              }
                            }))
                          )
                        }
                        className="p-4 border border-slate-200 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900/40 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                            <span className="text-xs font-mono text-slate-400">0{idx + 1}</span>
                            <span className="text-xs font-bold text-[#0F172A] dark:text-white">{srv.title}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                updateHomepage(cur => ({
                                  ...cur,
                                  services: {
                                    ...cur.services,
                                    selected_service_ids: reorderArray(cur.services.selected_service_ids, idx, idx - 1)
                                  }
                                }))
                              }
                              className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === hp.services.selected_service_ids.length - 1}
                              onClick={() =>
                                updateHomepage(cur => ({
                                  ...cur,
                                  services: {
                                    ...cur.services,
                                    selected_service_ids: reorderArray(cur.services.selected_service_ids, idx, idx + 1)
                                  }
                                }))
                              }
                              className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openMediaPicker(url =>
                                  updateHomepage(cur => ({
                                    ...cur,
                                    services: {
                                      ...cur.services,
                                      image_overrides: { ...cur.services.image_overrides, [srvId]: url }
                                    }
                                  }))
                                )
                              }
                              className="px-2 py-1 text-[11px] font-medium border border-slate-300 rounded-sm hover:bg-slate-50 cursor-pointer"
                            >
                              {overrideImg ? 'Change Image' : 'Set Image'}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          {overrideImg && (
                            <div className="sm:col-span-3">
                              <img
                                src={overrideImg}
                                alt={srv.title}
                                className="w-full h-16 object-cover rounded-sm border border-slate-200"
                              />
                            </div>
                          )}
                          <div className={overrideImg ? 'sm:col-span-9' : 'sm:col-span-12'}>
                            <label className="block text-[11px] text-slate-500 mb-1">
                              Optional Homepage Short Description Override (blank uses default service description)
                            </label>
                            <textarea
                              rows={2}
                              value={overrideDesc}
                              placeholder={srv.description}
                              onChange={e =>
                                updateHomepage(cur => ({
                                  ...cur,
                                  services: {
                                    ...cur.services,
                                    description_overrides: {
                                      ...cur.services.description_overrides,
                                      [srvId]: e.target.value
                                    }
                                  }
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL D: FEATURED PROJECTS MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'projects' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Featured Projects Selection
                  </h3>
                  <p className="text-xs text-slate-500">
                    Choose projects from your existing Projects portfolio without duplicating project records.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hp.projects.is_enabled}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        projects: { ...cur.projects, is_enabled: e.target.checked }
                      }))
                    }
                    className="accent-[#0F172A]"
                  />
                  <span>Section Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={hp.projects.heading}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, projects: { ...cur.projects, heading: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    View All Button Text
                  </label>
                  <input
                    type="text"
                    value={hp.projects.view_all_text}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, projects: { ...cur.projects, view_all_text: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Max Projects Displayed
                  </label>
                  <select
                    value={hp.projects.max_count}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        projects: { ...cur.projects, max_count: Number(e.target.value) }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  >
                    {[1, 2, 3, 4, 5, 6].map(n => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Project' : 'Projects'} {n === 3 ? '(Recommended)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Subtitle
                  </label>
                  <input
                    type="text"
                    value={hp.projects.subtitle}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, projects: { ...cur.projects, subtitle: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Project Picker */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Select Projects from Portfolio ({projects.length} available)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {projects.map(proj => {
                    const isSelected = hp.projects.selected_project_ids.includes(proj.id);
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() =>
                          updateHomepage(cur => {
                            const existing = cur.projects.selected_project_ids;
                            const nextIds = existing.includes(proj.id)
                              ? existing.filter(id => id !== proj.id)
                              : [...existing, proj.id];
                            return { ...cur, projects: { ...cur.projects, selected_project_ids: nextIds } };
                          })
                        }
                        className={`text-left p-3 border rounded-sm flex items-center gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#0F172A] bg-slate-50 dark:bg-slate-800/60'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={proj.image_url}
                          alt={proj.title}
                          className="w-16 h-12 object-cover rounded-sm border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">{proj.title}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {proj.capacity} · {proj.location}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-sm shrink-0 ${
                            isSelected ? 'bg-[#0F172A] text-[#E9A923]' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {isSelected ? 'Featured' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ordered Selected Projects */}
              {hp.projects.selected_project_ids.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Display Order (First {hp.projects.max_count} shown on Homepage · Drag to Reorder)
                  </h4>
                  {hp.projects.selected_project_ids.map((projId, idx) => {
                    const proj = projects.find(p => p.id === projId);
                    if (!proj) return null;
                    const withinLimit = idx < hp.projects.max_count;
                    return (
                      <div
                        key={projId}
                        draggable
                        onDragStart={() => handleDragStart('featured_projects', idx)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() =>
                          handleDrop('featured_projects', idx, (from, to) =>
                            updateHomepage(cur => ({
                              ...cur,
                              projects: {
                                ...cur.projects,
                                selected_project_ids: reorderArray(cur.projects.selected_project_ids, from, to)
                              }
                            }))
                          )
                        }
                        className={`flex items-center justify-between gap-3 p-3 border rounded-sm ${
                          withinLimit ? 'border-slate-200 bg-white dark:bg-slate-900/40' : 'border-dashed border-slate-300 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                          <img
                            src={proj.image_url}
                            alt={proj.title}
                            className="w-16 h-11 object-cover rounded-sm border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                              {idx === 0 && hp.projects.max_count === 3 ? '[Lead] ' : ''}
                              {proj.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {proj.capacity} · {proj.location}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              updateHomepage(cur => ({
                                ...cur,
                                projects: {
                                  ...cur.projects,
                                  selected_project_ids: reorderArray(cur.projects.selected_project_ids, idx, idx - 1)
                                }
                              }))
                            }
                            className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === hp.projects.selected_project_ids.length - 1}
                            onClick={() =>
                              updateHomepage(cur => ({
                                ...cur,
                                projects: {
                                  ...cur.projects,
                                  selected_project_ids: reorderArray(cur.projects.selected_project_ids, idx, idx + 1)
                                }
                              }))
                            }
                            className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL E: WHY CHOOSE US MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'why_choose' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Why Choose Flash Solar
                  </h3>
                  <p className="text-xs text-slate-500">
                    Manage 3–4 verified operational strengths displayed in the architectural grid.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hp.why_choose.is_enabled}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        why_choose: { ...cur.why_choose, is_enabled: e.target.checked }
                      }))
                    }
                    className="accent-[#0F172A]"
                  />
                  <span>Section Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Title
                  </label>
                  <input
                    type="text"
                    value={hp.why_choose.heading}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, why_choose: { ...cur.why_choose, heading: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Subtitle
                  </label>
                  <input
                    type="text"
                    value={hp.why_choose.subtitle}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, why_choose: { ...cur.why_choose, subtitle: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Strength Items ({sortedStrengths.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateHomepage(cur => ({
                        ...cur,
                        why_choose: {
                          ...cur.why_choose,
                          items: [
                            ...cur.why_choose.items,
                            {
                              id: `why-${Date.now()}`,
                              title: 'New Engineering Strength',
                              description: 'Describe a factual engineering or operational strength.',
                              icon: 'ShieldCheck',
                              order_index: cur.why_choose.items.length + 1
                            }
                          ]
                        }
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] text-white rounded-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#E9A923]" />
                    Add Strength
                  </button>
                </div>

                {sortedStrengths.map((item, idx) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => handleDragStart('why_choose', idx)}
                    onDragOver={e => e.preventDefault()}
                    onDrop={() => handleDrop('why_choose', idx, reorderStrengths)}
                    className="p-4 border border-slate-200 dark:border-slate-700 rounded-sm space-y-3 bg-white dark:bg-slate-900/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                        <span className="text-xs font-mono text-slate-400">0{idx + 1}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderStrengths(idx, idx - 1)}
                          className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedStrengths.length - 1}
                          onClick={() => reorderStrengths(idx, idx + 1)}
                          className="p-1 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateHomepage(cur => ({
                              ...cur,
                              why_choose: {
                                ...cur.why_choose,
                                items: cur.why_choose.items
                                  .filter(i => i.id !== item.id)
                                  .map((i, k) => ({ ...i, order_index: k + 1 }))
                              }
                            }))
                          }
                          className="p-1 text-rose-600 border border-rose-200 rounded-sm hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">Title</label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={e =>
                            updateHomepage(cur => ({
                              ...cur,
                              why_choose: {
                                ...cur.why_choose,
                                items: cur.why_choose.items.map(i =>
                                  i.id === item.id ? { ...i, title: e.target.value } : i
                                )
                              }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">Icon</label>
                        <select
                          value={item.icon}
                          onChange={e =>
                            updateHomepage(cur => ({
                              ...cur,
                              why_choose: {
                                ...cur.why_choose,
                                items: cur.why_choose.items.map(i =>
                                  i.id === item.id ? { ...i, icon: e.target.value as HomepageStrengthIcon } : i
                                )
                              }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                        >
                          {STRENGTH_ICONS.map(iconName => (
                            <option key={iconName} value={iconName}>
                              {iconName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={e =>
                            updateHomepage(cur => ({
                              ...cur,
                              why_choose: {
                                ...cur.why_choose,
                                items: cur.why_choose.items.map(i =>
                                  i.id === item.id ? { ...i, description: e.target.value } : i
                                )
                              }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL F: OUR CLIENTS MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'clients' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Our Clients Roster & Logos
                  </h3>
                  <p className="text-xs text-slate-500">
                    Manage client logos, reorder display priority, or toggle individual entries.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hp.clients.is_enabled}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        clients: { ...cur.clients, is_enabled: e.target.checked }
                      }))
                    }
                    className="accent-[#0F172A]"
                  />
                  <span>Section Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={hp.clients.heading}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, clients: { ...cur.clients, heading: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    View All Link Label
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={hp.clients.view_all_text}
                      onChange={e =>
                        updateHomepage(cur => ({ ...cur, clients: { ...cur.clients, view_all_text: e.target.value } }))
                      }
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hp.clients.show_view_all}
                        onChange={e =>
                          updateHomepage(cur => ({
                            ...cur,
                            clients: { ...cur.clients, show_view_all: e.target.checked }
                          }))
                        }
                        className="accent-[#0F172A]"
                      />
                      Show
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Section Subtitle
                  </label>
                  <input
                    type="text"
                    value={hp.clients.subtitle}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, clients: { ...cur.clients, subtitle: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Client Entries ({sortedClients.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateHomepage(cur => ({
                        ...cur,
                        clients: {
                          ...cur.clients,
                          clients: [
                            ...cur.clients.clients,
                            {
                              id: `cli-${Date.now()}`,
                              name: 'New Industrial Client',
                              sector: 'Manufacturing',
                              location: 'India',
                              is_active: true,
                              order_index: cur.clients.clients.length + 1
                            }
                          ]
                        }
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] text-white rounded-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#E9A923]" />
                    Add Client
                  </button>
                </div>

                {sortedClients.map((client, idx) => (
                  <div
                    key={client.id}
                    draggable
                    onDragStart={() => handleDragStart('clients', idx)}
                    onDragOver={e => e.preventDefault()}
                    onDrop={() => handleDrop('clients', idx, reorderClients)}
                    className={`p-3.5 border rounded-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center ${
                      client.is_active ? 'border-slate-200 dark:border-slate-700' : 'border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="md:col-span-4 flex items-center gap-2">
                      <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                      <input
                        type="text"
                        value={client.name}
                        onChange={e =>
                          updateHomepage(cur => ({
                            ...cur,
                            clients: {
                              ...cur.clients,
                              clients: cur.clients.clients.map(c =>
                                c.id === client.id ? { ...c, name: e.target.value } : c
                              )
                            }
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        placeholder="Sector"
                        value={client.sector}
                        onChange={e =>
                          updateHomepage(cur => ({
                            ...cur,
                            clients: {
                              ...cur.clients,
                              clients: cur.clients.clients.map(c =>
                                c.id === client.id ? { ...c, sector: e.target.value } : c
                              )
                            }
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="text"
                        placeholder="Location"
                        value={client.location || ''}
                        onChange={e =>
                          updateHomepage(cur => ({
                            ...cur,
                            clients: {
                              ...cur.clients,
                              clients: cur.clients.clients.map(c =>
                                c.id === client.id ? { ...c, location: e.target.value } : c
                              )
                            }
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-1.5">
                      {client.logo_url && (
                        <img
                          src={client.logo_url}
                          alt={client.name}
                          className="h-6 max-w-[54px] object-contain border border-slate-200 rounded-sm px-1 bg-white"
                        />
                      )}
                      <label className="px-2 py-1 text-[11px] font-medium border border-slate-300 rounded-sm hover:bg-slate-50 cursor-pointer">
                        Logo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) {
                              processImageFile(file, 'Clients', `logo-${client.id}`, url => {
                                updateHomepage(cur => ({
                                  ...cur,
                                  clients: {
                                    ...cur.clients,
                                    clients: cur.clients.clients.map(c =>
                                      c.id === client.id ? { ...c, logo_url: url } : c
                                    )
                                  }
                                }));
                              });
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateHomepage(cur => ({
                            ...cur,
                            clients: {
                              ...cur.clients,
                              clients: cur.clients.clients.map(c =>
                                c.id === client.id ? { ...c, is_active: !c.is_active } : c
                              )
                            }
                          }))
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded-sm border cursor-pointer ${
                          client.is_active
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-100 border-slate-300 text-slate-600'
                        }`}
                      >
                        {client.is_active ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateHomepage(cur => ({
                            ...cur,
                            clients: {
                              ...cur.clients,
                              clients: cur.clients.clients
                                .filter(c => c.id !== client.id)
                                .map((c, k) => ({ ...c, order_index: k + 1 }))
                            }
                          }))
                        }
                        className="p-1 text-rose-600 border border-rose-200 rounded-sm hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL G: FINAL ENQUIRY CTA MANAGEMENT */}
          {/* ========================================================== */}
          {activePanel === 'final_cta' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Final Enquiry Call-to-Action Banner
                  </h3>
                  <p className="text-xs text-slate-500">
                    Closing conversion section positioned directly above the website footer.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hp.final_cta.is_enabled}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        final_cta: { ...cur.final_cta, is_enabled: e.target.checked }
                      }))
                    }
                    className="accent-[#0F172A]"
                  />
                  <span>Section Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Heading
                  </label>
                  <input
                    type="text"
                    value={hp.final_cta.heading}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, final_cta: { ...cur.final_cta, heading: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={hp.final_cta.description}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, final_cta: { ...cur.final_cta, description: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Button Text
                  </label>
                  <input
                    type="text"
                    value={hp.final_cta.button_text}
                    onChange={e =>
                      updateHomepage(cur => ({ ...cur, final_cta: { ...cur.final_cta, button_text: e.target.value } }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Button Destination
                  </label>
                  <select
                    value={hp.final_cta.button_target}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        final_cta: { ...cur.final_cta, button_target: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  >
                    {TARGET_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Secondary Button Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={hp.final_cta.secondary_button_text || ''}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        final_cta: { ...cur.final_cta, secondary_button_text: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Secondary Button Destination
                  </label>
                  <select
                    value={hp.final_cta.secondary_button_target || 'quote_modal'}
                    onChange={e =>
                      updateHomepage(cur => ({
                        ...cur,
                        final_cta: { ...cur.final_cta, secondary_button_target: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
                  >
                    {TARGET_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Banner Preview */}
              <div className="bg-[#0F172A] text-white p-6 rounded-sm border-t-2 border-[#E9A923] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-lg font-bold">{hp.final_cta.heading}</h4>
                  <p className="text-xs text-slate-300 mt-1">{hp.final_cta.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-4 py-2 bg-[#E9A923] text-[#0F172A] text-xs font-semibold rounded-sm">
                    {hp.final_cta.button_text}
                  </span>
                  {hp.final_cta.secondary_button_text && (
                    <span className="px-3.5 py-2 border border-white/40 text-white text-xs font-semibold rounded-sm">
                      {hp.final_cta.secondary_button_text}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL H: SECTION ORDERING */}
          {/* ========================================================== */}
          {activePanel === 'order' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  Homepage Section Order & Visibility
                </h3>
                <p className="text-xs text-slate-500">
                  Drag and drop sections or use arrows to reorder the public homepage flow. Footer always remains anchored at the bottom.
                </p>
              </div>

              <div className="space-y-2.5">
                {sortedSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={() => handleDragStart('section_order', idx)}
                    onDragOver={e => e.preventDefault()}
                    onDrop={() => handleDrop('section_order', idx, reorderHomepageSections)}
                    className={`flex items-center justify-between gap-3 p-3.5 border rounded-sm ${
                      sec.is_enabled
                        ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40'
                        : 'border-slate-200 bg-slate-50 dark:bg-slate-900/20 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                      <span className="text-xs font-mono text-slate-400">0{idx + 1}</span>
                      <span className="text-sm font-semibold text-[#0F172A] dark:text-white">{sec.label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={sec.key === 'hero'}
                        onClick={() =>
                          updateHomepage(cur => ({
                            ...cur,
                            section_order: cur.section_order.map(item =>
                              item.id === sec.id ? { ...item, is_enabled: !item.is_enabled } : item
                            )
                          }))
                        }
                        className={`px-2.5 py-1 text-xs font-semibold rounded-sm border cursor-pointer disabled:opacity-50 ${
                          sec.is_enabled
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-100 border-slate-300 text-slate-600'
                        }`}
                      >
                        {sec.key === 'hero' ? 'Always On' : sec.is_enabled ? 'Visible' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderHomepageSections(idx, idx - 1)}
                        className="p-1.5 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sortedSections.length - 1}
                        onClick={() => reorderHomepageSections(idx, idx + 1)}
                        className="p-1.5 border border-slate-200 rounded-sm disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PANEL I: FULL HOMEPAGE DRAFT PREVIEW */}
          {/* ========================================================== */}
          {activePanel === 'preview' && (
            <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                    Draft Homepage Preview
                  </span>
                  <span className="ml-2 text-[11px] text-slate-500">
                    (Unpublished draft changes are visible here only)
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-sm p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`p-1.5 rounded-sm cursor-pointer ${
                      previewViewport === 'desktop' ? 'bg-[#0F172A] text-white' : 'text-slate-500'
                    }`}
                    title="Desktop view"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('tablet')}
                    className={`p-1.5 rounded-sm cursor-pointer ${
                      previewViewport === 'tablet' ? 'bg-[#0F172A] text-white' : 'text-slate-500'
                    }`}
                    title="Tablet view"
                  >
                    <Tablet className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`p-1.5 rounded-sm cursor-pointer ${
                      previewViewport === 'mobile' ? 'bg-[#0F172A] text-white' : 'text-slate-500'
                    }`}
                    title="Mobile view"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-100 dark:bg-slate-950 overflow-x-auto">
                <div
                  className={`mx-auto bg-white border border-slate-300 shadow-sm overflow-hidden transition-all ${
                    previewViewport === 'desktop'
                      ? 'w-full'
                      : previewViewport === 'tablet'
                      ? 'max-w-[768px]'
                      : 'max-w-[390px]'
                  }`}
                >
                  <HomePage
                    websiteContent={draft}
                    services={services}
                    projects={projects}
                    indiaMapEntries={db.getPublishedIndiaMapEntries()}
                    onNavigate={() => {}}
                    onOpenQuoteModal={() => {}}
                    isPreview
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Media Library Picker Modal */}
      {mediaPickerCallback && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setMediaPickerCallback(null)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-700 rounded-md max-w-3xl w-full max-h-[80vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-[#0F172A] dark:text-white">Select Image from Media Library</h4>
                <p className="text-xs text-slate-500">{media.length} verified assets available</p>
              </div>
              <button
                type="button"
                onClick={() => setMediaPickerCallback(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-4">
              {media.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    mediaPickerCallback(item.url, item.name);
                    setMediaPickerCallback(null);
                  }}
                  className="text-left border border-slate-200 dark:border-slate-700 rounded-sm overflow-hidden hover:border-[#0F172A] transition-colors cursor-pointer group"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                    />
                  </div>
                  <div className="p-2.5">
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{item.category}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPublishConfirmOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-700 rounded-md max-w-md w-full p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <h4 className="text-base font-bold text-[#0F172A] dark:text-white">
              Publish Homepage Changes?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This will immediately replace the live public homepage at flashsolar.in with your current draft configuration and log the publication under <strong>{managerName}</strong>.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPublishConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-sm hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPublish}
                className="px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-sm hover:bg-[#1E293B] cursor-pointer"
              >
                Confirm & Publish Live
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discard Confirmation Modal */}
      {discardConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDiscardConfirmOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-700 rounded-md max-w-md w-full p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <h4 className="text-base font-bold text-[#0F172A] dark:text-white">
              Discard Unpublished Draft?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              All unpublished changes to the homepage draft will be lost and reverted to the currently published version.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDiscardConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-sm hover:bg-slate-50 cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscard}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-sm hover:bg-rose-700 cursor-pointer"
              >
                Discard Draft
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
