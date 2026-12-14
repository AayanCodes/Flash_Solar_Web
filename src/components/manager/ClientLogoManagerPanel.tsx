import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Upload,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  GripVertical,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  X,
  Loader2,
  Cloud,
  CloudOff,
  RefreshCw
} from 'lucide-react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, formatFirebaseAuthError } from '../../firebase/config';
import { db } from '../../services/db';
import { firebaseService } from '../../firebase/firebaseService';
import { prepareClientLogoFile } from '../../services/imageUtils';
import { HomepageClientItem, HomepageClientsConfig } from '../../types';
import { ClientLogoMarqueeSection } from '../public/ClientLogoMarqueeSection';

interface ClientLogoManagerPanelProps {
  clientsConfig: HomepageClientsConfig;
  clients: HomepageClientItem[];
  managerName: string;
  onUpdateSectionSettings: (updater: (current: HomepageClientsConfig) => HomepageClientsConfig) => void;
  onOpenMediaPicker: (cb: (url: string, name: string) => void) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface ClientFormState {
  id?: string;
  name: string;
  sector: string;
  location: string;
  logo_url: string;
  is_active: boolean;
  order_index?: number;
}

const EMPTY_FORM: ClientFormState = {
  name: '',
  sector: '',
  location: '',
  logo_url: '',
  is_active: true
};

export const ClientLogoManagerPanel: React.FC<ClientLogoManagerPanelProps> = ({
  clientsConfig,
  clients,
  managerName,
  onUpdateSectionSettings,
  onOpenMediaPicker,
  onNotify
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ClientFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [busyClientId, setBusyClientId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDragOverDropzone, setIsDragOverDropzone] = useState(false);
  const [cloudConnected, setCloudConnected] = useState<boolean>(() => db.isCloudAdminConnected());
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  useEffect(() => {
    setCloudConnected(db.isCloudAdminConnected());
    return db.subscribe(() => {
      setCloudConnected(db.isCloudAdminConnected());
    });
  }, []);

  const handleConnectAndSyncCloud = async () => {
    setIsSyncingCloud(true);
    try {
      if (!db.isCloudAdminConnected()) {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithPopup(auth, provider);
      }
      const connected = db.isCloudAdminConnected();
      setCloudConnected(connected);
      if (!connected) {
        onNotify(
          'error',
          'Signed-in Google account is not in the authorized admin list. Please sign in with an authorized Flash Solar admin Google account.'
        );
        return;
      }
      const syncResult = await db.syncAllClientLogosToCloud(managerName);
      if (syncResult.error) {
        onNotify('error', `Cloud sync partial: ${syncResult.syncedCount} synced, ${syncResult.failedCount} failed (${syncResult.error}).`);
      } else {
        onNotify('success', `Connected to Firestore and synced ${syncResult.syncedCount} client logos to the live website.`);
      }
    } catch (err) {
      onNotify('error', formatFirebaseAuthError(err));
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const sortedClients = [...clients].sort((a, b) => {
    if (a.order_index !== b.order_index) return a.order_index - b.order_index;
    return (a.name || '').localeCompare(b.name || '');
  });

  const activeWithLogoCount = sortedClients.filter(
    c => c.is_active && Boolean((c.logo_url || '').trim())
  ).length;
  const hiddenCount = sortedClients.filter(c => !c.is_active).length;

  const openAddForm = () => {
    setForm({ ...EMPTY_FORM, is_active: true });
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (client: HomepageClientItem) => {
    setForm({
      id: client.id,
      name: client.name,
      sector: client.sector || '',
      location: client.location || '',
      logo_url: client.logo_url || '',
      is_active: client.is_active !== false,
      order_index: client.order_index
    });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (isSaving || isUploadingLogo) return;
    setFormOpen(false);
    setFormError(null);
    setForm(EMPTY_FORM);
  };

  const handleProcessLogoFile = async (file: File) => {
    setFormError(null);
    setIsUploadingLogo(true);
    try {
      const prepared = await prepareClientLogoFile(file);
      const uploadedUrl = await firebaseService.uploadFile(
        'homepage/clients',
        prepared.blob,
        file.name
      );
      const resolvedUrl = uploadedUrl || prepared.dataUrl;

      db.addWebsiteMedia({
        name: file.name.replace(/\.[^/.]+$/, ''),
        category: 'Clients',
        url: resolvedUrl,
        file_size: `${prepared.sizeKB} KB`,
        dimensions: `${prepared.width}x${prepared.height}`
      });

      setForm(prev => ({
        ...prev,
        logo_url: resolvedUrl,
        name: prev.name.trim() ? prev.name : file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ')
      }));
      onNotify('success', `Logo "${file.name}" uploaded (${prepared.sizeKB} KB). Preview below before saving.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Logo upload failed. Please try another file.';
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = form.name.trim();
    if (!cleanName) {
      setFormError('Please enter the official company name.');
      return;
    }
    if (!form.logo_url.trim()) {
      setFormError('Please upload an official company logo (PNG, SVG, WebP, or JPG) before saving.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await db.saveClientLogo(
        {
          id: form.id,
          name: cleanName,
          sector: form.sector.trim() || 'Industrial Partner',
          location: form.location.trim(),
          logo_url: form.logo_url.trim(),
          is_active: form.is_active,
          order_index: form.order_index
        },
        managerName
      );
      setFormOpen(false);
      setForm(EMPTY_FORM);
      if (result.warning) {
        onNotify('error', `Saved "${result.saved.name}" locally, but cloud sync reported: ${result.warning}`);
      } else if (!result.syncedToCloud) {
        onNotify(
          'success',
          `Saved "${result.saved.name}" in this browser. Click "Connect & Sync to Live Website" above to publish across all devices.`
        );
      } else {
        onNotify(
          'success',
          form.id
            ? `Updated "${result.saved.name}" — synced live to Firestore & homepage marquee.`
            : `Added "${result.saved.name}" — ${result.saved.is_active ? 'now live on homepage marquee.' : 'saved as hidden.'}`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save client logo.';
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (client: HomepageClientItem) => {
    setBusyClientId(client.id);
    try {
      const nextActive = !client.is_active;
      await db.toggleClientLogoVisibility(client.id, nextActive, managerName);
      onNotify(
        'success',
        nextActive
          ? `"${client.name}" is now visible on the homepage.`
          : `"${client.name}" hidden from the public homepage.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update visibility.');
    } finally {
      setBusyClientId(null);
    }
  };

  const handleDeleteClient = async (client: HomepageClientItem) => {
    setBusyClientId(client.id);
    try {
      await db.deleteClientLogo(client.id, managerName);
      setConfirmDeleteId(null);
      if (form.id === client.id) {
        setFormOpen(false);
        setForm(EMPTY_FORM);
      }
      onNotify('success', `Deleted "${client.name}" from Client Logo Management.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete client.');
    } finally {
      setBusyClientId(null);
    }
  };

  const handleReorder = async (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= sortedClients.length ||
      toIdx >= sortedClients.length
    ) {
      return;
    }
    const copy = [...sortedClients];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    const orderedIds = copy.map(c => c.id);
    try {
      await db.reorderClientLogos(orderedIds, managerName);
      onNotify('success', 'Client logo display order updated on homepage.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update display order.');
    }
  };

  const handleQuickReplaceLogo = async (client: HomepageClientItem, file: File) => {
    setBusyClientId(client.id);
    try {
      const prepared = await prepareClientLogoFile(file);
      const uploadedUrl = await firebaseService.uploadFile(
        'homepage/clients',
        prepared.blob,
        file.name
      );
      const resolvedUrl = uploadedUrl || prepared.dataUrl;

      db.addWebsiteMedia({
        name: file.name.replace(/\.[^/.]+$/, ''),
        category: 'Clients',
        url: resolvedUrl,
        file_size: `${prepared.sizeKB} KB`,
        dimensions: `${prepared.width}x${prepared.height}`
      });

      await db.saveClientLogo({ ...client, logo_url: resolvedUrl }, managerName);
      onNotify('success', `Replaced logo for "${client.name}" (${prepared.sizeKB} KB) — live on homepage.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Logo replacement failed.');
    } finally {
      setBusyClientId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-md p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-[#0F172A] dark:text-white tracking-tight">
            Client Logo Management
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Upload official client logos (PNG, SVG, WebP, JPG), control homepage marquee visibility, and set display order. Changes update the homepage automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={clientsConfig.is_enabled}
              onChange={e =>
                onUpdateSectionSettings(cur => ({ ...cur, is_enabled: e.target.checked }))
              }
              className="accent-[#0F172A]"
            />
            <span>Show Section on Homepage</span>
          </label>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F172A] hover:bg-[#1E293B] text-white rounded-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#E9A923]" />
            <span>Add Client Logo</span>
          </button>
        </div>
      </div>

      {/* Quiet inline summary metadata + Cloud Sync Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span>
            <strong className="text-[#0F172A] dark:text-white font-mono tabular-nums">{sortedClients.length}</strong> Total Clients
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#15803D] dark:text-emerald-400 font-mono tabular-nums">{activeWithLogoCount}</strong> Live in Homepage Marquee
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">{hiddenCount}</strong> Hidden
          </span>
        </div>

        {cloudConnected ? (
          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={() => void handleConnectAndSyncCloud()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSyncingCloud ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>{isSyncingCloud ? 'Syncing...' : 'Firestore Connected · Sync All Now'}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={() => void handleConnectAndSyncCloud()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 rounded-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSyncingCloud ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{isSyncingCloud ? 'Connecting...' : 'Connect & Sync to Live Website (Google Admin)'}</span>
          </button>
        )}
      </div>

      {!cloudConnected && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-sm bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          <CloudOff className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <p>
            <strong>Local Browser Session Active:</strong> Logos saved right now appear in this browser only. Click{' '}
            <strong>Connect &amp; Sync to Live Website (Google Admin)</strong> above so your uploaded logos save to Firestore and appear immediately on the deployed public website for all visitors.
          </p>
        </div>
      )}

      {/* Live Marquee Preview Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Live Homepage Marquee Preview
          </span>
          <span className="text-[11px] text-slate-500">
            Hover over the strip to pause scrolling
          </span>
        </div>
        <ClientLogoMarqueeSection
          config={clientsConfig}
          clients={sortedClients}
          isPreview
          compact
        />
      </div>

      {/* Add / Edit Client Form */}
      {formOpen && (
        <form
          onSubmit={handleSaveClient}
          className="border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 rounded-md p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-white">
                {form.id ? `Edit Client: ${form.name || 'Client'}` : 'Add New Client Logo'}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Supported formats: PNG, SVG, WebP, JPG (max 5 MB). Original logo colors and aspect ratio are preserved.
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close form"
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="flex items-center gap-2 p-3 rounded-sm bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Metadata inputs */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Company Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Honda Cars India Ltd."
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Industry / Sector (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.sector}
                    onChange={e => setForm(prev => ({ ...prev, sector: e.target.value }))}
                    placeholder="e.g. Automotive Manufacturing"
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Location (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.location}
                    onChange={e => setForm(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Tapukara, Rajasthan"
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              {/* Upload Dropzone */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Official Company Logo <span className="text-rose-600">*</span>
                </label>
                <div
                  onDragOver={e => {
                    e.preventDefault();
                    setIsDragOverDropzone(true);
                  }}
                  onDragLeave={() => setIsDragOverDropzone(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setIsDragOverDropzone(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleProcessLogoFile(file);
                  }}
                  className={`border border-dashed rounded-sm p-4 transition-colors ${
                    isDragOverDropzone
                      ? 'border-[#E9A923] bg-amber-50/50 dark:bg-amber-950/20'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-semibold text-[#0F172A] dark:text-white">
                        {isUploadingLogo ? 'Processing logo file...' : 'Drop a logo file here or upload from device'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        PNG, SVG, WebP, or JPG · Transparent backgrounds recommended
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-[#1E293B] text-white rounded-sm cursor-pointer">
                        {isUploadingLogo ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E9A923]" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#E9A923]" />
                        )}
                        <span>{form.logo_url ? 'Replace Logo' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                          disabled={isUploadingLogo}
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) void handleProcessLogoFile(file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMediaPicker(url => {
                            setForm(prev => ({ ...prev, logo_url: url }));
                            setFormError(null);
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-sm cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Library</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="accent-[#15803D]"
                />
                <span>Visible on public homepage marquee</span>
              </label>
            </div>

            {/* Right: Pre-Publish Logo Preview */}
            <div className="lg:col-span-5 space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Logo Preview (Before Saving)
              </span>
              <div className="bg-white border border-slate-200 rounded-sm p-6 min-h-[168px] flex flex-col items-center justify-center gap-3">
                {form.logo_url ? (
                  <>
                    <img
                      src={form.logo_url}
                      alt={form.name || 'Client logo preview'}
                      className="max-h-20 max-w-[220px] w-auto object-contain"
                    />
                    <span className="text-[11px] text-slate-500 text-center">
                      {form.name || 'Untitled Client'} · {form.is_active ? 'Will appear on homepage' : 'Hidden from homepage'}
                    </span>
                  </>
                ) : (
                  <div className="text-center text-slate-400 space-y-1.5">
                    <ImageIcon className="w-8 h-8 mx-auto opacity-60" />
                    <p className="text-xs font-medium text-slate-500">No logo selected yet</p>
                    <p className="text-[11px]">Upload a PNG, SVG, WebP, or JPG logo to preview</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={closeForm}
              disabled={isSaving || isUploadingLogo}
              className="px-4 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-sm cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingLogo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#15803D] hover:bg-[#166534] text-white rounded-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{form.id ? 'Save Changes' : 'Save & Publish Logo'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Client Roster & Ordering Table */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Managed Clients ({sortedClients.length}) — Drag rows or use arrows to reorder
          </span>
        </div>

        {sortedClients.length === 0 ? (
          <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-sm p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No clients added yet
            </p>
            <p className="text-xs text-slate-500">
              Click "Add Client Logo" above to upload your first official client logo.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-sm overflow-hidden">
            {sortedClients.map((client, idx) => {
              const hasLogo = Boolean((client.logo_url || '').trim());
              const isBusy = busyClientId === client.id;
              return (
                <div
                  key={client.id}
                  draggable
                  onDragStart={() => {
                    dragIndexRef.current = idx;
                  }}
                  onDragOver={e => {
                    e.preventDefault();
                    if (dragOverIdx !== idx) setDragOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={e => {
                    e.preventDefault();
                    setDragOverIdx(null);
                    if (dragIndexRef.current !== null) {
                      void handleReorder(dragIndexRef.current, idx);
                    }
                    dragIndexRef.current = null;
                  }}
                  className={`p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                    dragOverIdx === idx
                      ? 'bg-amber-50/70 dark:bg-amber-950/20'
                      : client.is_active
                      ? 'bg-white dark:bg-[#131B2B]'
                      : 'bg-slate-50/80 dark:bg-slate-900/40 opacity-75'
                  }`}
                >
                  {/* Left: Drag Handle + Order + Logo Preview + Name */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex items-center gap-2 shrink-0">
                      <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" aria-hidden="true" />
                      <span className="text-xs font-mono tabular-nums text-slate-400 w-5 text-right">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Logo Canvas */}
                    <div className="w-28 h-14 bg-white border border-slate-200 rounded-sm flex items-center justify-center p-2 shrink-0 overflow-hidden">
                      {hasLogo ? (
                        <img
                          src={client.logo_url}
                          alt={client.name}
                          className="max-h-10 max-w-full w-auto object-contain"
                        />
                      ) : (
                        <span className="text-[10px] text-amber-700 font-medium text-center leading-tight">
                          Logo not uploaded
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                        {client.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className={client.is_active && hasLogo ? 'text-[#15803D] dark:text-emerald-400 font-semibold' : ''}>
                          {!client.is_active
                            ? 'Hidden from homepage'
                            : hasLogo
                            ? 'Visible on homepage marquee'
                            : 'Upload logo to show in marquee'}
                        </span>
                        {client.sector && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{client.sector}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                    {/* Quick Replace / Upload Logo */}
                    <label
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-sm cursor-pointer transition-colors ${
                        hasLogo
                          ? 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          : 'border-[#0F172A] bg-[#0F172A] text-white hover:bg-[#1E293B]'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{hasLogo ? 'Replace Logo' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                        disabled={isBusy}
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) void handleQuickReplaceLogo(client, file);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    {/* Edit */}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditForm(client)}
                      title="Edit client name and logo"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-sm cursor-pointer disabled:opacity-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {/* Toggle Visibility */}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleVisibility(client)}
                      title={client.is_active ? 'Hide from homepage' : 'Show on homepage'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-sm cursor-pointer disabled:opacity-50 ${
                        client.is_active
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {client.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{client.is_active ? 'Visible' : 'Hidden'}</span>
                    </button>

                    {/* Reorder Arrows */}
                    <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-sm overflow-hidden">
                      <button
                        type="button"
                        disabled={idx === 0 || isBusy}
                        onClick={() => void handleReorder(idx, idx - 1)}
                        aria-label={`Move ${client.name} up`}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sortedClients.length - 1 || isBusy}
                        onClick={() => void handleReorder(idx, idx + 1)}
                        aria-label={`Move ${client.name} down`}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-l border-slate-300 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Delete with inline confirmation */}
                    {confirmDeleteId === client.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeleteClient(client)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-sm cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs font-medium border border-slate-300 text-slate-600 rounded-sm cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(client.id)}
                        aria-label={`Delete ${client.name}`}
                        className="p-1.5 text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-sm cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section Heading & Display Settings (preserves existing Homepage Management controls) */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-[#0F172A] dark:text-white">
            Homepage Section Heading &amp; Link Settings
          </h4>
          <span className="text-[11px] text-slate-500">
            Use &ldquo;Publish Changes&rdquo; above after editing section heading/subtitle
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Section Heading
            </label>
            <input
              type="text"
              value={clientsConfig.heading}
              onChange={e => onUpdateSectionSettings(cur => ({ ...cur, heading: e.target.value }))}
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
                value={clientsConfig.view_all_text}
                onChange={e => onUpdateSectionSettings(cur => ({ ...cur, view_all_text: e.target.value }))}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
              />
              <label className="inline-flex items-center gap-1.5 text-xs shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clientsConfig.show_view_all}
                  onChange={e => onUpdateSectionSettings(cur => ({ ...cur, show_view_all: e.target.checked }))}
                  className="accent-[#0F172A]"
                />
                <span>Show</span>
              </label>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Section Subtitle
            </label>
            <input
              type="text"
              value={clientsConfig.subtitle}
              onChange={e => onUpdateSectionSettings(cur => ({ ...cur, subtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-sm bg-white dark:bg-slate-900"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
