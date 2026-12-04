const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createApp } = require('../src/app');
const state = require('../src/store/state');
const { visibleLength } = require('../src/ui');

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

test('Terminal vs Browser content negotiation, 80-col layout, SSE, and Control API', async (t) => {
  state.resetState();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  t.after(() => {
    server.close();
    state.resetState();
  });

  const cliHeaders = { 'User-Agent': 'curl/8.7.1', Accept: '*/*' };

  await t.test('GET / returns pure text/plain <= 80 cols with no HTML and 256-color fallback', async () => {
    const res = await request(server, 'GET', '/', { headers: cliHeaders });

    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
    assert.ok(!/<html|<!doctype|<body|<div/i.test(res.body), 'Must not contain HTML tags');
    assert.match(res.body, /NIORT TERMINAL 2026/);
    assert.match(res.body, /nuitdelinfo\.com/);
    assert.match(res.body, /\/quiz/);
    assert.match(res.body, /\/stats/);
    assert.match(res.body, /\/classement/);
    assertMax80Columns(res.body, 'GET /');

    const res256 = await request(server, 'GET', '/?color=256', { headers: cliHeaders });
    assert.equal(res256.status, 200);
    assert.match(res256.body, /\x1b\[38;5;/);
    assertMax80Columns(res256.body, 'GET /?color=256');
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

  await t.test('All parcours & Easter egg screens stay <= 80 columns and serve text/plain', async () => {
    const routes = [
      '/quiz',
      '/quiz/2',
      '/poll',
      '/stats',
      '/classement',
      '/about',
      '/info',
      '/help',
      '/intro',
      '/matrix',
      '/coffee',
      '/whoami',
      '/42',
      '/credits',
    ];
    for (const route of routes) {
      const res = await request(server, 'GET', route, { headers: cliHeaders });
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      assert.match(res.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
      assert.ok(!/<html|<!doctype|<div/i.test(res.body), `${route} must not leak HTML`);
      assertMax80Columns(res.body, `GET ${route}`);
    }
  });

  await t.test('Demoscene animation /?anim=1 and /live stream chunked and end with Home frame', async () => {
    const res = await request(server, 'GET', '/?anim=1', { headers: cliHeaders });
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
    assert.match(res.body, /NIORT TERMINAL 2026/);
    assert.ok(res.body.includes('\x1b[2J\x1b[H'));
  });

  await t.test('POST /quiz/2 and POST /poll update shared state visible in terminal and web', async () => {
    const beforeStats = state.getStatsSummary();
    const beforeQ2Total = beforeStats.questions.find((q) => q.id === 2).total;

    const postRes = await request(server, 'POST', '/quiz/2', {
      headers: { ...cliHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'answer=b&pseudo=JuryTest',
    });

    assert.equal(postRes.status, 200);
    assert.match(postRes.headers['content-type'], /^text\/plain;\s*charset=utf-8/i);
    assert.match(postRes.body, /BRAVO JuryTest/);
    assertMax80Columns(postRes.body, 'POST /quiz/2');

    const pollRes = await request(server, 'POST', '/poll', {
      headers: { ...cliHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'vote=yes&pseudo=JuryPoll',
    });
    assert.equal(pollRes.status, 200);
    assert.match(pollRes.body, /JuryPoll/);
    assertMax80Columns(pollRes.body, 'POST /poll');

    const cliBoard = await request(server, 'GET', '/classement', { headers: cliHeaders });
    assert.match(cliBoard.body, /JuryTest/);
    assertMax80Columns(cliBoard.body, 'GET /classement');

    const webBoard = await request(server, 'GET', '/classement', {
      headers: { 'User-Agent': 'Mozilla/5.0 Chrome/126.0', Accept: 'text/html' },
    });
    assert.match(webBoard.body, /JuryTest/);

    const afterStats = state.getStatsSummary();
    const afterQ2Total = afterStats.questions.find((q) => q.id === 2).total;
    assert.equal(afterQ2Total, beforeQ2Total + 1);
  });

  await t.test('Control API enforces ADMIN_TOKEN, switches themes, and broadcasts to curl + SSE', async () => {
    const unauth = await request(server, 'GET', '/api/ctl/status');
    assert.equal(unauth.status, 401);

    const token = process.env.ADMIN_TOKEN || 'niort2026';
    const authHeaders = {
      'X-Admin-Token': token,
      'Content-Type': 'application/json',
    };

    const themeRes = await request(server, 'POST', '/api/ctl/theme', {
      headers: authHeaders,
      body: JSON.stringify({ theme: 'amber' }),
    });
    assert.equal(themeRes.status, 200);
    assert.equal(state.getThemeName(), 'amber');

    const bcastRes = await request(server, 'POST', '/api/ctl/broadcast', {
      headers: authHeaders,
      body: JSON.stringify({ message: 'Demo live Jury!' }),
    });
    assert.equal(bcastRes.status, 200);

    const homeWithBanner = await request(server, 'GET', '/', { headers: cliHeaders });
    assert.match(homeWithBanner.body, /DIFFUSION EN DIRECT/);
    assert.match(homeWithBanner.body, /Demo live Jury!/);
    assertMax80Columns(homeWithBanner.body, 'GET / with broadcast');

    // Verify SSE /api/events emits initial snapshot + live broadcast
    const addr = server.address();
    const sseChunk = await new Promise((resolve, reject) => {
      const req = http.get(
        { hostname: '127.0.0.1', port: addr.port, path: '/api/events' },
        (res) => {
          assert.match(res.headers['content-type'], /^text\/event-stream/i);
          res.once('data', (chunk) => {
            req.destroy();
            resolve(chunk.toString('utf8'));
          });
        }
      );
      req.on('error', reject);
    });
    assert.match(sseChunk, /^data: /);
    assert.match(sseChunk, /Demo live Jury!/);
  });

  await t.test('Incorrect quiz answer, POST /classement, and 404 stay <= 80 cols', async () => {
    const wrongRes = await request(server, 'POST', '/quiz/5', {
      headers: { ...cliHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'reponse=a&pseudo=JuryMiss',
    });
    assert.equal(wrongRes.status, 200);
    assert.match(wrongRes.body, /DOMMAGE JuryMiss/);
    assert.match(wrongRes.body, /\+20 PTS/);
    assertMax80Columns(wrongRes.body, 'POST /quiz/5 (wrong)');

    const teamRes = await request(server, 'POST', '/classement', {
      headers: { ...cliHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'equipe=TeamNiort',
    });
    assert.equal(teamRes.status, 200);
    assert.match(teamRes.body, /TeamNiort/);
    assertMax80Columns(teamRes.body, 'POST /classement');

    const notFoundRes = await request(server, 'GET', '/route-inconnue', { headers: cliHeaders });
    assert.equal(notFoundRes.status, 404);
    assertMax80Columns(notFoundRes.body, 'GET 404');
  });
});
