'use strict';

const { isOwnerMessage } = require('../config/owner');
const { integrationStore } = require('../config/integration');

const DEFAULT_GROUP_MODULES = {
  primary: ['stickers', 'downloads', 'ai', 'utilities'],
  admin: ['stickers', 'reports', 'notifications', 'security', 'admin', 'ai'],
  purga: ['stickers', 'purga'],
  normal: ['stickers', 'utilities'],
};
const PRIVATE_MODULES = ['personal', 'utilities', 'ai', 'owner-tools'];

function cleanNumber(value) {
  return String(value || '').split('@')[0].split(':')[0].replace(/\D/g, '');
}

function isBotAdmin(senderId) {
  const number = cleanNumber(senderId);
  if (!number) return false;
  const configured = [
    ...integrationStore.get().botAdmins,
    ...String(process.env.BOT_ADMIN_NUMBERS || '').split(','),
  ].map(cleanNumber).filter(Boolean);
  return configured.includes(number);
}

function getGroupRole(chatId, config = integrationStore.get()) {
  for (const [role, jid] of Object.entries(config.groups)) {
    if (jid && jid === chatId) return role;
  }
  return 'normal';
}

function getPolicyModules(chatId, isGroup, config = integrationStore.get()) {
  if (!isGroup) return PRIVATE_MODULES;
  const role = getGroupRole(chatId, config);
  return config.policies[chatId]?.modules || DEFAULT_GROUP_MODULES[role] || DEFAULT_GROUP_MODULES.normal;
}

function canUseModule({ module, chatId, isGroup, senderId, key, owner = false }, config = integrationStore.get()) {
  if (owner || isOwnerMessage(key, senderId) || isBotAdmin(senderId)) return true;
  if (config.modules[module] === false) return false;
  return getPolicyModules(chatId, isGroup, config).includes(module);
}

async function isGroupAdmin(sock, chatId, senderId) {
  if (!sock || !chatId?.endsWith('@g.us') || !senderId) return false;
  if (typeof sock.groupMetadata !== 'function') return false;
  const metadata = await sock.groupMetadata(chatId);
  const participant = metadata.participants?.find(item =>
    item.id === senderId || item.lid === senderId || item.phoneNumber === senderId,
  );
  return participant?.admin === 'admin' || participant?.admin === 'superadmin' || participant?.isAdmin === true;
}

async function botIsGroupAdmin(sock, chatId) {
  if (!sock?.user?.id || !chatId?.endsWith('@g.us') || typeof sock.groupMetadata !== 'function') return false;
  const metadata = await sock.groupMetadata(chatId);
  const botNumber = cleanNumber(sock.user.id);
  const participant = metadata.participants?.find(item =>
    item.id === sock.user.id || (botNumber && cleanNumber(item.id) === botNumber),
  );
  return participant?.admin === 'admin' || participant?.admin === 'superadmin' || participant?.isAdmin === true;
}

module.exports = {
  DEFAULT_GROUP_MODULES,
  PRIVATE_MODULES,
  canUseModule,
  getGroupRole,
  getPolicyModules,
  isBotAdmin,
  isGroupAdmin,
  botIsGroupAdmin,
};
