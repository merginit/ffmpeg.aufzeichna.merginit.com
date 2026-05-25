import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function contentType(filePath) {
	if (filePath.endsWith('.wasm')) return 'application/wasm';
	if (filePath.endsWith('.js')) return 'text/javascript; charset=utf-8';
	if (filePath.endsWith('.json')) return 'application/json; charset=utf-8';
	if (filePath.endsWith('.txt')) return 'text/plain; charset=utf-8';
	if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
	return 'application/octet-stream';
}

function smokeHtml() {
	return String.raw`<!doctype html>
<html>
	<head><meta charset="utf-8"><title>FFmpeg core smoke</title></head>
	<body>
		<pre id="status">loading</pre>
		<script type="module">
			import { FFmpeg } from '/node_modules/@ffmpeg/ffmpeg/dist/esm/index.js';
			import { toBlobURL } from '/node_modules/@ffmpeg/util/dist/esm/index.js';

			const status = document.getElementById('status');
			const base = new URLSearchParams(location.search).get('base');
			const classWorkerURL = new URL(
				'/node_modules/@ffmpeg/ffmpeg/dist/esm/worker.js',
				location.origin
			).href;

			try {
				if (!base) throw new Error('Missing base URL');
				const ffmpeg = new FFmpeg();
				ffmpeg.on('log', ({ message }) => {
					status.textContent += '\n' + message;
				});

				await ffmpeg.load({
					classWorkerURL,
					coreURL: await toBlobURL(base + '/ffmpeg-core.js', 'text/javascript'),
					wasmURL: await toBlobURL(base + '/ffmpeg-core.wasm', 'application/wasm')
				});

				const exitCode = await ffmpeg.exec(['-version']);
				if (exitCode !== 0) throw new Error('ffmpeg -version exited ' + exitCode);

				status.textContent += '\nOK';
				globalThis.__SMOKE_DONE__ = true;
			} catch (error) {
				status.textContent += '\n' + error.stack;
				globalThis.__SMOKE_ERROR__ = error.message;
			}
		</script>
	</body>
</html>`;
}

function createServer() {
	const server = http.createServer((request, response) => {
		const requestUrl = new URL(request.url ?? '/', 'http://127.0.0.1');
		response.setHeader('Access-Control-Allow-Origin', '*');
		response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

		if (requestUrl.pathname === '/smoke.html') {
			response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
			response.end(smokeHtml());
			return;
		}

		const filePath = path.resolve(root, `.${decodeURIComponent(requestUrl.pathname)}`);
		if (
			!filePath.startsWith(root) ||
			!fs.existsSync(filePath) ||
			fs.statSync(filePath).isDirectory()
		) {
			response.writeHead(404);
			response.end('Not found');
			return;
		}

		response.writeHead(200, { 'Content-Type': contentType(filePath) });
		fs.createReadStream(filePath).pipe(response);
	});

	return new Promise((resolve) => {
		server.listen(0, '127.0.0.1', () => resolve(server));
	});
}

export async function runSmoke(target) {
	const isRemote = /^https?:\/\//i.test(target);
	const server = await createServer();
	const address = server?.address();
	const origin =
		server && typeof address === 'object' ? `http://127.0.0.1:${address.port}` : undefined;
	const baseUrl = isRemote
		? target.replace(/\/+$/, '')
		: `${origin}/${target.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '')}`;
	const smokeUrl = `${origin}/smoke.html?base=${encodeURIComponent(baseUrl)}`;

	const browser = await chromium.launch({ headless: true });
	const page = await browser.newPage();
	const consoleLines = [];
	page.on('console', (message) => consoleLines.push(message.text()));

	try {
		await page.goto(smokeUrl, { waitUntil: 'domcontentloaded' });
		await Promise.race([
			page.waitForFunction(() => globalThis.__SMOKE_DONE__ === true, null, {
				timeout: 180000
			}),
			page
				.waitForFunction(() => globalThis.__SMOKE_ERROR__, null, { timeout: 180000 })
				.then(async () => {
					const error = await page.evaluate(() => globalThis.__SMOKE_ERROR__);
					throw new Error(error);
				})
		]);
		console.log(`Browser smoke passed for ${baseUrl}`);
	} catch (error) {
		const status = await page
			.locator('#status')
			.textContent()
			.catch(() => '');
		console.error(status);
		if (consoleLines.length) console.error(consoleLines.join('\n'));
		throw error;
	} finally {
		await browser.close();
		await new Promise((resolve) => server?.close(resolve) ?? resolve());
	}
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const target = process.argv[2];
	if (!target) {
		console.error('Usage: node scripts/smoke-browser.mjs <dist-dir-or-core-base-url>');
		process.exit(1);
	}

	runSmoke(target).catch((error) => {
		console.error(error);
		process.exit(1);
	});
}
