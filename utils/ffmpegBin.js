'use strict';

function resolveFfmpegPath(env = process.env) {
  return env.FFMPEG_PATH || 'ffmpeg';
}

function resolveFfprobePath(env = process.env) {
  if (env.FFPROBE_PATH) return env.FFPROBE_PATH;
  return resolveFfmpegPath(env).replace(/ffmpeg(\.exe)?$/i, (_, ext) => `ffprobe${ext || ''}`);
}

module.exports = { resolveFfmpegPath, resolveFfprobePath };
