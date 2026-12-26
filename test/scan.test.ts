import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepOnModeSwitch, parsePrefs, shouldAutoScan } from '../src/lib/scan.ts';

test('parsePrefs devolve o padrão sem dados ou com JSON inválido', () => {
  const padrao = { scanMode: 'default', autoScan: true, intervalMs: 5000, addedPorts: [] };
  assert.deepEqual(parsePrefs(null), padrao);
  assert.deepEqual(parsePrefs('{não é json'), padrao);
  assert.deepEqual(parsePrefs('[1, 2]'), padrao);
});

test('parsePrefs troca só o campo inválido pelo padrão', () => {
  const prefs = parsePrefs(
    JSON.stringify({
      scanMode: 'inexistente',
      autoScan: false,
      intervalMs: 1000,
      addedPorts: [8080, 70000],
    })
  );
  assert.deepEqual(prefs, {
    scanMode: 'default',
    autoScan: false,
    intervalMs: 5000,
    addedPorts: [],
  });
});

test('parsePrefs aceita valores válidos', () => {
  const prefs = parsePrefs(
    JSON.stringify({ scanMode: 'all', autoScan: true, intervalMs: 15000, addedPorts: [1, 65535] })
  );
  assert.deepEqual(prefs, {
    scanMode: 'all',
    autoScan: true,
    intervalMs: 15000,
    addedPorts: [1, 65535],
  });
});

test('keepOnModeSwitch mantém porta adicionada ou online e descarta o resto', () => {
  assert.equal(keepOnModeSwitch({ port: 3000, status: 'offline' }, [3000]), true);
  assert.equal(keepOnModeSwitch({ port: 3000, status: 'online' }, []), true);
  assert.equal(keepOnModeSwitch({ port: 3000, status: 'offline' }, []), false);
});

test('shouldAutoScan não varre com a aba escondida nem durante varredura', () => {
  const base = { hidden: false, scanning: false, now: 10000, lastScanAt: 0, intervalMs: 5000 };
  assert.equal(shouldAutoScan(base), true);
  assert.equal(shouldAutoScan({ ...base, hidden: true }), false);
  assert.equal(shouldAutoScan({ ...base, scanning: true }), false);
  assert.equal(shouldAutoScan({ ...base, now: 4000 }), false);
});
