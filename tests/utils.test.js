import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dateStr, addDays, daysBetween, daysSince, nextDue, isOverdue,
  overdueDaysCount, daysUntilDue, normalizePlant, normalizeState,
  overduePlants, dueTodayPlants, searchPlants, sortPlants,
  waterStats, formatDue, daysUntilDue as duD, CARE_ACTIONS,
} from '../js/utils.js';
import { SEED_PLANTS } from '../js/data.js';

test('dateStr, addDays, daysBetween', () => {
  assert.equal(dateStr(new Date(2026, 11, 26)), '2026-12-26');
  assert.equal(daysBetween('2026-12-21', '2026-12-26'), 5);
  assert.equal(daysBetween('2026-12-26', '2026-12-21'), -5);
});

test('daysSince computes delta', () => {
  assert.equal(daysSince('2026-12-21', '2026-12-26'), 5);
});

test('nextDue adds waterFreq days', () => {
  const plant = { lastWatered: '2026-12-20', waterFreq: 7 };
  assert.equal(nextDue(plant, '2026-12-26'), '2026-12-27');
});

test('isOverdue and overdueDaysCount', () => {
  const plant = { lastWatered: '2026-12-10', waterFreq: 7 };
  assert.equal(isOverdue(plant, '2026-12-26'), true);
  assert.ok(overdueDaysCount(plant, '2026-12-26') > 0);
});

test('daysUntilDue returns negative for overdue', () => {
  const plant = { lastWatered: '2026-12-10', waterFreq: 7 };
  assert.ok(daysUntilDue(plant, '2026-12-26') < 0);
});

test('normalizePlant validates and coerces', () => {
  const p = normalizePlant({ name: '  Trầu bà  ', waterFreq: 0, lastWatered: 'bogus', soilType: '' });
  assert.equal(p.name, 'Trầu bà');
  assert.equal(p.waterFreq, 7); // invalid → default
  assert.match(p.lastWatered, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(p.soilType, 'Đất dinh dưỡng');
});

test('normalizePlant rejects missing name', () => {
  assert.equal(normalizePlant({ name: '' }), null);
});

test('normalizeState strips bad entries + care log', () => {
  const s = normalizeState({
    plants: [{ id: 'A', name: 'A', waterFreq: 7 }],
    careLog: [{ plantId: 'A', action: 'water', date: '2026-12-26' }, { plantId: 'unknown', action: 'water', date: '2026-12-26' }],
  });
  assert.equal(s.plants.length, 1);
  assert.equal(s.careLog.length, 1); // unknown plant filtered
});

test('overduePlants filters', () => {
  const plants = [
    { id: 'a', lastWatered: '2026-12-10', waterFreq: 7 },
    { id: 'b', lastWatered: '2026-12-20', waterFreq: 7 },
  ];
  const overdue = overduePlants(plants, '2026-12-26');
  assert.equal(overdue.length, 1);
  assert.equal(overdue[0].id, 'a');
});

test('dueTodayPlants filters', () => {
  const plants = [
    { id: 'a', lastWatered: '2026-12-19', waterFreq: 7 }, // due 2026-12-26
    { id: 'b', lastWatered: '2026-12-20', waterFreq: 10 }, // due 2026-12-30
  ];
  const today = dueTodayPlants(plants, '2026-12-26');
  assert.equal(today.length, 1);
  assert.equal(today[0].id, 'a');
});

test('searchPlants matches name/species/soil/notes', () => {
  const plants = [
    { name: 'Trầu bà', species: 'Scindapsus', soilType: 'Đất', notes: '' },
    { name: 'Lan', species: 'Phalaenopsis', soilType: 'Chậu sứ', notes: 'nhạy sáng' },
  ];
  assert.equal(searchPlants(plants, 'trầu').length, 1);
  assert.equal(searchPlants(plants, 'chậu').length, 1);
  assert.equal(searchPlants(plants, 'nhạy').length, 1);
});

test('sortPlants sorts by name/due/overdue', () => {
  const plants = [
    { name: 'B', lastWatered: '2026-12-10', waterFreq: 7 },
    { name: 'A', lastWatered: '2026-12-20', waterFreq: 7 },
  ];
  assert.equal(sortPlants(plants, 'name')[0].name, 'A');
  const due = sortPlants(plants, 'due');
  assert.equal(due[0].name, 'B'); // B is overdue first
});

test('waterStats counts water actions', () => {
  const log = [
    { plantId: 'pl-1', action: 'water', date: '2026-12-20' },
    { plantId: 'pl-1', action: 'water', date: '2026-12-26' },
    { plantId: 'pl-1', action: 'prune', date: '2026-12-25' },
  ];
  const stats = waterStats(log, 'pl-1');
  assert.equal(stats.waters, 2);
  assert.equal(stats.lastDate, '2026-12-26');
});

test('formatDue renders labels', () => {
  const today = dateStr();
  const yesterday = dateStr(addDays(new Date(today + 'T00:00:00'), -1));
  assert.equal(formatDue({ lastWatered: yesterday, waterFreq: 1 }, today), 'Hôm nay');
  const over = formatDue({ lastWatered: '2000-01-01', waterFreq: 7 }, today);
  assert.ok(/quá hạn/.test(over));
});

test('seed plants structure', () => {
  assert.ok(SEED_PLANTS.length >= 5);
  SEED_PLANTS.forEach(p => assert.ok(p.name && p.species && p.waterFreq >= 1));
});

test('CARE_ACTIONS has 4 actions', () => {
  assert.equal(CARE_ACTIONS.length, 4);
});
