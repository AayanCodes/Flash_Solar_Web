import React, { useEffect, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef
} from '@vis.gl/react-google-maps';
import {
  X,
  MapPin,
  Navigation,
  ExternalLink,
  Clock,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { AttendanceEventType, AttendanceRecord } from '../../types';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPinUrl,
  formatCoordinates
} from '../../services/geolocation';

interface AttendanceLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  focusEvent: AttendanceEventType;
}

const formatDisplayTimestamp = (iso?: string, fallback?: string): string => {
  if (!iso) return fallback || '—';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return fallback || iso;
  return new Date(parsed).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};

export const AttendanceLocationModal: React.FC<AttendanceLocationModalProps> = ({
  isOpen,
  onClose,
  record,
  focusEvent
}) => {
  const [selectedEvent, setSelectedEvent] = useState<AttendanceEventType>(focusEvent);
  const [openInfoEvent, setOpenInfoEvent] = useState<AttendanceEventType | null>(focusEvent);

  const [punchInMarkerRef, punchInMarker] = useAdvancedMarkerRef();
  const [punchOutMarkerRef, punchOutMarker] = useAdvancedMarkerRef();

  useEffect(() => {
    setSelectedEvent(focusEvent);
    setOpenInfoEvent(focusEvent);
  }, [focusEvent, record?.id, isOpen]);

  if (!isOpen || !record) return null;

  const hasPunchInCoords =
    typeof record.punch_in_latitude === 'number' &&
    typeof record.punch_in_longitude === 'number';
  const hasPunchOutCoords =
    typeof record.punch_out_latitude === 'number' &&
    typeof record.punch_out_longitude === 'number';

  const activeLat =
    selectedEvent === 'PUNCH_IN' ? record.punch_in_latitude : record.punch_out_latitude;
  const activeLng =
    selectedEvent === 'PUNCH_IN' ? record.punch_in_longitude : record.punch_out_longitude;
  const activeAccuracy =
    selectedEvent === 'PUNCH_IN' ? record.punch_in_accuracy : record.punch_out_accuracy;
  const activeLocTimestamp =
    selectedEvent === 'PUNCH_IN'
      ? record.punch_in_location_timestamp
      : record.punch_out_location_timestamp;
  const activeServerTimestamp =
    selectedEvent === 'PUNCH_IN' ? record.punch_in_time : record.punch_out_time;

  const hasActiveCoords = typeof activeLat === 'number' && typeof activeLng === 'number';
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const mapCenter = hasActiveCoords
    ? { lat: activeLat as number, lng: activeLng as number }
    : hasPunchInCoords
      ? { lat: record.punch_in_latitude as number, lng: record.punch_in_longitude as number }
      : hasPunchOutCoords
        ? { lat: record.punch_out_latitude as number, lng: record.punch_out_longitude as number }
        : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-3xl w-full p-5 sm:p-7 space-y-5 border border-neutral-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-neutral-200 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#FFF9EB] dark:bg-[#E9A923]/15 text-[#20252B] dark:text-[#F6C65B] border border-[#E9A923]/50">
                {record.employee_id}
              </span>
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400">
                Date: {record.attendance_date || record.date}
              </span>
              {record.location_verification_status && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    record.location_verification_status === 'High Accuracy GPS' ||
                    record.location_verification_status === 'Verified GPS'
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                      : record.location_verification_status === 'Low Accuracy GPS'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                        : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {record.location_verification_status}
                </span>
              )}
            </div>
            <h3 className="font-outfit font-bold text-lg sm:text-xl text-[#20252B] dark:text-slate-50 mt-1">
              {record.employee_name} — Attendance GPS Location
            </h3>
            <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
              Assigned Site: {record.site_location}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close location modal"
            className="p-1.5 rounded-lg text-neutral-400 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-100 hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Event Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-neutral-100 dark:bg-[#0F1623] p-1 gap-1 border border-transparent dark:border-slate-800">
            <button
              type="button"
              disabled={!hasPunchInCoords}
              onClick={() => {
                setSelectedEvent('PUNCH_IN');
                setOpenInfoEvent('PUNCH_IN');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedEvent === 'PUNCH_IN'
                  ? 'bg-[#236B48] text-white shadow-sm'
                  : 'text-neutral-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1A2438] disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
            >
              Punch In Location
            </button>
            <button
              type="button"
              disabled={!hasPunchOutCoords}
              onClick={() => {
                setSelectedEvent('PUNCH_OUT');
                setOpenInfoEvent('PUNCH_OUT');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedEvent === 'PUNCH_OUT'
                  ? 'bg-[#E9A923] text-[#20252B] shadow-sm'
                  : 'text-neutral-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1A2438] disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
            >
              Punch Out Location
            </button>
          </div>

          {hasActiveCoords && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={buildGoogleMapsDirectionsUrl(activeLat as number, activeLng as number)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#20252B] dark:bg-slate-800 hover:bg-neutral-800 dark:hover:bg-slate-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-[#E9A923]" />
                <span>Open Google Maps Directions</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={buildGoogleMapsPinUrl(activeLat as number, activeLng as number)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 hover:border-[#E9A923] text-neutral-800 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#236B48] dark:text-emerald-400" />
                <span>View Pin</span>
              </a>
            </div>
          )}
        </div>

        {/* Interactive Google Map */}
        {!hasActiveCoords ? (
          <div className="p-6 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-950 dark:text-amber-200 text-xs flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-semibold">
                No GPS coordinates captured for {selectedEvent === 'PUNCH_IN' ? 'Punch In' : 'Punch Out'}
              </strong>
              <p className="mt-1 text-amber-900 dark:text-amber-300/90">
                {selectedEvent === 'PUNCH_OUT' && record.attendance_status === 'ACTIVE'
                  ? 'This employee is currently in an active work session and has not punched out yet.'
                  : 'GPS coordinates are unavailable for this attendance event.'}
              </p>
            </div>
          </div>
        ) : !mapsApiKey ? (
          <div className="p-6 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800 text-neutral-700 dark:text-slate-300 text-xs space-y-2">
            <div className="font-bold text-neutral-900 dark:text-slate-100">
              Google Maps Interactive Preview Requires API Key
            </div>
            <p>
              Set <code className="font-mono bg-neutral-200 dark:bg-slate-800 text-neutral-900 dark:text-slate-200 px-1 rounded">VITE_GOOGLE_MAPS_API_KEY</code> to render the embedded map. You can still inspect the verified coordinates or open directions directly in Google Maps above.
            </p>
          </div>
        ) : (
          mapCenter && (
            <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-slate-800 shadow-inner bg-neutral-100 dark:bg-[#0F1623]">
              <APIProvider apiKey={mapsApiKey} libraries={['marker']}>
                <GoogleMap
                  key={`${record.id}-${selectedEvent}`}
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  defaultCenter={mapCenter}
                  defaultZoom={16}
                  gestureHandling="greedy"
                  className="w-full h-[360px] sm:h-[400px]"
                >
                  {hasPunchInCoords && (
                    <>
                      <AdvancedMarker
                        ref={punchInMarkerRef}
                        position={{
                          lat: record.punch_in_latitude as number,
                          lng: record.punch_in_longitude as number
                        }}
                        title={`Punch In: ${record.employee_name}`}
                        onClick={() => setOpenInfoEvent('PUNCH_IN')}
                      >
                        <Pin
                          background="#236B48"
                          borderColor="#174730"
                          glyphColor="#FFFFFF"
                          scale={selectedEvent === 'PUNCH_IN' ? 1.25 : 1}
                        />
                      </AdvancedMarker>
                      {openInfoEvent === 'PUNCH_IN' && punchInMarker && (
                        <InfoWindow
                          anchor={punchInMarker}
                          maxWidth={260}
                          onCloseClick={() => setOpenInfoEvent(null)}
                        >
                          <div className="text-xs text-neutral-800 space-y-1 p-0.5">
                            <div className="font-bold text-[#236B48]">PUNCH IN — {record.employee_name}</div>
                            <div className="font-mono text-[11px]">
                              {formatCoordinates(record.punch_in_latitude, record.punch_in_longitude)}
                            </div>
                            <div className="text-[11px] text-neutral-600">
                              Accuracy: ±{record.punch_in_accuracy ?? '—'} m
                            </div>
                            <div className="text-[11px] text-neutral-600">
                              Time: {formatDisplayTimestamp(record.punch_in_time, record.check_in)}
                            </div>
                            <a
                              href={buildGoogleMapsDirectionsUrl(
                                record.punch_in_latitude as number,
                                record.punch_in_longitude as number
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block text-[#236B48] font-semibold underline pt-1"
                            >
                              Get Directions &rarr;
                            </a>
                          </div>
                        </InfoWindow>
                      )}
                    </>
                  )}

                  {hasPunchOutCoords && (
                    <>
                      <AdvancedMarker
                        ref={punchOutMarkerRef}
                        position={{
                          lat: record.punch_out_latitude as number,
                          lng: record.punch_out_longitude as number
                        }}
                        title={`Punch Out: ${record.employee_name}`}
                        onClick={() => setOpenInfoEvent('PUNCH_OUT')}
                      >
                        <Pin
                          background="#E9A923"
                          borderColor="#9A6B0C"
                          glyphColor="#20252B"
                          scale={selectedEvent === 'PUNCH_OUT' ? 1.25 : 1}
                        />
                      </AdvancedMarker>
                      {openInfoEvent === 'PUNCH_OUT' && punchOutMarker && (
                        <InfoWindow
                          anchor={punchOutMarker}
                          maxWidth={260}
                          onCloseClick={() => setOpenInfoEvent(null)}
                        >
                          <div className="text-xs text-neutral-800 space-y-1 p-0.5">
                            <div className="font-bold text-[#9A6B0C]">PUNCH OUT — {record.employee_name}</div>
                            <div className="font-mono text-[11px]">
                              {formatCoordinates(record.punch_out_latitude, record.punch_out_longitude)}
                            </div>
                            <div className="text-[11px] text-neutral-600">
                              Accuracy: ±{record.punch_out_accuracy ?? '—'} m
                            </div>
                            <div className="text-[11px] text-neutral-600">
                              Time: {formatDisplayTimestamp(record.punch_out_time, record.check_out)}
                            </div>
                            <a
                              href={buildGoogleMapsDirectionsUrl(
                                record.punch_out_latitude as number,
                                record.punch_out_longitude as number
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block text-[#20252B] font-semibold underline pt-1"
                            >
                              Get Directions &rarr;
                            </a>
                          </div>
                        </InfoWindow>
                      )}
                    </>
                  )}
                </GoogleMap>
              </APIProvider>
            </div>
          )
        )}

        {/* Selected Event Telemetry Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 dark:text-slate-400 block">
              Event Type
            </span>
            <strong className="text-neutral-900 dark:text-slate-100 font-mono mt-0.5 block">{selectedEvent}</strong>
          </div>

          <div className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 dark:text-slate-400 block">
              GPS Coordinates
            </span>
            <strong className="text-neutral-900 dark:text-slate-100 font-mono mt-0.5 block">
              {formatCoordinates(activeLat, activeLng)}
            </strong>
          </div>

          <div className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 dark:text-slate-400 block">
              GPS Accuracy
            </span>
            <strong className="text-neutral-900 dark:text-slate-100 mt-0.5 block">
              {typeof activeAccuracy === 'number' ? `±${activeAccuracy} meters` : '—'}
            </strong>
          </div>

          <div className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 dark:text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Timestamp</span>
            </span>
            <strong className="text-neutral-900 dark:text-slate-100 mt-0.5 block">
              {formatDisplayTimestamp(
                activeServerTimestamp || activeLocTimestamp,
                selectedEvent === 'PUNCH_IN' ? record.check_in : record.check_out
              )}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};
