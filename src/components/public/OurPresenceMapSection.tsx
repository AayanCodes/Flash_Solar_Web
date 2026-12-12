import React, { useMemo, useState, useRef, useEffect } from 'react';
import { geoMercator, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import india2023Low from '@amcharts/amcharts5-geodata/india2023Low';
import {
  MapPin,
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Layers
} from 'lucide-react';
import { IndiaMapEntry } from '../../types';
import {
  computeIndiaMapStats,
  formatCapacitySummary,
  isMapEntryPublished,
  isValidCoordinate,
  normalizeIndianState,
  parseCapacityToKWp
} from '../../services/projectGeo';

interface OurPresenceMapSectionProps {
  entries: IndiaMapEntry[];
  existingProjectIds?: Set<string>;
  onViewProject?: (projectId: string) => void;
  isPreview?: boolean;
}

interface ProjectedMapEntry {
  entry: IndiaMapEntry;
  x: number;
  y: number;
  kwp: number;
  cityLabel: string;
  stateLabel: string;
}

interface MapCluster {
  id: string;
  x: number;
  y: number;
  items: ProjectedMapEntry[];
  totalKWp: number;
}

interface IndiaFeature {
  id?: string;
  type: 'Feature';
  properties?: {
    id?: string;
    name?: string;
  };
  geometry: GeoJSON.Geometry;
}

const VIEWBOX_WIDTH = 820;
const VIEWBOX_HEIGHT = 840;
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;
const CLUSTER_SCREEN_RADIUS = 22;

export const OurPresenceMapSection: React.FC<OurPresenceMapSectionProps> = ({
  entries,
  existingProjectIds,
  onViewProject,
  isPreview = false
}) => {
  // Strictly ONLY Published India Map Manager entries appear on the homepage
  const publishedEntries = useMemo(
    () => entries.filter(isMapEntryPublished),
    [entries]
  );

  // Live portfolio metrics derived solely from published India Map Manager entries
  const stats = useMemo(
    () => computeIndiaMapStats(publishedEntries),
    [publishedEntries]
  );

  // Helper: check whether a map entry has a valid, configured Projects page link
  const getValidLinkedProjectId = (entry: IndiaMapEntry): string | null => {
    const linkedId = (entry.linked_project_id || '').trim();
    if (!linkedId) return null;
    if (existingProjectIds && existingProjectIds.size > 0 && !existingProjectIds.has(linkedId)) {
      return null;
    }
    return linkedId;
  };

  // Build D3 Mercator projection fitted cleanly to India 2023 official boundaries (36 States & UTs)
  const { projection, stateFeatures, graticulePaths } = useMemo(() => {
    const geoCollection = india2023Low as unknown as GeoJSON.FeatureCollection;
    const proj = geoMercator().fitExtent(
      [
        [36, 26],
        [VIEWBOX_WIDTH - 36, VIEWBOX_HEIGHT - 26]
      ],
      geoCollection
    );
    const pathGen = geoPath().projection(proj);

    const features = (geoCollection.features as unknown as IndiaFeature[]).map(feat => {
      const stateName = feat.properties?.name || '';
      const normName = normalizeIndianState(stateName);
      const d = pathGen(feat as unknown as GeoPermissibleObjects) || '';
      return {
        id: feat.id || feat.properties?.id || stateName,
        name: stateName,
        normalizedName: normName,
        d
      };
    });

    const lats = [10, 15, 20, 25, 30, 35];
    const lngs = [70, 75, 80, 85, 90, 95];

    const latLines = lats.map(lat => {
      const p1 = proj([66, lat]);
      const p2 = proj([99, lat]);
      return {
        label: `${lat}°N`,
        y: p1 ? p1[1] : 0,
        x1: p1 ? p1[0] : 0,
        x2: p2 ? p2[0] : VIEWBOX_WIDTH
      };
    });

    const lngLines = lngs.map(lng => {
      const p1 = proj([lng, 38]);
      const p2 = proj([lng, 6]);
      return {
        label: `${lng}°E`,
        x: p1 ? p1[0] : 0,
        y1: p1 ? p1[1] : 0,
        y2: p2 ? p2[1] : VIEWBOX_HEIGHT
      };
    });

    return {
      projection: proj,
      stateFeatures: features,
      graticulePaths: { latLines, lngLines }
    };
  }, []);

  // State-level aggregates for subtle shading & state hover summary
  const stateAggregates = useMemo(() => {
    const map = new Map<string, { count: number; totalKWp: number }>();
    publishedEntries.forEach(entry => {
      const st = normalizeIndianState(entry.state);
      if (!st) return;
      const kwp = parseCapacityToKWp(entry.installed_capacity);
      const existing = map.get(st);
      if (existing) {
        existing.count += 1;
        existing.totalKWp += kwp;
      } else {
        map.set(st, { count: 1, totalKWp: kwp });
      }
    });
    return map;
  }, [publishedEntries]);

  // Project each published map entry's geographic coordinates onto the India SVG plane
  const projectedEntries = useMemo<ProjectedMapEntry[]>(() => {
    const list: ProjectedMapEntry[] = [];
    publishedEntries.forEach(entry => {
      if (!isValidCoordinate(entry.latitude, entry.longitude)) return;
      const pt = projection([entry.longitude, entry.latitude]);
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) return;
      list.push({
        entry,
        x: pt[0],
        y: pt[1],
        kwp: parseCapacityToKWp(entry.installed_capacity),
        cityLabel: entry.city.trim() || 'India',
        stateLabel: normalizeIndianState(entry.state) || ''
      });
    });
    return list;
  }, [publishedEntries, projection]);

  // Interactive map camera (zoom + pan around center)
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Hover & Selection states
  const [hoveredClusterId, setHoveredClusterId] = useState<string | null>(null);
  const [hoveredStateName, setHoveredStateName] = useState<string | null>(null);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);

  // Intelligent proximity clustering (threshold scales inversely with zoom)
  const clusters = useMemo<MapCluster[]>(() => {
    const threshold = CLUSTER_SCREEN_RADIUS / zoom;
    const assigned = new Set<number>();
    const result: MapCluster[] = [];

    for (let i = 0; i < projectedEntries.length; i++) {
      if (assigned.has(i)) continue;
      assigned.add(i);
      const group: ProjectedMapEntry[] = [projectedEntries[i]];

      for (let j = i + 1; j < projectedEntries.length; j++) {
        if (assigned.has(j)) continue;
        const cx = group.reduce((s, item) => s + item.x, 0) / group.length;
        const cy = group.reduce((s, item) => s + item.y, 0) / group.length;
        const dx = projectedEntries[j].x - cx;
        const dy = projectedEntries[j].y - cy;
        if (Math.hypot(dx, dy) <= threshold) {
          assigned.add(j);
          group.push(projectedEntries[j]);
        }
      }

      const cx = group.reduce((s, item) => s + item.x, 0) / group.length;
      const cy = group.reduce((s, item) => s + item.y, 0) / group.length;
      const totalKWp = group.reduce((s, item) => s + item.kwp, 0);
      const sortedIds = group.map(g => g.entry.id).sort().join('__');

      result.push({
        id: sortedIds,
        x: cx,
        y: cy,
        items: group.sort((a, b) => b.kwp - a.kwp),
        totalKWp
      });
    }

    return result;
  }, [projectedEntries, zoom]);

  // Resolve active selected cluster
  const selectedCluster = useMemo(() => {
    if (!selectedClusterId) return null;
    const exact = clusters.find(c => c.id === selectedClusterId);
    if (exact) return exact;
    const selectedIds = new Set(selectedClusterId.split('__'));
    return clusters.find(c => c.items.some(it => selectedIds.has(it.entry.id))) || null;
  }, [clusters, selectedClusterId]);

  const hoveredCluster = useMemo(
    () => (hoveredClusterId ? clusters.find(c => c.id === hoveredClusterId) || null : null),
    [clusters, hoveredClusterId]
  );

  // Clear stale selection if all matching entries were hidden/deleted
  useEffect(() => {
    if (selectedClusterId && !selectedCluster) {
      setSelectedClusterId(null);
    }
  }, [selectedClusterId, selectedCluster]);

  const clampPan = (nx: number, ny: number, targetZoom: number) => {
    const maxOffsetX = ((targetZoom - 1) * VIEWBOX_WIDTH) / 2 + 80;
    const maxOffsetY = ((targetZoom - 1) * VIEWBOX_HEIGHT) / 2 + 80;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nx)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, ny))
    };
  };

  const handleZoomIn = () => {
    setZoom(prev => {
      const next = Math.min(MAX_ZOOM, Number((prev * 1.45).toFixed(2)));
      setPan(p => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleZoomOut = () => {
    setZoom(prev => {
      const next = Math.max(MIN_ZOOM, Number((prev / 1.45).toFixed(2)));
      if (next <= 1.02) {
        setPan({ x: 0, y: 0 });
        return 1;
      }
      setPan(p => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedClusterId(null);
  };

  const focusPoint = (svgX: number, svgY: number, targetZoom: number) => {
    const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, targetZoom));
    const cx = VIEWBOX_WIDTH / 2;
    const cy = VIEWBOX_HEIGHT / 2;
    const targetPanX = (cx - svgX) * clampedZoom;
    const targetPanY = (cy - svgY) * clampedZoom;
    setZoom(clampedZoom);
    setPan(clampPan(targetPanX, targetPanY, clampedZoom));
  };

  const handleFocusCity = (city: string, state: string) => {
    const matching = projectedEntries.filter(
      p =>
        p.cityLabel.toLowerCase() === city.toLowerCase() &&
        (!state || p.stateLabel.toLowerCase() === state.toLowerCase())
    );
    if (matching.length === 0) return;

    const avgX = matching.reduce((s, m) => s + m.x, 0) / matching.length;
    const avgY = matching.reduce((s, m) => s + m.y, 0) / matching.length;

    const matchCluster = clusters.find(c =>
      c.items.some(it => it.entry.id === matching[0].entry.id)
    );
    if (matchCluster) {
      setSelectedClusterId(matchCluster.id);
    }
    focusPoint(avgX, avgY, matching.length > 1 ? 2.8 : 2.1);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement).closest('[data-map-marker="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = VIEWBOX_WIDTH / rect.width;
    const scaleY = VIEWBOX_HEIGHT / rect.height;
    const dx = (e.clientX - dragStartRef.current.clientX) * scaleX;
    const dy = (e.clientY - dragStartRef.current.clientY) * scaleY;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleViewLinkedProject = (linkedProjectId: string) => {
    if (isPreview || !onViewProject) return;
    onViewProject(linkedProjectId);
  };

  const mapTransform = `translate(${VIEWBOX_WIDTH / 2 + pan.x}, ${VIEWBOX_HEIGHT / 2 + pan.y}) scale(${zoom}) translate(${-VIEWBOX_WIDTH / 2}, ${-VIEWBOX_HEIGHT / 2})`;
  const invScale = 1 / Math.pow(zoom, 0.72);

  const selectedStateNames = useMemo(() => {
    if (!selectedCluster) return new Set<string>();
    return new Set(selectedCluster.items.map(it => it.stateLabel).filter(Boolean));
  }, [selectedCluster]);

  const hoveredStateAgg = hoveredStateName ? stateAggregates.get(hoveredStateName) : undefined;

  return (
    <section
      id="our-presence"
      aria-labelledby="our-presence-heading"
      className="bg-[#F8FAFC] border-b border-slate-200 py-20 lg:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header — European Corporate Engineering Aesthetic */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-slate-200">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-3.5">
              <span className="w-8 h-[2px] bg-[#15803D]" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#15803D]">
                OUR PRESENCE
              </span>
            </div>
            <h2
              id="our-presence-heading"
              className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0F172A] tracking-tight leading-[1.12]"
            >
              Powering India&apos;s Energy Future
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Geographical footprint of Flash Solar Technology Projects across India&apos;s industrial corridors. Select any published location marker to view installation details and capacity.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-2.5 text-xs text-slate-500 font-medium">
            <Compass className="w-4 h-4 text-[#15803D]" />
            <span>Interactive Pan-India Presence Map</span>
          </div>
        </div>

        {/* Dynamic Portfolio Metrics Bar (100% computed from published India Map Manager entries) */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-sm shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] divide-y sm:divide-y-0 divide-x divide-slate-200">
          <div className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Total Solar Projects
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums tracking-tight">
              {stats.totalProjects}
            </p>
            <p className="mt-1 text-xs text-slate-500">Published map locations</p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Total Installed Capacity
            </p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-[#15803D] tabular-nums tracking-tight">
                {stats.capacityFormatted.primaryValue}
              </span>
              <span className="text-sm font-semibold text-[#0F172A]">
                {stats.capacityFormatted.unit}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {stats.capacityFormatted.secondaryLabel} aggregate
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              States Covered
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums tracking-tight">
              {stats.statesCovered}
            </p>
            <p className="mt-1 text-xs text-slate-500">Active Indian states &amp; UTs</p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Cities Covered
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums tracking-tight">
              {stats.citiesCovered}
            </p>
            <p className="mt-1 text-xs text-slate-500">Industrial hubs mapped</p>
          </div>
        </div>

        {/* Main Interactive India Map Canvas — Full-Width Dominant Stage */}
        <div className="mt-8 bg-white border border-slate-200 rounded-sm shadow-[0_14px_40px_-20px_rgba(15,23,42,0.14)] overflow-hidden">
          <div className="relative w-full bg-gradient-to-b from-[#FFFFFF] via-[#FAFBFD] to-[#F3F6FA]">
            {/* Map Controls Overlay (Top Left) */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex flex-col gap-1.5">
              <div className="inline-flex flex-col bg-white/95 backdrop-blur-sm border border-slate-200 rounded-sm shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in map"
                  className="p-2.5 text-[#0F172A] hover:bg-slate-50 disabled:opacity-35 transition-colors cursor-pointer border-b border-slate-200"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out map"
                  className="p-2.5 text-[#0F172A] hover:bg-slate-50 disabled:opacity-35 transition-colors cursor-pointer border-b border-slate-200"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="Reset map view"
                  className="p-2.5 text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
                  title="Reset View"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <div className="px-2 py-1 bg-white/90 border border-slate-200 rounded-sm text-[10px] font-mono font-semibold text-slate-600 text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </div>
            </div>

            {/* State Hover Readout (Bottom Left on Desktop) */}
            <div className="hidden sm:flex absolute bottom-5 left-6 z-20 items-center gap-4">
              <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-sm px-3.5 py-2 shadow-sm flex items-center gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0F172A] ring-2 ring-[#15803D]/35" />
                  <span>Published Location</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#DCFCE7] border border-[#86EFAC]" />
                  <span>Active State</span>
                </span>
                {hoveredStateName && (
                  <span className="pl-3 border-l border-slate-200 font-semibold text-[#0F172A]">
                    {hoveredStateName}
                    {hoveredStateAgg
                      ? ` · ${hoveredStateAgg.count} ${hoveredStateAgg.count === 1 ? 'Location' : 'Locations'} (${formatCapacitySummary(hoveredStateAgg.totalKWp).fullLabel})`
                      : ''}
                  </span>
                )}
              </div>
            </div>

            {/* Interactive SVG India Map — Large Architectural Viewport */}
            <div className="w-full flex items-center justify-center px-2 sm:px-6 lg:px-10 py-6 sm:py-8">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
                role="img"
                aria-label="Interactive solar presence map of India for Flash Solar Technology Projects"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={() => {
                  handlePointerUp();
                  setHoveredStateName(null);
                }}
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest('[data-map-marker="true"]')) {
                    setSelectedClusterId(null);
                  }
                }}
                className={`w-full max-w-[920px] h-[480px] sm:h-[620px] lg:h-[740px] select-none touch-none ${
                  zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                }`}
              >
                <defs>
                  <filter id="markerShadow" x="-40%" y="-40%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#0F172A" floodOpacity="0.22" />
                  </filter>
                  <filter id="mapDropShadow" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0F172A" floodOpacity="0.06" />
                  </filter>
                </defs>

                <g
                  transform={mapTransform}
                  style={{ transition: isDragging ? 'none' : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                >
                  {/* Subtle Engineering Lat/Lng Grid */}
                  <g aria-hidden="true">
                    {graticulePaths.latLines.map(line => (
                      <g key={line.label}>
                        <line
                          x1={0}
                          x2={VIEWBOX_WIDTH}
                          y1={line.y}
                          y2={line.y}
                          stroke="#E2E8F0"
                          strokeWidth={0.75 / zoom}
                          strokeDasharray={`${3 / zoom} ${5 / zoom}`}
                          opacity={0.75}
                        />
                        <text
                          x={14}
                          y={line.y - 4 / zoom}
                          fill="#94A3B8"
                          fontSize={9 / zoom}
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {line.label}
                        </text>
                      </g>
                    ))}
                    {graticulePaths.lngLines.map(line => (
                      <g key={line.label}>
                        <line
                          x1={line.x}
                          x2={line.x}
                          y1={0}
                          y2={VIEWBOX_HEIGHT}
                          stroke="#E2E8F0"
                          strokeWidth={0.75 / zoom}
                          strokeDasharray={`${3 / zoom} ${5 / zoom}`}
                          opacity={0.75}
                        />
                        <text
                          x={line.x + 4 / zoom}
                          y={VIEWBOX_HEIGHT - 12}
                          fill="#94A3B8"
                          fontSize={9 / zoom}
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {line.label}
                        </text>
                      </g>
                    ))}
                  </g>

                  {/* India 36 Official States & UTs */}
                  <g filter="url(#mapDropShadow)">
                    {stateFeatures.map(state => {
                      const hasProjects = stateAggregates.has(state.normalizedName);
                      const isHovered = hoveredStateName === state.normalizedName;
                      const isSelectedState = selectedStateNames.has(state.normalizedName);

                      let fill = '#EDF2F7';
                      let stroke = '#FFFFFF';
                      if (hasProjects) {
                        fill = isSelectedState
                          ? '#BBF7D0'
                          : isHovered
                          ? '#C7F2D4'
                          : '#E3F6EA';
                        stroke = isSelectedState || isHovered ? '#15803D' : '#9FD8B4';
                      } else if (isHovered) {
                        fill = '#E2E8F0';
                        stroke = '#CBD5E1';
                      }

                      return (
                        <path
                          key={state.id}
                          d={state.d}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={(hasProjects && (isSelectedState || isHovered) ? 1.35 : 0.95) / zoom}
                          strokeLinejoin="round"
                          onMouseEnter={() => setHoveredStateName(state.normalizedName || state.name)}
                          onMouseLeave={() => setHoveredStateName(null)}
                          className="transition-colors duration-200"
                        />
                      );
                    })}
                  </g>

                  {/* Published Map Markers & Clusters */}
                  <g>
                    {clusters.map(cluster => {
                      const isCluster = cluster.items.length > 1;
                      const isSelected = selectedCluster?.id === cluster.id;
                      const isHovered = hoveredClusterId === cluster.id;
                      const primary = cluster.items[0];
                      const capacitySummary = formatCapacitySummary(cluster.totalKWp).fullLabel;

                      return (
                        <g
                          key={cluster.id}
                          data-map-marker="true"
                          transform={`translate(${cluster.x}, ${cluster.y}) scale(${invScale})`}
                          role="button"
                          tabIndex={0}
                          aria-label={
                            isCluster
                              ? `${cluster.items.length} solar installations near ${primary.cityLabel}, ${primary.stateLabel}, total ${capacitySummary}`
                              : `${primary.entry.project_name}, ${primary.cityLabel}, ${primary.entry.installed_capacity}`
                          }
                          onMouseEnter={() => setHoveredClusterId(cluster.id)}
                          onMouseLeave={() => setHoveredClusterId(prev => (prev === cluster.id ? null : prev))}
                          onFocus={() => setHoveredClusterId(cluster.id)}
                          onBlur={() => setHoveredClusterId(prev => (prev === cluster.id ? null : prev))}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedClusterId(cluster.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedClusterId(cluster.id);
                            }
                          }}
                          className="cursor-pointer outline-none"
                        >
                          {(isSelected || isHovered) && (
                            <circle
                              r={isCluster ? 23 : 17}
                              fill={isSelected ? '#15803D' : '#0F172A'}
                              fillOpacity={isSelected ? 0.18 : 0.12}
                            />
                          )}

                          {isCluster ? (
                            <g filter="url(#markerShadow)">
                              <circle
                                r={15.5}
                                fill="#0F172A"
                                stroke={isSelected ? '#15803D' : '#FFFFFF'}
                                strokeWidth={2.4}
                              />
                              <circle
                                r={12.5}
                                fill="none"
                                stroke="#15803D"
                                strokeWidth={1.4}
                                strokeOpacity={0.85}
                              />
                              <text
                                y={4}
                                textAnchor="middle"
                                fill="#FFFFFF"
                                fontSize="11.5"
                                fontWeight="700"
                                fontFamily="ui-sans-serif, system-ui, sans-serif"
                              >
                                {cluster.items.length}
                              </text>
                            </g>
                          ) : (
                            <g filter="url(#markerShadow)">
                              <circle
                                r={10.5}
                                fill={isSelected ? '#15803D' : '#0F172A'}
                                stroke="#FFFFFF"
                                strokeWidth={2.2}
                              />
                              <circle
                                r={3.6}
                                fill={isSelected ? '#FFFFFF' : '#22C55E'}
                              />
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>

                  {/* Hover Tooltip rendered above all markers */}
                  {hoveredCluster && (
                    <g
                      pointerEvents="none"
                      transform={`translate(${hoveredCluster.x}, ${hoveredCluster.y}) scale(${invScale})`}
                    >
                      {(() => {
                        const isCluster = hoveredCluster.items.length > 1;
                        const primary = hoveredCluster.items[0];
                        const line1 = isCluster
                          ? `${hoveredCluster.items.length} Locations · ${primary.cityLabel}${primary.stateLabel ? `, ${primary.stateLabel}` : ''}`
                          : primary.entry.project_name.length > 32
                          ? `${primary.entry.project_name.slice(0, 31)}…`
                          : primary.entry.project_name;
                        const line2 = isCluster
                          ? `Combined ${formatCapacitySummary(hoveredCluster.totalKWp).fullLabel} · Click to inspect`
                          : `${primary.entry.installed_capacity} · ${primary.cityLabel}${primary.stateLabel ? `, ${primary.stateLabel}` : ''}`;
                        const boxWidth = Math.max(176, Math.min(270, Math.max(line1.length, line2.length) * 6.4 + 26));
                        const boxHeight = 46;
                        const offsetY = isCluster ? -24 : -18;

                        return (
                          <g transform={`translate(0, ${offsetY})`}>
                            <rect
                              x={-boxWidth / 2}
                              y={-boxHeight}
                              width={boxWidth}
                              height={boxHeight}
                              rx={3}
                              fill="#0F172A"
                              fillOpacity={0.96}
                              stroke="#334155"
                              strokeWidth={0.8}
                            />
                            <polygon
                              points="-5,0 5,0 0,6"
                              fill="#0F172A"
                              transform="translate(0, -1)"
                            />
                            <text
                              x={0}
                              y={-boxHeight + 17}
                              textAnchor="middle"
                              fill="#FFFFFF"
                              fontSize="10.5"
                              fontWeight="600"
                              fontFamily="ui-sans-serif, system-ui, sans-serif"
                            >
                              {line1}
                            </text>
                            <text
                              x={0}
                              y={-boxHeight + 34}
                              textAnchor="middle"
                              fill="#86EFAC"
                              fontSize="10"
                              fontWeight="600"
                              fontFamily="ui-sans-serif, system-ui, sans-serif"
                            >
                              {line2}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  )}
                </g>
              </svg>
            </div>

            {/* Interactive Preview Card — Floating Top-Right on Desktop, Docked Below Map on Mobile */}
            {selectedCluster ? (
              <div
                className="lg:absolute lg:top-6 lg:right-6 z-30 lg:w-[356px] border-t lg:border border-slate-200 bg-white lg:rounded-sm shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)] overflow-hidden"
                role="dialog"
                aria-label="Selected solar installation details"
              >
                {selectedCluster.items.length === 1 ? (
                  (() => {
                    const item = selectedCluster.items[0];
                    const entry = item.entry;
                    const locDisplay = [item.cityLabel, item.stateLabel].filter(Boolean).join(', ');
                    const validLinkedId = getValidLinkedProjectId(entry);

                    return (
                      <div>
                        <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                          <img
                            src={entry.photo_url}
                            alt={entry.project_name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/15 to-transparent" />
                          <button
                            type="button"
                            onClick={() => setSelectedClusterId(null)}
                            aria-label="Close installation preview"
                            className="absolute top-3 right-3 w-7 h-7 rounded-sm bg-[#0F172A]/80 hover:bg-[#0F172A] text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                            <span className="px-2.5 py-1 bg-white text-[#0F172A] text-xs font-bold rounded-sm shadow-sm tabular-nums">
                              {entry.installed_capacity}
                            </span>
                            {entry.installation_status && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#0F172A]/85 text-white text-[11px] font-medium rounded-sm">
                                {entry.installation_status === 'Commissioned' ? (
                                  <CheckCircle2 className="w-3 h-3 text-[#4ADE80]" />
                                ) : (
                                  <Clock className="w-3 h-3 text-[#FBBF24]" />
                                )}
                                {entry.installation_status}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-5">
                          {(entry.project_type || entry.completion_year) && (
                            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 mb-1.5">
                              {entry.project_type && <span>{entry.project_type}</span>}
                              {entry.project_type && entry.completion_year && <span aria-hidden="true">·</span>}
                              {entry.completion_year && <span>{entry.completion_year}</span>}
                            </div>
                          )}

                          <h3 className="text-lg font-bold text-[#0F172A] leading-snug">
                            {entry.project_name}
                          </h3>

                          <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                              <span className="font-medium text-slate-700">{locDisplay}</span>
                            </div>
                            {entry.client_name && (
                              <div className="flex items-center gap-2">
                                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{entry.client_name}</span>
                              </div>
                            )}
                          </div>

                          {entry.summary && (
                            <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-3">
                              {entry.summary}
                            </p>
                          )}

                          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                              {entry.latitude.toFixed(3)}°N, {entry.longitude.toFixed(3)}°E
                            </span>
                            {validLinkedId ? (
                              <button
                                type="button"
                                onClick={() => handleViewLinkedProject(validLinkedId)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] hover:bg-[#15803D] text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer"
                              >
                                <span>View Project</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  /* Clustered Region Preview Card */
                  <div>
                    <div className="px-5 py-4 bg-[#0F172A] text-white flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86EFAC]">
                          <Layers className="w-3.5 h-3.5" />
                          <span>{selectedCluster.items.length} Installations in Region</span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-white tabular-nums">
                          {formatCapacitySummary(selectedCluster.totalKWp).fullLabel} Combined Capacity
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedClusterId(null)}
                        aria-label="Close region preview"
                        className="p-1 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-600">
                        Zoom in to separate nearby pins
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          focusPoint(
                            selectedCluster.x,
                            selectedCluster.y,
                            Math.min(MAX_ZOOM, Math.max(zoom * 1.8, 3.2))
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 hover:border-[#0F172A] text-[#0F172A] text-[11px] font-semibold rounded-sm transition-colors cursor-pointer"
                      >
                        <ZoomIn className="w-3 h-3" />
                        Zoom Region
                      </button>
                    </div>

                    <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
                      {selectedCluster.items.map(item => {
                        const entry = item.entry;
                        const locDisplay = [item.cityLabel, item.stateLabel].filter(Boolean).join(', ');
                        const validLinkedId = getValidLinkedProjectId(entry);

                        return (
                          <div key={entry.id} className="p-4 hover:bg-slate-50/80 transition-colors">
                            <div className="flex gap-3">
                              <img
                                src={entry.photo_url}
                                alt={entry.project_name}
                                referrerPolicy="no-referrer"
                                className="w-16 h-14 object-cover rounded-sm border border-slate-200 shrink-0 bg-slate-100"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                                    {entry.project_name}
                                  </h4>
                                  <span className="text-[11px] font-bold text-[#15803D] shrink-0 tabular-nums">
                                    {entry.installed_capacity}
                                  </span>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-500 truncate">
                                  {locDisplay}
                                </p>
                                <div className="mt-2 flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-medium text-slate-500">
                                    {entry.installation_status || 'Solar EPC'}
                                  </span>
                                  {validLinkedId ? (
                                    <button
                                      type="button"
                                      onClick={() => handleViewLinkedProject(validLinkedId)}
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A] hover:text-[#15803D] transition-colors cursor-pointer"
                                    >
                                      <span>View Project</span>
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : publishedEntries.length > 0 ? (
              <div className="hidden lg:block absolute top-6 right-6 z-20 w-[268px] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-sm p-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#15803D]">
                  Interactive Presence Map
                </p>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Hover any marker for capacity details or click to inspect installation photographs and location specifications.
                </p>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Published locations</span>
                  <span className="font-bold text-[#0F172A] tabular-nums">
                    {projectedEntries.length}
                  </span>
                </div>
              </div>
            ) : (
              /* Clean architectural notice when 0 locations have been published yet */
              <div className="lg:absolute lg:top-6 lg:right-6 z-20 lg:w-[300px] border-t lg:border border-slate-200 bg-white/95 backdrop-blur-sm lg:rounded-sm p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#15803D]">
                  Pan-India Footprint
                </p>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  No map locations are currently published. Locations added and published through the Manager Portal&apos;s <strong>India Map Manager</strong> appear here automatically.
                </p>
              </div>
            )}
          </div>

          {/* Dynamic Active Project Locations Footer Strip (Strictly from published map entries) */}
          {stats.activeCities.length > 0 && (
            <div className="border-t border-slate-200 bg-white px-5 sm:px-6 py-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Active Mapped Locations
                </h3>
                <span className="text-xs text-slate-500">
                  Select a city to focus its installation on the map
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {stats.activeCities.map(loc => {
                  const isFocused = selectedCluster?.items.some(
                    it =>
                      it.cityLabel.toLowerCase() === loc.city.toLowerCase() &&
                      (!loc.state || it.stateLabel.toLowerCase() === loc.state.toLowerCase())
                  );
                  return (
                    <button
                      key={`${loc.city}-${loc.state}`}
                      type="button"
                      onClick={() => handleFocusCity(loc.city, loc.state)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs rounded-sm border transition-colors cursor-pointer ${
                        isFocused
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F8FAFC] hover:bg-white text-[#0F172A] border-slate-200 hover:border-[#15803D]'
                      }`}
                    >
                      <MapPin
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isFocused ? 'text-[#4ADE80]' : 'text-[#15803D]'
                        }`}
                      />
                      <span className="font-semibold">{loc.city}</span>
                      {loc.state && (
                        <span className={isFocused ? 'text-slate-300' : 'text-slate-500'}>
                          {loc.state}
                        </span>
                      )}
                      <span
                        className={`pl-1.5 border-l text-[11px] font-mono tabular-nums ${
                          isFocused
                            ? 'border-slate-700 text-[#86EFAC]'
                            : 'border-slate-200 text-[#15803D]'
                        }`}
                      >
                        {formatCapacitySummary(loc.totalKWp).fullLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
