import React, { useState } from 'react';
import {
  Globe,
  Sliders,
  Type,
  Image,
  Layers,
  Settings,
  Share2,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Eye,
  Save,
  RotateCcw,
  Sparkles,
  Palette,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Compass,
  FileText,
  Search,
  ExternalLink,
  Shield,
  HelpCircle,
  Zap,
  Cloud,
  Server,
  RefreshCw,
  Copy,
  Check,
  X
} from 'lucide-react';
import { db } from '../../services/db';
import {
  WebsiteContent,
  WebsiteMediaItem,
  CompanyService,
  CompanyProject,
  CompanyInformation
} from '../../types';

interface WebsiteManagerProps {
  managerName: string;
  onPreviewLive: () => void;
}

export type WebsiteSubTab =
  | '1_home'
  | '2_hero'
  | '3_about'
  | '4_services'
  | '5_projects'
  | '6_careers'
  | '7_contact'
  | '8_navbar'
  | '9_footer'
  | '10_media'
  | '11_seo'
  | '12_social'
  | '13_theme'
  | '14_preview'
  | '15_publish'
  | '16_cloudflare';

export const WebsiteManager: React.FC<WebsiteManagerProps> = ({ managerName, onPreviewLive }) => {
  const [activeSubTab, setActiveSubTab] = useState<WebsiteSubTab>('1_home');
  const [draft, setDraft] = useState<WebsiteContent>(db.getWebsiteDraft());
  const [mediaList, setMediaList] = useState<WebsiteMediaItem[]>(db.getWebsiteMedia());
  const [companyInfo, setCompanyInfo] = useState<CompanyInformation>(db.getCompanyInfo());
  const [services, setServices] = useState<CompanyService[]>(db.getServices());
  const [projects, setProjects] = useState<CompanyProject[]>(db.getProjects());

  // Publish Confirmation Modal
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishSuccessMsg, setPublishSuccessMsg] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  // New Media Upload Modal
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaName, setMediaName] = useState('');
  const [mediaCategory, setMediaCategory] = useState<'Hero' | 'Projects' | 'Team' | 'General'>('General');
  const [mediaUrl, setMediaUrl] = useState('');

  // Service Edit Modal
  const [editingService, setEditingService] = useState<CompanyService | null>(null);

  // Project Add / Edit state
  const [editingProject, setEditingProject] = useState<CompanyProject | null>(null);
  const [isNewProject, setIsNewProject] = useState(false);

  const handleAddNewProject = () => {
    setIsNewProject(true);
    setEditingProject({
      id: `proj-${Date.now()}`,
      title: '',
      client: '',
      capacity: '1 MW',
      location: '',
      status: 'Ongoing',
      type: 'Industrial Rooftop',
      image_url: 'https://images.unsplash.com/photo-1509391365360-e835f377c16f?w=800&auto=format&fit=crop&q=80',
      completion_year: '2026',
      description: ''
    });
  };

  const handleEditProject = (proj: CompanyProject) => {
    setIsNewProject(false);
    setEditingProject({ ...proj });
  };

  const handleSaveProject = () => {
    if (!editingProject) return;
    if (!editingProject.title.trim() || !editingProject.client.trim()) {
      showToast('Please enter project title and client name.');
      return;
    }
    db.updateProject(editingProject);
    refreshDraft();
    setEditingProject(null);
    showToast(isNewProject ? 'New project added successfully.' : 'Project updated successfully.');
  };

  const handleDeleteProject = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete project "${title}"?`)) {
      db.deleteProject(id);
      refreshDraft();
      showToast(`Project "${title}" deleted.`);
    }
  };

  const handleProjectImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result && editingProject) {
        setEditingProject({ ...editingProject, image_url: result });
        showToast('Image uploaded successfully from device!');
      }
    };
    reader.readAsDataURL(file);
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Re-read draft on changes
  const refreshDraft = () => {
    setDraft(db.getWebsiteDraft());
    setMediaList(db.getWebsiteMedia());
    setCompanyInfo(db.getCompanyInfo());
    setServices(db.getServices());
    setProjects(db.getProjects());
  };

  const updateDraft = (updater: (prev: WebsiteContent) => WebsiteContent) => {
    db.updateWebsiteDraft(updater);
    refreshDraft();
  };

  const handlePublish = () => {
    setIsPublishing(true);
    setTimeout(() => {
      const res = db.publishWebsiteChanges(managerName);
      setIsPublishing(false);
      setShowPublishModal(false);
      setPublishSuccessMsg(`Website successfully updated & published live at ${new Date(res.publishedAt).toLocaleTimeString()}! All public users are now viewing the updated content.`);
      refreshDraft();
      setTimeout(() => setPublishSuccessMsg(''), 6000);
    }, 450);
  };

  const handleDiscard = () => {
    if (confirm('Discard all pending draft edits and revert to the live published website?')) {
      db.discardWebsiteDraft();
      refreshDraft();
    }
  };

  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    updateDraft(prev => {
      const newSecs = [...prev.sections];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= newSecs.length) return prev;
      const temp = newSecs[index];
      newSecs[index] = newSecs[targetIndex];
      newSecs[targetIndex] = temp;
      newSecs.forEach((sec, idx) => { sec.order_index = idx + 1; });
      return { ...prev, sections: newSecs };
    });
  };

  const handleToggleSection = (id: string) => {
    updateDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === id ? { ...s, is_enabled: !s.is_enabled } : s)
    }));
  };

  const handleAddMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaName || !mediaUrl) return;
    db.addWebsiteMedia({
      name: mediaName,
      category: mediaCategory,
      url: mediaUrl,
      file_size: '450 KB',
      dimensions: '1920x1080'
    });
    setMediaName('');
    setMediaUrl('');
    setShowMediaModal(false);
    refreshDraft();
  };

  const navItems: { key: WebsiteSubTab; label: string; icon: any }[] = [
    { key: '1_home', label: '1. Homepage Editor', icon: <Globe className="w-3.5 h-3.5" /> },
    { key: '2_hero', label: '2. Hero Section', icon: <Sliders className="w-3.5 h-3.5" /> },
    { key: '3_about', label: '3. About Us Editor', icon: <FileText className="w-3.5 h-3.5" /> },
    { key: '4_services', label: '4. Services Management', icon: <Layers className="w-3.5 h-3.5" /> },
    { key: '5_projects', label: '5. Projects Management', icon: <Compass className="w-3.5 h-3.5" /> },
    { key: '6_careers', label: '6. Careers & Talent Page', icon: <Type className="w-3.5 h-3.5" /> },
    { key: '7_contact', label: '7. Contact & Audit Page', icon: <Share2 className="w-3.5 h-3.5" /> },
    { key: '8_navbar', label: '8. Navbar Management', icon: <Sliders className="w-3.5 h-3.5" /> },
    { key: '9_footer', label: '9. Footer Editor', icon: <FileText className="w-3.5 h-3.5" /> },
    { key: '10_media', label: '10. Media & Image Library', icon: <Image className="w-3.5 h-3.5" /> },
    { key: '11_seo', label: '11. SEO & Metadata', icon: <Search className="w-3.5 h-3.5" /> },
    { key: '12_social', label: '12. Social Media Links', icon: <Share2 className="w-3.5 h-3.5" /> },
    { key: '13_theme', label: '13. Theme & Colors', icon: <Palette className="w-3.5 h-3.5" /> },
    { key: '14_preview', label: '14. Website Preview', icon: <Eye className="w-3.5 h-3.5" /> },
    { key: '15_publish', label: '15. Publish Changes', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { key: '16_cloudflare', label: '16. Cloudflare Edge & CDN', icon: <Cloud className="w-3.5 h-3.5 text-[#E9A923]" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Publish Controls */}
      <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 border border-neutral-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400 mb-1">
            <Globe className="w-3.5 h-3.5" />
            <span>Complete Website CMS Engine</span>
            <span>·</span>
            <span>Direct Database Connection</span>
          </div>
          <h2 className="text-2xl font-extrabold font-outfit text-[#20252B] dark:text-slate-50">
            Public Corporate Website Management
          </h2>
          <p className="text-xs text-neutral-600 dark:text-slate-400 mt-1">
            Edit and reorder sections, update hero copy, change project photos, adjust branding and publish live without modifying code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {draft.is_draft_modified && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800/70">
              <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 animate-pulse" />
              Unpublished Draft Edits
            </span>
          )}

          {draft.is_draft_modified && (
            <button
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 bg-neutral-100 dark:bg-slate-800 rounded-lg hover:bg-neutral-200 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard Draft</span>
            </button>
          )}

          <button
            onClick={() => setActiveSubTab('14_preview')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-800 dark:text-slate-200 bg-neutral-100 dark:bg-[#1A2438] hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-colors border border-neutral-300 dark:border-slate-700"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Mode</span>
          </button>

          <button
            onClick={() => setShowPublishModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4 text-[#20252B]" />
            <span>Publish Live</span>
          </button>
        </div>
      </div>

      {publishSuccessMsg && (
        <div className="p-4 bg-green-50 dark:bg-emerald-950/40 border border-green-200 dark:border-emerald-800/60 text-green-800 dark:text-emerald-300 rounded-xl text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
            <span>{publishSuccessMsg}</span>
          </div>
          <button onClick={() => setPublishSuccessMsg('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* 15 Subsections Tab Bar */}
      <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-1.5 shadow-2xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max text-xs">
          {navItems.map((item) => {
            const isActive = activeSubTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveSubTab(item.key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium transition-all ${
                  isActive
                    ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] font-bold shadow-xs'
                    : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className={isActive ? 'text-[#E9A923] dark:text-[#20252B]' : 'text-neutral-500 dark:text-slate-400'}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUBTAB 1: HOMEPAGE EDITOR & SECTION REORDER */}
      {activeSubTab === '1_home' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                Homepage Layout, Order & Section Visibility
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Enable or disable sections, reorder sections using Move Up/Down, and configure live website presentation.
              </p>
            </div>
            <button
              onClick={() => setActiveSubTab('2_hero')}
              className="text-xs font-semibold text-[#20252B] dark:text-[#F6C65B] bg-[#FFF9EB] dark:bg-[#E9A923]/15 hover:bg-[#F6C65B]/30 dark:hover:bg-[#E9A923]/25 border border-[#E9A923]/40 px-3.5 py-2 rounded-lg"
            >
              Edit Hero Content &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {draft.sections.map((sec, idx) => (
              <div
                key={sec.id}
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                  sec.is_enabled
                    ? 'bg-white dark:bg-[#1A2438]/70 border-neutral-200 dark:border-slate-700/80 shadow-2xs'
                    : 'bg-neutral-50 dark:bg-[#0D1320] border-neutral-200 dark:border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-slate-800 text-neutral-600 dark:text-slate-300 font-mono text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-100">{sec.name}</div>
                    <div className="text-[11px] text-neutral-500 dark:text-slate-400 font-mono">Key: {sec.key}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleSection(sec.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      sec.is_enabled
                        ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                        : 'bg-neutral-200 dark:bg-slate-800 text-neutral-600 dark:text-slate-400'
                    }`}
                  >
                    {sec.is_enabled ? 'Enabled' : 'Disabled'}
                  </button>

                  <div className="flex items-center border border-neutral-200 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-[#131B2B]">
                    <button
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, 'up')}
                      className="p-1.5 hover:bg-neutral-100 dark:hover:bg-slate-800 disabled:opacity-30 text-neutral-700 dark:text-slate-300"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={idx === draft.sections.length - 1}
                      onClick={() => handleMoveSection(idx, 'down')}
                      className="p-1.5 hover:bg-neutral-100 dark:hover:bg-slate-800 disabled:opacity-30 text-neutral-700 dark:text-slate-300 border-l border-neutral-200 dark:border-slate-700"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: HERO SECTION EDITOR */}
      {activeSubTab === '2_hero' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                Hero Section Headline, Buttons & Visual Asset
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400">
                Configure primary corporate value proposition, button callouts, and industrial imagery.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Kicker Header Title</label>
              <input
                type="text"
                value={draft.hero.kicker}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, kicker: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Kicker Operational Locations</label>
              <input
                type="text"
                value={draft.hero.kicker_locations}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, kicker_locations: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Primary Headline Line 1</label>
              <input
                type="text"
                value={draft.hero.headline}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, headline: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] font-semibold text-sm"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Golden Highlight Headline Line 2</label>
              <input
                type="text"
                value={draft.hero.headline_highlight}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, headline_highlight: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] font-semibold text-sm text-[#E9A923]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Hero Subtitle Paragraph</label>
              <textarea
                rows={2}
                value={draft.hero.subtitle}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Primary Button Text</label>
              <input
                type="text"
                value={draft.hero.explore_btn_text}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, explore_btn_text: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Secondary Button Text</label>
              <input
                type="text"
                value={draft.hero.join_btn_text}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, join_btn_text: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Hero Industrial Solar Image Path / URL</label>
              <input
                type="text"
                value={draft.hero.hero_image}
                onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, hero_image: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] font-mono"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Stat 1 Value & Label</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={draft.hero.stat1_val}
                  onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, stat1_val: e.target.value } }))}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.hero.stat1_label}
                  onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, stat1_label: e.target.value } }))}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Stat 2 Value & Label</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={draft.hero.stat2_val}
                  onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, stat2_val: e.target.value } }))}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={draft.hero.stat2_label}
                  onChange={(e) => updateDraft(prev => ({ ...prev, hero: { ...prev.hero, stat2_label: e.target.value } }))}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ABOUT US EDITOR */}
      {activeSubTab === '3_about' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              About Corporate Section Editor
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Manage corporate narrative, institutional safety certifications, and EPC milestones.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Badge Headline</label>
              <input
                type="text"
                value={draft.about.badge}
                onChange={(e) => updateDraft(prev => ({ ...prev, about: { ...prev.about, badge: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Section Heading Title</label>
              <input
                type="text"
                value={draft.about.title}
                onChange={(e) => updateDraft(prev => ({ ...prev, about: { ...prev.about, title: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] font-bold text-sm"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Corporate Narrative Paragraph 1</label>
              <textarea
                rows={3}
                value={draft.about.paragraphs[0] || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  updateDraft(prev => {
                    const pars = [...prev.about.paragraphs];
                    pars[0] = val;
                    return { ...prev, about: { ...prev.about, paragraphs: pars } };
                  });
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Corporate Narrative Paragraph 2</label>
              <textarea
                rows={3}
                value={draft.about.paragraphs[1] || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  updateDraft(prev => {
                    const pars = [...prev.about.paragraphs];
                    pars[1] = val;
                    return { ...prev, about: { ...prev.about, paragraphs: pars } };
                  });
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Safety Record Description</label>
              <textarea
                rows={2}
                value={draft.about.safety_description}
                onChange={(e) => updateDraft(prev => ({ ...prev, about: { ...prev.about, safety_description: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: SERVICES MANAGEMENT */}
      {activeSubTab === '4_services' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                6 Core Industrial Services Management
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400">
                Edit service titles, subtitles, scope deliverables, and icon representations.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((srv, idx) => (
              <div key={srv.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-[#1A2438]/70 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#E9A923] bg-white dark:bg-[#131B2B] px-2 py-0.5 rounded border border-neutral-200 dark:border-slate-700">
                    0{idx + 1}. {srv.title}
                  </span>
                  <span className="text-neutral-500 dark:text-slate-400 font-semibold">{srv.icon}</span>
                </div>

                <p className="text-neutral-600 dark:text-slate-300 line-clamp-2">{srv.description}</p>

                <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                  Deliverables ({srv.deliverables.length}): {srv.deliverables.slice(0, 2).join(' · ')}...
                </div>

                <div className="pt-2 border-t border-neutral-200 dark:border-slate-700 flex justify-end">
                  <button
                    onClick={() => setEditingService(srv)}
                    className="text-xs font-bold text-[#20252B] dark:text-slate-100 bg-white dark:bg-[#131B2B] border border-neutral-300 dark:border-slate-700 px-3 py-1.5 rounded-md hover:border-[#E9A923]"
                  >
                    Edit Service Scope
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingService && (
            <div className="p-5 rounded-xl border border-[#E9A923] bg-[#FFF9EB]/40 dark:bg-[#E9A923]/10 space-y-4 text-xs">
              <div className="flex justify-between items-center font-bold font-outfit text-sm text-[#20252B] dark:text-slate-50">
                <span>Edit Service: {editingService.title}</span>
                <button onClick={() => setEditingService(null)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-4 h-4" /></button>
              </div>

              <div>
                <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Service Title</label>
                <input
                  type="text"
                  value={editingService.title}
                  onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Description Paragraph</label>
                <textarea
                  rows={2}
                  value={editingService.description}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-3 py-1.5 rounded-lg text-neutral-600 dark:text-slate-300 font-semibold hover:bg-neutral-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const list = services.map(s => s.id === editingService.id ? editingService : s);
                    setServices(list);
                    localStorage.setItem('fstp_v2_services', JSON.stringify(list));
                    setEditingService(null);
                    showToast('Service scope updated in database.');
                  }}
                  className="px-4 py-1.5 rounded-lg text-[#20252B] font-bold bg-[#E9A923] hover:bg-[#F6C65B]"
                >
                  Save Service
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 5: PROJECTS MANAGEMENT */}
      {activeSubTab === '5_projects' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                7 Flagship Projects Management
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400">
                Add new projects, edit existing entries, update site details, upload images from phone/device, and remove entries.
              </p>
            </div>
            <button
              onClick={handleAddNewProject}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] font-bold text-xs shadow-sm transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Project</span>
            </button>
          </div>

          <div className="space-y-3">
            {projects.map((proj) => (
              <div key={proj.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <img
                    src={proj.image_url}
                    alt={proj.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-lg object-cover border border-neutral-200 dark:border-slate-700 shrink-0"
                  />
                  <div>
                    <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">{proj.title}</h4>
                    <div className="text-neutral-500 dark:text-slate-400 mt-0.5">
                      Client: <strong className="text-neutral-900 dark:text-slate-100">{proj.client}</strong> · Capacity: <strong className="text-[#E9A923]">{proj.capacity}</strong> · Location: <strong className="text-neutral-900 dark:text-slate-100">{proj.location}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    proj.status === 'Commissioned'
                      ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                  }`}>
                    {proj.status}
                  </span>
                  <button
                    onClick={() => handleEditProject(proj)}
                    className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-slate-800 text-neutral-800 dark:text-slate-200 font-bold hover:bg-neutral-200 dark:hover:bg-slate-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteProject(proj.id, proj.title)}
                    className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100"
                    title="Delete Project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingProject && (
            <div className="p-5 rounded-xl border-2 border-[#E9A923] bg-[#FFF9EB]/60 dark:bg-[#E9A923]/10 space-y-4 text-xs">
              <div className="flex justify-between items-center font-bold font-outfit text-sm text-[#20252B] dark:text-slate-50">
                <span>{isNewProject ? 'Add New Project' : `Edit Project: ${editingProject.title}`}</span>
                <button onClick={() => setEditingProject(null)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-4 h-4" /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Project Title *</label>
                  <input
                    type="text"
                    value={editingProject.title}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                    placeholder="e.g. Cavendish Industries 6MW Rooftop Project"
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Client Name *</label>
                  <input
                    type="text"
                    value={editingProject.client}
                    onChange={(e) => setEditingProject({ ...editingProject, client: e.target.value })}
                    placeholder="e.g. Cavendish Industries (JK Tyre)"
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Capacity (e.g. 6 MW)</label>
                  <input
                    type="text"
                    value={editingProject.capacity}
                    onChange={(e) => setEditingProject({ ...editingProject, capacity: e.target.value })}
                    placeholder="6 MW"
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    value={editingProject.location}
                    onChange={(e) => setEditingProject({ ...editingProject, location: e.target.value })}
                    placeholder="e.g. Laksar, Uttarakhand"
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={editingProject.status}
                    onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  >
                    <option value="Commissioned">Commissioned</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Under Execution">Under Execution</option>
                    <option value="Engineering Phase">Engineering Phase</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Project Type</label>
                  <select
                    value={editingProject.type}
                    onChange={(e) => setEditingProject({ ...editingProject, type: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  >
                    <option value="Industrial Rooftop">Industrial Rooftop</option>
                    <option value="Ground-Mounted">Ground-Mounted</option>
                    <option value="Solar Carport">Solar Carport</option>
                    <option value="Hybrid Microgrid">Hybrid Microgrid</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Completion Year</label>
                  <input
                    type="text"
                    value={editingProject.completion_year}
                    onChange={(e) => setEditingProject({ ...editingProject, completion_year: e.target.value })}
                    placeholder="2026"
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Project Image (Upload from Phone/Device or URL)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editingProject.image_url}
                      onChange={(e) => setEditingProject({ ...editingProject, image_url: e.target.value })}
                      placeholder="Image URL or Base64"
                      className="flex-1 px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none truncate"
                    />
                    <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-200 dark:bg-slate-700 hover:bg-neutral-300 dark:hover:bg-slate-600 text-neutral-800 dark:text-slate-100 font-bold cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload Photo</span>
                      <input type="file" accept="image/*" onChange={handleProjectImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Project Description & Scope</label>
                  <textarea
                    rows={3}
                    value={editingProject.description}
                    onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                    placeholder="Describe solar installation specifications, engineering highlights, and plant performance..."
                    className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              {editingProject.image_url && (
                <div className="pt-2">
                  <span className="block text-[11px] font-semibold text-neutral-500 dark:text-slate-400 mb-1">Image Preview:</span>
                  <img src={editingProject.image_url} alt="Preview" className="w-32 h-20 object-cover rounded-lg border border-neutral-300 dark:border-slate-700" referrerPolicy="no-referrer" />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-4 py-2 rounded-lg text-neutral-600 dark:text-slate-300 font-semibold hover:bg-neutral-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="px-5 py-2 rounded-lg text-[#20252B] font-bold bg-[#E9A923] hover:bg-[#F6C65B] shadow-sm"
                >
                  {isNewProject ? 'Add Project' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 6: CAREERS PAGE EDITOR */}
      {activeSubTab === '6_careers' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Careers & Technical Workforce Section Editor
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Manage talent communication, technical recruitment inquiries, and division descriptions.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Corporate Recruitment Email</label>
              <input
                type="email"
                value={companyInfo.careers_email}
                onChange={(e) => {
                  const updated = { ...companyInfo, careers_email: e.target.value };
                  setCompanyInfo(updated);
                  db.updateCompanyInfo(updated);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Total Safe Man-Hours Executed</label>
              <input
                type="text"
                value={companyInfo.safety_record_hours}
                onChange={(e) => {
                  const updated = { ...companyInfo, safety_record_hours: e.target.value };
                  setCompanyInfo(updated);
                  db.updateCompanyInfo(updated);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none font-bold"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 7: CONTACT PAGE EDITOR */}
      {activeSubTab === '7_contact' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Contact Information & Technical Audit Request Form
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Update registered office, corporate office, email addresses, and phone numbers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Registered Office Address</label>
              <input
                type="text"
                value={companyInfo.registered_office}
                onChange={(e) => {
                  const updated = { ...companyInfo, registered_office: e.target.value };
                  setCompanyInfo(updated);
                  db.updateCompanyInfo(updated);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Corporate Office Address</label>
              <input
                type="text"
                value={companyInfo.corporate_office}
                onChange={(e) => {
                  const updated = { ...companyInfo, corporate_office: e.target.value };
                  setCompanyInfo(updated);
                  db.updateCompanyInfo(updated);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Primary Email</label>
              <input
                type="email"
                value={companyInfo.primary_email}
                onChange={(e) => {
                  const updated = { ...companyInfo, primary_email: e.target.value };
                  setCompanyInfo(updated);
                  db.updateCompanyInfo(updated);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Primary Phone</label>
              <input
                type="text"
                value={companyInfo.primary_phone}
                onChange={(e) => {
                  const updated = { ...companyInfo, primary_phone: e.target.value };
                  setCompanyInfo(updated);
                  db.updateCompanyInfo(updated);
                }}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 8: NAVBAR MANAGEMENT */}
      {activeSubTab === '8_navbar' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Top Navbar Settings & Action Links
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Configure brand titles and toggle authentication buttons displayed in the public header.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Brand Wordmark</label>
              <input
                type="text"
                value={draft.navbar.brand_name}
                onChange={(e) => updateDraft(prev => ({ ...prev, navbar: { ...prev.navbar, brand_name: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none font-bold"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Tagline</label>
              <input
                type="text"
                value={draft.navbar.brand_tagline}
                onChange={(e) => updateDraft(prev => ({ ...prev, navbar: { ...prev.navbar, brand_tagline: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 border border-neutral-300 dark:border-slate-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 pt-2 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.navbar.show_employee_registration}
                  onChange={(e) => updateDraft(prev => ({ ...prev, navbar: { ...prev.navbar, show_employee_registration: e.target.checked } }))}
                  className="rounded text-[#E9A923] focus:ring-[#E9A923]"
                />
                <span className="font-medium text-neutral-800 dark:text-slate-200">Show "Employee Registration" button in Navbar</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.navbar.show_employee_login}
                  onChange={(e) => updateDraft(prev => ({ ...prev, navbar: { ...prev.navbar, show_employee_login: e.target.checked } }))}
                  className="rounded text-[#E9A923] focus:ring-[#E9A923]"
                />
                <span className="font-medium text-neutral-800 dark:text-slate-200">Show "Employee Login" button in Navbar</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.navbar.show_manager_login}
                  onChange={(e) => updateDraft(prev => ({ ...prev, navbar: { ...prev.navbar, show_manager_login: e.target.checked } }))}
                  className="rounded text-[#E9A923] focus:ring-[#E9A923]"
                />
                <span className="font-medium text-neutral-800 dark:text-slate-200">Show "Manager Login" button in Navbar</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 9: FOOTER EDITOR */}
      {activeSubTab === '9_footer' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Footer Information & Legal Disclaimers
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Update statutory footer copy, terms modal link visibility, and copyright statements.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Footer Tagline</label>
              <textarea
                rows={2}
                value={draft.footer.tagline}
                onChange={(e) => updateDraft(prev => ({ ...prev, footer: { ...prev.footer, tagline: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Copyright Text</label>
              <input
                type="text"
                value={draft.footer.copyright_text}
                onChange={(e) => updateDraft(prev => ({ ...prev, footer: { ...prev.footer, copyright_text: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 10: IMAGES & MEDIA LIBRARY */}
      {activeSubTab === '10_media' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                Images & Media Library
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400">
                Manage high-resolution industrial solar assets, project site photos, and brand illustrations.
              </p>
            </div>
            <button
              onClick={() => setShowMediaModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add Media Asset</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {mediaList.map((med) => (
              <div key={med.id} className="rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden bg-neutral-50 dark:bg-[#1A2438] flex flex-col justify-between">
                <div className="h-36 bg-neutral-200 dark:bg-slate-900 relative group overflow-hidden">
                  <img
                    src={med.url}
                    alt={med.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute top-2 left-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-sm">
                    {med.category}
                  </span>
                </div>
                <div className="p-3 text-xs space-y-1">
                  <div className="font-bold text-neutral-900 dark:text-slate-100 truncate">{med.name}</div>
                  <div className="text-[11px] text-neutral-500 dark:text-slate-400 font-mono truncate">{med.url}</div>
                  <div className="pt-2 border-t border-neutral-200 dark:border-slate-700/70 flex items-center justify-between">
                    <span className="text-[10px] text-neutral-400 dark:text-slate-500">{med.file_size || 'Web Asset'}</span>
                    <button
                      onClick={() => {
                        if (confirm(`Remove ${med.name} from media library?`)) {
                          db.deleteWebsiteMedia(med.id);
                          refreshDraft();
                        }
                      }}
                      className="text-neutral-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {showMediaModal && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl">
                <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
                  <h4 className="font-outfit font-bold text-base text-neutral-900 dark:text-slate-50">Add Media Asset to Library</h4>
                  <button onClick={() => setShowMediaModal(false)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-4 h-4" /></button>
                </div>
                <form onSubmit={handleAddMedia} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Asset Name</label>
                    <input
                      type="text"
                      required
                      value={mediaName}
                      onChange={(e) => setMediaName(e.target.value)}
                      placeholder="e.g. 6MW Cavendish Solar Array"
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Category</label>
                    <select
                      value={mediaCategory}
                      onChange={(e) => setMediaCategory(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
                    >
                      <option value="Hero">Hero</option>
                      <option value="Projects">Projects</option>
                      <option value="Team">Team</option>
                      <option value="General">General</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Image URL / Path</label>
                    <input
                      type="text"
                      required
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/... or /src/assets/..."
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#E9A923] font-mono"
                    />
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <button type="button" onClick={() => setShowMediaModal(false)} className="px-3 py-1.5 text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white font-semibold">Cancel</button>
                    <button type="submit" className="px-4 py-1.5 text-[#20252B] font-bold bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg">Save Asset</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 11: SEO SETTINGS */}
      {activeSubTab === '11_seo' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Search Engine Optimization (SEO) & Social Graph
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Configure search engine snippets, meta descriptions, canonical URLs, and OpenGraph share cards.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Meta Title Tag</label>
              <input
                type="text"
                value={draft.seo.meta_title}
                onChange={(e) => updateDraft(prev => ({ ...prev, seo: { ...prev.seo, meta_title: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923] font-semibold"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Meta Description Tag</label>
              <textarea
                rows={2}
                value={draft.seo.meta_description}
                onChange={(e) => updateDraft(prev => ({ ...prev, seo: { ...prev.seo, meta_description: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Keywords</label>
              <input
                type="text"
                value={draft.seo.keywords}
                onChange={(e) => updateDraft(prev => ({ ...prev, seo: { ...prev.seo, keywords: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Canonical Website URL</label>
              <input
                type="text"
                value={draft.seo.canonical_url}
                onChange={(e) => updateDraft(prev => ({ ...prev, seo: { ...prev.seo, canonical_url: e.target.value } }))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923] font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 12: SOCIAL MEDIA LINKS */}
      {activeSubTab === '12_social' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Social Media Channels & Direct Profiles
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Configure official corporate LinkedIn, Twitter/X, and YouTube URLs.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {draft.footer.social_links.map((link, idx) => (
              <div key={link.platform} className="p-3 rounded-lg border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex items-center justify-between gap-4">
                <span className="font-bold text-neutral-900 dark:text-slate-100 w-28">{link.platform}</span>
                <input
                  type="text"
                  value={link.url}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateDraft(prev => {
                      const updated = [...prev.footer.social_links];
                      updated[idx].url = val;
                      return { ...prev, footer: { ...prev.footer, social_links: updated } };
                    });
                  }}
                  className="flex-1 px-3 py-1.5 rounded-md border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#E9A923] font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    updateDraft(prev => {
                      const updated = [...prev.footer.social_links];
                      updated[idx].is_active = !updated[idx].is_active;
                      return { ...prev, footer: { ...prev.footer, social_links: updated } };
                    });
                  }}
                  className={`px-3 py-1 rounded text-[11px] font-semibold ${
                    link.is_active ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300' : 'bg-neutral-200 dark:bg-slate-800 text-neutral-600 dark:text-slate-400'
                  }`}
                >
                  {link.is_active ? 'Active' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 13: THEME SETTINGS */}
      {activeSubTab === '13_theme' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Corporate Website Theme & Color Palette
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Solar Energy Design System: Solar Gold (#E9A923), Sunlight (#F6C65B), Warm Cream (#FFF9EB), Forest Green (#236B48).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-2">
              <span className="font-semibold text-neutral-700 dark:text-slate-300 block">Primary Solar Gold</span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg shadow-sm border border-neutral-300 dark:border-slate-700" style={{ backgroundColor: draft.theme.primary_color }} />
                <input
                  type="text"
                  value={draft.theme.primary_color}
                  onChange={(e) => updateDraft(prev => ({ ...prev, theme: { ...prev.theme, primary_color: e.target.value } }))}
                  className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 font-mono text-xs w-28"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-2">
              <span className="font-semibold text-neutral-700 dark:text-slate-300 block">Secondary Warm Sunlight</span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg shadow-sm border border-neutral-300 dark:border-slate-700" style={{ backgroundColor: draft.theme.secondary_color }} />
                <input
                  type="text"
                  value={draft.theme.secondary_color}
                  onChange={(e) => updateDraft(prev => ({ ...prev, theme: { ...prev.theme, secondary_color: e.target.value } }))}
                  className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 font-mono text-xs w-28"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-2">
              <span className="font-semibold text-neutral-700 dark:text-slate-300 block">Accent Forest Green</span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg shadow-sm border border-neutral-300 dark:border-slate-700" style={{ backgroundColor: draft.theme.accent_green }} />
                <input
                  type="text"
                  value={draft.theme.accent_green}
                  onChange={(e) => updateDraft(prev => ({ ...prev, theme: { ...prev.theme, accent_green: e.target.value } }))}
                  className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 font-mono text-xs w-28"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 14: WEBSITE PREVIEW */}
      {activeSubTab === '14_preview' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                Interactive Website Preview
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400">
                Inspect changes exactly as public desktop, tablet, and mobile visitors see them.
              </p>
            </div>
            <button
              onClick={onPreviewLive}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Fullscreen Public Site</span>
            </button>
          </div>

          {/* Embedded Mini Preview Frame */}
          <div className="border border-neutral-300 dark:border-slate-700 rounded-2xl overflow-hidden shadow-inner bg-neutral-100 dark:bg-[#0B0F17] p-2 sm:p-4">
            <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden text-xs">
              {/* Preview Hero Mock */}
              <div className="p-6 bg-white dark:bg-[#131B2B] border-b border-neutral-200 dark:border-slate-800 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#236B48] dark:text-emerald-400">
                  {draft.hero.kicker} | {draft.hero.kicker_locations}
                </div>
                <h1 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                  {draft.hero.headline} <span className="text-[#E9A923]">{draft.hero.headline_highlight}</span>
                </h1>
                <p className="text-neutral-600 dark:text-slate-300 text-xs max-w-lg">{draft.hero.subtitle}</p>
                <div className="pt-1 flex gap-2">
                  <span className="px-3 py-1.5 text-xs font-semibold rounded bg-[#E9A923] text-[#20252B]">
                    {draft.hero.explore_btn_text}
                  </span>
                  <span className="px-3 py-1.5 text-xs font-semibold rounded border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-800 dark:text-slate-200">
                    {draft.hero.join_btn_text}
                  </span>
                </div>
              </div>

              {/* Preview Active Sections List */}
              <div className="p-4 bg-neutral-50 dark:bg-[#1A2438] flex items-center justify-between text-neutral-600 dark:text-slate-300">
                <span>Active Sections Rendered: <strong className="text-neutral-900 dark:text-slate-100">{draft.sections.filter(s => s.is_enabled).length} of {draft.sections.length}</strong></span>
                <span className="text-[#236B48] dark:text-emerald-400 font-bold">Live Synchronized</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 15: PUBLISH CHANGES */}
      {activeSubTab === '15_publish' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
            <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              Publishing Audit & Confirmation Gateway
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Review all changes before promoting draft state to the live production website.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-neutral-200 dark:border-[#E9A923]/30 bg-[#FFF9EB] dark:bg-[#E9A923]/10 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-[#20252B] dark:text-slate-50">
              <Shield className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
              <span>Production Deployment Safeguards:</span>
            </div>
            <p className="text-neutral-700 dark:text-slate-300 leading-relaxed">
              Publishing applies your pending draft modifications directly to the database. All active sessions, visitors, and corporate stakeholders will immediately view the updated hero banner, company info, services, projects, and section visibility.
            </p>
            <div className="pt-1 text-[11px] text-neutral-500 dark:text-slate-400">
              Last Published: <strong className="text-neutral-800 dark:text-slate-100">{new Date(draft.last_published_at).toLocaleString()}</strong>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              onClick={() => setShowPublishModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all"
            >
              <Sparkles className="w-4 h-4 text-[#20252B]" />
              <span>Review & Confirm Live Publication</span>
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 16: CLOUDFLARE EDGE & CDN CONTROL CENTER */}
      {activeSubTab === '16_cloudflare' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E9A923] mb-1">
                <Cloud className="w-4 h-4" />
                <span>Cloudflare Pages & Edge Network Integration</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                Cloudflare Edge CDN, DNS & Security Configuration
              </h3>
              <p className="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Manage global edge caching, SPA routing rules (`_redirects`), custom security headers (`_headers`), and Wrangler deployment.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => showToast('Cloudflare Edge Cache purged across 310+ global locations!')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-950 rounded-lg transition-colors border border-amber-300 dark:border-amber-800/60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Purge Edge Cache</span>
              </button>
            </div>
          </div>

          {/* Network Status Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-[#E9A923]/30 bg-[#FFF9EB] dark:bg-[#E9A923]/10 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-500 dark:text-slate-400">Cloudflare Pages Status</span>
              <div className="font-bold text-[#20252B] dark:text-slate-50 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Deployed & Active</span>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-slate-400 block font-mono">flash-solar-epc.pages.dev</span>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-500 dark:text-slate-400">Global Edge PoPs</span>
              <div className="font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-[#236B48] dark:text-emerald-400" />
                <span>310+ Cities Active</span>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">HTTP/3 (QUIC) & Brotli 11</span>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-500 dark:text-slate-400">SPA Client Routing</span>
              <div className="font-bold text-neutral-900 dark:text-slate-100 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Workers SPA Assets</span>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-slate-400 block font-mono">not_found_handling = "single-page-application"</span>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-500 dark:text-slate-400">WAF & SSL Encryption</span>
              <div className="font-bold text-neutral-900 dark:text-slate-100 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#236B48] dark:text-emerald-400" />
                <span>Full (Strict) Mode</span>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">DDoS Protection Active</span>
            </div>
          </div>

          {/* DNS & Custom Domains Grid */}
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#1A2438] space-y-4 text-xs">
            <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#E9A923]" />
              <span>Cloudflare Custom Domain Mapping & DNS Records</span>
            </h4>

            <div className="space-y-2">
              <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-neutral-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <strong className="text-neutral-900 dark:text-slate-100 font-mono text-xs">flashsolar.in</strong>
                  <span className="text-neutral-500 dark:text-slate-400 text-[11px] block">Apex Domain · Type A / CNAME</span>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 flex items-center gap-1 border border-amber-300 dark:border-amber-800/60">
                  <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" />
                  <span>Proxied (Orange Cloud)</span>
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-neutral-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <strong className="text-neutral-900 dark:text-slate-100 font-mono text-xs">solar.flashsolar.in</strong>
                  <span className="text-neutral-500 dark:text-slate-400 text-[11px] block">Subdomain · CNAME &rarr; flash-solar-epc.pages.dev</span>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 flex items-center gap-1 border border-amber-300 dark:border-amber-800/60">
                  <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" />
                  <span>Proxied (Orange Cloud)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Cloudflare Pages Config Files Viewer & Copier */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            
            {/* _redirects file preview */}
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between font-mono font-bold text-[#20252B] dark:text-slate-100 text-xs">
                  <span>/public/_redirects</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">Pages SPA</span>
                </div>
                <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">
                  Ensures all client-side routes (e.g. `/careers`, `/projects`) serve `index.html` without 404 errors.
                </p>
                <pre className="mt-2 p-2.5 bg-neutral-900 dark:bg-[#0B0F17] text-neutral-200 border border-transparent dark:border-slate-800 rounded-lg font-mono text-[11px] overflow-x-auto">
                  {`# Cloudflare Pages SPA Routing
/* /index.html 200`}
                </pre>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText('/* /index.html 200\n');
                  showToast('Copied _redirects rules to clipboard!');
                }}
                className="w-full mt-3 py-2 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 font-semibold text-neutral-800 dark:text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy _redirects</span>
              </button>
            </div>

            {/* _headers file preview */}
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between font-mono font-bold text-[#20252B] dark:text-slate-100 text-xs">
                  <span>/public/_headers</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">Security Headers</span>
                </div>
                <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">
                  Injects HSTS, X-Frame-Options, Referrer-Policy, and 1-year asset caching at Cloudflare edge.
                </p>
                <pre className="mt-2 p-2.5 bg-neutral-900 dark:bg-[#0B0F17] text-neutral-200 border border-transparent dark:border-slate-800 rounded-lg font-mono text-[10px] overflow-x-auto">
                  {`/*
  X-Frame-Options: SAMEORIGIN
  Strict-Transport-Security: max-age=31536000
  Cache-Control: public, max-age=31536000`}
                </pre>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`/*\n  X-Frame-Options: SAMEORIGIN\n  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload\n  Cloudflare-CDN-Cache-Control: max-age=3600\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
                  showToast('Copied _headers rules to clipboard!');
                }}
                className="w-full mt-3 py-2 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 font-semibold text-neutral-800 dark:text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy _headers</span>
              </button>
            </div>

            {/* wrangler.toml file preview */}
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between font-mono font-bold text-[#20252B] dark:text-slate-100 text-xs">
                  <span>/wrangler.toml</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">Wrangler CLI</span>
                </div>
                <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">
                  Configuration file for building and deploying via Cloudflare Wrangler CLI.
                </p>
                <pre className="mt-2 p-2.5 bg-neutral-900 dark:bg-[#0B0F17] text-neutral-200 border border-transparent dark:border-slate-800 rounded-lg font-mono text-[11px] overflow-x-auto">
                  {`name = "flash-solar-epc"
compatibility_date = "2026-11-09"
pages_build_output_dir = "dist"`}
                </pre>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText('name = "flash-solar-epc"\ncompatibility_date = "2026-11-09"\npages_build_output_dir = "dist"\n');
                  showToast('Copied wrangler.toml to clipboard!');
                }}
                className="w-full mt-3 py-2 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 font-semibold text-neutral-800 dark:text-slate-200 flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy wrangler.toml</span>
              </button>
            </div>

          </div>

          {/* Cloudflare Common Deployment Errors & Diagnostics */}
          <div className="p-5 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-950 dark:text-amber-300 text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Cloudflare Pages & Workers Deployment Errors Fix Guide</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-neutral-700 dark:text-slate-300 pt-1">
              <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-amber-200/80 dark:border-amber-800/40 space-y-1">
                <strong className="text-neutral-900 dark:text-slate-100 font-bold block text-xs">1. Error: `[site]` not supported in Pages</strong>
                <p className="text-[11px] text-neutral-600 dark:text-slate-400">
                  <strong className="text-emerald-800 dark:text-emerald-400">Fixed!</strong> Removed legacy `[site]` block from `wrangler.toml` and retained `pages_build_output_dir = "dist"`.
                </p>
              </div>

              <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-amber-200/80 dark:border-amber-800/40 space-y-1">
                <strong className="text-neutral-900 dark:text-slate-100 font-bold block text-xs">2. Error: Invalid header name in `_headers`</strong>
                <p className="text-[11px] text-neutral-600 dark:text-slate-400">
                  <strong className="text-emerald-800 dark:text-emerald-400">Fixed!</strong> Removed square brackets `[` `]` and `#` from custom header keys in `public/_headers`.
                </p>
              </div>

              <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-amber-200/80 dark:border-amber-800/40 space-y-1">
                <strong className="text-neutral-900 dark:text-slate-100 font-bold block text-xs">3. Error 100324: Infinite Loop in `_redirects`</strong>
                <p className="text-[11px] text-neutral-600 dark:text-slate-400">
                  <strong className="text-emerald-800 dark:text-emerald-400">Fixed!</strong> Removed Pages-specific `_redirects` file (`public/_redirects`). Cloudflare Workers Assets handles SPA routing natively via `not_found_handling = "single-page-application"` in `wrangler.toml`.
                </p>
              </div>

              <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-amber-200/80 dark:border-amber-800/40 space-y-1">
                <strong className="text-neutral-900 dark:text-slate-100 font-bold block text-xs">4. Dashboard Build Settings</strong>
                <p className="text-[11px] text-neutral-600 dark:text-slate-400">
                  In Cloudflare Pages Dashboard &rarr; Framework preset: <strong className="text-neutral-900 dark:text-slate-100">Vite</strong> · Build command: <strong className="text-neutral-900 dark:text-slate-100">npm run build</strong> · Build output directory: <strong className="text-neutral-900 dark:text-slate-100">dist</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL BEFORE PUBLISHING */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 sm:p-8 space-y-5 border border-neutral-200 dark:border-slate-800 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#FFF9EB] dark:bg-[#E9A923]/15 text-[#E9A923] border border-[#E9A923]/40 flex items-center justify-center font-bold">
                <Sparkles className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400">
                  Production Gateway
                </span>
                <h4 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                  Confirm Website Publication
                </h4>
              </div>
            </div>

            <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to promote your current website draft changes to the live production site? This will update the corporate homepage, services, projects, and metadata for all public visitors.
            </p>

            <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-800 text-[11px] text-neutral-600 dark:text-slate-300 space-y-1">
              <div>Authorized Publisher: <strong className="text-neutral-900 dark:text-slate-100">{managerName}</strong></div>
              <div>Timestamp: <strong className="text-neutral-900 dark:text-slate-100">{new Date().toLocaleString()}</strong></div>
            </div>

            <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPublishing}
                onClick={handlePublish}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all disabled:opacity-50"
              >
                {isPublishing ? (
                  <span>Publishing Changes...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#20252B]" />
                    <span>Yes, Publish to Live Website</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 bg-[#20252B] text-white rounded-xl shadow-2xl border border-[#E9A923] animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-[#E9A923] shrink-0" />
          <span className="text-xs font-medium">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="ml-2 text-neutral-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
};
