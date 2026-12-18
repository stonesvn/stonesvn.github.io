import { readFile, writeFile } from 'node:fs/promises';

const patterns = {
  'mac-arm': /_(aarch64|arm64)\.dmg$/i,
  'mac-intel': /_(x64|x86_64)\.dmg$/i,
  'windows-exe': /_x64-setup\.exe$/i,
  'windows-msi': /_x64(?:_[\w-]+)?\.msi$/i,
  'linux-appimage': /_(amd64|x86_64)\.AppImage$/i,
  'linux-deb': /_(amd64|x86_64)\.deb$/i,
  'linux-rpm': /\.x86_64\.rpm$/i,
};

const release = JSON.parse(await readFile(process.argv[2], 'utf8'));
const tag = release.tag_name;
if (!/^v\d+\.\d+\.\d+$/.test(tag) || release.draft !== false || release.prerelease !== false) {
  throw new Error('Expected a stable GitHub release');
}
const files = {};
for (const [platform, pattern] of Object.entries(patterns)) {
  const matches = release.assets.filter(asset =>
    asset.state === 'uploaded' && asset.size > 0 && pattern.test(asset.name) &&
    asset.browser_download_url === `https://github.com/firzen/StoneSVN/releases/download/${tag}/${asset.name}`
  );
  if (matches.length === 1) files[platform] = matches[0].name;
}
await writeFile(new URL('./downloads.json', import.meta.url), JSON.stringify({tag, files}, null, 2) + '\n');
