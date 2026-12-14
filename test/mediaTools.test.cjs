'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { checkMediaTools } = require('../scripts/check-media-tools');

test('media preflight honors configured executable paths on every platform', () => {
  const calls = [];
  const output = [];
  const ok = checkMediaTools({
    env: { FFMPEG_PATH: 'C:/Media/ffmpeg.exe', FFPROBE_PATH: 'C:/Media/ffprobe.exe' },
    run: (executable, args) => {
      calls.push([executable, args]);
      return { status: 0 };
    },
    log: line => output.push(line),
  });

  assert.equal(ok, true);
  assert.deepEqual(calls, [
    ['C:/Media/ffmpeg.exe', ['-version']],
    ['C:/Media/ffprobe.exe', ['-version']],
  ]);
  assert.deepEqual(output, ['[OK] FFmpeg', '[OK] FFprobe']);
});

test('media preflight reports missing or non-executable tools as failures', () => {
  const output = [];
  const ok = checkMediaTools({
    env: { FFMPEG_PATH: 'ffmpeg', FFPROBE_PATH: 'ffprobe' },
    run: executable => executable === 'ffmpeg' ? { status: 0 } : { status: null, error: new Error('ENOENT') },
    log: line => output.push(line),
  });

  assert.equal(ok, false);
  assert.deepEqual(output, ['[OK] FFmpeg', '[FALTA] FFprobe (ffprobe)']);
});
