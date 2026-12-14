'use strict';

const { PurgaStore } = require('./store');
const { choose } = require('./messages');

const DAY = 24 * 60 * 60 * 1000;
const NOTICES = [
  ['18h', 18 * 60 * 60 * 1000], ['12h', 12 * 60 * 60 * 1000], ['6h', 6 * 60 * 60 * 1000],
  ['1h', 60 * 60 * 1000], ['30m', 30 * 60 * 1000], ['10m', 10 * 60 * 1000], ['1m', 60 * 1000],
];
const LATE_NOTICE_MS = 15 * 60 * 1000;

const duration = ms => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
};

class PurgaService {
  constructor({ store = new PurgaStore(), now = () => Date.now() } = {}) {
    this.store = store; this.now = now; this.sock = null; this.timer = null;
  }
  async init() { await this.store.open(); if (!this.timer) { this.timer = setInterval(() => this.tick().catch(() => {}), 30000); this.timer.unref?.(); } return this; }
  async setSocket(sock) { this.sock = sock || this.sock; await this.init(); }
  groups() { return this.store.getGroups(); }
  link(role, jid) { this.store.setGroup(role, jid, this.now()); return this.groups(); }
  active() { return this.store.getActive(); }
  latest() { return this.store.getLatest(); }
  async start(owner, sock) {
    await this.setSocket(sock);
    if (this.active()) throw new Error('Ya existe una ronda activa.');
    const groups = this.groups();
    if (!groups.principal?.jid || !groups.admin?.jid) throw new Error('Primero vincula el grupo principal y el administrativo.');
    const metadata = await sock.groupMetadata(groups.principal.jid);
    const participants = (metadata.participants || []).filter(p => p?.id && !p.id.endsWith('@lid')).map(p => ({ id: p.id, admin: !!p.admin }));
    if (!participants.length) throw new Error('No se pudo congelar la lista de participantes del grupo principal.');
    const startedAt = this.now();
    const event = this.store.createEvent({ principalJid: groups.principal.jid, adminJid: groups.admin.jid, owner, startedAt, endsAt: startedAt + DAY, participants });
    await this.send(event.principal_jid, `${choose('start', startedAt)}\n\n⏱️ Duración: 24 horas.`);
    await this.send(event.admin_jid, `[ LA PURGA / CONTROL ]\nEvento #${event.id} iniciado. Participantes iniciales: ${participants.length}.`);
    return event;
  }
  async observe(message, sock, source = 'live') {
    await this.setSocket(sock);
    const event = this.active();
    if (!event || message?.key?.fromMe || message?.key?.remoteJid !== event.principal_jid || !message?.message) return false;
    const at = Number(typeof message.messageTimestamp?.toNumber === 'function' ? message.messageTimestamp.toNumber() : message.messageTimestamp) * 1000 || this.now();
    if (at < event.started_at || at > event.ends_at) return false;
    const sender = message.key.participant || message.key.remoteJid;
    return this.store.markActivity(event.id, sender, message.key.id, at, source);
  }
  async disconnected() { await this.init(); const event = this.active(); if (event) this.store.startGap(event.id, this.now()); }
  async connected(sock) { await this.setSocket(sock); const event = this.active(); if (event) this.store.endGaps(event.id, this.now()); await this.tick(); }
  async tick() {
    const event = this.active();
    if (!event || !this.sock) return;
    const now = this.now();
    if (now >= event.ends_at) return this.finish(true);
    for (const [key, remaining] of NOTICES) {
      const due = event.ends_at - remaining;
      if (now < due || this.store.notice(event.id, key)) continue;
      if (now - due > LATE_NOTICE_MS) {
        this.store.markNotice(event.id, key, 'omitted-late', now);
        this.store.log(event.id, 'aviso_omitido', key, now);
        continue;
      }
      this.store.markNotice(event.id, key, 'sent', now);
      try { await this.send(event.principal_jid, `${choose('reminder', now)}\n\n⏱️ Restante: ${duration(event.ends_at - now)}.`); } catch (error) { this.store.log(event.id, 'error_aviso', `${key}: ${error.message}`, now); }
    }
  }
  quality(event, now = this.now()) {
    const gaps = this.store.gaps(event.id, now);
    const seconds = Math.round(gaps.reduce((total, gap) => total + gap.seconds, 0));
    return { gaps: gaps.length, seconds, label: gaps.length ? `Cobertura parcial: ${gaps.length} desconexión(es), ${duration(seconds * 1000)} sin cobertura.` : 'Cobertura continua registrada.' };
  }
  report(event = this.active()) {
    if (!event) throw new Error('No hay una ronda activa o disponible.');
    const stats = this.store.summary(event.id);
    const total = Number(stats.total || 0); const saved = Number(stats.saved || 0); const inactive = Number(stats.inactive || 0); const excluded = Number(stats.excluded || 0);
    return { event, total, saved, inactive, excluded, adminMessages: Number(stats.admin_messages || 0), survival: total ? Math.round((saved / total) * 100) : 0, quality: this.quality(event) };
  }
  publicReport(event = this.active()) {
    const report = this.report(event);
    return `${choose('public', this.now())}\n\nParticipantes iniciales: ${report.total}\nSupervivientes registrados: ${report.saved}\nSin actividad registrada: ${report.inactive}\nSupervivencia registrada: ${report.survival}%\n\n_${report.quality.label}_`;
  }
  privateReport(event = this.active()) {
    const report = this.report(event);
    return `[ INFORME PRIVADO / LA PURGA ]\n\nEvento #${report.event.id}\nEstado: ${report.event.status}\nParticipantes iniciales: ${report.total}\nSalvados: ${report.saved}\nSin actividad registrada: ${report.inactive}\nExcluidos: ${report.excluded}\nMensajes de administradores: ${report.adminMessages}\nSupervivencia registrada: ${report.survival}%\nTiempo transcurrido: ${duration(this.now() - report.event.started_at)}\nDesconexiones: ${report.quality.gaps}\nCalidad: ${report.quality.label}`;
  }
  list(event, kind) {
    if (!event) throw new Error('No hay ronda activa.');
    const where = kind === 'saved' ? 'active_at IS NOT NULL AND excluded_at IS NULL' : kind === 'excluded' ? 'excluded_at IS NOT NULL' : 'active_at IS NULL AND excluded_at IS NULL';
    const people = this.store.members(event.id, where);
    const title = kind === 'saved' ? 'SALVADOS' : kind === 'excluded' ? 'EXCLUIDOS' : 'SIN ACTIVIDAD REGISTRADA';
    const lines = people.map((person, index) => `${index + 1}. ${person.jid.replace(/@.+$/, '')} — ${person.messages} mensaje(s)`);
    return `[ ${title} / REVISIÓN PRIVADA ]\n\n${lines.length ? lines.join('\n') : 'Sin registros.'}\n\n_Lista privada para moderación individual autorizada._`;
  }
  async exclude(jid, reason = 'Exclusión autorizada') {
    const event = this.active(); if (!event) throw new Error('No hay ronda activa.');
    if (!this.store.exclude(event.id, jid, reason, this.now())) throw new Error('El participante no pertenece a la lista inicial o ya estaba excluido.');
    this.store.log(event.id, 'exclusion', jid, this.now());
    return event;
  }
  async manualNotice(scope, text) {
    const event = this.active(); if (!event) throw new Error('No hay ronda activa.');
    const jid = scope === 'private' ? event.admin_jid : event.principal_jid;
    await this.send(jid, text || choose('manual', this.now()));
  }
  async cancel() {
    const event = this.active(); if (!event) throw new Error('No hay ronda activa.');
    this.store.finish(event.id, 'cancelled', this.now());
    await this.send(event.principal_jid, choose('cancel', this.now()));
    await this.send(event.admin_jid, `[ LA PURGA / ARCHIVO ]\nEvento #${event.id} cancelado.\n\n${this.privateReport({ ...event, status: 'cancelled' })}`);
    return event;
  }
  async finish(automatic = false) {
    const event = this.active(); if (!event) throw new Error('No hay ronda activa.');
    this.store.finish(event.id, 'finished', this.now());
    const final = { ...event, status: 'finished', finalized_at: this.now() };
    await this.send(event.principal_jid, `${choose('finish', this.now())}\n\n${this.publicReport(final)}`);
    await this.send(event.admin_jid, `${this.privateReport(final)}\n\n${this.list(final, 'inactive')}\n\n${automatic ? 'Cierre automático programado.' : 'Cierre anticipado confirmado por el propietario.'}`);
    return final;
  }
  history(event = this.active()) { if (!event) throw new Error('No hay ronda activa.'); return this.store.history(event.id).map(row => `${new Date(row.at).toLocaleString('es-CO')}: ${row.action} — ${row.detail}`).join('\n') || 'Sin historial.'; }
  async send(jid, text) { if (!this.sock) throw new Error('Socket no disponible'); return this.sock.sendMessage(jid, { text }); }
}

module.exports = { PurgaService, DAY, NOTICES, duration };
