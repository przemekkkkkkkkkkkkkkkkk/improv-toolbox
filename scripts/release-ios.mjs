#!/usr/bin/env node
// The ONLY way an iOS build should reach App Store Connect.
// Every gate must pass, in order, or nothing is uploaded:
//   1. clean git tree        4. Release build launches on a simulator whose iOS
//   2. npm run verify           major == the SDK it's built with (1.1 build 3 crashed
//   3. native web bundle        on iOS 27 because nobody ran it there), stays alive,
//                               and gets past the splash (JS booted)
//   5. archive + upload the same commit
// Usage: npm run release:ios            (full gate + upload)
//        npm run release:ios -- --smoke-only
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import sharp from 'sharp';

const BUNDLE_ID = 'com.improvtoolbox.app';
const TEAM = process.env.APPLE_TEAM_ID || 'Y9YVY93347';
const PROJECT = 'ios/App/App.xcodeproj';
const OUT = 'ios/App/output';
const smokeOnly = process.argv.includes('--smoke-only');

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const read = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const fail = (msg) => {
  console.error(`\n✖ RELEASE BLOCKED: ${msg}\n`);
  process.exit(1);
};
const step = (msg) => console.log(`\n▶ ${msg}`);

// 1. Clean tree: the uploaded binary must be exactly a committed state.
if (!smokeOnly && read('git', ['status', '--porcelain'])) fail('working tree is dirty; commit or stash first.');

// 2 + 3. Web gates, then the native bundle.
if (!smokeOnly) {
  step('npm run verify (lint, types, unit, build, e2e)');
  run('npm', ['run', 'verify']);
}
step('native web bundle + cap sync');
run('npm', ['run', 'sync:native']);

// 4. Launch smoke test on the SDK's own iOS major.
const sdk = read('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-version']);
const major = sdk.split('.')[0];
const { devices } = JSON.parse(read('xcrun', ['simctl', 'list', 'devices', 'available', '-j']));
const runtime = Object.keys(devices).filter((r) => r.includes(`.iOS-${major}-`)).sort().pop();
const sim = runtime && devices[runtime].find((d) => d.name.startsWith('iPhone'));
if (!sim) {
  fail(
    `no iPhone simulator on iOS ${major}.x, but Xcode builds with the iOS ${sdk} SDK.\n` +
      `  The build can't be tested on the OS it targets. Install it:\n` +
      `  xcodebuild -downloadPlatform iOS -buildVersion ${sdk}`,
  );
}
step(`smoke test: Release build on ${sim.name} (${runtime.split('.').pop()})`);
run('xcodebuild', [
  '-project', PROJECT, '-scheme', 'App', '-configuration', 'Release',
  '-sdk', 'iphonesimulator', '-destination', `id=${sim.udid}`,
  '-derivedDataPath', `${OUT}/smoke`, '-quiet', 'CODE_SIGNING_ALLOWED=NO', 'build',
]);
try { execFileSync('xcrun', ['simctl', 'boot', sim.udid], { stdio: 'ignore' }); } catch { /* already booted */ }
run('xcrun', ['simctl', 'bootstatus', sim.udid, '-b']);
try { execFileSync('xcrun', ['simctl', 'uninstall', sim.udid, BUNDLE_ID], { stdio: 'ignore' }); } catch { /* not installed */ }
run('xcrun', ['simctl', 'install', sim.udid, `${OUT}/smoke/Build/Products/Release-iphonesimulator/App.app`]);
run('xcrun', ['simctl', 'launch', sim.udid, BUNDLE_ID]);
await new Promise((r) => setTimeout(r, 20_000));

if (!read('xcrun', ['simctl', 'spawn', sim.udid, 'launchctl', 'list']).includes(BUNDLE_ID)) {
  fail(`the app is not running 20s after launch on iOS ${major} (crashed). Check Console / ~/Library/Logs/DiagnosticReports.`);
}
// Splash is hidden from JS (launchAutoHide:false), so a screen that is still almost
// mostly splash colour (#0B0E0B) means the splash never left. Measured: stuck 89%, booted app 0%.
const shot = `${OUT}/smoke/launch.png`;
run('xcrun', ['simctl', 'io', sim.udid, 'screenshot', shot]);
const { data, info } = await sharp(shot).raw().toBuffer({ resolveWithObject: true });
let splash = 0;
for (let i = 0; i < data.length; i += info.channels) {
  if (Math.abs(data[i] - 11) + Math.abs(data[i + 1] - 14) + Math.abs(data[i + 2] - 11) < 24) splash++;
}
const splashShare = splash / (data.length / info.channels);
if (splashShare > 0.6) fail(`still on the splash after 20s (${Math.round(splashShare * 100)}% splash colour): JS didn't boot. See ${shot}`);
console.log(`✔ alive on iOS ${major}, past splash (${Math.round(splashShare * 100)}% splash colour). Screenshot: ${shot}`);
run('xcrun', ['simctl', 'terminate', sim.udid, BUNDLE_ID]);
if (smokeOnly) process.exit(0);

// 5. Archive the same tree and upload.
step('archive + upload to App Store Connect');
rmSync(`${OUT}/App.xcarchive`, { recursive: true, force: true });
run('xcodebuild', [
  '-project', PROJECT, '-scheme', 'App', '-configuration', 'Release',
  '-destination', 'generic/platform=iOS', '-archivePath', `${OUT}/App.xcarchive`,
  '-allowProvisioningUpdates', '-quiet', `DEVELOPMENT_TEAM=${TEAM}`, 'CODE_SIGN_STYLE=Automatic', 'archive',
]);
mkdirSync(`${OUT}/export`, { recursive: true });
writeFileSync(
  `${OUT}/exportOptions-upload.plist`,
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>${TEAM}</string>
</dict></plist>
`,
);
run('xcodebuild', [
  '-exportArchive', '-archivePath', `${OUT}/App.xcarchive`, '-exportPath', `${OUT}/export`,
  '-exportOptionsPlist', `${OUT}/exportOptions-upload.plist`, '-allowProvisioningUpdates',
]);
console.log(`\n✔ Uploaded ${read('git', ['rev-parse', '--short', 'HEAD'])}. Install it from TestFlight on a real iPhone before submitting for review.`);
