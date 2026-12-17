export type Mode = "tv" | "radio" | "webcam";

export interface Country {
  code: string;
  name: string;
  capital?: string;
  timeZone?: string;
  count?: number;
  coordinates?: [number, number];
}

export interface Channel {
  id: string;
  name: string;
  country: string;
  languages: string[];
  streams: string[];
  youtube: string[];
  geoBlocked: boolean;
  categories?: string[];
}

export const MODES: { id: Mode; label: string; singular: string; plural: string }[] = [
  { id: "tv", label: "TV", singular: "Channel", plural: "Channels" },
  { id: "radio", label: "Radio", singular: "Station", plural: "Stations" },
  { id: "webcam", label: "Webcam", singular: "Webcam", plural: "Webcams" },
];

export const CATEGORIES: Record<Mode, string[]> = {
  tv: ["All Channels", "Top News", "News", "Music", "Sports", "Auto", "Animation", "Business", "Classic", "Comedy", "Cooking", "Culture", "Documentary", "Education", "Entertainment", "Family", "General", "Kids", "Legislative", "Lifestyle", "Movies", "Outdoor", "Relax", "Religious", "Series", "Science", "Shop", "Show", "Travel", "Weather"],
  radio: ["All Stations", "News", "Talk", "Sports", "Politics", "Hits", "Pop", "Rock", "Hip-Hop", "Electronic", "Indie", "Metal", "Jazz", "Classical", "Soul", "Blues", "Reggae", "Folk", "Country", "Latin", "Schlager", "70s", "80s", "90s", "Oldies", "Chill", "Easy Listening", "Christmas", "LGBTQ+", "Religious"],
  webcam: ["All Webcams", "City", "Traffic", "Beach", "Harbor", "Airport", "Train", "Mountain", "Volcano", "Nature", "Animals", "Landmark", "Weather", "Ski", "Lake", "River", "Park", "Sports", "Space", "Underwater", "Construction"],
};

export const LANGUAGES: Record<string, string> = {
  ara: "Arabic", ben: "Bengali", cat: "Catalan", ces: "Czech", dan: "Danish", deu: "German",
  ell: "Greek", eng: "English", fas: "Persian", fin: "Finnish", fra: "French", heb: "Hebrew",
  hin: "Hindi", hun: "Hungarian", ind: "Indonesian", ita: "Italian", jpn: "Japanese",
  kor: "Korean", mal: "Malayalam", nld: "Dutch", nor: "Norwegian", pol: "Polish",
  por: "Portuguese", ron: "Romanian", rus: "Russian", spa: "Spanish", swe: "Swedish",
  tam: "Tamil", tel: "Telugu", tha: "Thai", tur: "Turkish", ukr: "Ukrainian",
  urd: "Urdu", vie: "Vietnamese", zho: "Chinese",
};

const countryRows: [string, string, string, number, number][] = [
  ["AD","Andorra","Europe/Andorra",1.5,42.5], ["AE","United Arab Emirates","Asia/Dubai",54,24],
  ["AF","Afghanistan","Asia/Kabul",66,33], ["AG","Antigua and Barbuda","America/Antigua",-61.8,17.1],
  ["AL","Albania","Europe/Tirane",20,41], ["AM","Armenia","Asia/Yerevan",45,40],
  ["AO","Angola","Africa/Luanda",18,-12], ["AR","Argentina","America/Argentina/Buenos_Aires",-64,-35],
  ["AT","Austria","Europe/Vienna",14,47.5], ["AU","Australia","Australia/Sydney",134,-25],
  ["AW","Aruba","America/Aruba",-70,12.5], ["AZ","Azerbaijan","Asia/Baku",48,40],
  ["BA","Bosnia and Herzegovina","Europe/Sarajevo",18,44], ["BD","Bangladesh","Asia/Dhaka",90,24],
  ["BE","Belgium","Europe/Brussels",4.5,50.8], ["BF","Burkina Faso","Africa/Ouagadougou",-2,12],
  ["BG","Bulgaria","Europe/Sofia",25,43], ["BH","Bahrain","Asia/Bahrain",50.5,26],
  ["BI","Burundi","Africa/Bujumbura",30,-3.5], ["BJ","Benin","Africa/Porto-Novo",2.3,9.5],
  ["BO","Bolivia","America/La_Paz",-65,-17], ["BQ","Bonaire","America/Kralendijk",-68.3,12.2],
  ["BR","Brazil","America/Sao_Paulo",-52,-11], ["BS","Bahamas","America/Nassau",-77,25],
  ["BT","Bhutan","Asia/Thimphu",90.5,27.5], ["BW","Botswana","Africa/Gaborone",24,-22],
  ["BY","Belarus","Europe/Minsk",28,53.5], ["BZ","Belize","America/Belize",-88.7,17.2],
  ["CA","Canada","America/Toronto",-105,59], ["CD","Democratic Republic of the Congo","Africa/Kinshasa",23,-3],
  ["CF","Central African Republic","Africa/Bangui",21,7], ["CG","Republic of the Congo","Africa/Brazzaville",15,-1],
  ["CH","Switzerland","Europe/Zurich",8.2,46.8], ["CI","Ivory Coast","Africa/Abidjan",-5.5,7.5],
  ["CL","Chile","America/Santiago",-71,-34], ["CM","Cameroon","Africa/Douala",12,6],
  ["CN","China","Asia/Shanghai",104,35], ["CO","Colombia","America/Bogota",-73,4],
  ["CR","Costa Rica","America/Costa_Rica",-84,10], ["CU","Cuba","America/Havana",-79,22],
  ["CV","Cape Verde","Atlantic/Cape_Verde",-24,16], ["CY","Cyprus","Asia/Nicosia",33,35],
  ["CZ","Czechia","Europe/Prague",15.5,50], ["DE","Germany","Europe/Berlin",10.5,51],
  ["DJ","Djibouti","Africa/Djibouti",42.5,11.5], ["DK","Denmark","Europe/Copenhagen",10,56],
  ["DM","Dominica","America/Dominica",-61.3,15.4], ["DO","Dominican Republic","America/Santo_Domingo",-70,19],
  ["DZ","Algeria","Africa/Algiers",3,28], ["EC","Ecuador","America/Guayaquil",-78,-2],
  ["EE","Estonia","Europe/Tallinn",25.5,59], ["EG","Egypt","Africa/Cairo",30,27],
  ["ER","Eritrea","Africa/Asmara",39,15], ["ES","Spain","Europe/Madrid",-4,40],
  ["ET","Ethiopia","Africa/Addis_Ababa",39,8], ["FI","Finland","Europe/Helsinki",26,64],
  ["FJ","Fiji","Pacific/Fiji",178,-18], ["FR","France","Europe/Paris",2,46],
  ["GA","Gabon","Africa/Libreville",11.5,-0.5], ["GB","United Kingdom","Europe/London",-2.5,54],
  ["GE","Georgia","Asia/Tbilisi",44,42], ["GH","Ghana","Africa/Accra",-2,8],
  ["GL","Greenland","America/Godthab",-42,72], ["GM","Gambia","Africa/Banjul",-15.5,13.5],
  ["GN","Guinea","Africa/Conakry",-11,11], ["GQ","Equatorial Guinea","Africa/Malabo",10,1.5],
  ["GR","Greece","Europe/Athens",23,39], ["GT","Guatemala","America/Guatemala",-90,15],
  ["GU","Guam","Pacific/Guam",144.8,13.4], ["GY","Guyana","America/Guyana",-59,5],
  ["HK","Hong Kong","Asia/Hong_Kong",114.2,22.3], ["HN","Honduras","America/Tegucigalpa",-86.5,15],
  ["HR","Croatia","Europe/Zagreb",16,45], ["HT","Haiti","America/Port-au-Prince",-72.5,19],
  ["HU","Hungary","Europe/Budapest",19.5,47], ["ID","Indonesia","Asia/Jakarta",118,-3],
  ["IE","Ireland","Europe/Dublin",-8,53], ["IL","Israel","Asia/Jerusalem",35,31.5],
  ["IN","India","Asia/Kolkata",79,22], ["IQ","Iraq","Asia/Baghdad",44,33],
  ["IR","Iran","Asia/Tehran",54,32], ["IS","Iceland","Atlantic/Reykjavik",-19,65],
  ["IT","Italy","Europe/Rome",12.5,42.5], ["JM","Jamaica","America/Jamaica",-77.3,18],
  ["JO","Jordan","Asia/Amman",36,31], ["JP","Japan","Asia/Tokyo",138,37],
  ["KE","Kenya","Africa/Nairobi",38,0.5], ["KG","Kyrgyzstan","Asia/Bishkek",75,41],
  ["KH","Cambodia","Asia/Phnom_Penh",105,13], ["KR","South Korea","Asia/Seoul",128,36],
  ["KW","Kuwait","Asia/Kuwait",47.5,29.5], ["KZ","Kazakhstan","Asia/Almaty",68,48],
  ["LA","Laos","Asia/Vientiane",103,18], ["LB","Lebanon","Asia/Beirut",35.8,33.8],
  ["LK","Sri Lanka","Asia/Colombo",81,7], ["LR","Liberia","Africa/Monrovia",-9.5,6.5],
  ["LT","Lithuania","Europe/Vilnius",24,55.5], ["LU","Luxembourg","Europe/Luxembourg",6,49.8],
  ["LV","Latvia","Europe/Riga",25,57], ["LY","Libya","Africa/Tripoli",17,27],
  ["MA","Morocco","Africa/Casablanca",-7,32], ["MD","Moldova","Europe/Chisinau",29,47],
  ["ME","Montenegro","Europe/Podgorica",19.3,42.7], ["MG","Madagascar","Indian/Antananarivo",47,-19],
  ["MK","North Macedonia","Europe/Skopje",21.7,41.6], ["ML","Mali","Africa/Bamako",-4,17],
  ["MM","Myanmar","Asia/Yangon",96,21], ["MN","Mongolia","Asia/Ulaanbaatar",103,46],
  ["MT","Malta","Europe/Malta",14.4,35.9], ["MU","Mauritius","Indian/Mauritius",57.5,-20.2],
  ["MV","Maldives","Indian/Maldives",73,3], ["MX","Mexico","America/Mexico_City",-102,24],
  ["MY","Malaysia","Asia/Kuala_Lumpur",102,4], ["MZ","Mozambique","Africa/Maputo",35,-18],
  ["NA","Namibia","Africa/Windhoek",17,-22], ["NE","Niger","Africa/Niamey",8,17],
  ["NG","Nigeria","Africa/Lagos",8,9], ["NI","Nicaragua","America/Managua",-85,13],
  ["NL","Netherlands","Europe/Amsterdam",5,52], ["NO","Norway","Europe/Oslo",9,63],
  ["NP","Nepal","Asia/Kathmandu",84,28], ["NZ","New Zealand","Pacific/Auckland",173,-41],
  ["OM","Oman","Asia/Muscat",57,21], ["PA","Panama","America/Panama",-80,9],
  ["PE","Peru","America/Lima",-76,-10], ["PG","Papua New Guinea","Pacific/Port_Moresby",147,-6],
  ["PH","Philippines","Asia/Manila",123,12], ["PK","Pakistan","Asia/Karachi",69,30],
  ["PL","Poland","Europe/Warsaw",19,52], ["PR","Puerto Rico","America/Puerto_Rico",-66.5,18.2],
  ["PS","Palestine","Asia/Gaza",35.2,31.9], ["PT","Portugal","Europe/Lisbon",-8,39.5],
  ["PY","Paraguay","America/Asuncion",-58,-23], ["QA","Qatar","Asia/Qatar",51,25],
  ["RO","Romania","Europe/Bucharest",25,46], ["RS","Serbia","Europe/Belgrade",21,44],
  ["RU","Russia","Europe/Moscow",95,60], ["RW","Rwanda","Africa/Kigali",30,-2],
  ["SA","Saudi Arabia","Asia/Riyadh",45,24], ["SD","Sudan","Africa/Khartoum",30,16],
  ["SE","Sweden","Europe/Stockholm",16,63], ["SG","Singapore","Asia/Singapore",104,1.3],
  ["SI","Slovenia","Europe/Ljubljana",15,46], ["SK","Slovakia","Europe/Bratislava",19.5,49],
  ["SN","Senegal","Africa/Dakar",-14,14.5], ["SO","Somalia","Africa/Mogadishu",46,6],
  ["SV","El Salvador","America/El_Salvador",-89,13.7], ["SY","Syria","Asia/Damascus",38,35],
  ["TD","Chad","Africa/Ndjamena",19,15], ["TG","Togo","Africa/Lome",1,8],
  ["TH","Thailand","Asia/Bangkok",101,15], ["TN","Tunisia","Africa/Tunis",10,34],
  ["TR","Turkey","Europe/Istanbul",35,39], ["TT","Trinidad and Tobago","America/Port_of_Spain",-61.3,10.5],
  ["TW","Taiwan","Asia/Taipei",121,24], ["TZ","Tanzania","Africa/Dar_es_Salaam",35,-6],
  ["UA","Ukraine","Europe/Kiev",32,49], ["UG","Uganda","Africa/Kampala",32,1],
  ["US","United States","America/New_York",-98,38], ["UY","Uruguay","America/Montevideo",-56,-33],
  ["UZ","Uzbekistan","Asia/Tashkent",65,41], ["VE","Venezuela","America/Caracas",-66,8],
  ["VG","British Virgin Islands","America/Tortola",-64.6,18.4], ["VN","Vietnam","Asia/Ho_Chi_Minh",108,16],
  ["YE","Yemen","Asia/Aden",48,15], ["ZA","South Africa","Africa/Johannesburg",25,-29],
  ["ZM","Zambia","Africa/Lusaka",28,-14], ["ZW","Zimbabwe","Africa/Harare",30,-19],
];

export const FALLBACK_COUNTRIES: Country[] = countryRows
  .map(([code, name, timeZone, longitude, latitude]) => ({
    code, name, timeZone, coordinates: [longitude, latitude] as [number, number],
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function flag(code: string): string {
  const normalized = code.toUpperCase() === "UK" ? "GB" : code.toUpperCase();
  return normalized.replace(/./g, (letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)));
}

export function getMode(segment?: string): Mode {
  return segment === "radio" ? "radio" : segment === "webcams" || segment === "webcam" ? "webcam" : "tv";
}

export function getRoute(mode: Mode): string {
  return mode === "webcam" ? "/webcams" : `/${mode}`;
}

export function countryCode(code: string): string {
  return code.toUpperCase() === "UK" ? "GB" : code.toUpperCase();
}

export function sitePath(path: string, base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""): string {
  const prefix = base.trim().replace(/^\/+|\/+$/g, "");
  const suffix = path.replace(/^\/+|\/+$/g, "");
  return `/${prefix ? `${prefix}/` : ""}${suffix ? `${suffix}/` : ""}`;
}

export function stripBasePath(path: string, base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""): string {
  const prefix = base.trim().replace(/^\/+|\/+$/g, "");
  return prefix && (path === `/${prefix}` || path.startsWith(`/${prefix}/`)) ? path.slice(prefix.length + 1) || "/" : path;
}

export function categoryKey(value: string): string {
  return value.toLowerCase().replaceAll(" ", "-").replaceAll("+", "");
}

export function catalogUrl(mode: Mode, country?: string, category?: string): string {
  if (country && !/^[A-Za-z]{2}$/.test(country)) throw new Error("Invalid country");
  if (category && !/^[a-z0-9-]+$/.test(category)) throw new Error("Invalid category");
  const resource = country ? `countries/${country.toLowerCase()}.json` : category ? `categories/${category}.json` : "countries_metadata.json";
  return `https://data.famelack.com/${modeDirectory(mode)}/${resource}`;
}

export function catalogSnapshotUrl(mode: Mode, resource: "index" | "channels"): string {
  return `${sitePath(`/catalog/${modeDirectory(mode)}`)}${resource}.json`;
}

export interface CatalogIndex {
  countries: unknown;
  languages: unknown;
  categories: Record<string, string[]>;
}

export function catalogChannels(channels: unknown, index: CatalogIndex, country?: string, category?: string): unknown[] {
  if (!Array.isArray(channels)) throw new Error("This directory could not be read.");
  if (country) return channels.filter((item) => item && typeof item === "object" && typeof item.country === "string" && item.country.toLowerCase() === country.toLowerCase());
  if (!category || ["all", "all-channels", "all-stations", "all-webcams"].includes(category)) return channels;
  const ids = index.categories[category];
  if (!Array.isArray(ids)) throw new Error("This category is not available.");
  const selected = new Set(ids);
  return channels.filter((item) => item && typeof item === "object" && typeof item.nanoid === "string" && selected.has(item.nanoid));
}

export function matchesCountry(country: Country, query: string): boolean {
  const text = query.trim().toLowerCase();
  return !text || country.name.toLowerCase().includes(text) || country.code.toLowerCase() === text;
}

export function matchesChannel(channel: Channel, query: string, language: string): boolean {
  const text = query.trim().toLowerCase();
  return (!text || channel.name.toLowerCase().includes(text) || channel.country.toLowerCase() === text)
    && (!language || channel.languages.includes(language));
}

export function normalizeChannel(value: Record<string, unknown>, country = ""): Channel | null {
  if (typeof value.name !== "string" || typeof value.nanoid !== "string") return null;
  const sources = value.sources && typeof value.sources === "object" ? value.sources as Record<string, unknown> : {};
  const asUrls = (input: unknown) => Array.isArray(input) ? input.filter((entry): entry is string => typeof entry === "string" && /^https?:\/\//i.test(entry)) : [];
  const languages = Array.isArray(value.languages) ? value.languages.filter((entry): entry is string => typeof entry === "string") : [];
  const categories = Array.isArray(value.categories) ? value.categories.filter((entry): entry is string => typeof entry === "string") : [];
  return {
    id: value.nanoid, name: value.name, country: typeof value.country === "string" ? value.country.toUpperCase() : country,
    languages, streams: asUrls(sources.streams), youtube: asUrls(sources.youtube),
    geoBlocked: value.isGeoBlocked === true, categories,
  };
}

export function normalizeCountries(data: unknown): Country[] {
  if (!data || typeof data !== "object" || Array.isArray(data)) return [];
  return Object.entries(data).flatMap(([code, entry]) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    if (item.hasChannels !== true || typeof item.country !== "string") return [];
    const fallback = FALLBACK_COUNTRIES.find((country) => country.code === countryCode(code));
    return [{ code, name: item.country, capital: typeof item.capital === "string" ? item.capital : undefined,
      timeZone: typeof item.timeZone === "string" ? item.timeZone : undefined,
      count: typeof item.channelCount === "number" ? item.channelCount : undefined, coordinates: fallback?.coordinates }];
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizeLanguages(data: unknown): Record<string, string> {
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  return Object.fromEntries(Object.entries(data).flatMap(([code, entry]) => {
    if (!/^[a-z]{3}$/.test(code) || !entry || typeof entry !== "object" || !("name" in entry) || typeof entry.name !== "string") return [];
    return [[code, entry.name]];
  }));
}

export function modeDirectory(mode: Mode): string {
  return mode === "webcam" ? "webcams" : mode;
}

export function getLocalTime(timeZone?: string): string {
  if (!timeZone) return "";
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date());
  } catch {
    return "";
  }
}
