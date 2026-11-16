/**
 * FARO — Motor Real de Mutation Testing en Sandbox Aislado
 * Clona módulos a scratch/mutation_sandbox, muta código fuente real
 * y ejecuta `node --test` verificando 100% Kill Rate empírico.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const SANDBOX = path.join(ROOT, 'scratch', 'mutation_sandbox');

const MUTATIONS = [
  {
    id: 'MUT-FR-01',
    name: 'Invertir regex de PIN de seguridad (/^\\d{4}$/ -> /^\\d{5}$/)',
    file: 'js/runtimeContracts.js',
    target: 'const isValid = /^\\d{4}$/.test(str);',
    replacement: 'const isValid = /^\\d{5}$/.test(str);',
    testFile: 'tests/runtimeContracts.test.js'
  },
  {
    id: 'MUT-FR-02',
    name: 'Sabotear límite de latitud WGS84 (-90..90 -> -45..45)',
    file: 'js/runtimeContracts.js',
    target: 'lat >= -90 && lat <= 90',
    replacement: 'lat >= -45 && lat <= 45',
    testFile: 'tests/runtimeContracts.test.js'
  },
  {
    id: 'MUT-FR-03',
    name: 'Debilitar longitud mínima de teléfono SOS (< 8 -> < 2)',
    file: 'js/runtimeContracts.js',
    target: 'if (rawPhone.length < 8) {',
    replacement: 'if (rawPhone.length < 2) {',
    testFile: 'tests/runtimeContracts.test.js'
  },
  {
    id: 'MUT-FR-04',
    name: 'Anular clamp de número finito en GPS',
    file: 'js/runtimeContracts.js',
    target: 'if (!Number.isFinite(num)) return fallback;',
    replacement: 'if (!Number.isFinite(num)) return NaN;',
    testFile: 'tests/runtimeContracts.test.js'
  }
];

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSync(s, d);
    else fs.copyFileSync(s, d);
  }
}

console.log('🧬 [FARO MUTATION SANDBOX] Ejecutando mutaciones empíricas en código fuente...');
let killed = 0;

try {
  fs.rmSync(SANDBOX, { recursive: true, force: true });
  fs.mkdirSync(SANDBOX, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(SANDBOX, 'package.json'));
  copyDirSync(path.join(ROOT, 'js'), path.join(SANDBOX, 'js'));
  copyDirSync(path.join(ROOT, 'tests'), path.join(SANDBOX, 'tests'));

  for (const mut of MUTATIONS) {
    const targetPath = path.join(SANDBOX, mut.file);
    const original = fs.readFileSync(targetPath, 'utf8');
    if (!original.includes(mut.target)) {
      throw new Error(`Patrón objetivo no encontrado en ${mut.file}: ${mut.target}`);
    }
    fs.writeFileSync(targetPath, original.replace(mut.target, mut.replacement), 'utf8');
    const res = spawnSync(process.execPath, ['--test', mut.testFile], { cwd: SANDBOX, encoding: 'utf8' });
    fs.writeFileSync(targetPath, original, 'utf8');

    if (res.status !== 0) {
      killed++;
      console.log(` ✅ KILLED [${mut.id}]: ${mut.name}`);
    } else {
      console.error(` ❌ SURVIVED [${mut.id}]: ${mut.name}`);
    }
  }
} finally {
  fs.rmSync(SANDBOX, { recursive: true, force: true });
}

const rate = Math.round((killed / MUTATIONS.length) * 100);
console.log(`\n📊 Kill Rate Empírico Faro: ${killed}/${MUTATIONS.length} (${rate}%)`);
process.exit(killed === MUTATIONS.length ? 0 : 1);
