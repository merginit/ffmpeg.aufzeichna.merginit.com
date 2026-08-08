import fs from 'node:fs';
import path from 'node:path';

const versionDir = process.argv[2];

function fail(message) {
	console.error(`Desktop FFmpeg dist verification failed: ${message}`);
	process.exit(1);
}

if (!versionDir) fail('missing version directory argument');
if (!fs.existsSync(versionDir)) fail(`missing version directory ${versionDir}`);

const required = [
	'index.html',
	'README.md',
	'FFmpeg-LGPLv3-or-later.txt',
	'ffmpeg-configure-flags.txt',
	'source-versions.txt',
	'checksums.sha256'
];

for (const file of required) {
	const fullPath = path.join(versionDir, file);
	if (!fs.existsSync(fullPath)) fail(`missing ${file}`);
}

const flags = fs.readFileSync(path.join(versionDir, 'ffmpeg-configure-flags.txt'), 'utf8');
const sourceVersions = fs.readFileSync(path.join(versionDir, 'source-versions.txt'), 'utf8');
const readme = fs.readFileSync(path.join(versionDir, 'README.md'), 'utf8');
const index = fs.readFileSync(path.join(versionDir, 'index.html'), 'utf8');

for (const [pattern, label] of [
	[/--enable-gpl\b/i, '--enable-gpl'],
	[/--enable-nonfree\b/i, '--enable-nonfree'],
	[/--enable-libx264\b/i, '--enable-libx264'],
	[/--enable-libx265\b/i, '--enable-libx265'],
	[/--enable-libfdk[-_]aac\b/i, '--enable-libfdk_aac']
]) {
	if (pattern.test(flags)) fail(`configure flags contain ${label}`);
}

for (const requiredText of [
	'--enable-version3',
	'--disable-libx264',
	'--disable-libx265',
	'--disable-libfdk-aac'
]) {
	if (!flags.includes(requiredText)) fail(`configure flags missing ${requiredText}`);
}

for (const requiredText of [
	'n8.0.1-64-g15504610b0-20260221',
	'15504610b0',
	'ffmpeg-x86_64-pc-windows-msvc.exe',
	'ffprobe-x86_64-pc-windows-msvc.exe'
]) {
	if (!sourceVersions.includes(requiredText)) fail(`source-versions.txt missing ${requiredText}`);
}

if (!readme.includes('LGPLv3-or-later')) fail('README.md does not state LGPLv3-or-later');

for (const requiredText of [
	'LGPLv3-or-later',
	'README.md',
	'FFmpeg-LGPLv3-or-later.txt',
	'ffmpeg-configure-flags.txt',
	'source-versions.txt',
	'checksums.sha256'
]) {
	if (!index.includes(requiredText)) fail(`index.html missing ${requiredText}`);
}

console.log('Desktop FFmpeg dist verification passed.');
