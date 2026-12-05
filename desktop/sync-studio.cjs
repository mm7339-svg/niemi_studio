const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { gunzipSync } = require('node:zlib');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function synchronizeStudio(directory) {
  // The renderer snapshot is pinned to its public deploy. The delta preserves the
  // embedded media in Git and avoids fetching mutable web content during installation.
  const encoded = readFileSync(join(__dirname, 'studio-sync.json.gz.base64'), 'utf8');
  const snapshot = JSON.parse(gunzipSync(Buffer.from(encoded, 'base64')).toString('utf8'));
  const path = join(directory, 'index.html');
  const base = Buffer.from(readFileSync(path, 'utf8').replace(/\r\n/g, '\n'));
  if (digest(base) === snapshot.result) return snapshot.source;
  if (digest(base) !== snapshot.base) throw new Error('Unexpected desktop studio renderer base');
  const inputs = base.toString('utf8').match(/[^\n]*\n|[^\n]+$/g);
  const result = [];
  let cursor = 0;
  for (const [from, to, replacement] of snapshot.edits) {
    result.push(inputs.slice(cursor, from).join(''), replacement);
    cursor = to;
  }
  result.push(inputs.slice(cursor).join(''));
  const bytes = Buffer.from(result.join(''));
  if (digest(bytes) !== snapshot.result) throw new Error('Synchronized studio renderer checksum mismatch');
  writeFileSync(path, bytes);
  return snapshot.source;
}

module.exports = { synchronizeStudio };
