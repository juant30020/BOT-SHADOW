'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { setEnvValue } = require('../scripts/set-env-value');

test('setEnvValue replaces a setting, preserves other values and normalizes Windows paths', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'botshadow-env-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, '.env');
  fs.writeFileSync(file, 'OTHER="keep"\r\nexport INSTALOADER_PATH=old\r\n');

  setEnvValue(file, 'INSTALOADER_PATH', 'C:\\Users\\bot\\Scripts\\instaloader.exe');

  assert.equal(
    fs.readFileSync(file, 'utf8'),
    'OTHER="keep"\r\nINSTALOADER_PATH="C:/Users/bot/Scripts/instaloader.exe"\r\n',
  );
});

test('setEnvValue rejects invalid setting names without modifying the file', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'botshadow-env-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, '.env');
  fs.writeFileSync(file, 'SAFE=value\n');

  assert.throws(() => setEnvValue(file, 'SAFE\nINJECTED', 'value'), /inválido/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'SAFE=value\n');
});
