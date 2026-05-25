import fs from 'node:fs';
import path from 'node:path';

const versionDir = process.argv[2];
if (!versionDir) {
	console.error('Usage: node scripts/verify-dist.mjs <version-dir>');
	process.exit(1);
}

function fail(message) {
	console.error(`Dist verification failed: ${message}`);
	process.exitCode = 1;
}

const jsPath = path.join(versionDir, 'ffmpeg-core.js');
const wasmPath = path.join(versionDir, 'ffmpeg-core.wasm');
const flagsPath = path.join(versionDir, 'ffmpeg-configure-flags.txt');
const sourceVersionsPath = path.join(versionDir, 'source-versions.txt');

for (const filePath of [jsPath, wasmPath, flagsPath, sourceVersionsPath]) {
	if (!fs.existsSync(filePath)) fail(`missing ${filePath}`);
}

if (!process.exitCode) {
	const js = fs.readFileSync(jsPath, 'utf8');
	if (!js.includes('createFFmpegCore')) fail('ffmpeg-core.js does not expose createFFmpegCore');
	if (/--enable-gpl|--enable-nonfree|libx264|libx265|libfdk_aac/.test(js)) {
		fail('ffmpeg-core.js contains blocked GPL/nonfree markers');
	}

	const wasm = fs.readFileSync(wasmPath);
	if (wasm.length < 8) fail('ffmpeg-core.wasm is too small');
	if (wasm[0] !== 0x00 || wasm[1] !== 0x61 || wasm[2] !== 0x73 || wasm[3] !== 0x6d) {
		fail('ffmpeg-core.wasm does not start with the WebAssembly magic bytes');
	}

	const flags = fs.readFileSync(flagsPath, 'utf8');
	if (!flags.includes('--disable-gpl')) fail('published flags missing --disable-gpl');
	if (!flags.includes('--disable-nonfree')) fail('published flags missing --disable-nonfree');
	if (/--enable-gpl|--enable-nonfree|libx264|libx265|libfdk_aac/.test(flags)) {
		fail('published flags contain blocked GPL/nonfree markers');
	}
}

if (!process.exitCode) {
	console.log('Dist verification passed.');
}
