import fs from 'node:fs';
import path from 'node:path';

const versionDir = process.argv[2];
if (!versionDir) {
	console.error('Usage: node scripts/write-source-manifest.mjs <version-dir>');
	process.exit(1);
}

const root = process.cwd();
const sourceVersionsPath = path.join(root, 'build', 'source-versions.json');
const sourceVersions = JSON.parse(fs.readFileSync(sourceVersionsPath, 'utf8'));

fs.mkdirSync(versionDir, { recursive: true });
fs.copyFileSync(sourceVersionsPath, path.join(versionDir, 'source-versions.json'));

const lines = [
	`Aufzeichna LGPL FFmpeg core ${sourceVersions.coreVersion}`,
	'',
	`ffmpeg.wasm: ${sourceVersions.upstreamFfmpegWasm.url}`,
	`ffmpeg.wasm ref: ${sourceVersions.upstreamFfmpegWasm.ref}`,
	`ffmpeg.wasm commit: ${sourceVersions.upstreamFfmpegWasm.commit}`,
	`Emscripten Docker image: ${sourceVersions.emscripten.dockerImage}`,
	'',
	'FFmpeg configure flags:',
	fs.readFileSync(path.join(root, 'build', 'ffmpeg-configure-flags.txt'), 'utf8').trim(),
	'',
	'Sources:'
];

for (const source of sourceVersions.sources) {
	lines.push('');
	lines.push(`${source.name}`);
	lines.push(`  URL: ${source.url}`);
	lines.push(`  Ref: ${source.ref}`);
	lines.push(`  Commit: ${source.commit}`);
	lines.push(`  Archive: ${source.archive}`);
}

fs.writeFileSync(path.join(versionDir, 'source-versions.txt'), `${lines.join('\n')}\n`);
console.log(`Wrote ${path.join(versionDir, 'source-versions.txt')}`);
