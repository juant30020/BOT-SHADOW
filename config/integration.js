'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULTS = Object.freeze({
  version: 1,
  prefixes: ['#', '.'],
  aliases: {},
  modules: { downloads: true, ai: true, hd: false, groups: false },
  groups: { primary: null, admin: null, purga: null },
  policies: {},
  groupFeatures: {},
  notificationCategories: {
    errors: true,
    purga: true,
    connection: true,
    security: true,
    activity: true,
    downloads: true,
  },
  botAdmins: [],
});

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalize(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('La configuración de integración debe ser un objeto JSON.');
  }
  const result = {
    ...clone(DEFAULTS),
    ...value,
    aliases: { ...DEFAULTS.aliases, ...(value.aliases || {}) },
    modules: { ...DEFAULTS.modules, ...(value.modules || {}) },
    groups: { ...DEFAULTS.groups, ...(value.groups || {}) },
    policies: { ...(value.policies || {}) },
    groupFeatures: { ...(value.groupFeatures || {}) },
    notificationCategories: {
      ...DEFAULTS.notificationCategories,
      ...(value.notificationCategories || {}),
    },
    botAdmins: Array.isArray(value.botAdmins) ? [...new Set(value.botAdmins.map(String))] : [],
  };
  if (!Array.isArray(result.prefixes) || !result.prefixes.length || result.prefixes.length > 10
    || result.prefixes.some(prefix => typeof prefix !== 'string' || !/^[^\p{L}\p{N}\s]{1,4}$/u.test(prefix))) {
    throw new TypeError('Los prefijos deben ser de 1 a 4 caracteres de puntuación.');
  }
  for (const [command, aliases] of Object.entries(result.aliases)) {
    if (!/^[\p{L}\p{N}][\p{L}\p{N}+_-]*$/u.test(command) || !Array.isArray(aliases)
      || aliases.some(alias => typeof alias !== 'string' || !alias.trim() || /\s/.test(alias))) {
      throw new TypeError(`Alias inválidos para el comando "${command}".`);
    }
  }
  for (const value of Object.values(result.modules)) {
    if (typeof value !== 'boolean') throw new TypeError('Los módulos deben configurarse como on/off.');
  }
  for (const [role, jid] of Object.entries(result.groups)) {
    if (!['primary', 'admin', 'purga'].includes(role) || (jid !== null && (typeof jid !== 'string' || !jid.endsWith('@g.us')))) {
      throw new TypeError(`Identificador de grupo inválido para "${role}".`);
    }
  }
  for (const [jid, policy] of Object.entries(result.policies)) {
    if (!jid.endsWith('@g.us') || !policy || (policy.modules && (!Array.isArray(policy.modules)
      || policy.modules.some(module => typeof module !== 'string')))) {
      throw new TypeError(`Política de grupo inválida para "${jid}".`);
    }
  }
  for (const [jid, features] of Object.entries(result.groupFeatures)) {
    if (!jid.endsWith('@g.us') || !features || Object.values(features).some(enabled => typeof enabled !== 'boolean')) {
      throw new TypeError(`Configuración de herramientas de grupo inválida para "${jid}".`);
    }
  }
  for (const value of Object.values(result.notificationCategories)) {
    if (typeof value !== 'boolean') throw new TypeError('Las categorías de notificación deben ser booleanas.');
  }
  return result;
}

function createIntegrationStore(file = path.join(__dirname, 'integration.json')) {
  let state = clone(DEFAULTS);

  function load() {
    try {
      state = normalize(JSON.parse(fs.readFileSync(file, 'utf8')));
    } catch (error) {
      if (error.code === 'ENOENT') return clone(state);
      throw new Error(`No se pudo cargar ${file}: ${error.message}`, { cause: error });
    }
    return clone(state);
  }

  function save(next) {
    const validated = normalize(next);
    const directory = path.dirname(file);
    const temporary = `${file}.${process.pid}.tmp`;
    fs.mkdirSync(directory, { recursive: true });
    try {
      fs.writeFileSync(temporary, JSON.stringify(validated, null, 2), { mode: 0o600 });
      fs.renameSync(temporary, file);
    } catch (error) {
      try { fs.unlinkSync(temporary); } catch {}
      throw new Error(`No se pudo guardar ${file}: ${error.message}`, { cause: error });
    }
    state = validated;
    return clone(state);
  }

  return {
    load,
    get() { return clone(state); },
    validate(value) { return normalize(value); },
    update(mutator) {
      const next = clone(state);
      mutator(next);
      return save(next);
    },
    save,
    file,
  };
}

const integrationStore = createIntegrationStore();
integrationStore.load();

module.exports = { DEFAULTS, createIntegrationStore, integrationStore };
