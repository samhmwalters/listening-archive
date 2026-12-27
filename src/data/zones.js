// Spotify stamps every play in UTC. To say "you were up at 4am" we need the clock on the wall,
// so each country gets a main time zone. Countries with one zone fall through to the browser's own list.
const MAIN = {
  GB: 'Europe/London', IE: 'Europe/Dublin', US: 'America/New_York', CA: 'America/Toronto', MX: 'America/Mexico_City',
  BR: 'America/Sao_Paulo', AR: 'America/Argentina/Buenos_Aires', CL: 'America/Santiago', AU: 'Australia/Sydney',
  NZ: 'Pacific/Auckland', ID: 'Asia/Jakarta', RU: 'Europe/Moscow', ES: 'Europe/Madrid', PT: 'Europe/Lisbon',
  DE: 'Europe/Berlin', CN: 'Asia/Shanghai', KZ: 'Asia/Almaty', MN: 'Asia/Ulaanbaatar', EC: 'America/Guayaquil',
  UA: 'Europe/Kyiv', MY: 'Asia/Kuala_Lumpur', VN: 'Asia/Ho_Chi_Minh', TH: 'Asia/Bangkok', JP: 'Asia/Tokyo',
  IN: 'Asia/Kolkata', IL: 'Asia/Jerusalem', FR: 'Europe/Paris', IT: 'Europe/Rome', NL: 'Europe/Amsterdam',
  CY: 'Asia/Nicosia', CD: 'Africa/Kinshasa', FM: 'Pacific/Pohnpei', KI: 'Pacific/Tarawa', PG: 'Pacific/Port_Moresby',
  PF: 'Pacific/Tahiti', GL: 'America/Nuuk', UZ: 'Asia/Tashkent', PS: 'Asia/Hebron', MH: 'Pacific/Majuro'
};

export function zoneOf(country) {
  if (MAIN[country]) return MAIN[country];
  try {
    const loc = new Intl.Locale('und', { region: country });
    const list = loc.getTimeZones ? loc.getTimeZones() : loc.timeZones;
    return (list && list[0]) || null;
  } catch { return null; }
}

// Offset in seconds of a zone at an instant. Looked up once per zone per hour, which is as fine as clocks change.
export function makeOffsets() {
  const formats = new Map(), cache = new Map();
  return function offset(zone, utcSeconds) {
    if (!zone) return 0;
    const hour = Math.floor(utcSeconds / 3600);
    let byHour = cache.get(zone);
    if (!byHour) cache.set(zone, byHour = new Map());
    let off = byHour.get(hour);
    if (off !== undefined) return off;
    let f = formats.get(zone);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
      formats.set(zone, f);
    }
    const p = {};
    for (const part of f.formatToParts(new Date(hour * 3600000))) p[part.type] = +part.value;
    off = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 1000 - hour * 3600;
    byHour.set(hour, off);
    return off;
  };
}
