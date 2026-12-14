const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { archives, cacheKey, pruneUnused, restorePrefix } = require('../toolchain-cache');

const options = { cachePrefix: 'v1', codename: 'ubuntu24' };

function directoryWith(...files) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'toolchains-'));
  for (const file of files) fs.writeFileSync(path.join(directory, file), '');
  return directory;
}

test('the key changes only when the set of archives changes', () => {
  const one = directoryWith('ruby-3.4.13-abc.tgz');
  const same = directoryWith('ruby-3.4.13-abc.tgz', '.partial.123');
  const more = directoryWith('ruby-3.4.13-abc.tgz', 'python-3.10.8-def.tgz');

  assert.equal(cacheKey(options, one), cacheKey(options, same));
  assert.notEqual(cacheKey(options, one), cacheKey(options, more));
  assert.ok(cacheKey(options, one).startsWith(restorePrefix(options)));
});

test('a missing directory has no archives', () => {
  assert.deepEqual(archives(path.join(os.tmpdir(), 'pkgr-no-such-directory')), []);
});

test('archives the build did not use are pruned', () => {
  const directory = directoryWith('old.tgz', 'used.tgz');
  const startedAt = Date.now();
  fs.utimesSync(path.join(directory, 'old.tgz'), new Date(startedAt - 60000), new Date(startedAt - 60000));
  fs.utimesSync(path.join(directory, 'used.tgz'), new Date(startedAt + 1000), new Date(startedAt + 1000));

  assert.deepEqual(pruneUnused(directory, startedAt), ['old.tgz']);
  assert.deepEqual(archives(directory), ['used.tgz']);
});
