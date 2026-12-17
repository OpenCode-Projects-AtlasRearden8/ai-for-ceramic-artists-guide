const { readFileSync, existsSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '..');

const docs = [
  'docs/01-glaze-test-tracking.md',
  'docs/02-firing-schedules.md',
  'docs/03-form-development.md',
  'docs/04-glaze-chemistry-basics.md',
  'docs/05-studio-safety.md'
];

const htmlFiles = [
  'site/index.html',
  'site/glaze-test-grid.html',
  'site/firing-logs.html',
  'site/form-development.html',
  'site/studio-safety.html',
  'site/glaze-chemistry.html',
  'print/glaze-test-grid.html',
  'print/firing-log.html',
  'print/studio-hazard-checklist.html'
];

function read(p) {
  return readFileSync(path.join(ROOT, p), 'utf8');
}

function countWords(text) {
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}

test('all five guide docs exist', () => {
  for (const f of docs) {
    test(`doc exists: ${f}`, () => {
      if (!existsSync(path.join(ROOT, f))) throw new Error(`missing ${f}`);
    });
  }
});

test('total guide word count is at least 3000', () => {
  let total = 0;
  for (const f of docs) total += countWords(read(f));
  if (total < 3000) throw new Error(`total words ${total} < 3000`);
});

test('each guide doc has at least 500 words', () => {
  for (const f of docs) {
    const w = countWords(read(f));
    if (w < 500) throw new Error(`${f} has only ${w} words`);
  }
});

test('all HTML pages exist', () => {
  for (const f of htmlFiles) {
    if (!existsSync(path.join(ROOT, f))) throw new Error(`missing ${f}`);
  }
});

function extractLinks(text) {
  // href="..." or src="..."
  const links = [];
  const re = /(?:href|src)=["']([^"'>\s]+)["']/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    links.push(m[1].trim());
  }
  // markdown links [..](path)
  const mdRe = /\[[^\]]*\]\(([^)\s]+)\)/g;
  while ((m = mdRe.exec(text)) !== null) {
    links.push(m[1]);
  }
  return links;
}

function resolveLink(baseFile, link) {
  if (/^https?:\/\//.test(link) || link.startsWith('mailto:')) return true;
  if (link.startsWith('#')) return true;
  const baseDir = path.dirname(baseFile);
  const full = path.resolve(baseDir, link.split('#')[0]);
  return existsSync(full);
}

test('all local links in HTML and Markdown resolve', () => {
  const allFiles = [...htmlFiles, ...docs, 'README.md', 'LICENSE'];
  for (const f of allFiles) {
    const text = read(f);
    for (const link of extractLinks(text)) {
      if (!resolveLink(f, link)) throw new Error(`broken link ${link} in ${f}`);
    }
  }
});

test('LICENSE contains exact copyright line', () => {
  const lic = read('LICENSE');
  if (!/^Copyright \(c\) 2026 Asdale Dynamics, LLC$/m.test(lic)) throw new Error('copyright line missing');
});

test('README credits Asdale Dynamics, LLC and has Usage section', () => {
  const r = read('README.md');
  if (!r.includes('Asdale Dynamics, LLC')) throw new Error('README missing credit');
  if (!r.includes('Usage')) throw new Error('README missing Usage section');
  if (!r.includes('Copyright (c) 2026 Asdale Dynamics, LLC')) throw new Error('README missing copyright line');
});

test('no TODO, stub, or placeholder strings in docs and HTML', () => {
  const allFiles = [...docs, ...htmlFiles, 'README.md'];
  for (const f of allFiles) {
    const text = read(f).toLowerCase();
    if (/todo|stub|placeholder/.test(text)) throw new Error(`found forbidden word in ${f}`);
  }
});
