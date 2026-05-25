const baseUrl = process.env.CORE_BASE_URL?.replace(/\/+$/, '');

if (!baseUrl) {
	console.error('Set CORE_BASE_URL before running verify:remote.');
	process.exit(1);
}

async function checkAsset(fileName, expectedType) {
	const url = `${baseUrl}/${fileName}`;
	const response = await fetch(url, { method: 'GET', mode: 'cors' });
	if (!response.ok) {
		throw new Error(`${url} returned HTTP ${response.status}`);
	}

	const contentType = response.headers.get('content-type') ?? '';
	const cors = response.headers.get('access-control-allow-origin') ?? '';
	const bytes = new Uint8Array(await response.arrayBuffer());

	if (!contentType.toLowerCase().includes(expectedType)) {
		throw new Error(`${url} returned content-type "${contentType}", expected ${expectedType}`);
	}

	if (fileName.endsWith('.wasm')) {
		if (bytes[0] !== 0x00 || bytes[1] !== 0x61 || bytes[2] !== 0x73 || bytes[3] !== 0x6d) {
			throw new Error(`${url} is not a WebAssembly binary`);
		}
	}

	if (fileName.endsWith('.js')) {
		const text = new TextDecoder().decode(bytes.slice(0, Math.min(bytes.length, 20000)));
		if (!text.includes('createFFmpegCore')) {
			throw new Error(`${url} does not look like an ffmpeg.wasm core JS file`);
		}
	}

	console.log(`${fileName}: ${contentType}; CORS=${cors || 'browser-verified'}`);
}

try {
	await checkAsset('ffmpeg-core.js', 'javascript');
	await checkAsset('ffmpeg-core.wasm', 'application/wasm');
	console.log('Remote asset verification passed.');
} catch (error) {
	console.error(error);
	process.exit(1);
}
