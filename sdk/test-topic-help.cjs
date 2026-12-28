const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

function cli(...args) {
  return spawnSync(process.execPath, ['generate-cli.cjs', ...args], {
    cwd: process.env.DDRAW_SDK||__dirname,
    encoding: 'utf8'
  });
}

test('general help points to the topic index', () => {
  const result = cli('--help');
  assert.equal(result.status, 0);
  assert.match(result.stderr, /help \[topic\]/);
});

const topics = [
  'programs', 'scenes', 'machines', 'model', 'drafting', 'networks', 'geometry', 'constraints', 'style', 'sweep', 'space', 'surfaces', 'sections', 'functions',
  'regions', 'maps', 'mechanics', 'light', 'physics', 'proofs', 'motion', 'verify', 'edits'
];

test('the topic index lists every topic without expanding examples', () => {
  const result = cli('help');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(Array.from(result.stdout.matchAll(/^  (\w+) /gm), match => match[1]), topics);
  assert.doesNotMatch(result.stdout, /fn\(/);
  assert.ok(Buffer.byteLength(result.stdout) <= 850, 'topic index exceeds 850 bytes');
});

for (const name of topics) {
  test(`help ${name} gives a runnable example and an installed guide`, () => {
    const result = cli('help', name);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.ok(Buffer.byteLength(result.stdout) <= 850, 'topic output exceeds 850 bytes');

    const guide = result.stdout.match(/^Syntax guide (skills\/\S+\.md)$/m);
    assert.ok(guide && fs.existsSync(path.join(process.env.DDRAW_SDK||__dirname, guide[1])), 'missing syntax guide');

    const commands = result.stdout.split('\n').filter(line => line.startsWith('  node generate-cli.cjs '));
    assert.ok(commands.length, 'missing runnable example');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ddraw-help-'));
    try {
      const script = commands.map(line =>
        line.replace('node generate-cli.cjs', 'node "$1"')).join('\n');
      const example = spawnSync('sh', ['-ec', script, 'topic-example', path.join(process.env.DDRAW_SDK||__dirname, 'generate-cli.cjs')], {
        cwd: dir,
        encoding: 'utf8',
        timeout: 30_000
      });
      assert.equal(example.status, 0, example.error?.message ?? example.stderr);
      const output = fs.readdirSync(dir).find(file => file.endsWith('.svg'));
      assert.ok(output, 'example did not produce an SVG');
      assert.match(fs.readFileSync(path.join(dir, output), 'utf8'), /<svg\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}

test('topic flags work and invalid requests point back to the index', () => {
  const result = cli('help', 'functions');
  assert.equal(result.status, 0);
  assert.equal(cli('--help', 'functions').stdout, result.stdout);
  assert.equal(cli('-h', 'functions').stdout, result.stdout);

  const unknown = cli('help', 'constructor');
  assert.notEqual(unknown.status, 0);
  assert.equal(unknown.stdout, '');
  assert.match(unknown.stderr, /Unknown help topic.*Run help/);
  const structured = cli('--json-errors', 'help', 'missing');
  assert.notEqual(structured.status, 0);
  assert.doesNotThrow(() => JSON.parse(structured.stderr));
  assert.notEqual(cli('help', 'functions', 'maps').status, 0);
});
