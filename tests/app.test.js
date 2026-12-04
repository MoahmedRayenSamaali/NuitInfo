const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createApp } = require('../src/app');
const state = require('../src/store/state');
const { visibleLength } = require('../src/utils/ansi');

function request(server, method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function assertMax80Columns(text, label) {
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const cleanLine = lines[i].replace(/\r/g, '');
    const len = visibleLength(cleanLine);
    assert.ok(
      len <= 80,
      `${label} line ${i + 1} exceeds 80 columns (${len} chars): "${cleanLine}"`
    );
  }
}

test('Terminal vs Browser content negotiation, 80-col layout, and shared state', async (t) => {
  state.resetState();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  t.after(() => {
    server.close();
    state.resetState();
  });

  await t.test('GET / returns pure text/plain <= 80 cols with no HTML for curl', async () => {
    const res = await request(server, 'GET', '/', {
      headers: { 'User-Agent': 'curl/8.7.1', Accept: '*/*' },
    });

    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
    assert.ok(!/<html|<!doctype|<body|<div/i.test(res.body), 'Must not contain HTML tags');
    assert.match(res.body, /NIORT TERMINAL 2026/);
    assert.match(res.body, /\/quiz/);
    assert.match(res.body, /\/stats/);
    assert.match(res.body, /\/classement/);
    assertMax80Columns(res.body, 'GET /');
  });

  await t.test('GET / returns HTML for a standard browser', async () => {
    const res = await request(server, 'GET', '/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /^text\/html/i);
    assert.match(res.body, /<!DOCTYPE html>/i);
    assert.match(res.body, /Niort Terminal 2026/);
  });

  await t.test('All parcours screens stay <= 80 columns and serve meaningful content', async () => {
    const cliHeaders = { 'User-Agent': 'curl/8.7.1', Accept: '*/*' };
    for (const route of ['/quiz', '/quiz/2', '/stats', '/classement', '/info', '/intro']) {
      const res = await request(server, 'GET', route, { headers: cliHeaders });
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      assert.match(res.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
      assert.ok(!/<html|<!doctype/i.test(res.body), `${route} must not leak HTML`);
      assertMax80Columns(res.body, `GET ${route}`);
    }
  });

  await t.test('POST /quiz/2 via curl updates shared state visible in both terminal and web', async () => {
    const beforeStats = state.getStatsSummary();
    const beforeQ2Total = beforeStats.questions.find((q) => q.id === 2).total;

    const postRes = await request(server, 'POST', '/quiz/2', {
      headers: {
        'User-Agent': 'curl/8.7.1',
        Accept: '*/*',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'reponse=b&pseudo=JuryTest',
    });

    assert.equal(postRes.status, 200);
    assert.match(postRes.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
    assert.match(postRes.body, /BRAVO JuryTest/);
    assertMax80Columns(postRes.body, 'POST /quiz/2');

    // Verify in terminal /classement
    const cliBoard = await request(server, 'GET', '/classement', {
      headers: { 'User-Agent': 'curl/8.7.1', Accept: '*/*' },
    });
    assert.match(cliBoard.body, /JuryTest/);
    assertMax80Columns(cliBoard.body, 'GET /classement');

    // Verify in browser HTML /classement and /stats
    const webBoard = await request(server, 'GET', '/classement', {
      headers: {
        'User-Agent': 'Mozilla/5.0 Chrome/126.0',
        Accept: 'text/html',
      },
    });
    assert.match(webBoard.body, /JuryTest/);

    const afterStats = state.getStatsSummary();
    const afterQ2Total = afterStats.questions.find((q) => q.id === 2).total;
    assert.equal(afterQ2Total, beforeQ2Total + 1);
  });
});
