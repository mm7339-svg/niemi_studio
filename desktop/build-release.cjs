const { spawnSync } = require('node:child_process');
const { readdirSync } = require('node:fs');
const { join } = require('node:path');

const platform = process.platform;
if (!['darwin', 'win32'].includes(platform)) {
  throw new Error('Signed installers must be built on macOS or Windows.');
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: __dirname, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ' failed.');
}

async function buildRelease() {
  if (platform === 'darwin' &&
      !['APPLE_ID', 'APPLE_APP_SPECIFIC_PASSWORD', 'APPLE_TEAM_ID'].every(name => process.env[name])) {
    throw new Error('Set Apple notarization credentials before building the signed Mac release.');
  }
  run(process.execPath, ['build-native.cjs']);
  const { build } = require('electron-builder');
  const artifacts = await build({ config: { forceCodeSigning: true } });
  const directory = join(__dirname, 'dist');
  if (platform === 'darwin') {
    const apps = readdirSync(directory, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && /^mac(?:-|$)/.test(entry.name))
      .map(entry => join(directory, entry.name, 'NIEMI LOOP.app'));
    if (!apps.length) throw new Error('Signed application bundle was not generated.');
    for (const app of apps) {
      run('codesign', ['--verify', '--deep', '--strict', app]);
      run('codesign', ['--verify', '--strict', join(app, 'Contents', 'Resources', 'plugin-host', 'NiemiPluginHost')]);
      run('xcrun', ['stapler', 'validate', app]);
    }
  } else {
    const installers = artifacts.filter(path => path.endsWith('.exe'));
    if (!installers.length) throw new Error('Signed Windows installer was not generated.');
    for (const installer of installers) {
      const quoted = "'" + installer.replaceAll("'", "''") + "'";
      run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        'if ((Get-AuthenticodeSignature -LiteralPath ' + quoted + ').Status -ne "Valid") { exit 1 }']);
    }
  }
}

buildRelease().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
