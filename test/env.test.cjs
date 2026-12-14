'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadEnv } = require('../config/env');

test('carga .env sin sustituir el entorno heredado y conserva valores entre comillas', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'botshadow-env-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, '.env');
  fs.writeFileSync(file, 'API_KEY="secret=value"\nOWNER_NUMBERS=from-file\n# ignored\nMESSAGE="line1\\nline2"\n');
  const env = { OWNER_NUMBERS: 'from-shell' };
  assert.equal(loadEnv(file, env), true);
  assert.equal(env.API_KEY, 'secret=value');
  assert.equal(env.OWNER_NUMBERS, 'from-shell');
  assert.equal(env.MESSAGE, 'line1\nline2');
});

test('rechaza líneas .env inválidas sin mostrar los valores', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'botshadow-env-invalid-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, '.env');
  fs.writeFileSync(file, 'not a setting\n');
  assert.throws(() => loadEnv(file, {}), /Línea 1 inválida/);
});
