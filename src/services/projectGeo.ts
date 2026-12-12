import { CompanyProject, IndiaMapEntry } from '../types';

export interface GeoCoord {
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
}

// Official 36 Indian States & Union Territories (matching india2023Low GeoJSON names)
export const INDIA_STATES: string[] = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Diu and Daman',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

// Normalized alias map for state names
const STATE_ALIASES: Record<string, string> = {
  'delhi ncr': 'Delhi',
  'new delhi': 'Delhi',
  'nct of delhi': 'Delhi',
  'orissa': 'Odisha',
  'pondicherry': 'Puducherry',
  'uttaranchal': 'Uttarakhand',
  'west bangal': 'West Bengal',
  'j&k': 'Jammu and Kashmir',
  'jammu & kashmir': 'Jammu and Kashmir',
  'up': 'Uttar Pradesh',
  'uk': 'Uttarakhand',
  'mp': 'Madhya Pradesh',
  'mh': 'Maharashtra',
  'rj': 'Rajasthan',
  'hr': 'Haryana',
  'gj': 'Gujarat',
  'tn': 'Tamil Nadu',
  'ka': 'Karnataka',
  'ap': 'Andhra Pradesh',
  'ts': 'Telangana',
  'wb': 'West Bengal',
  'pb': 'Punjab',
  'hp': 'Himachal Pradesh',
  'jh': 'Jharkhand',
  'cg': 'Chhattisgarh'
};

// State representative coordinates (capitals / industrial centroids)
export const INDIA_STATE_COORDS: Record<string, { latitude: number; longitude: number }> = {
  'Andaman and Nicobar Islands': { latitude: 11.6234, longitude: 92.7265 },
  'Andhra Pradesh': { latitude: 16.5062, longitude: 80.648 },
  'Arunachal Pradesh': { latitude: 27.0844, longitude: 93.6053 },
  'Assam': { latitude: 26.1445, longitude: 91.7362 },
  'Bihar': { latitude: 25.5941, longitude: 85.1376 },
  'Chandigarh': { latitude: 30.7333, longitude: 76.7794 },
  'Chhattisgarh': { latitude: 21.2514, longitude: 81.6296 },
  'Dadra and Nagar Haveli and Diu and Daman': { latitude: 20.3974, longitude: 72.8328 },
  'Delhi': { latitude: 28.6139, longitude: 77.209 },
  'Goa': { latitude: 15.4909, longitude: 73.8278 },
  'Gujarat': { latitude: 23.0225, longitude: 72.5714 },
  'Haryana': { latitude: 28.4595, longitude: 77.0266 },
  'Himachal Pradesh': { latitude: 31.1048, longitude: 77.1734 },
  'Jammu and Kashmir': { latitude: 32.7266, longitude: 74.857 },
  'Jharkhand': { latitude: 23.3441, longitude: 85.3096 },
  'Karnataka': { latitude: 12.9716, longitude: 77.5946 },
  'Kerala': { latitude: 9.9312, longitude: 76.2673 },
  'Ladakh': { latitude: 34.1526, longitude: 77.5771 },
  'Lakshadweep': { latitude: 10.5667, longitude: 72.6417 },
  'Madhya Pradesh': { latitude: 22.7196, longitude: 75.8577 },
  'Maharashtra': { latitude: 19.076, longitude: 72.8777 },
  'Manipur': { latitude: 24.817, longitude: 93.9368 },
  'Meghalaya': { latitude: 25.5788, longitude: 91.8933 },
  'Mizoram': { latitude: 23.7271, longitude: 92.7176 },
  'Nagaland': { latitude: 25.6751, longitude: 94.1086 },
  'Odisha': { latitude: 20.2961, longitude: 85.8245 },
  'Puducherry': { latitude: 11.9416, longitude: 79.8083 },
  'Punjab': { latitude: 30.901, longitude: 75.8573 },
  'Rajasthan': { latitude: 26.9124, longitude: 75.7873 },
  'Sikkim': { latitude: 27.3389, longitude: 88.6065 },
  'Tamil Nadu': { latitude: 13.0827, longitude: 80.2707 },
  'Telangana': { latitude: 17.385, longitude: 78.4867 },
  'Tripura': { latitude: 23.8315, longitude: 91.2868 },
  'Uttar Pradesh': { latitude: 26.8467, longitude: 80.9462 },
  'Uttarakhand': { latitude: 29.9457, longitude: 78.1642 },
  'West Bengal': { latitude: 22.5726, longitude: 88.3639 }
};

// Accurate coordinates for major Indian cities & industrial corridors
export const INDIA_CITY_COORDS: Record<string, { city: string; state: string; latitude: number; longitude: number }> = {
  laksar: { city: 'Laksar', state: 'Uttarakhand', latitude: 29.754, longitude: 78.0398 },
  haridwar: { city: 'Haridwar', state: 'Uttarakhand', latitude: 29.9457, longitude: 78.1642 },
  roorkee: { city: 'Roorkee', state: 'Uttarakhand', latitude: 29.8543, longitude: 77.888 },
  dehradun: { city: 'Dehradun', state: 'Uttarakhand', latitude: 30.3165, longitude: 78.0322 },
  rudrapur: { city: 'Rudrapur', state: 'Uttarakhand', latitude: 28.9875, longitude: 79.4141 },
  pantnagar: { city: 'Pantnagar', state: 'Uttarakhand', latitude: 29.0222, longitude: 79.4908 },
  tapukara: { city: 'Tapukara', state: 'Rajasthan', latitude: 28.1173, longitude: 76.8495 },
  tapukhera: { city: 'Tapukara', state: 'Rajasthan', latitude: 28.1173, longitude: 76.8495 },
  neemrana: { city: 'Neemrana', state: 'Rajasthan', latitude: 27.9889, longitude: 76.3883 },
  khushkhera: { city: 'Khushkhera', state: 'Rajasthan', latitude: 28.1332, longitude: 76.7985 },
  bhiwadi: { city: 'Bhiwadi', state: 'Rajasthan', latitude: 28.209, longitude: 76.8606 },
  alwar: { city: 'Alwar', state: 'Rajasthan', latitude: 27.553, longitude: 76.6346 },
  jaipur: { city: 'Jaipur', state: 'Rajasthan', latitude: 26.9124, longitude: 75.7873 },
  jodhpur: { city: 'Jodhpur', state: 'Rajasthan', latitude: 26.2389, longitude: 73.0243 },
  udaipur: { city: 'Udaipur', state: 'Rajasthan', latitude: 24.5854, longitude: 73.7125 },
  kota: { city: 'Kota', state: 'Rajasthan', latitude: 25.2138, longitude: 75.8648 },
  bikaner: { city: 'Bikaner', state: 'Rajasthan', latitude: 28.0229, longitude: 73.3119 },
  jaisalmer: { city: 'Jaisalmer', state: 'Rajasthan', latitude: 26.9157, longitude: 70.9083 },
  bawal: { city: 'Bawal', state: 'Haryana', latitude: 28.0812, longitude: 76.588 },
  rewari: { city: 'Rewari', state: 'Haryana', latitude: 28.192, longitude: 76.6191 },
  faridabad: { city: 'Faridabad', state: 'Haryana', latitude: 28.4089, longitude: 77.3178 },
  gurugram: { city: 'Gurugram', state: 'Haryana', latitude: 28.4595, longitude: 77.0266 },
  gurgaon: { city: 'Gurugram', state: 'Haryana', latitude: 28.4595, longitude: 77.0266 },
  manesar: { city: 'Manesar', state: 'Haryana', latitude: 28.3596, longitude: 76.939 },
  panipat: { city: 'Panipat', state: 'Haryana', latitude: 29.3909, longitude: 76.9635 },
  sonipat: { city: 'Sonipat', state: 'Haryana', latitude: 28.9931, longitude: 77.0151 },
  rohtak: { city: 'Rohtak', state: 'Haryana', latitude: 28.8955, longitude: 76.6066 },
  hisar: { city: 'Hisar', state: 'Haryana', latitude: 29.1492, longitude: 75.7217 },
  ambala: { city: 'Ambala', state: 'Haryana', latitude: 30.3752, longitude: 76.7821 },
  delhi: { city: 'New Delhi', state: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  'new delhi': { city: 'New Delhi', state: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  'delhi ncr': { city: 'New Delhi', state: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  bijnor: { city: 'Bijnor', state: 'Uttar Pradesh', latitude: 29.3724, longitude: 78.1366 },
  najibabad: { city: 'Najibabad', state: 'Uttar Pradesh', latitude: 29.6133, longitude: 78.3436 },
  noida: { city: 'Noida', state: 'Uttar Pradesh', latitude: 28.5355, longitude: 77.391 },
  'greater noida': { city: 'Greater Noida', state: 'Uttar Pradesh', latitude: 28.4744, longitude: 77.504 },
  ghaziabad: { city: 'Ghaziabad', state: 'Uttar Pradesh', latitude: 28.6692, longitude: 77.4538 },
  meerut: { city: 'Meerut', state: 'Uttar Pradesh', latitude: 28.9845, longitude: 77.7064 },
  moradabad: { city: 'Moradabad', state: 'Uttar Pradesh', latitude: 28.8386, longitude: 78.7733 },
  lucknow: { city: 'Lucknow', state: 'Uttar Pradesh', latitude: 26.8467, longitude: 80.9462 },
  kanpur: { city: 'Kanpur', state: 'Uttar Pradesh', latitude: 26.4499, longitude: 80.3319 },
  agra: { city: 'Agra', state: 'Uttar Pradesh', latitude: 27.1767, longitude: 78.0081 },
  varanasi: { city: 'Varanasi', state: 'Uttar Pradesh', latitude: 25.3176, longitude: 82.9739 },
  prayagraj: { city: 'Prayagraj', state: 'Uttar Pradesh', latitude: 25.4358, longitude: 81.8463 },
  bareilly: { city: 'Bareilly', state: 'Uttar Pradesh', latitude: 28.367, longitude: 79.4304 },
  chandigarh: { city: 'Chandigarh', state: 'Chandigarh', latitude: 30.7333, longitude: 76.7794 },
  ludhiana: { city: 'Ludhiana', state: 'Punjab', latitude: 30.901, longitude: 75.8573 },
  amritsar: { city: 'Amritsar', state: 'Punjab', latitude: 31.634, longitude: 74.8723 },
  jalandhar: { city: 'Jalandhar', state: 'Punjab', latitude: 31.326, longitude: 75.5762 },
  mohali: { city: 'Mohali', state: 'Punjab', latitude: 30.7046, longitude: 76.7179 },
  patiala: { city: 'Patiala', state: 'Punjab', latitude: 30.3398, longitude: 76.3869 },
  bathinda: { city: 'Bathinda', state: 'Punjab', latitude: 30.211, longitude: 74.9455 },
  baddi: { city: 'Baddi', state: 'Himachal Pradesh', latitude: 30.9578, longitude: 76.7914 },
  shimla: { city: 'Shimla', state: 'Himachal Pradesh', latitude: 31.1048, longitude: 77.1734 },
  ahmedabad: { city: 'Ahmedabad', state: 'Gujarat', latitude: 23.0225, longitude: 72.5714 },
  sanand: { city: 'Sanand', state: 'Gujarat', latitude: 22.9918, longitude: 72.3812 },
  surat: { city: 'Surat', state: 'Gujarat', latitude: 21.1702, longitude: 72.8311 },
  vadodara: { city: 'Vadodara', state: 'Gujarat', latitude: 22.3072, longitude: 73.1812 },
  rajkot: { city: 'Rajkot', state: 'Gujarat', latitude: 22.3039, longitude: 70.8022 },
  jamnagar: { city: 'Jamnagar', state: 'Gujarat', latitude: 22.4707, longitude: 70.0577 },
  bhavnagar: { city: 'Bhavnagar', state: 'Gujarat', latitude: 21.7645, longitude: 72.1519 },
  kutch: { city: 'Bhuj', state: 'Gujarat', latitude: 23.242, longitude: 69.6669 },
  bhuj: { city: 'Bhuj', state: 'Gujarat', latitude: 23.242, longitude: 69.6669 },
  vapi: { city: 'Vapi', state: 'Gujarat', latitude: 20.3893, longitude: 72.9106 },
  mumbai: { city: 'Mumbai', state: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
  pune: { city: 'Pune', state: 'Maharashtra', latitude: 18.5204, longitude: 73.8567 },
  chakan: { city: 'Chakan', state: 'Maharashtra', latitude: 18.7606, longitude: 73.8636 },
  ranjangaon: { city: 'Ranjangaon', state: 'Maharashtra', latitude: 18.7537, longitude: 74.2429 },
  nashik: { city: 'Nashik', state: 'Maharashtra', latitude: 19.9975, longitude: 73.7898 },
  nagpur: { city: 'Nagpur', state: 'Maharashtra', latitude: 21.1458, longitude: 79.0882 },
  aurangabad: { city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', latitude: 19.8762, longitude: 75.3433 },
  thane: { city: 'Thane', state: 'Maharashtra', latitude: 19.2183, longitude: 72.9781 },
  indore: { city: 'Indore', state: 'Madhya Pradesh', latitude: 22.7196, longitude: 75.8577 },
  pithampur: { city: 'Pithampur', state: 'Madhya Pradesh', latitude: 22.6133, longitude: 75.6822 },
  bhopal: { city: 'Bhopal', state: 'Madhya Pradesh', latitude: 23.2599, longitude: 77.4126 },
  gwalior: { city: 'Gwalior', state: 'Madhya Pradesh', latitude: 26.2183, longitude: 78.1828 },
  jabalpur: { city: 'Jabalpur', state: 'Madhya Pradesh', latitude: 23.1815, longitude: 79.9864 },
  rewa: { city: 'Rewa', state: 'Madhya Pradesh', latitude: 24.5362, longitude: 81.3037 },
  raipur: { city: 'Raipur', state: 'Chhattisgarh', latitude: 21.2514, longitude: 81.6296 },
  bengaluru: { city: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  bangalore: { city: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  mysuru: { city: 'Mysuru', state: 'Karnataka', latitude: 12.2958, longitude: 76.6394 },
  hubballi: { city: 'Hubballi', state: 'Karnataka', latitude: 15.3647, longitude: 75.124 },
  mangaluru: { city: 'Mangaluru', state: 'Karnataka', latitude: 12.9141, longitude: 74.856 },
  chennai: { city: 'Chennai', state: 'Tamil Nadu', latitude: 13.0827, longitude: 80.2707 },
  sriperumbudur: { city: 'Sriperumbudur', state: 'Tamil Nadu', latitude: 12.9675, longitude: 79.9419 },
  hosur: { city: 'Hosur', state: 'Tamil Nadu', latitude: 12.7409, longitude: 77.8253 },
  coimbatore: { city: 'Coimbatore', state: 'Tamil Nadu', latitude: 11.0168, longitude: 76.9558 },
  madurai: { city: 'Madurai', state: 'Tamil Nadu', latitude: 9.9252, longitude: 78.1198 },
  trichy: { city: 'Tiruchirappalli', state: 'Tamil Nadu', latitude: 10.7905, longitude: 78.7047 },
  puducherry: { city: 'Puducherry', state: 'Puducherry', latitude: 11.9416, longitude: 79.8083 },
  pondicherry: { city: 'Puducherry', state: 'Puducherry', latitude: 11.9416, longitude: 79.8083 },
  hyderabad: { city: 'Hyderabad', state: 'Telangana', latitude: 17.385, longitude: 78.4867 },
  warangal: { city: 'Warangal', state: 'Telangana', latitude: 17.9689, longitude: 79.5941 },
  visakhapatnam: { city: 'Visakhapatnam', state: 'Andhra Pradesh', latitude: 17.6868, longitude: 83.2185 },
  vijayawada: { city: 'Vijayawada', state: 'Andhra Pradesh', latitude: 16.5062, longitude: 80.648 },
  tirupati: { city: 'Tirupati', state: 'Andhra Pradesh', latitude: 13.6288, longitude: 79.4192 },
  anantapur: { city: 'Anantapur', state: 'Andhra Pradesh', latitude: 14.6819, longitude: 77.6006 },
  kochi: { city: 'Kochi', state: 'Kerala', latitude: 9.9312, longitude: 76.2673 },
  thiruvananthapuram: { city: 'Thiruvananthapuram', state: 'Kerala', latitude: 8.5241, longitude: 76.9366 },
  kolkata: { city: 'Kolkata', state: 'West Bengal', latitude: 22.5726, longitude: 88.3639 },
  durgapur: { city: 'Durgapur', state: 'West Bengal', latitude: 23.5204, longitude: 87.3119 },
  siliguri: { city: 'Siliguri', state: 'West Bengal', latitude: 26.7271, longitude: 88.3953 },
  jamshedpur: { city: 'Jamshedpur', state: 'Jharkhand', latitude: 22.8046, longitude: 86.2029 },
  ranchi: { city: 'Ranchi', state: 'Jharkhand', latitude: 23.3441, longitude: 85.3096 },
  dhanbad: { city: 'Dhanbad', state: 'Jharkhand', latitude: 23.7957, longitude: 86.4304 },
  bhubaneswar: { city: 'Bhubaneswar', state: 'Odisha', latitude: 20.2961, longitude: 85.8245 },
  rourkela: { city: 'Rourkela', state: 'Odisha', latitude: 22.2604, longitude: 84.8536 },
  patna: { city: 'Patna', state: 'Bihar', latitude: 25.5941, longitude: 85.1376 },
  guwahati: { city: 'Guwahati', state: 'Assam', latitude: 26.1445, longitude: 91.7362 },
  panaji: { city: 'Panaji', state: 'Goa', latitude: 15.4909, longitude: 73.8278 },
  jammu: { city: 'Jammu', state: 'Jammu and Kashmir', latitude: 32.7266, longitude: 74.857 },
  srinagar: { city: 'Srinagar', state: 'Jammu and Kashmir', latitude: 34.0837, longitude: 74.7973 },
  leh: { city: 'Leh', state: 'Ladakh', latitude: 34.1526, longitude: 77.5771 }
};

export function normalizeIndianState(raw: string | undefined): string {
  if (!raw) return '';
  const cleaned = raw.trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (STATE_ALIASES[lower]) return STATE_ALIASES[lower];
  const exact = INDIA_STATES.find(s => s.toLowerCase() === lower);
  if (exact) return exact;
  const partial = INDIA_STATES.find(s => lower.includes(s.toLowerCase()));
  return partial || cleaned;
}

export function lookupIndiaCoordinates(
  city?: string,
  state?: string,
  rawLocation?: string
): { latitude: number; longitude: number; city: string; state: string; country: string } | null {
  const candidates: string[] = [];
  if (city?.trim()) candidates.push(city.trim().toLowerCase());
  if (rawLocation?.trim()) {
    rawLocation
      .split(/[,|-]+/)
      .map(s => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach(part => {
        candidates.push(part);
        part
          .replace(/industrial area|industrial hub|riico|sector \d+|phase \d+|district/gi, '')
          .trim()
          .split(/\s+/)
          .filter(w => w.length >= 3)
          .forEach(w => candidates.push(w));
      });
  }

  for (const key of candidates) {
    if (INDIA_CITY_COORDS[key]) {
      const match = INDIA_CITY_COORDS[key];
      return {
        latitude: match.latitude,
        longitude: match.longitude,
        city: city?.trim() || match.city,
        state: normalizeIndianState(state) || match.state,
        country: 'India'
      };
    }
  }

  // Fallback substring scan against known cities in rawLocation
  const fullText = `${city || ''} ${rawLocation || ''}`.toLowerCase();
  for (const [key, match] of Object.entries(INDIA_CITY_COORDS)) {
    if (key.length >= 4 && fullText.includes(key)) {
      return {
        latitude: match.latitude,
        longitude: match.longitude,
        city: city?.trim() || match.city,
        state: normalizeIndianState(state) || match.state,
        country: 'India'
      };
    }
  }

  // Fallback to state centroid
  const normState = normalizeIndianState(state || rawLocation);
  if (normState && INDIA_STATE_COORDS[normState]) {
    const sc = INDIA_STATE_COORDS[normState];
    return {
      latitude: sc.latitude,
      longitude: sc.longitude,
      city: city?.trim() || '',
      state: normState,
      country: 'India'
    };
  }

  return null;
}

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/**
 * Enrich legacy or partial CompanyProject records with resolved city, state, country, and coordinates
 * without ever overwriting explicit admin-provided coordinates.
 */
export function enrichProjectLocation(project: CompanyProject): CompanyProject {
  const hasCoords = isValidCoordinate(project.latitude, project.longitude);
  const existingCity = (project.city || '').trim();
  const existingState = normalizeIndianState(project.state);
  const existingCountry = (project.country || '').trim() || 'India';

  if (hasCoords && existingCity && existingState) {
    return {
      ...project,
      city: existingCity,
      state: existingState,
      country: existingCountry,
      is_published: project.is_published !== false
    };
  }

  const resolved = lookupIndiaCoordinates(existingCity, existingState, project.location);
  const fallbackCityFromLocation =
    existingCity ||
    resolved?.city ||
    (project.location ? project.location.split(',')[0].trim() : '');
  const fallbackStateFromLocation =
    existingState ||
    resolved?.state ||
    normalizeIndianState(project.location);

  return {
    ...project,
    city: fallbackCityFromLocation || undefined,
    state: fallbackStateFromLocation || undefined,
    country: existingCountry,
    latitude: hasCoords ? project.latitude : resolved?.latitude,
    longitude: hasCoords ? project.longitude : resolved?.longitude,
    is_published: project.is_published !== false
  };
}

/**
 * Determine whether a project should be publicly shown on the website & India map.
 * Never shows draft, unpublished, private, or deleted projects.
 */
export function isProjectPubliclyVisible(project: CompanyProject | null | undefined): boolean {
  if (!project) return false;
  if (project.is_published === false) return false;
  return true;
}

/**
 * Parse capacity string (e.g., "6 MW", "1808 kWp", "1,808.82 kWp", "2.5 MWp", "500 kW")
 * accurately into kWp.
 */
export function parseCapacityToKWp(capacityStr: string | undefined): number {
  if (!capacityStr) return 0;
  const cleaned = capacityStr.replace(/,/g, '').trim();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(gwp|gw|mwp|mw|kwp|kw|wp|w)?/i);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  if (!Number.isFinite(value) || value < 0) return 0;
  const unit = (match[2] || 'kwp').toLowerCase();
  if (unit === 'gw' || unit === 'gwp') return value * 1_000_000;
  if (unit === 'mw' || unit === 'mwp') return value * 1_000;
  if (unit === 'w' || unit === 'wp') return value / 1_000;
  return value; // kW or kWp
}

export function formatCapacitySummary(totalKWp: number): {
  primaryValue: string;
  unit: 'MWp' | 'kWp';
  fullLabel: string;
  secondaryLabel: string;
} {
  const safeKWp = Math.max(0, Number.isFinite(totalKWp) ? totalKWp : 0);
  if (safeKWp >= 1000) {
    const mwp = safeKWp / 1000;
    const formatted = mwp >= 100 ? mwp.toFixed(1) : Number(mwp.toFixed(2)).toString();
    return {
      primaryValue: formatted,
      unit: 'MWp',
      fullLabel: `${formatted} MWp`,
      secondaryLabel: `${Math.round(safeKWp).toLocaleString('en-IN')} kWp`
    };
  }
  const formatted = Number(safeKWp.toFixed(1)).toLocaleString('en-IN');
  return {
    primaryValue: formatted,
    unit: 'kWp',
    fullLabel: `${formatted} kWp`,
    secondaryLabel: `${(safeKWp / 1000).toFixed(2)} MWp`
  };
}

export interface PortfolioMapStats {
  totalProjects: number;
  totalCapacityKWp: number;
  capacityFormatted: ReturnType<typeof formatCapacitySummary>;
  statesCovered: number;
  citiesCovered: number;
  activeStates: string[];
  activeCities: { city: string; state: string; count: number; totalKWp: number }[];
}

export function computePortfolioMapStats(publishedProjects: CompanyProject[]): PortfolioMapStats {
  const stateSet = new Set<string>();
  const cityMap = new Map<string, { city: string; state: string; count: number; totalKWp: number }>();
  let totalKWp = 0;

  publishedProjects.forEach(p => {
    const enriched = enrichProjectLocation(p);
    const kwp = parseCapacityToKWp(enriched.capacity);
    totalKWp += kwp;

    const st = normalizeIndianState(enriched.state);
    if (st) stateSet.add(st);

    const city = (enriched.city || '').trim();
    if (city) {
      const key = `${city.toLowerCase()}|${st.toLowerCase()}`;
      const prev = cityMap.get(key);
      if (prev) {
        prev.count += 1;
        prev.totalKWp += kwp;
      } else {
        cityMap.set(key, { city, state: st, count: 1, totalKWp: kwp });
      }
    }
  });

  const activeStates = Array.from(stateSet).sort((a, b) => a.localeCompare(b));
  const activeCities = Array.from(cityMap.values()).sort((a, b) => b.totalKWp - a.totalKWp || a.city.localeCompare(b.city));

  return {
    totalProjects: publishedProjects.length,
    totalCapacityKWp: totalKWp,
    capacityFormatted: formatCapacitySummary(totalKWp),
    statesCovered: activeStates.length,
    citiesCovered: activeCities.length,
    activeStates,
    activeCities
  };
}

/**
 * Determine whether an independent India Map Manager entry is published for public homepage display.
 * Strictly allows ONLY entries with visibility_status === 'Published'.
 */
export function isMapEntryPublished(entry: IndiaMapEntry | null | undefined): boolean {
  if (!entry) return false;
  return entry.visibility_status === 'Published';
}

/**
 * Compute live homepage map KPIs exclusively from published IndiaMapEntry records.
 */
export function computeIndiaMapStats(entries: IndiaMapEntry[]): PortfolioMapStats {
  const published = entries.filter(isMapEntryPublished);
  const stateSet = new Set<string>();
  const cityMap = new Map<string, { city: string; state: string; count: number; totalKWp: number }>();
  let totalKWp = 0;

  published.forEach(entry => {
    const kwp = parseCapacityToKWp(entry.installed_capacity);
    totalKWp += kwp;

    const st = normalizeIndianState(entry.state);
    if (st) stateSet.add(st);

    const city = (entry.city || '').trim();
    if (city) {
      const key = `${city.toLowerCase()}|${st.toLowerCase()}`;
      const prev = cityMap.get(key);
      if (prev) {
        prev.count += 1;
        prev.totalKWp += kwp;
      } else {
        cityMap.set(key, { city, state: st, count: 1, totalKWp: kwp });
      }
    }
  });

  const activeStates = Array.from(stateSet).sort((a, b) => a.localeCompare(b));
  const activeCities = Array.from(cityMap.values()).sort(
    (a, b) => b.totalKWp - a.totalKWp || a.city.localeCompare(b.city)
  );

  return {
    totalProjects: published.length,
    totalCapacityKWp: totalKWp,
    capacityFormatted: formatCapacitySummary(totalKWp),
    statesCovered: activeStates.length,
    citiesCovered: activeCities.length,
    activeStates,
    activeCities
  };
}

