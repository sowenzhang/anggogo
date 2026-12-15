import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createStudioServer } from './serve.mjs';

test('serves the studio and external game without copying or rewriting either', async t => {
  const root = await mkdtemp(join(tmpdir(), 'anggogo-'));
  const siteDirectory = join(root, 'site');
  const gameDirectory = join(root, 'actual-game', 'dist');
  await mkdir(siteDirectory, { recursive: true });
  await mkdir(join(gameDirectory, 'assets'), { recursive: true });
  await writeFile(join(siteDirectory, 'index.html'), 'studio');
  await writeFile(join(siteDirectory, '404.html'), 'studio 404');
  await writeFile(join(gameDirectory, 'index.html'), 'actual game');
  await writeFile(join(gameDirectory, 'assets', 'game.js'), 'game script');
  const server = createStudioServer({ siteDirectory, gameDirectory });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await rm(root, { recursive: true, force: true });
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  assert.equal(await (await fetch(`${origin}/`)).text(), 'studio');
  assert.equal(await (await fetch(`${origin}/juanzhongke/?entry=studio`)).text(), 'actual game');
  const script = await fetch(`${origin}/juanzhongke/assets/game.js`);
  assert.equal(script.headers.get('content-type'), 'text/javascript; charset=utf-8');
  assert.equal(await script.text(), 'game script');
  await writeFile(join(gameDirectory, 'index.html'), 'updated game');
  assert.equal(await (await fetch(`${origin}/juanzhongke/`)).text(), 'updated game');
  assert.equal(await readFile(join(gameDirectory, 'index.html'), 'utf8'), 'updated game');
  const head = await fetch(`${origin}/juanzhongke/`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  for (const [path, target] of [
    ['/juanzhongke?x=1', '/juanzhongke/?x=1'],
    ['/play/juan-zhong-ke/', '/juanzhongke/'],
    ['/play/juan-zhong-ke/assets/game.js?x=1', '/juanzhongke/assets/game.js?x=1'],
  ]) {
    const response = await fetch(origin + path, { redirect: 'manual' });
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), target);
  }
  for (const path of ['/missing', '/juanzhongke/missing', '/juanzhongke-other/']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404);
    assert.equal(await response.text(), 'studio 404');
  }
  for (const path of ['/juanzhongke/%2e%2e%2findex.html', '/juanzhongke/%5c..%5cindex.html', '/%00', '/%zz']) {
    assert.equal((await fetch(origin + path)).status, 400);
  }
  assert.equal((await fetch(`${origin}/`, { method: 'POST' })).status, 405);
});
