'use strict';

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..');

function configuredPath(value) {
  if (!value) return null;
  return path.isAbsolute(value) ? value : path.resolve(PROJECT_ROOT, value);
}

function resolveExecutable(name, envName, {
  env = process.env,
  platform = process.platform,
  exists = fs.existsSync,
} = {}) {
  const configured = configuredPath(env[envName]);
  if (configured) return configured;

  const executableName = platform === 'win32' ? `${name}.exe` : name;
  const local = path.join(PROJECT_ROOT, 'bin', executableName);
  if (exists(local)) return local;
  return executableName;
}

function resolveYtDlpPath(options) {
  return resolveExecutable('yt-dlp', 'YTDLP_PATH', options);
}

function resolveInstaloaderPath(options) {
  return resolveExecutable('instaloader', 'INSTALOADER_PATH', options);
}

module.exports = {
  PROJECT_ROOT,
  resolveExecutable,
  resolveYtDlpPath,
  resolveInstaloaderPath,
};
