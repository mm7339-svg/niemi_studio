const { spawnSync } = require('node:child_process');
const { copyFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

const base = __dirname;
const build = join(base, 'native-build');
const target = join(base, 'native-bin');
if (!['darwin', 'win32'].includes(process.platform)) throw new Error('Build the desktop release on macOS or Windows.');

function cmake(args) {
  const result = spawnSync('cmake', args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const architecture = process.arch === 'arm64' ? 'arm64' : 'x86_64';
const platform = process.platform === 'darwin'
  ? ['-DCMAKE_OSX_ARCHITECTURES=' + architecture]
  : ['-A', process.arch === 'arm64' ? 'ARM64' : 'x64'];
cmake(['-S', join(base, 'native'), '-B', build, '-DCMAKE_BUILD_TYPE=Release', ...platform]);
cmake(['--build', build, '--config', 'Release', '--parallel']);
mkdirSync(target, { recursive: true });
const binary = 'NiemiPluginHost' + (process.platform === 'win32' ? '.exe' : '');
const from = process.platform === 'win32' ? join(build, 'Release', binary) : join(build, binary);
copyFileSync(from, join(target, binary));
