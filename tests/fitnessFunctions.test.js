/**
 * Faro — Architectural Fitness Functions & Performance Budgets
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Fitness 1: Presupuesto Estricto de Rendimiento (Performance Budget)', () => {
  const cssSize = fs.statSync(path.resolve('style.css')).size;
  const appSize = fs.statSync(path.resolve('app.js')).size;
  const rumSize = fs.statSync(path.resolve('js/rumBeacon.js')).size;

  assert.ok(cssSize <= 50 * 1024, `style.css excede budget de 50 KB (${cssSize} B)`);
  assert.ok(appSize <= 20 * 1024, `app.js excede budget de 20 KB (${appSize} B)`);
  assert.ok(rumSize <= 5 * 1024, `rumBeacon.js excede budget micro-script de 5 KB (${rumSize} B)`);
});

test('Fitness 2: Control Anti-God File (Todos los módulos JS <= 300 líneas)', () => {
  const jsFiles = fs.readdirSync(path.resolve('js')).filter(f => f.endsWith('.js'));
  for (const f of jsFiles) {
    const lines = fs.readFileSync(path.resolve('js', f), 'utf8').split(/\r?\n/).length;
    assert.ok(lines <= 300, `js/${f} excede límite modular de 300 líneas (${lines})`);
  }
});

test('Fitness 3: Auditoría Zero-Leakage en Código Cliente', () => {
  const jsFiles = fs.readdirSync(path.resolve('js')).filter(f => f.endsWith('.js')).map(f => path.join('js', f));
  for (const f of ['app.js', 'index.html', ...jsFiles]) {
    const raw = fs.readFileSync(path.resolve(f), 'utf8');
    assert.doesNotMatch(raw, /(?:sk_live|ghp_|AIza)[0-9a-zA-Z-_]{10,}/, `Posible secreto expuesto en ${f}`);
  }
});
