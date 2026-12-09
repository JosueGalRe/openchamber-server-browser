import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { extensionSetup, ignoresExtensionFlags, userAgentOverride, windowsChromeMajor } from '../src/chrome-process.js';

// A VS_VERSIONINFO resource as chrome.exe carries it: lengths and type, the key,
// padding to a 32-bit boundary, then VS_FIXEDFILEINFO.
const versionResource = (major, minor, build, patch) => {
  const fixed = Buffer.alloc(52);
  fixed.writeUInt32LE(0xfeef04bd, 0);
  fixed.writeUInt32LE(0x00010000, 4);
  fixed.writeUInt32LE(major * 0x10000 + minor, 8);
  fixed.writeUInt32LE(build * 0x10000 + patch, 12);
  return Buffer.concat([Buffer.alloc(6), Buffer.from('VS_VERSION_INFO\0', 'utf16le'), Buffer.alloc(2), fixed]);
};

test('reads Chrome\'s major version from a Windows executable', () => {
  // Given an executable whose version resource says 156.0.8078.73, after stray signature bytes and an
  // unrelated mention of the key, as in the real chrome.exe.
  const image = Buffer.concat([
    Buffer.from([0xbd, 0x04, 0xef, 0xfe, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x7c, 0x24]),
    Buffer.alloc(52),
    Buffer.from('VS_VERSION_INFO\0', 'utf16le'),
    Buffer.alloc(64),
    versionResource(156, 0, 8078, 73),
  ]);

  // Then the major version is 156, and an executable without the resource has none.
  assert.equal(windowsChromeMajor(image), 156);
  assert.equal(windowsChromeMajor(Buffer.alloc(256)), null);
  assert.equal(windowsChromeMajor(versionResource(156, 0, 8078, 73).subarray(0, 50)), null);
});

test('fills the client hints that --user-agent leaves empty', () => {
  // Given headless Chrome 157.0.8103.52 from the Google Chrome install on 64-bit Windows.
  const override = userAgentOverride({ product: 'HeadlessChrome/157.0.8103.52', branded: true, platform: 'win32', arch: 'x64' });

  // Then the tab override repeats the launch User-Agent and carries the full version.
  assert.equal(override.userAgent,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36');
  const metadata = override.userAgentMetadata;
  assert.equal(metadata.fullVersion, '157.0.8103.52');
  assert.deepEqual(metadata.brands.map(({ brand }) => brand), ['Not-A.Brand', 'Chromium', 'Google Chrome']);
  assert.deepEqual(metadata.fullVersionList.at(-1), { brand: 'Google Chrome', version: '157.0.8103.52' });
  assert.equal(metadata.platform, 'Windows');
  assert.equal(metadata.architecture, 'x86');
  assert.equal(metadata.bitness, '64');
  assert.equal(metadata.mobile, false);
  assert.ok(!JSON.stringify(override).includes('Headless'));
});

test('names no Google Chrome brand for Chromium, and gives up on what it cannot read', () => {
  const chromium = userAgentOverride({ product: 'HeadlessChrome/157.0.8103.52', platform: 'linux', arch: 'arm64' });
  assert.deepEqual(chromium.userAgentMetadata.brands.map(({ brand }) => brand), ['Not-A.Brand', 'Chromium']);
  assert.equal(chromium.userAgentMetadata.platform, 'Linux');
  assert.equal(chromium.userAgentMetadata.architecture, 'arm');

  assert.equal(userAgentOverride({ product: 'HeadlessChrome/157.0.8103.52', platform: 'freebsd' }), null);
  assert.equal(userAgentOverride({ product: 'HeadlessChrome/108.0.5359.71', platform: 'win32' }), null);
  assert.equal(userAgentOverride({ product: 'HeadlessChrome', platform: 'win32' }), null);
});

test('loads usable extension folders and allows them in the pages\' incognito contexts', (context) => {
  // Given two extension folders, and entries that cannot be loaded.
  // Chrome is given resolved paths, and macOS's temporary folder is behind a symlink.
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'server-browser-extensions-')));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = (name, manifest) => {
    const directory = path.join(root, name);
    fs.mkdirSync(directory);
    if (manifest !== undefined) fs.writeFileSync(path.join(directory, 'manifest.json'), manifest);
    return directory;
  };
  const first = folder('first', '{"manifest_version":3,"name":"First","version":"1"}');
  const second = folder('second', '{"manifest_version":3,"name":"Second","version":"1"}');
  const empty = folder('empty');
  // Chromium accepts comments in a manifest; JSON.parse does not.
  const commented = folder('commented', '{ // a comment\n"manifest_version":3,"name":"Commented","version":"1"}');
  // An array is valid JSON but not a manifest object.
  const array = folder('array', '[]');
  const comma = folder('a,b', '{}');
  const file = path.join(root, 'manifest-file.json');
  fs.writeFileSync(file, '{}');
  const logged = [];
  const log = (message) => logged.push(message);

  // When none is configured, then Chrome gets no extension flags.
  assert.deepEqual(extensionSetup([], log), { args: [], preferences: null });

  // When one is configured, then Chrome loads only it and its id is allowed in incognito.
  const one = extensionSetup([first], log);
  assert.deepEqual(one.args, [`--disable-extensions-except=${first}`, `--load-extension=${first}`]);
  const [id] = Object.keys(one.preferences.extensions.settings);
  assert.match(id, /^[a-p]{32}$/);
  assert.deepEqual(one.preferences.extensions.settings[id], { incognito: true });

  // When several are configured among unusable entries, then each unusable one is logged and the rest still load;
  // a manifest the service cannot parse still loads, without the incognito grant.
  const many = extensionSetup([null, '', 'relative/ext', path.join(root, 'missing'), file, empty, commented, array, comma, first, second], log);
  assert.deepEqual(many.args, [`--disable-extensions-except=${commented},${array},${first},${second}`, `--load-extension=${commented},${array},${first},${second}`]);
  assert.equal(Object.keys(many.preferences.extensions.settings).length, 2);
  assert.deepEqual(logged, [
    'Skipping extension null from config.extensions: it is not an absolute path.',
    'Skipping extension "" from config.extensions: it is not an absolute path.',
    'Skipping extension relative/ext from config.extensions: it is not an absolute path.',
    `Skipping extension ${path.join(root, 'missing')} from config.extensions: it does not exist.`,
    `Skipping extension ${file} from config.extensions: it is not a folder.`,
    `Skipping extension ${empty} from config.extensions: it has no manifest.json.`,
    `Loading extension ${commented} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`,
    `Loading extension ${array} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`,
    `Skipping extension ${comma} from config.extensions: Chrome cannot load a path that contains a comma.`,
  ]);

  // When only unusable entries are configured, then Chrome starts without extension flags.
  assert.deepEqual(extensionSetup([empty], () => {}), { args: [], preferences: null });
});

test('names an extension with a manifest key as Chromium does, with or without PEM armor', (context) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'server-browser-extensions-')));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const idFor = (name, key) => {
    const directory = path.join(root, name);
    fs.mkdirSync(directory);
    fs.writeFileSync(path.join(directory, 'manifest.json'), JSON.stringify({ manifest_version: 3, name, version: '1', key }));
    return Object.keys(extensionSetup([directory], assert.fail).preferences.extensions.settings);
  };
  // Chromium 156 installed the PEM-armored manifest under this id.
  assert.deepEqual(idFor('armored', '-----BEGIN PUBLIC KEY-----\nAQIDBAUG\n-----END PUBLIC KEY-----'), ['hbjcdifmdmagafnofflljehgmobnjahe']);
  assert.deepEqual(idFor('bare', 'AQIDBAUG'), ['hbjcdifmdmagafnofflljehgmobnjahe']);
});

test('tells branded Google Chrome, which ignores extension flags, from builds that honor them', () => {
  assert.equal(ignoresExtensionFlags('Google Chrome 156.0.8078.73 \n'), true);
  assert.equal(ignoresExtensionFlags('Google Chrome 136.0.7103.113'), false);
  assert.equal(ignoresExtensionFlags('Google Chrome for Testing 156.0.8078.4 '), false);
  assert.equal(ignoresExtensionFlags('Chromium 156.0.8078.4 snap'), false);
});
