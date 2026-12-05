const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { existsSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { createInterface } = require('node:readline');

const mac = process.platform === 'darwin';
const binary = 'NiemiPluginHost' + (mac ? '' : '.exe');
const output = resolve(__dirname, 'dist');
const candidates = readdirSync(output, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => join(output, entry.name, ...(mac
    ? ['NIEMI LOOP.app', 'Contents', 'Resources', 'plugin-host', binary]
    : ['resources', 'plugin-host', binary])))
  .filter(existsSync);
assert.equal(candidates.length, 1, 'Expected one packaged plug-in host');

const child = spawn(candidates[0], [], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
let verified = false;
const timer = setTimeout(() => {
  child.kill();
  process.exitCode = 1;
  console.error('Packaged plug-in host did not report supported formats and finish within one minute.');
}, 60_000);
child.on('error', error => { clearTimeout(timer); console.error(error); process.exitCode = 1; });
child.on('close', (code, signal) => {
  clearTimeout(timer);
  assert(verified && code === 0, 'Packaged plug-in host failed: ' + (signal || code));
});
createInterface({ input: child.stdout }).on('line', line => {
  if (!line.startsWith('NIEMI ')) return;
  try {
    const reply = JSON.parse(line.slice(6));
    assert.equal(reply.id, 1);
    assert(Array.isArray(reply.value), JSON.stringify(reply));
    assert(reply.value.includes('VST3'), 'VST3 format is missing');
    assert.equal(reply.value.includes('AudioUnit'), mac, 'Unexpected Audio Unit support');
    verified = true;
    child.stdin.end();
  } catch (error) {
    child.kill();
    console.error(error);
    process.exitCode = 1;
  }
});
child.stdin.write(JSON.stringify({ id: 1, command: 'formats', args: {} }) + '\n');
