'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {
  PROJECT_ROOT,
  resolveYtDlpPath,
  resolveInstaloaderPath,
} = require('../utils/externalTools');

test('resuelve utilidades locales con extensión nativa de Windows', () => {
  assert.equal(resolveYtDlpPath({
    env: {},
    platform: 'win32',
    exists: value => value.endsWith(path.join('bin', 'yt-dlp.exe')),
  }), path.join(PROJECT_ROOT, 'bin', 'yt-dlp.exe'));
  assert.equal(resolveInstaloaderPath({
    env: {},
    platform: 'win32',
    exists: value => value.endsWith(path.join('bin', 'instaloader.exe')),
  }), path.join(PROJECT_ROOT, 'bin', 'instaloader.exe'));
});

test('resuelve utilidades locales Linux y usa ejecutables del PATH como respaldo', () => {
  assert.equal(resolveYtDlpPath({
    env: {},
    platform: 'linux',
    exists: value => value.endsWith(path.join('bin', 'yt-dlp')),
  }), path.join(PROJECT_ROOT, 'bin', 'yt-dlp'));
  assert.equal(resolveYtDlpPath({ env: {}, platform: 'linux', exists: () => false }), 'yt-dlp');
});

test('resuelve YTDLP_PATH relativo al proyecto y preserva rutas absolutas', () => {
  assert.equal(resolveYtDlpPath({
    env: { YTDLP_PATH: path.join('tools', 'yt-dlp.exe') },
    platform: 'win32',
  }), path.resolve(PROJECT_ROOT, 'tools', 'yt-dlp.exe'));
  const absolute = path.resolve(PROJECT_ROOT, 'custom-yt-dlp.exe');
  assert.equal(resolveYtDlpPath({ env: { YTDLP_PATH: absolute }, platform: 'win32' }), absolute);
});
