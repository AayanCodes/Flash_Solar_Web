import React, { useState } from 'react';
import {
  X,
  Upload,
  MapPin,
  Crosshair,
  Globe,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { CompanyProject } from '../../types';
import {
  INDIA_STATES,
  lookupIndiaCoordinates,
  isValidCoordinate,
  parseCapacityToKWp,
  formatCapacitySummary
} from '../../services/projectGeo';
import { compressImageFile } from '../../services/imageUtils';

interface ProjectEditorModalProps {
  project: CompanyProject;
  isNew: boolean;
  onSave: (project: CompanyProject) => void;
  onCancel: () => void;
  onToast?: (msg: string) => void;
}

export const ProjectEditorModal: React.FC<ProjectEditorModalProps> = ({
  project,
  isNew,
  onSave,
  onCancel,
  onToast
}) => {
  const [form, setForm] = useState<CompanyProject>({
    ...project,
    country: project.country || 'India',
    is_published: project.is_published !== false
  });
  const [latInput, setLatInput] = useState<string>(
    typeof project.latitude === 'number' && Number.isFinite(project.latitude)
      ? String(project.latitude)
      : ''
  );
  const [lngInput, setLngInput] = useState<string>(
    typeof project.longitude === 'number' && Number.isFinite(project.longitude)
      ? String(project.longitude)
      : ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const parsedKWp = parseCapacityToKWp(form.capacity);
  const capacityPreview = parsedKWp > 0 ? formatCapacitySummary(parsedKWp) : null;

  const handleAutoFillCoords = () => {
    const found = lookupIndiaCoordinates(form.city, form.state, form.location);
    if (!found) {
      setErrorMsg('Enter a recognized Indian City or select a State first to auto-fill coordinates.');
      return;
    }
    setErrorMsg(null);
    setLatInput(String(found.latitude));
    setLngInput(String(found.longitude));
    setForm(prev => ({
      ...prev,
      city: prev.city?.trim() || found.city,
      state: prev.state?.trim() || found.state,
      country: prev.country?.trim() || 'India',
      location:
        prev.location?.trim() ||
        [prev.city?.trim() || found.city, prev.state?.trim() || found.state].filter(Boolean).join(', '),
      latitude: found.latitude,
      longitude: found.longitude
    }));
    onToast?.(`Coordinates auto-filled (${found.latitude.toFixed(4)}°N, ${found.longitude.toFixed(4)}°E).`);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsUploadingImage(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1200,
        maxHeight: 850,
        maxDataUrlChars: 220_000
      });
      setForm(prev => ({ ...prev, image_url: compressed.dataUrl }));
      onToast?.(`Project image optimized (${compressed.sizeKB} KB) and ready to save.`);
    } catch {
      setErrorMsg('Unable to process this image file. Please select a valid JPG, PNG, or WebP photo.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.title.trim()) {
      setErrorMsg('Project Name is required.');
      return;
    }
    if (!form.client.trim()) {
      setErrorMsg('Client Name is required.');
      return;
    }
    if (!form.capacity.trim()) {
      setErrorMsg('Installed Capacity is required (e.g. "6 MW" or "1808 kWp").');
      return;
    }

    const parsedLat = latInput.trim() !== '' ? Number(latInput.trim()) : undefined;
    const parsedLng = lngInput.trim() !== '' ? Number(lngInput.trim()) : undefined;

    let finalLat = parsedLat;
    let finalLng = parsedLng;

    if ((latInput.trim() !== '' || lngInput.trim() !== '') && !isValidCoordinate(parsedLat, parsedLng)) {
      setErrorMsg('Please enter valid numeric Latitude (-90 to 90) and Longitude (-180 to 180).');
      return;
    }

    // If admin left coordinates blank, attempt clean lookup from City/State before saving
    if (!isValidCoordinate(finalLat, finalLng)) {
      const auto = lookupIndiaCoordinates(form.city, form.state, form.location);
      if (auto) {
        finalLat = auto.latitude;
        finalLng = auto.longitude;
      }
    }

    const cleanCity = (form.city || '').trim();
    const cleanState = (form.state || '').trim();
    const cleanCountry = (form.country || '').trim() || 'India';
    const cleanLocation =
      (form.location || '').trim() ||
      [cleanCity, cleanState].filter(Boolean).join(', ') ||
      cleanCountry;

    onSave({
      ...form,
      title: form.title.trim(),
      client: form.client.trim(),
      capacity: form.capacity.trim(),
      city: cleanCity,
      state: cleanState,
      country: cleanCountry,
      location: cleanLocation,
      latitude: isValidCoordinate(finalLat, finalLng) ? finalLat : undefined,
      longitude: isValidCoordinate(finalLat, finalLng) ? finalLng : undefined,
      is_published: form.is_published !== false
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 sm:p-6 rounded-2xl border-2 border-[#E9A923] bg-[#FFF9EB]/70 dark:bg-[#131B2B] space-y-5 text-xs shadow-lg"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E9A923]/30">
        <div>
          <h4 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
            {isNew ? 'Add New Solar EPC Project' : `Edit Project: ${project.title}`}
          </h4>
          <p className="text-[11px] text-neutral-600 dark:text-slate-400 mt-0.5">
            Published projects automatically appear on the Homepage Interactive India Map and Projects Directory.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-slate-400 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Close project editor"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Visibility Toggle Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700">
        <div className="flex items-center gap-2.5">
          {form.is_published !== false ? (
            <Eye className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
          ) : (
            <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          )}
          <div>
            <div className="font-bold text-[#20252B] dark:text-white">
              Public Visibility: {form.is_published !== false ? 'Published (Live on Website & India Map)' : 'Draft / Private (Hidden from Public)'}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-slate-400">
              Only published projects are counted in homepage statistics and rendered as markers on the India map.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setForm(prev => ({ ...prev, is_published: prev.is_published === false }))}
          className={`px-3.5 py-2 rounded-lg font-bold text-xs transition-colors shrink-0 cursor-pointer ${
            form.is_published !== false
              ? 'bg-[#15803D] hover:bg-[#166534] text-white'
              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
          }`}
        >
          {form.is_published !== false ? 'Published · Click to Set Draft' : 'Draft · Click to Publish'}
        </button>
      </div>

      {/* Core Project Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Project Name *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Honda Cars India Ltd. Industrial Array"
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Client Name *
          </label>
          <input
            type="text"
            required
            value={form.client}
            onChange={(e) => setForm({ ...form, client: e.target.value })}
            placeholder="e.g. Honda Cars India Limited"
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Installed Capacity * (MW / kWp)
          </label>
          <input
            type="text"
            required
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            placeholder="e.g. 6 MW or 1808 kWp"
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none font-bold"
          />
          {capacityPreview && (
            <span className="text-[10px] text-[#15803D] dark:text-emerald-400 font-mono mt-0.5 block">
              Converted: {capacityPreview.fullLabel} ({capacityPreview.secondaryLabel})
            </span>
          )}
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Project Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as CompanyProject['status'] })}
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          >
            <option value="Commissioned">Commissioned</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Under Execution">Under Execution</option>
            <option value="Engineering Phase">Engineering Phase</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Project Type
          </label>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as CompanyProject['type'] })}
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          >
            <option value="Industrial Rooftop">Industrial Rooftop</option>
            <option value="Ground-Mounted">Ground-Mounted</option>
            <option value="Solar Carport">Solar Carport</option>
            <option value="Hybrid Microgrid">Hybrid Microgrid</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Completion Year
          </label>
          <input
            type="text"
            value={form.completion_year}
            onChange={(e) => setForm({ ...form, completion_year: e.target.value })}
            placeholder="2026"
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          />
        </div>
      </div>

      {/* Geographical Location & Map Coordinates */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-[#20252B] dark:text-white">
            <MapPin className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
            <span>Geographical Location &amp; India Map Coordinates</span>
          </div>
          <button
            type="button"
            onClick={handleAutoFillCoords}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-[11px] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#E9A923]" />
            <span>Auto-Fill Coordinates from City/State</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
              City *
            </label>
            <input
              type="text"
              value={form.city || ''}
              onChange={(e) => {
                const nextCity = e.target.value;
                setForm(prev => ({
                  ...prev,
                  city: nextCity,
                  location: prev.state ? `${nextCity}${nextCity ? ', ' : ''}${prev.state}` : prev.location
                }));
              }}
              placeholder="e.g. Tapukara, Haridwar, Pune"
              className="w-full px-3 py-2 bg-neutral-50 dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
              State *
            </label>
            <select
              value={form.state || ''}
              onChange={(e) => {
                const nextState = e.target.value;
                setForm(prev => ({
                  ...prev,
                  state: nextState,
                  location: prev.city ? `${prev.city}, ${nextState}` : nextState
                }));
              }}
              className="w-full px-3 py-2 bg-neutral-50 dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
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
            <div className="relative">
              <Globe className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.country || 'India'}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="India"
                className="w-full pl-8 pr-3 py-2 bg-neutral-50 dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
              Latitude (°N)
            </label>
            <input
              type="number"
              step="0.0001"
              min="-90"
              max="90"
              value={latInput}
              onChange={(e) => setLatInput(e.target.value)}
              placeholder="e.g. 28.1173"
              className="w-full px-3 py-2 bg-neutral-50 dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
              Longitude (°E)
            </label>
            <input
              type="number"
              step="0.0001"
              min="-180"
              max="180"
              value={lngInput}
              onChange={(e) => setLngInput(e.target.value)}
              placeholder="e.g. 76.8495"
              className="w-full px-3 py-2 bg-neutral-50 dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none font-mono tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Site Display Address / Industrial Area
          </label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Tapukara Industrial Area, Rajasthan"
            className="w-full px-3 py-2 bg-neutral-50 dark:bg-[#131B2B] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          />
        </div>
      </div>

      {/* Project Image & Description */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block font-semibold text-neutral-700 dark:text-slate-300">
            Project Image (URL or Device Upload)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="/assets/images/... or https://..."
              className="flex-1 px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none truncate"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-200 dark:bg-slate-700 hover:bg-neutral-300 dark:hover:bg-slate-600 text-neutral-800 dark:text-slate-100 font-bold cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploadingImage ? 'Optimizing...' : 'Upload'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} disabled={isUploadingImage} className="hidden" />
            </label>
          </div>
          {form.image_url && (
            <img
              src={form.image_url}
              alt="Project preview"
              referrerPolicy="no-referrer"
              className="w-36 h-22 object-cover rounded-lg border border-neutral-300 dark:border-slate-700"
            />
          )}
        </div>

        <div>
          <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">
            Project Description &amp; Engineering Scope
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe solar installation specifications, structural engineering highlights, and plant performance..."
            className="w-full px-3 py-2 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg border border-neutral-300 dark:border-slate-700 focus:border-[#E9A923] focus:outline-none"
          />
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E9A923]/30">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-neutral-600 dark:text-slate-300 font-semibold hover:bg-neutral-200 dark:hover:bg-slate-800 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-[#20252B] font-bold bg-[#E9A923] hover:bg-[#F6C65B] shadow-sm cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isNew ? 'Save & Add Project' : 'Save Project Updates'}</span>
        </button>
      </div>
    </form>
  );
};
