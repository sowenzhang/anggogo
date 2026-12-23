import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStudioServer } from './serve.mjs';
import { createContactHandler } from './contact.mjs';

const form = { name: 'Player', email: 'player@example.com', topic: 'pickleball', message: 'A question about the game.' };
async function setup(t, { env = { BREVO_API_KEY: 'test-key' }, fetchImpl } = {}) {
  const sent = [];
  const server = createStudioServer({
    contactHandler: createContactHandler({
      env,
      fetchImpl: fetchImpl || (async (url, options) => {
        sent.push({ url, ...JSON.parse(options.body) });
        return new Response('{}', { status: 201 });
      }),
    }),
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const url = `http://127.0.0.1:${server.address().port}/api/contact`;
  const post = (body, headers = {}) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  });
  return { sent, url, post };
}

test('sends each topic through Brevo to the shared inbox, with reply-to and optional CC', async t => {
  const { sent, post } = await setup(t, { env: {
    BREVO_API_KEY: 'test-key', BREVO_SENDER_EMAIL: 'verified@example.com', BREVO_SENDER_NAME: 'Studio',
    FEEDBACK_CC_EMAILS: 'team@example.com',
  } });
  for (const [topic, label] of [
    ['pickleball', 'Fair & Square Pickleball Tournament'],
    ['juan-zhong-ke', 'Juan Zhong Ke'],
    ['ari-sam', 'Ari & Sam vs. the AI Apocalypse'],
    ['other', 'Other Topic'],
  ]) {
    const response = await post({ ...form, topic, message: '你好 <script>plain text</script>' });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    const mail = sent.at(-1);
    assert.equal(mail.url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(mail.to[0].email, 'hello@nearbygame.com');
    assert.deepEqual(mail.sender, { email: 'verified@example.com', name: 'Studio' });
    assert.deepEqual(mail.replyTo, { email: form.email, name: form.name });
    assert.deepEqual(mail.cc, [{ email: 'team@example.com' }]);
    assert.equal(mail.subject, `angGoGo Studio: ${label}`);
    assert.ok(mail.textContent.includes('你好 <script>plain text</script>'));
    assert.equal(mail.htmlContent, undefined);
  }
});

test('rejects invalid fields and spam without sending email', async t => {
  for (const change of [
    { topic: 'unknown' }, { email: 'bad' }, { name: ' \n' }, { message: ' ' },
    { name: 'x'.repeat(65) }, { email: 'x'.repeat(255) }, { message: 'x'.repeat(4001) }, { website: 'bot.example' },
  ]) {
    await t.test(JSON.stringify(change).slice(0, 60), async t => {
      const { post, sent } = await setup(t);
      assert.equal((await post({ ...form, ...change })).status, 400);
      assert.equal(sent.length, 0);
    });
  }
});

test('enforces method, origin, JSON, payload size and rate limits', async t => {
  const { url, post, sent } = await setup(t);
  assert.equal((await fetch(url)).status, 405);
  assert.equal((await post(form, { Origin: 'https://unrelated.example' })).status, 403);
  assert.equal((await post(form, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })).status, 400);
  assert.equal((await post(null)).status, 400);
  assert.equal((await post({ ...form, message: 'x'.repeat(17000) })).status, 413);
  for (let i = 0; i < 2; i++) assert.equal((await post(form)).status, 200);
  const limited = await post(form);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
  assert.equal(sent.length, 2);
});

test('reports configuration and provider failures instead of claiming success', async t => {
  for (const config of [
    { env: {} },
    { env: { BREVO_API_KEY: 'test-key', FEEDBACK_CC_EMAILS: 'invalid' } },
    { fetchImpl: async () => new Response('{}', { status: 429 }) },
    { fetchImpl: async () => { throw new Error('network unavailable'); } },
  ]) {
    await t.test('failure', async t => {
      const { post } = await setup(t, config);
      const response = await post(form);
      assert.ok([502, 503].includes(response.status));
      const body = await response.json();
      assert.equal(body.ok, undefined);
      assert.equal(typeof body.error, 'string');
    });
  }
});
