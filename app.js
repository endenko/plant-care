// PlantCare — app logic
import {
  STORAGE_KEY, dateStr, addDays, daysSince, daysUntilDue, nextDue, isOverdue,
  overdueDaysCount, normalizePlant, normalizeState, overduePlants, dueTodayPlants,
  searchPlants, sortPlants, waterStats, formatDue, genId, CARE_ACTIONS, CARE_ACTION_LABELS,
} from './js/utils.js';
import { SEED_PLANTS } from './js/data.js';

const $ = id => document.getElementById(id);

let state = load();
let browse = { query: '', sortBy: 'due' };

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (!normalized.plants.length) return seed();
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const today = new Date();
  const plants = SEED_PLANTS.map(p => normalizePlant({
    ...p,
    lastWatered: dateStr(addDays(today, -(p.id === 'pl-1' ? 5 : p.id === 'pl-2' ? 2 : p.id === 'pl-3' ? 12 : p.id === 'pl-4' ? 5 : p.id === 'pl-5' ? 7 : 8))),
  })).filter(Boolean);
  const s = normalizeState({ plants, careLog: [] });
  save(s);
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'dashboard') renderDashboard();
  if (name === 'plants') renderPlants();
  if (name === 'add') renderAdd();
}

function plantEmoji() { return '🌱'; }

// ---------- dashboard ----------
function renderDashboard() {
  const overdue = overduePlants(state.plants, dateStr());
  const todayDue = dueTodayPlants(state.plants, dateStr());
  const wateredLast7 = state.careLog.filter(c => c.action === 'water' && c.date >= dateStr(addDays(new Date(), -7))).length;
  const totalWaters = state.careLog.filter(c => c.action === 'water').length;

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="label">Tổng số cây</div><div class="value">${state.plants.length}</div><div class="sub">đang nuôi</div></div>
    <div class="stat-card"><div class="label">Quá hạn</div><div class="value red">${overdue.length}</div><div class="sub">cần tưới ngay 💧</div></div>
    <div class="stat-card"><div class="label">Hôm nay</div><div class="value amber">${todayDue.length}</div><div class="sub">cần tưới hôm nay</div></div>
    <div class="stat-card"><div class="label">Tưới 7 ngày qua</div><div class="value">${wateredLast7}</div><div class="sub">tổng ${totalWaters}</div></div>
  `;

  $('overdueList').innerHTML = overdue.length
    ? overdue.map(p => `
      <div class="overdue-item">
        <div class="overdue-emoji">${'🌱'}</div>
        <div class="overdue-info">
          <div class="overdue-name">${escapeHtml(p.name)}</div>
          <div class="overdue-meta">${escapeHtml(p.species)} · tưới mỗi ${p.waterFreq} ngày</div>
        </div>
        <div class="overdue-due">⏰ ${overdueDaysCount(p, dateStr())} ngày</div>
      </div>`).join('')
    : '<div class="empty">Không có cây nào quá hạn 🎉</div>';

  const recent = [...state.careLog].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8);
  $('recentLog').innerHTML = recent.length
    ? recent.map(c => {
        const plant = state.plants.find(p => p.id === c.plantId);
        return `
          <div class="log-item">
            <div class="log-emoji">${({ water: '💧', repot: '🪴', fertilize: '🌱', prune: '✂️' })[c.action] || '💧'}</div>
            <div class="log-info">
              <div class="log-title">${escapeHtml(plant?.name || 'Cây đã xóa')}</div>
              <div class="log-meta">${CARE_ACTION_LABELS[c.action] || c.action}${c.notes ? ' · ' + escapeHtml(c.notes) : ''}</div>
            </div>
            <div class="log-date">${escapeHtml(c.date)}</div>
          </div>`;
      }).join('')
    : '<div class="empty">Chưa có lịch sử chăm sóc</div>';

  $('topbarStats').innerHTML = `<span class="stat-pill">🌱 <strong>${state.plants.length}</strong> cây</span><span class="stat-pill">💧 <strong>${totalWaters}</strong> tưới</span>`;
}

// ---------- plants view ----------
function renderPlants() {
  const filtered = sortPlants(searchPlants(state.plants, browse.query), browse.sortBy);

  if (!filtered.length) {
    $('plantGrid').innerHTML = '<div class="empty">Không tìm thấy cây phù hợp 😔</div>';
    return;
  }

  const today = dateStr();

  $('plantGrid').innerHTML = filtered.map(p => {
    const overdue = isOverdue(p, today);
    const todayDueNow = nextDue(p, today) === today && !overdue;
    const days = daysUntilDue(p, today);
    const dueClass = overdue ? 'overdue' : todayDueNow ? 'today' : 'soon';
    const typeClass = overdue ? 'plant-card overdue' : todayDueNow ? 'plant-card today' : 'plant-card';
    return `
      <div class="${typeClass}">
        <div class="plant-head">
          <div class="plant-emoji">${plantEmoji()}</div>
          <div class="plant-info">
            <div class="plant-name">${escapeHtml(p.name)}</div>
            <div class="plant-species">${escapeHtml(p.species)}</div>
          </div>
        </div>
        <div class="plant-meta">
          <span>💧 mỗi ${p.waterFreq} ngày</span>
          <span>🪴 ${escapeHtml(p.soilType)}</span>
          <span>🔄 tưới lần cuối ${escapeHtml(p.lastWatered)}</span>
        </div>
        <span class="plant-due-pill ${dueClass}">${formatDue(p, today)}</span>
        ${p.notes ? `<div class="plant-meta" style="font-style:italic">${escapeHtml(p.notes)}</div>` : ''}
        <div class="plant-actions">
          <button class="plant-btn water" data-action="water" data-id="${p.id}">💧 Tưới</button>
          <button class="plant-btn danger" data-action="delete" data-id="${p.id}" aria-label="Xóa">✕</button>
        </div>
      </div>`;
  }).join('');

  $('plantGrid').querySelectorAll('[data-action="water"]').forEach(btn => {
    btn.addEventListener('click', () => waterPlant(btn.dataset.id));
  });
  $('plantGrid').querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => deletePlant(btn.dataset.id));
  });
}

function waterPlant(id) {
  const p = state.plants.find(x => x.id === id);
  if (!p) return;
  p.lastWatered = dateStr();
  state.careLog.push({
    id: genId('cl'),
    plantId: p.id,
    date: dateStr(),
    action: 'water',
    notes: '',
    createdAt: new Date().toISOString(),
  });
  save();
  renderPlants();
  renderDashboard();
  toast(`Đã tưới ${p.name} 💧`);
}

function deletePlant(id) {
  const p = state.plants.find(x => x.id === id);
  state.plants = state.plants.filter(x => x.id !== id);
  state.careLog = state.careLog.filter(c => c.plantId !== id);
  save();
  renderPlants();
  renderDashboard();
  toast(`Đã xóa "${p?.name || 'cây'}"`);
}

function addPlant(e) {
  e.preventDefault();
  const name = $('fName').value.trim();
  if (!name) { toast('Nhập tên cây'); return; }
  const plant = normalizePlant({
    id: genId('pl'),
    name,
    species: $('fSpecies').value,
    waterFreq: Number($('fFreq').value) || 7,
    soilType: $('fSoil').value,
    lastWatered: $('fLastWatered').value || dateStr(),
    notes: $('fNotes').value,
  });
  if (!plant) { toast('Dữ liệu không hợp lệ'); return; }
  state.plants.push(plant);
  save();
  $('plantForm').reset();
  $('fLastWatered').value = dateStr();
  toast(`Đã thêm "${plant.name}" 🌱`);
  setView('plants');
}

// ---------- add form ----------
function renderAdd() {
  if (!$('fLastWatered').value) $('fLastWatered').value = dateStr();
}

// ---------- init ----------
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
  $('searchInput').addEventListener('input', e => { browse.query = e.target.value; renderPlants(); });
  $('sortBy').addEventListener('change', e => { browse.sortBy = e.target.value; renderPlants(); });
  $('plantForm').addEventListener('submit', addPlant);
  $('fLastWatered').value = dateStr();
  renderDashboard();
});
