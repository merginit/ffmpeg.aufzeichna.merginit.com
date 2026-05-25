import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const versionDir = process.argv[2];
if (!versionDir) {
	console.error('Usage: node scripts/collect-sources.mjs <version-dir>');
	process.exit(1);
}

const root = process.cwd();
const sourceVersions = JSON.parse(
	fs.readFileSync(path.join(root, 'build', 'source-versions.json'), 'utf8')
);
const sourcesDir = path.join(versionDir, 'sources');
fs.mkdirSync(sourcesDir, { recursive: true });

function safeName(value) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

async function download(entry) {
	const fileName = `${safeName(entry.name)}-${entry.commit.slice(0, 12)}.tar.gz`;
	const filePath = path.join(sourcesDir, fileName);
	console.log(`Downloading ${entry.name} source archive...`);

	const response = await fetch(entry.archive);
	if (!response.ok || !response.body) {
		throw new Error(`Failed to download ${entry.archive}: ${response.status}`);
	}

	await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(filePath));
	return { ...entry, fileName };
}

const entries = [sourceVersions.upstreamFfmpegWasm, ...sourceVersions.sources];
const downloaded = [];

for (const entry of entries) {
	downloaded.push(await download(entry));
}

const archiveLines = downloaded.map(
	(entry) => `${entry.name}\n  Commit: ${entry.commit}\n  Archive file: sources/${entry.fileName}\n`
);

fs.writeFileSync(path.join(versionDir, 'source-archives.txt'), `${archiveLines.join('\n')}\n`);
console.log(`Downloaded ${downloaded.length} source archives to ${sourcesDir}`);
