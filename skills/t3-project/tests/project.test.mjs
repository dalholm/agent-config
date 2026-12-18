import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../scripts/project.mjs', import.meta.url));
const game = { title: 'Skärgård & Sjö', purpose: 'Ett strategispel för två spelare i webbläsaren.' };

function fixture(t) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 't3-project-')));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const scratch = join(home, '.t3', 'scratch', 'one-thread');
  mkdirSync(scratch, { recursive: true });
  const env = { HOME: home, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' };
  function run(request, ...flags) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...flags], {
      input: JSON.stringify(request), encoding: 'utf8', cwd: scratch, env
    });
    return { status, stderr, output: stdout ? JSON.parse(stdout) : null };
  }
  function ok(request, ...flags) {
    const result = run(request, ...flags);
    assert.equal(result.status, 0, result.stderr);
    return result.output;
  }
  // Keep the event loop free to handle requests from the CLI under test.
  function retain(request, bank) {
    return new Promise((resolve, reject) => {
      const child = execFile(process.execPath, [cli, '--retain', bank], { cwd: scratch, env },
        (error, stdout) => error ? reject(error) : resolve(JSON.parse(stdout)));
      child.stdin.end(JSON.stringify(request));
    });
  }
  return { home, scratch, env, run, ok, retain };
}

test('previews the project type and T3 folder without touching disk', t => {
  const { home, ok } = fixture(t);
  const preview = ok(game);
  assert.equal(preview.category, 'games');
  assert.equal(preview.workspaceRoot, join(home, 'develop/games/skargard-sjo'));
  assert.equal(preview.title, game.title);
  assert.equal(existsSync(join(home, 'develop')), false);
});

test('routes local project types and honors an explicit destination and category', t => {
  const { home, ok } = fixture(t);
  for (const [purpose, folder] of [
    ['A web shop', 'web'], ['En mobilapp', 'apps'], ['Dockerdrift och infrastruktur', 'infra'],
    ['A physics simulation', 'simulations'], ['Ett kommandoradsverktyg', 'software'],
    ['Anteckningar från workshopen', 'misc']
  ]) {
    assert.equal(ok({ title: 'Echo', purpose }).workspaceRoot, join(home, 'develop', folder, 'echo'));
  }
  const override = ok({ ...game, category: 'apps', destination: '~/Projects/Sailing' });
  assert.equal(override.workspaceRoot, join(home, 'Projects/Sailing'));
  assert.equal(override.category, 'apps');
  assert.equal(existsSync(join(home, 'Projects')), false);
});

test('creates an uncommitted local repository and writes a brief and agent instructions from the conversation', t => {
  const { home, ok } = fixture(t);
  const request = {
    ...game, requirements: ['Two players must see the same map.'], decisions: ['Use WebGL.'],
    guidance: ['Check both views on a narrow phone.'], questions: ['Should wind vary?'],
    nextSteps: ['Prototype the harbor.']
  };
  const root = join(home, 'develop/games/skargard-sjo');
  const result = ok(request, '--apply');
  assert.equal(result.workspaceRoot, root);
  assert.equal(result.git, 'initialized');
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', '--show-toplevel'), root);
  assert.equal(git('remote'), '');
  assert.equal(git('ls-files'), '');
  assert.equal(git('rev-list', '--all'), '');
  const brief = readFileSync(join(root, 'PROJECT.md'), 'utf8');
  for (const text of [game.purpose, ...request.decisions, ...request.requirements,
    ...request.questions, ...request.nextSteps]) assert(brief.includes(text));
  const instructions = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  assert(instructions.includes(request.guidance[0]));
  assert(instructions.includes(request.decisions[0]));
  assert(!instructions.includes(request.questions[0]));
  assert.equal(ok(request, '--apply').git, 'existing');
  assert.equal(readFileSync(join(root, 'PROJECT.md'), 'utf8'), brief);
});

test('keeps existing work intact and limits Git initialization to new code projects', t => {
  const { home, ok, run } = fixture(t);
  const notes = ok({ title: 'Field notes', purpose: 'Workshop notes' }, '--apply');
  assert(!existsSync(join(notes.workspaceRoot, '.git')));
  const root = join(home, 'develop', 'games', 'skargard-sjo');
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'AGENTS.md'), 'Use our existing rules.');
  assert.notEqual(run(game, '--apply').status, 0);
  assert(!existsSync(join(root, 'PROJECT.md')));
  const applied = ok({ ...game, destination: root, existing: true }, '--apply');
  assert.deepEqual(applied.preserved, ['AGENTS.md']);
  assert.equal(readFileSync(join(root, 'AGENTS.md'), 'utf8'), 'Use our existing rules.');
  assert(!existsSync(join(root, '.git')));
  execFileSync('git', ['init', '--quiet', root]);
  const nested = join(root, 'subproject');
  ok({ ...game, destination: nested }, '--apply');
  assert(!existsSync(join(nested, '.git')));
});

test('copies only selected project files, verifies reruns and rejects overwrites', t => {
  const { scratch, run, ok } = fixture(t);
  const file = 'source/scene.js';
  mkdirSync(join(scratch, 'source'));
  writeFileSync(join(scratch, file), 'startGame();');
  writeFileSync(join(scratch, 'private.txt'), 'unrelated');
  const input = { ...game, files: [file] };
  const preview = ok(input);
  assert.deepEqual(preview.copy, [file]);
  const { workspaceRoot } = ok(input, '--apply');
  assert.equal(readFileSync(join(workspaceRoot, file), 'utf8'), 'startGame();');
  assert.equal(readFileSync(join(scratch, file), 'utf8'), 'startGame();');
  assert(!existsSync(join(workspaceRoot, 'private.txt')));
  assert.deepEqual(ok(input, '--apply').copy, []);
  writeFileSync(join(workspaceRoot, file), 'updated();');
  writeFileSync(join(scratch, 'extra.js'), '');
  assert.notEqual(run({ ...game, files: ['extra.js', file] }, '--apply').status, 0);
  assert.equal(readFileSync(join(workspaceRoot, file), 'utf8'), 'updated();');
  assert(!existsSync(join(workspaceRoot, 'extra.js')));
});

test('rejects unsafe selections and symlinks before creating anything', t => {
  const { home, scratch, run, ok } = fixture(t);
  const target = ok(game).workspaceRoot;
  const unsafe = ['.env.local', 'private.key', 'node_modules/pkg/index.js', '../other.txt',
    '.git/config', '.npmrc', 'AGENTS.md'];
  for (const file of unsafe) {
    mkdirSync(join(scratch, file, '..'), { recursive: true });
    writeFileSync(join(scratch, file), 'test fixture');
    assert.notEqual(run({ ...game, files: [file] }, '--apply').status, 0, file);
    assert(!existsSync(target));
  }
  symlinkSync(home, join(scratch, 'outside'));
  writeFileSync(join(home, 'foo.txt'), 'do not copy');
  assert.notEqual(run({ ...game, files: ['outside/foo.txt'] }, '--apply').status, 0);
  assert(!existsSync(target));
  const destination = join(home, 'linked');
  symlinkSync(home, destination);
  assert.notEqual(run({ ...game, destination, existing: true }, '--apply').status, 0);
  assert(!existsSync(join(home, 'PROJECT.md')));
  mkdirSync(target, { recursive: true });
  symlinkSync(join(home, 'missing.md'), join(target, 'AGENTS.md'));
  assert.notEqual(run({ ...game, existing: true }, '--apply').status, 0);
  assert(!existsSync(join(target, 'PROJECT.md')));
});

test('keeps in-place conversion inside the individual scratch folder', t => {
  const { home, scratch, run, ok } = fixture(t);
  const shared = join(home, '.t3/scratch');
  assert.notEqual(run({ ...game, destination: shared, existing: true }, '--apply').status, 0);
  assert(!existsSync(join(shared, 'PROJECT.md')));
  writeFileSync(join(scratch, 'prototype.js'), 'kept');
  const current = ok({ ...game, inPlace: true }, '--apply');
  assert.equal(current.workspaceRoot, scratch);
  assert.equal(current.git, 'initialized');
  assert(existsSync(join(scratch, 'AGENTS.md')));
  assert.equal(readFileSync(join(scratch, 'prototype.js'), 'utf8'), 'kept');
  assert(!existsSync(join(home, 'develop')));
});

test('prepares a stable, project-only MCP document without open questions or private inputs', t => {
  const { ok } = fixture(t);
  const input = {
    ...game, threadId: '79f7ee51-305e-4e31-b77e-3c694a18f977',
    requirements: ['Support keyboard input.'], decisions: ['Ship the map offline.'],
    lessons: ['Loading tiles in batches fixed the freeze.'],
    guidance: ['Use local fixtures.'], questions: ['Change the provider?'],
    nextSteps: ['Ask about ads.']
  };
  assert.equal(ok(input).handoff, undefined);
  const { handoff } = ok(input, '--apply');
  assert.equal(handoff.document_id, 't3-project-' + input.threadId);
  assert.equal(handoff.metadata.thread_id, input.threadId);
  for (const fact of [game.purpose, ...input.requirements, ...input.decisions, ...input.lessons]) {
    assert(handoff.content.includes(fact));
  }
  for (const privateItem of [...input.questions, ...input.guidance, ...input.nextSteps, '/Users/']) {
    assert(!JSON.stringify(handoff).includes(privateItem));
  }
  assert.deepEqual(ok(input, '--apply').handoff, handoff);
  assert.equal(ok({ ...input, memory: false }, '--apply').handoff, undefined);
});

test('rejects credentials and malformed instructions before creating or printing project data', t => {
  const { home, run } = fixture(t);
  const marker = 'dummy-test-only-value';
  for (const fields of [
    { decisions: ['api_key = ' + marker] }, { title: 'Title\n# Spoof' },
    { requirements: ['Authorization: Bearer ' + marker] }, { guidance: [false] },
    { files: 'README.md' }, { existing: 'no' }, { threadId: 'private/token' }
  ]) {
    const result = run({ ...game, ...fields }, '--apply');
    assert.notEqual(result.status, 0);
    assert(!result.stderr.includes(marker));
    assert(!existsSync(join(home, 'develop')));
  }
});

async function serve(t, env, handler) {
  const calls = [];
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    calls.push({ method: req.method, url: new URL(req.url, 'http://localhost'),
      authorization: req.headers.authorization, body: body && JSON.parse(body) });
    const [status, response] = handler(calls.at(-1));
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  env.HINDSIGHT_API_URL = 'http://127.0.0.1:' + server.address().port;
  return calls;
}

const bank = 'coding-agent::skargard-sjo';
const session = { ...game, threadId: '86683d8c-f5d4-417e-9af7-3434950ee1f6', decisions: ['Use hexes.'] };

test('only transfers the prepared handoff to the verified Hindsight bank, after local setup', async t => {
  const { env, ok, retain } = fixture(t);
  env.HINDSIGHT_API_TOKEN = 'example-local-token';
  const calls = await serve(t, env, call => call.method === 'GET'
    ? [200, { banks: [{ bank_id: bank }], total: 1 }]
    : [200, { bank_id: bank, success: true, async: false, items_count: 1 }]);
  ok(session);
  const local = ok(session, '--apply');
  assert.equal(calls.length, 0);
  const result = await retain(session, bank);
  assert.equal(result.status, 'confirmed');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url.pathname, '/v1/default/banks');
  assert.equal(calls[0].url.searchParams.get('q'), bank);
  assert.equal(calls[1].method, 'POST');
  assert.equal(decodeURIComponent(calls[1].url.pathname), '/v1/default/banks/' + bank + '/memories');
  assert.equal(calls[1].authorization, 'Bearer example-local-token');
  assert.deepEqual(calls[1].body, { items: [local.handoff], async: false });
  assert(!JSON.stringify(result).includes('example-local-token'));
});

test('skips missing or disabled integrations and never writes to a generic or similarly named bank', async t => {
  const { ok, retain, env } = fixture(t);
  ok(session, '--apply');
  assert.equal((await retain(session, bank)).status, 'unconfigured');
  const calls = await serve(t, env, () => [200, { banks: [{ bank_id: bank + '-old' }], total: 1 }]);
  assert.equal((await retain({ ...session, memory: false }, bank)).status, 'skipped');
  await assert.rejects(retain(session, 'global'), /project bank/);
  assert.equal((await retain(session, bank)).status, 'bank-missing');
  assert.deepEqual(calls.map(c => c.method), ['GET']);
});

test('distinguishes queued, failed and ambiguous writes without an automatic retry', async t => {
  const { ok, retain, env } = fixture(t);
  const local = ok(session, '--apply');
  const response = { bank_id: bank, success: true, items_count: 1 };
  const writes = [
    [202, { ...response, async: true, operation_id: 'waiting' }],
    [200, { ...response, bank_id: 'wrong', async: false }],
    [200, response],
    [503, { detail: 'keep-response-private' }]
  ];
  const calls = await serve(t, env, c => c.method === 'GET'
    ? [200, { banks: [{ bank_id: bank }], total: 1 }] : writes.shift());
  const queued = await retain(session, bank);
  assert.equal(queued.status, 'queued');
  assert.equal(queued.operationId, 'waiting');
  await assert.rejects(retain(session, bank), /did not confirm/);
  await assert.rejects(retain(session, bank), /did not confirm/);
  await assert.rejects(retain(session, bank), error =>
    /HTTP 503/.test(error.message) && !error.message.includes('keep-response-private'));
  assert.equal(calls.filter(c => c.method === 'POST').length, 4);
  assert(existsSync(join(local.workspaceRoot, 'PROJECT.md')));
});
