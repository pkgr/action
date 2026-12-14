const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// The packaging image compiles Ruby, Node and Python runtimes on demand and
// keeps one archive per runtime in this directory. It is cached apart from the
// application cache so that a runtime outlives application changes.

function archives(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory).filter((file) => file.endsWith('.tgz')).sort();
}

function restorePrefix({ cachePrefix, codename }) {
  return `pkgr-toolchains-${cachePrefix}-${codename}-`;
}

// Archive names already carry the target, version and recipe digest, so the
// list of names identifies the content.
function cacheKey(options, directory) {
  const digest = crypto.createHash('sha256').update(archives(directory).join('\n')).digest('hex');
  return `${restorePrefix(options)}${digest.slice(0, 32)}`;
}

// The image touches every archive it serves, so anything older than the start
// of the run was not needed by this build.
function pruneUnused(directory, startedAt) {
  const removed = [];
  for (const file of archives(directory)) {
    const archive = path.join(directory, file);
    if (fs.statSync(archive).mtimeMs < startedAt) {
      fs.rmSync(archive);
      removed.push(file);
    }
  }
  return removed;
}

module.exports = { archives, cacheKey, pruneUnused, restorePrefix };
