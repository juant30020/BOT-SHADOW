'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHDService, parseSession } = require('../services/hdService');

const response = (buffer, status = 200, headers = {}) => ({
  response: new Response(buffer, { status, headers }),
  buffer: Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer),
});

test('iLoveIMG sesión requiere token, servidor permitido y task ID', () => {
  assert.deepEqual(parseSession('ilovepdfConfig = {"token":"secret","servers":["api1"]}; ilovepdfConfig.taskId = \'task\''), {
    token: 'secret',
    host: 'api1.iloveimg.com',
    taskId: 'task',
  });
  assert.throws(() => parseSession('ilovepdfConfig = {"token":"x","servers":["evil.test.iloveimg.com.evil.test"]}; ilovepdfConfig.taskId = \'t\''), /no permitido/);
  assert.throws(() => parseSession('no configuration'), /sesión válida/);
});

test('HD carga una imagen, usa token efímero y valida el resultado de imagen', async () => {
  const requests = [];
  const service = createHDService({
    async fetchPublic(url, options = {}) {
      requests.push({ url: String(url), options });
      if (url.endsWith('/upscale-image')) {
        return response('ilovepdfConfig = {"token":"ephemeral","servers":["api1"]}; ilovepdfConfig.taskId = \'task-1\'', 200, { 'content-type': 'text/html' });
      }
      if (url.endsWith('/v1/upload')) {
        assert.equal(options.headers.authorization, 'Bearer ephemeral');
        return response(JSON.stringify({ server_filename: 'uploaded.png' }), 200, { 'content-type': 'application/json' });
      }
      assert.equal(url, 'https://api1.iloveimg.com/v1/upscale');
      return response(Buffer.from('image bytes'), 200, { 'content-type': 'image/png' });
    },
  });
  const result = await service.upscale(Buffer.from('image'), { mime: 'image/png' });
  assert.equal(result.mime, 'image/png');
  assert.equal(result.buffer.toString(), 'image bytes');
  assert.equal(requests.length, 3);
  assert.equal(requests[2].options.body.get('scale'), '2');
});

test('HD rechaza tamaños, MIME y respuestas que no sean imágenes', async () => {
  let calls = 0;
  const service = createHDService({
    async fetchPublic() {
      calls++;
      if (calls === 1) return response('ilovepdfConfig = {"token":"t","servers":["api1"]}; ilovepdfConfig.taskId = \'task\'', 200, { 'content-type': 'text/html' });
      if (calls === 2) return response(JSON.stringify({ server_filename: 'uploaded' }), 200, { 'content-type': 'application/json' });
      return response('not an image', 200, { 'content-type': 'application/json' });
    },
  });
  await assert.rejects(() => service.upscale(Buffer.from('image'), { mime: 'text/plain' }), /PNG, JPEG o WebP/);
  await assert.rejects(() => service.upscale(Buffer.alloc(15 * 1024 * 1024 + 1)), /15 MB/);
  await assert.rejects(() => service.upscale(Buffer.from('image')), /no devolvió una imagen válida/);
});
