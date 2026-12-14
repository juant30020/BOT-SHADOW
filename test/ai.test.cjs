'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { askAI, AIProviderError } = require('../services/aiProvider');
const { loadMemory, saveMemory, memoryKey } = require('../plugins/ai');

test('la memoria de IA persiste separada por conversación y usuario', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'botshadow-ai-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'memory.json');
  const first = memoryKey('group@g.us', 'user-1');
  const second = memoryKey('group@g.us', 'user-2');
  saveMemory({
    [first]: [{ role: 'user', content: 'pregunta privada' }],
    [second]: [{ role: 'user', content: 'otra conversación' }],
  }, file);
  assert.deepEqual(loadMemory(file), {
    [first]: [{ role: 'user', content: 'pregunta privada' }],
    [second]: [{ role: 'user', content: 'otra conversación' }],
  });
  assert.notEqual(first, second);
});

test('proveedor OpenAI-compatible envía solo mensajes y usa Bearer de variable de entorno', async () => {
  let request;
  const answer = await askAI([
    { role: 'system', content: 'safe' },
    { role: 'user', content: 'hello' },
  ], {
    env: {
      AI_PROVIDER: 'openai-compatible',
      OPENAI_BASE_URL: 'https://llm.example.test/v1',
      OPENAI_API_KEY: 'test-secret',
      OPENAI_MODEL: 'test-model',
    },
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return new Response(JSON.stringify({ choices: [{ message: { content: 'respuesta de prueba' } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(answer, 'respuesta de prueba');
  assert.equal(request.url, 'https://llm.example.test/v1/chat/completions');
  assert.equal(request.options.headers.authorization, 'Bearer test-secret');
  assert.deepEqual(JSON.parse(request.options.body).messages[1], { role: 'user', content: 'hello' });
  assert.equal(request.options.redirect, 'error');
});

test('rechaza URL HTTP, respuestas inválidas, errores HTTP y consultas demasiado grandes', async () => {
  await assert.rejects(() => askAI([], {
    env: { AI_PROVIDER: 'openai-compatible', OPENAI_BASE_URL: 'http://example.test' },
  }), AIProviderError);
  await assert.rejects(() => askAI([], {
    env: { AI_PROVIDER: 'openai-compatible' },
    fetchImpl: async () => new Response('not json', { status: 200 }),
  }), /JSON inválida/);
  await assert.rejects(() => askAI([], {
    env: { AI_PROVIDER: 'openai-compatible' },
    fetchImpl: async () => new Response('denied', { status: 429 }),
  }), /HTTP 429/);
  await assert.rejects(() => askAI([{ role: 'user', content: 'x'.repeat(300_000) }], {
    env: { AI_PROVIDER: 'openai-compatible' },
  }), /límite de tamaño/);
});

test('Wakafy requiere credencial configurada, no incorpora una clave por defecto', async () => {
  await assert.rejects(() => askAI([], {
    env: { AI_PROVIDER: 'wakafy' },
  }), /Falta WAKAFY_API_KEY/);
});
