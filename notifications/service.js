'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { integrationStore } = require('../config/integration');
const logger = require('../utils/logger');

const CATEGORIES = ['errors', 'purga', 'connection', 'security', 'activity', 'downloads'];
const MAX_HISTORY = 100;
const MAX_TEXT = 3000;
const MAX_QUEUE = 500;

function redact(text) {
  return String(text || '')
    .replace(/\b((?:set-)?cookie\s*[:=])[^\r\n]*/gi, '$1[redacted]')
    .replace(/((?:api[\s_-]?key|access[_-]?token|key|token|password|authorization|secret)\s*[:=]\s*)(?:bearer\s+)?(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi, '$1[redacted]')
    .replace(/([?&](?:api[_-]?key|key|access[_-]?token|token|password|signature|auth|cookie|secret)=)[^&\s]+/gi, '$1[redacted]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [redacted]')
    .slice(0, MAX_TEXT);
}

function createNotificationCenter({
  file = path.join(__dirname, '..', 'data', 'notifications.json'),
  clock = Date.now,
  store = integrationStore,
} = {}) {
  let state = { queue: [], history: [], lastSentAt: 0 };
  let socket = null;
  let draining = null;
  let timer = null;

  function persist() {
    const temporary = `${file}.${process.pid}.tmp`;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    try {
      fs.writeFileSync(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
      fs.renameSync(temporary, file);
    } catch (error) {
      try { fs.unlinkSync(temporary); } catch {}
      throw new Error(`No se pudo guardar la cola de notificaciones: ${error.message}`, { cause: error });
    }
  }

  function load() {
    try {
      const loaded = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!loaded || !Array.isArray(loaded.queue) || !Array.isArray(loaded.history)) {
        throw new TypeError('Formato de cola de notificaciones inválido.');
      }
      state = { queue: loaded.queue, history: loaded.history.slice(-MAX_HISTORY), lastSentAt: Number(loaded.lastSentAt) || 0 };
    } catch (error) {
      if (error.code === 'ENOENT') return;
      throw new Error(`No se pudo cargar la cola de notificaciones: ${error.message}`, { cause: error });
    }
  }

  function remember(item, status) {
    state.history.push({
      id: item.id,
      category: item.category,
      text: item.text,
      dedupeKey: item.dedupeKey,
      status,
      at: clock(),
      count: item.count || 1,
    });
    state.history = state.history.slice(-MAX_HISTORY);
  }

  function schedule(delay = 0) {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      drain().catch(error => logger.error(`[notifications] ${error.message}`));
    }, delay);
    timer.unref?.();
  }

  async function drain() {
    if (draining) return draining;
    if (!socket) return;
    draining = (async () => {
      while (socket && state.queue.length) {
        const config = store.get();
        const target = config.groups.admin;
        if (!target) return;
        const item = state.queue[0];
        const sendWait = Math.max(0, state.lastSentAt + 1000 - clock());
        if (sendWait) {
          schedule(sendWait);
          return;
        }
        if (item.nextAt > clock()) {
          schedule(item.nextAt - clock());
          return;
        }
        if (!config.notificationCategories[item.category]) {
          state.queue.shift();
          remember(item, 'disabled');
          persist();
          continue;
        }
        try {
          await socket.sendMessage(target, {
            text: `[BOT-SHADOW / ${item.category.toUpperCase()}]${item.count > 1 ? ` (${item.count} eventos)` : ''}\n${item.text}`,
          });
          if (state.queue[0]?.id === item.id) state.queue.shift();
          state.lastSentAt = clock();
          remember(item, 'sent');
          persist();
        } catch (error) {
          item.attempts++;
          item.lastError = redact(error?.message || 'Error de envío');
          item.nextAt = clock() + Math.min(60_000 * (2 ** Math.min(item.attempts, 8)), 60 * 60 * 1000);
          persist();
          schedule(item.nextAt - clock());
          return;
        }
      }
    })();
    try { await draining; } finally { draining = null; }
  }

  load();

  return {
    notify(category, text, { key } = {}) {
      if (!CATEGORIES.includes(category)) throw new TypeError(`Categoría desconocida: ${category}`);
      const config = store.get();
      if (!config.notificationCategories[category]) return null;
      const safeText = redact(text).trim();
      if (!safeText) throw new TypeError('El texto de la notificación no puede estar vacío.');
      const dedupeKey = key || crypto.createHash('sha256').update(`${category}:${safeText}`).digest('hex');
      const recent = state.history.findLast(item => item.dedupeKey === dedupeKey && clock() - item.at < 5 * 60 * 1000);
      if (recent) return null;
      const existing = state.queue.find(item => item.dedupeKey === dedupeKey);
      if (existing) {
        existing.count++;
        existing.updatedAt = clock();
        persist();
        schedule();
        return { ...existing };
      }
      const item = {
        id: crypto.randomUUID(),
        category,
        text: safeText,
        dedupeKey,
        createdAt: clock(),
        updatedAt: clock(),
        attempts: 0,
        nextAt: 0,
        count: 1,
      };
      if (state.queue.length >= MAX_QUEUE) {
        remember(item, 'rejected-queue-full');
        persist();
        logger.error('[notifications] Cola llena; evento guardado en historial sin agregar a la cola.');
        return null;
      }
      state.queue.push(item);
      persist();
      schedule();
      return { ...item };
    },
    setSocket(sock) {
      socket = sock || null;
      if (socket) schedule();
    },
    async flush() { await drain(); },
    setCategory(category, enabled) {
      if (!CATEGORIES.includes(category) || typeof enabled !== 'boolean') throw new TypeError('Categoría o estado inválido.');
      store.update(config => { config.notificationCategories[category] = enabled; });
      schedule();
    },
    status() {
      return { queued: state.queue.length, history: state.history.length, categories: { ...store.get().notificationCategories } };
    },
    history() { return state.history.map(item => ({ ...item })); },
  };
}

const notifications = createNotificationCenter();

module.exports = { CATEGORIES, createNotificationCenter, notifications, redact };
