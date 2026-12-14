'use strict';

const { spawnSync } = require('child_process');
const { loadEnv } = require('../config/env');
const { resolveFfmpegPath, resolveFfprobePath } = require('../utils/ffmpegBin');

function checkMediaTools({ env = process.env, run = spawnSync, log = console.log } = {}) {
  const checks = [
    ['FFmpeg', resolveFfmpegPath(env)],
    ['FFprobe', resolveFfprobePath(env)],
  ];
  let valid = true;
  for (const [label, executable] of checks) {
    const result = run(executable, ['-version'], {
      encoding: 'utf8',
      timeout: 15_000,
      windowsHide: true,
    });
    const ok = !result.error && result.status === 0;
    valid &&= ok;
    log(`${ok ? '[OK]' : '[FALTA]'} ${label}${ok ? '' : ` (${executable})`}`);
  }
  return valid;
}

if (require.main === module) {
  try {
    loadEnv();
    if (!checkMediaTools()) process.exitCode = 1;
  } catch (error) {
    console.error(`No se pudo validar la configuración de herramientas: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { checkMediaTools };
