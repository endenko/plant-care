// PlantCare — pure helpers
export const STORAGE_KEY = 'plant-care:state:v1';

export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function daysBetween(fromDate, toDate) {
  const a = new Date(fromDate + 'T00:00:00');
  const b = new Date(toDate + 'T00:00:00');
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function daysSince(dateStr, today = dateStr()) {
  return daysBetween(dateStr, today);
}

export function nextDue(plant, today = dateStr()) {
  if (!plant) return today;
  const freq = Math.max(1, Number(plant.waterFreq) || 7);
  const next = addDays(new Date(plant.lastWatered + 'T00:00:00'), freq);
  return dateStr(next);
}

export function isOverdue(plant, today = dateStr()) {
  return daysBetween(nextDue(plant, today), today) > 0;
}

export function overdueDaysCount(plant, today = dateStr()) {
  return daysBetween(nextDue(plant, today), today);
}

export function daysUntilDue(plant, today = dateStr()) {
  return daysBetween(today, nextDue(plant, today));
}

export function normalizePlant(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 80);
  if (!name) return null;
  const species = String(raw.species || 'Không rõ').trim().slice(0, 60) || 'Không rõ';
  const freq = Number(raw.waterFreq);
  const waterFreq = Number.isFinite(freq) && freq >= 1 ? Math.min(60, Math.round(freq)) : 7;
  const lastWatered = /^\d{4}-\d{2}-\d{2}$/.test(raw.lastWatered || '') ? raw.lastWatered : dateStr();
  const soilType = String(raw.soilType || 'Đất dinh dưỡng').trim().slice(0, 40) || 'Đất dinh dưỡng';
  const notes = String(raw.notes || '').trim().slice(0, 240);
  return {
    id: raw.id || genId('pl'),
    name,
    species,
    waterFreq,
    lastWatered,
    soilType,
    notes,
    addedAt: raw.addedAt || new Date().toISOString(),
  };
}

export function normalizeState(raw) {
  const base = { version: 1, plants: [], careLog: [] };
  if (!raw || typeof raw !== 'object') return base;
  const plants = Array.isArray(raw.plants) ? raw.plants.map(normalizePlant).filter(Boolean) : [];
  const careLog = Array.isArray(raw.careLog)
    ? raw.careLog.map(c => {
        if (!c || typeof c !== 'object') return null;
        return {
          id: c.id || genId('cl'),
          plantId: String(c.plantId || ''),
          date: /^\d{4}-\d{2}-\d{2}$/.test(c.date || '') ? c.date : dateStr(),
          action: ['water', 'repot', 'fertilize', 'prune'].includes(c.action) ? c.action : 'water',
          notes: String(c.notes || '').trim().slice(0, 240),
          createdAt: c.createdAt || new Date().toISOString(),
        };
      }).filter(Boolean)
    : [];
  const plantIds = new Set(plants.map(p => p.id));
  return { version: 1, plants, careLog: careLog.filter(c => plantIds.has(c.plantId)) };
}

export function overduePlants(plants, today = dateStr()) {
  return (plants || []).filter(p => isOverdue(p, today));
}

export function dueTodayPlants(plants, today = dateStr()) {
  return (plants || []).filter(p => nextDue(p, today) === today && !isOverdue(p, today));
}

export function searchPlants(plants, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return plants;
  return (plants || []).filter(p =>
    p.name.toLowerCase().includes(q)
    || p.species.toLowerCase().includes(q)
    || p.soilType.toLowerCase().includes(q)
    || (p.notes || '').toLowerCase().includes(q)
  );
}

export function sortPlants(plants, sortBy) {
  const arr = [...(plants || [])];
  const today = dateStr();
  if (sortBy === 'name') return arr.sort((a, b) => a.name.localeCompare(b.name));
  if (sortBy === 'due') return arr.sort((a, b) => nextDue(a, today).localeCompare(nextDue(b, today)));
  // default: overdue first, then by name
  return arr.sort((a, b) => Number(isOverdue(b, today)) - Number(isOverdue(a, today)) || a.name.localeCompare(b.name));
}

export function waterStats(careLog, plantId) {
  const log = (careLog || []).filter(c => c.plantId === plantId && c.action === 'water');
  return { waters: log.length, lastDate: log.map(c => c.date).sort().slice(-1)[0] || null };
}

export function formatDue(plant, today = dateStr()) {
  const days = daysUntilDue(plant, today);
  if (days === 0) return 'Hôm nay';
  if (days < 0) return `${-days} ngày quá hạn`;
  if (days === 1) return 'Ngày mai';
  return `${days} ngày nữa`;
}

export function genId(prefix = 'pl') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const CARE_ACTIONS = ['water', 'repot', 'fertilize', 'prune'];
export const CARE_ACTION_LABELS = { water: '💧 Tưới', repot: '🪴 Cây chậu', fertilize: '🌱 Bón', prune: '✂️ Cắt tỉa' };
