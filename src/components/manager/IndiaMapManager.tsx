import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  FileText,
  Crosshair,
  Upload,
  Search,
  Link2,
  Unlink,
  X,
  CheckCircle2,
  AlertCircle,
  Compass,
  Image as ImageIcon
} from 'lucide-react';
import { CompanyProject, IndiaMapEntry, IndiaMapEntryStatus } from '../../types';
import { db } from '../../services/db';
import {
  INDIA_STATES,
  computeIndiaMapStats,
  formatCapacitySummary,
  isValidCoordinate,
  lookupIndiaCoordinates,
  parseCapacityToKWp
} from '../../services/projectGeo';

interface IndiaMapManagerProps {
  entries: IndiaMapEntry[];
  existingProjects: CompanyProject[];
  managerName: string;
  onToast: (msg: string) => void;
}

const DEFAULT_MAP_PHOTO = '/assets/images/project_factory_rooftop_array_1794194811641.jpg';

/**
 * Compress uploaded photographs client-side so they stay crisp and well under
 * browser localStorage and Firestore 1MB document limits.
 */
function compressImageToDataUrl(file: File, maxWidth = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export const IndiaMapManager: React.FC<IndiaMapManagerProps> = ({
  entries,
  existingProjects,
  managerName,
  onToast
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | IndiaMapEntryStatus>('All');
  const [editingEntry, setEditingEntry] = useState<IndiaMapEntry | null>(null);
  const [isNewEntry, setIsNewEntry] = useState(false);
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [formError, setFormError] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Live metrics strictly from manually managed map entries
  const publishedStats = useMemo(() => computeIndiaMapStats(entries), [entries]);
  const publishedCount = useMemo(
    () => entries.filter(e => e.visibility_status === 'Published').length,
    [entries]
  );
  const hiddenCount = useMemo(
    () => entries.filter(e => e.visibility_status === 'Hidden').length,
    [entries]
  );
  const draftCount = useMemo(
    () => entries.filter(e => e.visibility_status === 'Draft').length,
    [entries]
  );

  const projectById = useMemo(() => {
    const map = new Map<string, CompanyProject>();
    existingProjects.forEach(p => map.set(p.id, p));
    return map;
  }, [existingProjects]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter(entry => {
      if (statusFilter !== 'All' && entry.visibility_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.project_name.toLowerCase().includes(q) ||
        (entry.client_name || '').toLowerCase().includes(q) ||
        entry.city.toLowerCase().includes(q) ||
        entry.state.toLowerCase().includes(q) ||
        entry.installed_capacity.toLowerCase().includes(q)
      );
    });
  }, [entries, searchQuery, statusFilter]);

  const openNewModal = () => {
    const nowIso = new Date().toISOString();
    setIsNewEntry(true);
    setEditingEntry({
      id: `imap_${Date.now()}`,
      project_name: '',
      client_name: '',
      city: '',
      state: '',
      country: 'India',
      latitude: 0,
      longitude: 0,
      installed_capacity: '',
      project_type: 'Industrial Rooftop',
      installation_status: 'Commissioned',
      completion_year: String(new Date().getFullYear()),
      photo_url: DEFAULT_MAP_PHOTO,
      summary: '',
      visibility_status: 'Published',
      linked_project_id: '',
      created_at: nowIso,
      updated_at: nowIso
    });
    setLatInput('');
    setLngInput('');
    setFormError('');
  };

  const openEditModal = (entry: IndiaMapEntry) => {
    setIsNewEntry(false);
    setEditingEntry({
      ...entry,
      linked_project_id: entry.linked_project_id || ''
    });
    setLatInput(Number.isFinite(entry.latitude) ? String(entry.latitude) : '');
    setLngInput(Number.isFinite(entry.longitude) ? String(entry.longitude) : '');
    setFormError('');
  };

  const closeModal = () => {
    setEditingEntry(null);
    setFormError('');
  };

  const handleAutoFillCoordinates = () => {
    if (!editingEntry) return;
    const match = lookupIndiaCoordinates(editingEntry.city, editingEntry.state);
    if (!match) {
      setFormError('Enter a recognized Indian City or select a State first to auto-fill coordinates.');
      return;
    }
    setLatInput(String(match.latitude));
    setLngInput(String(match.longitude));
    setEditingEntry(prev =>
      prev
        ? {
            ...prev,
            city: prev.city.trim() || match.city,
            state: prev.state || match.state,
            country: prev.country.trim() || 'India',
            latitude: match.latitude,
            longitude: match.longitude
          }
        : prev
    );
    setFormError('');
    onToast(`Auto-filled coordinates for ${match.city || match.state} (${match.latitude.toFixed(4)}°N, ${match.longitude.toFixed(4)}°E).`);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    setIsUploadingPhoto(true);
    setFormError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setEditingEntry(prev => (prev ? { ...prev, photo_url: compressed } : prev));
      onToast(`Photograph "${file.name}" attached to map entry.`);
    } catch {
      setFormError('Could not process selected photograph. Try a smaller image or enter an image URL.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;

    const cleanName = editingEntry.project_name.trim();
    const cleanCity = editingEntry.city.trim();
    const cleanState = editingEntry.state.trim();
    const cleanCapacity = editingEntry.installed_capacity.trim();
    const cleanPhoto = editingEntry.photo_url.trim();

    if (!cleanName) {
      setFormError('Project Name is required.');
      return;
    }
    if (!cleanCity || !cleanState) {
      setFormError('Both City and State are required for map placement.');
      return;
    }
    if (!cleanCapacity) {
      setFormError('Installed Capacity is required (e.g., "1808 kWp" or "6 MW").');
      return;
    }

    const parsedLat = parseFloat(latInput);
    const parsedLng = parseFloat(lngInput);
    if (!isValidCoordinate(parsedLat, parsedLng)) {
      setFormError('Valid Latitude and Longitude are required. Use Auto-Fill Coordinates or enter exact GPS values.');
      return;
    }

    if (!cleanPhoto) {
      setFormError('Please provide a photograph URL or upload an installation photograph.');
      return;
    }

    const saved = db.saveIndiaMapEntry(
      {
        ...editingEntry,
        project_name: cleanName,
        city: cleanCity,
        state: cleanState,
        country: editingEntry.country.trim() || 'India',
        latitude: parsedLat,
        longitude: parsedLng,
        installed_capacity: cleanCapacity,
        photo_url: cleanPhoto,
        linked_project_id: editingEntry.linked_project_id?.trim() || undefined
      },
      managerName
    );

    closeModal();
    onToast(
      isNewEntry
        ? `Added "${saved.project_name}" (${saved.visibility_status})${saved.visibility_status === 'Published' ? ' — now live on the homepage India map.' : '.'}`
        : `Updated "${saved.project_name}" (${saved.visibility_status}).`
    );
  };

  const handleVisibilityChange = (entry: IndiaMapEntry, nextStatus: IndiaMapEntryStatus) => {
    db.setIndiaMapEntryVisibility(entry.id, nextStatus, managerName);
    if (nextStatus === 'Published') {
      onToast(`"${entry.project_name}" is now Published on the homepage India map.`);
    } else if (nextStatus === 'Hidden') {
      onToast(`"${entry.project_name}" is now Hidden from the homepage India map.`);
    } else {
      onToast(`"${entry.project_name}" moved to Draft.`);
    }
  };

  const handleDeleteEntry = (entry: IndiaMapEntry) => {
    db.deleteIndiaMapEntry(entry.id, managerName);
    setConfirmDeleteId(null);
    onToast(`Deleted "${entry.project_name}" from India Map Manager.`);
  };

  const previewKWp = editingEntry ? parseCapacityToKWp(editingEntry.installed_capacity) : 0;

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="pb-5 border-b border-neutral-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:text-emerald-400 mb-1">
              <Compass className="w-3.5 h-3.5" />
              <span>Independent Homepage Map Module</span>
            </div>
            <h2 className="font-outfit font-bold text-xl text-[#0F172A] dark:text-slate-50">
              India Map Manager
            </h2>
            <p className="text-xs text-neutral-600 dark:text-slate-400 mt-1 max-w-2xl">
              Manually manage every location, project name, capacity, GPS coordinate, and photograph shown on the homepage India map. Completely independent of the Projects Manager — nothing is imported automatically, and only <strong>Published</strong> entries appear publicly.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-[#15803D] text-white text-xs font-semibold rounded-lg transition-colors shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-[#E9A923]" />
            <span>Add Map Location</span>
          </button>
        </div>

        {/* Dynamic Live Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/70">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 block">
              Total Map Entries
            </span>
            <span className="font-outfit font-extrabold text-2xl text-[#0F172A] dark:text-slate-50 tabular-nums mt-1 block">
              {entries.length}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
              Published (Live)
            </span>
            <span className="font-outfit font-extrabold text-2xl text-emerald-800 dark:text-emerald-300 tabular-nums mt-1 block">
              {publishedCount}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
              Draft / Hidden
            </span>
            <span className="font-outfit font-extrabold text-2xl text-amber-900 dark:text-amber-200 tabular-nums mt-1 block">
              {draftCount + hiddenCount}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/70">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 block">
              Published Capacity
            </span>
            <span className="font-outfit font-extrabold text-2xl text-[#15803D] dark:text-emerald-400 tabular-nums mt-1 block">
              {publishedStats.capacityFormatted.fullLabel}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/70 col-span-2 lg:col-span-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 block">
              Published Coverage
            </span>
            <span className="font-outfit font-extrabold text-2xl text-[#0F172A] dark:text-slate-50 tabular-nums mt-1 block">
              {publishedStats.statesCovered} <span className="text-xs font-medium text-neutral-500">States</span>
            </span>
          </div>
        </div>

        {/* Search & Visibility Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by project name, city, state, or capacity..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-neutral-100 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700 rounded-lg text-xs">
            {(['All', 'Published', 'Draft', 'Hidden'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-[#0F172A] text-white'
                    : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Entries List / Empty State */}
        {entries.length === 0 ? (
          <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-slate-700 bg-neutral-50/60 dark:bg-[#1A2438]/40 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto text-[#15803D] dark:text-emerald-400">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-100">
              No India Map Locations Added Yet
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              The India Map Manager starts intentionally empty and does not auto-import entries from Projects Manager. Click <strong>Add Map Location</strong> to manually add your solar installations, coordinates, capacities, and photographs.
            </p>
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-[#15803D] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#E9A923]" />
              <span>Add First Map Location</span>
            </button>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500 dark:text-slate-400 border border-neutral-200 dark:border-slate-800 rounded-xl">
            No map locations match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredEntries.map(entry => {
              const linkedProject = entry.linked_project_id
                ? projectById.get(entry.linked_project_id)
                : undefined;

              const badgeStyle =
                entry.visibility_status === 'Published'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                  : entry.visibility_status === 'Hidden'
                  ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                  : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';

              return (
                <div
                  key={entry.id}
                  className={`rounded-xl border p-4 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-4 transition-colors ${
                    entry.visibility_status === 'Published'
                      ? 'border-neutral-200 dark:border-slate-800'
                      : 'border-dashed border-neutral-300 dark:border-slate-700'
                  }`}
                >
                  <div className="flex gap-3.5">
                    <div className="w-24 h-20 rounded-lg overflow-hidden border border-neutral-200 dark:border-slate-700 bg-neutral-100 dark:bg-slate-900 shrink-0">
                      <img
                        src={entry.photo_url || DEFAULT_MAP_PHOTO}
                        alt={entry.project_name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-outfit font-bold text-sm text-[#0F172A] dark:text-slate-50 leading-snug line-clamp-1">
                          {entry.project_name}
                        </h3>
                        <span className="px-2 py-0.5 rounded bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923]/35 text-[#9A6700] dark:text-[#F6C65B] text-[11px] font-bold shrink-0 tabular-nums">
                          {entry.installed_capacity}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-600 dark:text-slate-300">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${badgeStyle}`}>
                          {entry.visibility_status === 'Published' ? (
                            <Eye className="w-3 h-3" />
                          ) : entry.visibility_status === 'Hidden' ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <FileText className="w-3 h-3" />
                          )}
                          {entry.visibility_status}
                        </span>
                        <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-slate-300">
                          <MapPin className="w-3 h-3 text-[#15803D] dark:text-emerald-400" />
                          {entry.city}, {entry.state}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-neutral-500 dark:text-slate-400">
                        <span>
                          {entry.latitude.toFixed(4)}°N, {entry.longitude.toFixed(4)}°E
                        </span>
                        {entry.installation_status && <span>· {entry.installation_status}</span>}
                      </div>

                      <div className="pt-0.5 text-[11px]">
                        {linkedProject ? (
                          <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-emerald-400 font-medium">
                            <Link2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">Linked Project: {linkedProject.title}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-neutral-400 dark:text-slate-500">
                            <Unlink className="w-3 h-3 shrink-0" />
                            <span>No Projects page link configured (map preview only)</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Actions: Publish / Hide / Edit / Delete */}
                  <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-neutral-500 dark:text-slate-400 truncate max-w-[160px]">
                      {entry.client_name || entry.project_type || 'Solar Installation'}
                    </span>

                    {confirmDeleteId === entry.id ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-red-600 dark:text-red-400">Delete entry?</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry)}
                          className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-300 font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.visibility_status !== 'Published' ? (
                          <button
                            type="button"
                            onClick={() => handleVisibilityChange(entry, 'Published')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#15803D] hover:bg-[#166534] text-white font-semibold cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            Publish
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleVisibilityChange(entry, 'Hidden')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                          >
                            <EyeOff className="w-3 h-3" />
                            Hide
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditModal(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label={`Delete ${entry.project_name}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-semibold cursor-pointer"
                          title="Delete Map Entry"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit India Map Location Modal */}
      {editingEntry && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="india-map-modal-title"
        >
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full border border-neutral-200 dark:border-slate-800 shadow-2xl overflow-hidden my-6">
            <div className="px-6 py-4 bg-[#0F172A] text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#86EFAC]">
                  India Map Manager
                </p>
                <h3 id="india-map-modal-title" className="font-outfit font-bold text-lg">
                  {isNewEntry ? 'Add New Map Location' : 'Edit Map Location'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 space-y-5 text-xs max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Project Name & Client */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Project Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEntry.project_name}
                    onChange={e => setEditingEntry({ ...editingEntry, project_name: e.target.value })}
                    placeholder="e.g. Honda Cars India Solar Plant"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Client / Organization
                  </label>
                  <input
                    type="text"
                    value={editingEntry.client_name || ''}
                    onChange={e => setEditingEntry({ ...editingEntry, client_name: e.target.value })}
                    placeholder="e.g. Honda Cars India Ltd."
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              </div>

              {/* Capacity, Type, Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Installed Capacity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEntry.installed_capacity}
                    onChange={e => setEditingEntry({ ...editingEntry, installed_capacity: e.target.value })}
                    placeholder="e.g. 1808 kWp or 6 MW"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                  {previewKWp > 0 && (
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono mt-1 block">
                      Parsed: {formatCapacitySummary(previewKWp).fullLabel} ({Math.round(previewKWp).toLocaleString('en-IN')} kWp)
                    </span>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Installation Type
                  </label>
                  <select
                    value={editingEntry.project_type || 'Industrial Rooftop'}
                    onChange={e =>
                      setEditingEntry({
                        ...editingEntry,
                        project_type: e.target.value as IndiaMapEntry['project_type']
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  >
                    <option value="Industrial Rooftop">Industrial Rooftop</option>
                    <option value="Ground-Mounted">Ground-Mounted</option>
                    <option value="Solar Carport">Solar Carport</option>
                    <option value="Hybrid EPC">Hybrid EPC</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Installation Status
                  </label>
                  <select
                    value={editingEntry.installation_status || 'Commissioned'}
                    onChange={e =>
                      setEditingEntry({
                        ...editingEntry,
                        installation_status: e.target.value as IndiaMapEntry['installation_status']
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  >
                    <option value="Commissioned">Commissioned</option>
                    <option value="Under Construction">Under Construction</option>
                    <option value="Ongoing">Ongoing</option>
                  </select>
                </div>
              </div>

              {/* Location & GPS Coordinates */}
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438]/70 border border-neutral-200 dark:border-slate-700 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-slate-100">
                    <MapPin className="w-4 h-4 text-[#15803D]" />
                    <span>Geographic Location &amp; Map Coordinates</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFillCoordinates}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#15803D] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    Auto-Fill Coordinates from City/State
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editingEntry.city}
                      onChange={e => setEditingEntry({ ...editingEntry, city: e.target.value })}
                      placeholder="e.g. Tapukara, Pune, Haridwar"
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                      State / UT <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      value={editingEntry.state}
                      onChange={e => setEditingEntry({ ...editingEntry, state: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      <option value="">Select Indian State / UT</option>
                      {INDIA_STATES.map(st => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={editingEntry.country}
                      onChange={e => setEditingEntry({ ...editingEntry, country: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                      Latitude (°N) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={latInput}
                      onChange={e => setLatInput(e.target.value)}
                      placeholder="e.g. 28.1173"
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                      Longitude (°E) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={lngInput}
                      onChange={e => setLngInput(e.target.value)}
                      placeholder="e.g. 76.8495"
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                </div>
              </div>

              {/* Photograph Upload / URL */}
              <div className="space-y-2">
                <label className="block font-semibold text-neutral-700 dark:text-slate-300">
                  Installation Photograph <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-start">
                  <div className="w-28 h-20 rounded-lg border border-neutral-200 dark:border-slate-700 bg-neutral-100 dark:bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                    {editingEntry.photo_url ? (
                      <img
                        src={editingEntry.photo_url}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-neutral-400" />
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="text"
                      value={editingEntry.photo_url}
                      onChange={e => setEditingEntry({ ...editingEntry, photo_url: e.target.value })}
                      placeholder="https://... or /assets/images/..."
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] hover:bg-neutral-50 dark:hover:bg-slate-800 text-neutral-700 dark:text-slate-200 font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>{isUploadingPhoto ? 'Processing photo...' : 'Upload Photo from Device'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Optional Project Link (Projects Page Navigation) */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1A2438]/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-slate-100">
                  <Link2 className="w-4 h-4 text-[#15803D]" />
                  <span>Optional Projects Page Link</span>
                </label>
                <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                  Leave unlinked for map preview only. When linked to an existing project, clicking <strong>View Project</strong> on the map marker navigates directly to that project on the Projects page.
                </p>
                <select
                  value={editingEntry.linked_project_id || ''}
                  onChange={e =>
                    setEditingEntry({
                      ...editingEntry,
                      linked_project_id: e.target.value
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                >
                  <option value="">No Project Link (Map Preview Only — no navigation)</option>
                  {existingProjects.map(proj => (
                    <option key={proj.id} value={proj.id}>
                      {proj.title} — {proj.capacity} ({proj.location})
                    </option>
                  ))}
                </select>
              </div>

              {/* Visibility Status & Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Homepage Map Visibility <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={editingEntry.visibility_status}
                    onChange={e =>
                      setEditingEntry({
                        ...editingEntry,
                        visibility_status: e.target.value as IndiaMapEntryStatus
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  >
                    <option value="Published">Published — Visible on Homepage India Map</option>
                    <option value="Draft">Draft — Saved privately (not on homepage)</option>
                    <option value="Hidden">Hidden — Temporarily hidden from homepage</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                    Completion Year
                  </label>
                  <input
                    type="text"
                    value={editingEntry.completion_year || ''}
                    onChange={e => setEditingEntry({ ...editingEntry, completion_year: e.target.value })}
                    placeholder="e.g. 2025"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
                  Brief Scope Summary (Optional)
                </label>
                <textarea
                  rows={2}
                  value={editingEntry.summary || ''}
                  onChange={e => setEditingEntry({ ...editingEntry, summary: e.target.value })}
                  placeholder="Short description shown on the map preview card..."
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>

              <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-200 font-semibold hover:bg-neutral-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#15803D] text-white font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#86EFAC]" />
                  <span>{isNewEntry ? 'Save Map Location' : 'Update Map Location'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
