import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const flagsPath = path.join(root, 'build', 'ffmpeg-configure-flags.txt');
const dockerfilePath = path.join(root, 'build', 'Dockerfile.lgpl');
const sourceVersionsPath = path.join(root, 'build', 'source-versions.json');

function read(filePath) {
	return fs.readFileSync(filePath, 'utf8');
}

function fail(message) {
	console.error(`Policy check failed: ${message}`);
	process.exitCode = 1;
}

const flags = read(flagsPath);
const dockerfile = read(dockerfilePath);
const sourceVersions = JSON.parse(read(sourceVersionsPath));

for (const required of ['--disable-gpl', '--disable-nonfree', '--disable-postproc']) {
	if (!flags.includes(required)) fail(`missing ${required} in build/ffmpeg-configure-flags.txt`);
	if (!dockerfile.includes(required)) fail(`missing ${required} in build/Dockerfile.lgpl`);
}

const blockedPatterns = [
	[/--enable-gpl\b/, 'GPL configure flag'],
	[/--enable-nonfree\b/, 'nonfree configure flag'],
	[/--enable-libx264\b/, 'x264 configure flag'],
	[/--enable-libx265\b/, 'x265 configure flag'],
	[/--enable-libfdk_aac\b/, 'fdk-aac configure flag'],
	[/--enable-postproc\b/, 'postproc configure flag'],
	[/-lx264\b/, 'x264 linker flag'],
	[/-lx265\b/, 'x265 linker flag'],
	[/-lfdk[-_]aac\b/, 'fdk-aac linker flag'],
	[/x264-builder\b/, 'x264 build stage'],
	[/x265-builder\b/, 'x265 build stage']
];

for (const [pattern, label] of blockedPatterns) {
	if (pattern.test(flags)) fail(`${label} appears in configure flags`);
	if (pattern.test(dockerfile)) fail(`${label} appears in Dockerfile`);
}

const ffmpegLibsSection = dockerfile.match(/ENV FFMPEG_LIBS[\s\S]*?RUN mkdir -p/);
if (ffmpegLibsSection && /postproc/.test(ffmpegLibsSection[0])) {
	fail('postproc appears in FFMPEG_LIBS');
}

if (!/sed -i[\s\S]*-Llibpostproc[\s\S]*-lpostproc[\s\S]*\/src\/build\.sh/.test(dockerfile)) {
	fail('Dockerfile does not patch postproc linker flags out of upstream ffmpeg-wasm.sh');
}

if (!/COPY --from=ffmpeg-wasm-builder \/src\/dist\/ \//.test(dockerfile)) {
	fail('Dockerfile export stage must copy /src/dist/ to / so build/core-output contains esm/ directly');
}

if (sourceVersions.upstreamFfmpegWasm?.ref !== 'v0.12.10') {
	fail('unexpected ffmpeg.wasm upstream ref');
}

if (sourceVersions.coreVersion !== '0.1.0') {
	fail('unexpected core version');
}

if (!process.exitCode) {
	console.log('Policy check passed.');
}
