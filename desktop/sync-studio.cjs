const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { gunzipSync } = require('node:zlib');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function applySnapshot(base, snapshot) {
  const checksum = digest(base);
  if (checksum === snapshot.result) return base;
  if (checksum !== snapshot.base) throw new Error('Unexpected desktop studio renderer base');
  const lines = base.toString('utf8').match(/[^\n]*\n|[^\n]+$/g);
  const result = [];
  let cursor = 0;
  for (const [from, to, replacement] of snapshot.edits) {
    result.push(lines.slice(cursor, from).join(''), replacement);
    cursor = to;
  }
  result.push(lines.slice(cursor).join(''));
  const bytes = Buffer.from(result.join(''));
  if (digest(bytes) !== snapshot.result) throw new Error('Synchronized studio renderer checksum mismatch');
  return bytes;
}

function synchronizeStudio(directory) {
  // Both deltas are pinned to production renderer revisions and checked in order.
  const encoded = readFileSync(join(__dirname, 'studio-sync.json.gz.base64'), 'utf8');
  const snapshot = JSON.parse(gunzipSync(Buffer.from(encoded, 'base64')).toString('utf8'));
  const current = JSON.parse(readFileSync(join(__dirname, 'studio-current.json'), 'utf8'));
  const file = join(directory, 'index.html');
  const base = Buffer.from(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
  if (digest(base) === current.result) return current.source;
  writeFileSync(file, applySnapshot(applySnapshot(base, snapshot), current));
  return current.source;
}

module.exports = { synchronizeStudio };
