import { execFileSync, spawnSync } from 'node:child_process';
import {
  constants, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, parse, resolve, sep } from 'node:path';
import { retain } from './hindsight.mjs';

const categories = {
  games: /\b(?:\w*spel|games?|gaming)\b/i,
  simulations: /\bsimul(?:ation\w*|ering\w*|ator)\b/i,
  apps: /\b(?:ios|android|macos|mobile|desktop|mobilapp|skrivbordsapp)\b/i,
  web: /\b(?:web\w*|hemsida|sajt|e-handel|frontend|storefront)\b/i,
  infra: /\b(?:infra\w*|deployment|devops|reverse proxy|kubernetes)\b/i,
  misc: /\b(?:anteckningar|notes|documentation|dokumentation|research)\b/i,
  software: /.*/
};

const credential = /-----BEGIN [\w ]*PRIVATE KEY|(?:api[_-]?key|password|token|secret)\s*[:=]\s*\S+|\bbearer\s+\S+|https?:\/\/[^/\s]+:[^/\s]+@/i;

function validate(input) {
  const lines = [input.title, input.purpose];
  for (const key of ['requirements', 'decisions', 'lessons', 'questions', 'nextSteps', 'guidance', 'files']) {
    if (!(key in input)) continue;
    if (!Array.isArray(input[key])) throw new Error('Expected a list for ' + key);
    lines.push(...input[key]);
  }
  if (lines.some(text => typeof text !== 'string' || !text.trim() ||
      /[\r\n\0]/.test(text) || credential.test(text))) {
    throw new Error('Use non-empty, single-line summaries and paths without credentials.');
  }
  for (const key of ['existing', 'code', 'inPlace', 'memory']) {
    if (key in input && typeof input[key] !== 'boolean') throw new Error('Expected boolean for ' + key);
  }
  if ('threadId' in input && !/^[a-z0-9-]{1,100}$/i.test(input.threadId)) {
    throw new Error('Invalid thread ID.');
  }
}

function plan({ title, purpose, category, destination, inPlace }) {
  category ??= Object.keys(categories).find(key => categories[key].test(title + ' ' + purpose));
  if (!Object.hasOwn(categories, category)) throw new Error('Unknown project category.');
  const source = process.cwd();
  const shared = join(homedir(), '.t3', 'scratch');
  if (source === shared) throw new Error('Run from the individual thread folder.');
  if (inPlace) {
    if (destination) throw new Error('Choose either inPlace or a separate destination.');
    return { title, category, workspaceRoot: source };
  }
  const name = title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!name && !destination) throw new Error('Provide a project name with letters or digits.');
  const path = destination ?? join(homedir(), 'develop', category, name);
  const expanded = path.startsWith('~/') ? join(homedir(), path.slice(2)) : path;
  if (!isAbsolute(expanded)) throw new Error('Use an absolute destination or ~/.');
  const workspaceRoot = resolve(expanded);
  if (workspaceRoot === source || source.startsWith(workspaceRoot + sep) ||
      workspaceRoot.startsWith(source + sep) || workspaceRoot === shared ||
      workspaceRoot.startsWith(shared + sep) || workspaceRoot === parse(workspaceRoot).root) {
    throw new Error('Choose a separate project folder or use inPlace for this thread.');
  }
  return { title, category, workspaceRoot };
}

function section(heading, entries = []) {
  if (!entries.length) return '';
  return '\n## ' + heading + '\n\n' + entries.map(item => '- ' + item).join('\n') + '\n';
}

function context(input) {
  const { title, purpose, requirements, decisions, questions, nextSteps, guidance, lessons, threadId } = input;
  const confirmed = section('Confirmed decisions', decisions);
  const facts = '# ' + title + '\n\n' + purpose + '\n' +
    section('Requirements', requirements) + confirmed + section('Verified lessons', lessons);
  const docs = {
    'PROJECT.md': facts +
      section('Open questions', questions) + section('Next steps', nextSteps),
    'AGENTS.md': '# Working on ' + title + '\n\n' + purpose +
      '\n\nSee [the project brief](PROJECT.md) for requirements and open questions.\n' +
      confirmed + section('Working agreements', guidance)
  };
  if (!threadId || input.memory === false) return { docs };
  const handoff = {
    document_id: 't3-project-' + threadId,
    content: facts,
    context: 'Confirmed project context from a T3 conversation',
    tags: ['source:t3-project'],
    metadata: { thread_id: threadId }
  };
  return { docs, handoff };
}

function gitAction(root, initialize) {
  for (let path = root; ; path = dirname(path)) {
    if (existsSync(join(path, '.git'))) return path === root ? 'existing' : 'parent';
    if (path === dirname(path)) break;
  }
  return initialize ? 'initialize' : 'skip';
}

function identical(file, target) {
  return spawnSync('cmp', ['-s', file, target]).status === 0;
}

// Check every existing component, including dangling links, before any writes.
function present(path, directory = false) {
  let current = parse(path).root;
  for (const part of path.slice(current.length).split(sep)) {
    current = join(current, part);
    const info = lstatSync(current, { throwIfNoEntry: false });
    if (!info) return false;
    if (current === path && !directory ? !info.isFile() : !info.isDirectory()) {
      throw new Error('Unexpected file type or symlink at ' + current);
    }
  }
  return true;
}

const excluded = /^(?:\.git|\.svn|\.hg|node_modules|\.venv|vendor|\.env(?:\..*)?|\.ssh|\.npmrc|\.netrc|id_rsa|id_ed25519|credentials(?:\..*)?|secrets?(?:\..*)?|.*\.(?:key|pem|p12|pfx))$/i;

function filesToCopy(root, files = []) {
  const copy = [];
  for (const file of new Set(files)) {
    if (isAbsolute(file) || /^(?:PROJECT|AGENTS)\.md$/i.test(file) ||
        file.split('/').some(part => !part || part === '..' || part === '.' || excluded.test(part))) {
      throw new Error('Unsafe or reserved path in file selection.');
    }
    const source = resolve(file);
    const target = join(root, file);
    if (!present(source)) throw new Error('Missing source file ' + file);
    if (!present(target)) copy.push(file);
    else if (!identical(source, target)) throw new Error('Destination conflict for ' + file);
  }
  return copy;
}

function prepare(input, apply) {
  const project = plan(input);
  const root = project.workspaceRoot;
  const occupied = present(root, true) && readdirSync(root).length > 0;
  const { docs, handoff } = context(input);
  const copy = filesToCopy(root, input.files);
  const preserved = Object.keys(docs).filter(name => present(join(root, name)));
  const same = preserved.length === Object.keys(docs).length &&
    preserved.every(name => readFileSync(join(root, name), 'utf8') === docs[name]);
  const conflict = occupied && !input.inPlace && !same && input.existing !== true;
  const newProject = (!occupied || input.inPlace) && !input.existing;
  let git = gitAction(root, newProject && (input.code ?? project.category !== 'misc'));
  if (apply) {
    if (conflict) throw new Error('Destination is non-empty. Verify the existing project first.');
    mkdirSync(root, { recursive: true });
    if (git === 'initialize') {
      const env = { ...process.env };
      for (const name of Object.keys(env)) if (name.startsWith('GIT_')) delete env[name];
      execFileSync('git', ['init', '--quiet', root], { env });
      git = 'initialized';
    }
    for (const [file, contents] of Object.entries(docs)) {
      const path = join(root, file);
      if (!preserved.includes(file)) writeFileSync(path, contents, { flag: 'wx' });
    }
    for (const file of copy) {
      const source = resolve(file);
      const target = join(root, file);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(source, target, constants.COPYFILE_EXCL);
      if (!identical(source, target)) throw new Error('Verification failed for ' + file);
    }
  }
  return { ...project, git, conflict, preserved, copy, handoff: apply ? handoff : undefined };
}

async function main() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  validate(input);
  const [mode, bank, extra] = process.argv.slice(2);
  if (mode === '--retain' && bank && !extra) {
    const { workspaceRoot } = plan(input);
    if (!present(join(workspaceRoot, 'PROJECT.md'))) throw new Error('Prepare the project first.');
    return retain(bank, context(input).handoff);
  }
  if (mode !== undefined && (mode !== '--apply' || bank !== undefined)) {
    throw new Error('Use no options for preview, --apply for files, or --retain <bank> for Hindsight.');
  }
  return prepare(input, mode === '--apply');
}

try {
  console.log(JSON.stringify(await main()));
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Expected project JSON on stdin.' : error.message);
  process.exitCode = 1;
}
