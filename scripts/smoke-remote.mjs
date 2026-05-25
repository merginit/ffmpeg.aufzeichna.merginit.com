import { runSmoke } from './smoke-browser.mjs';

const baseUrl = process.env.CORE_BASE_URL;

if (!baseUrl) {
	console.error('Set CORE_BASE_URL, for example:');
	console.error(
		'CORE_BASE_URL="https://merginit.github.io/ffmpeg.aufzeichna.merginit.com/ffmpeg-lgpl/0.1.0" npm run smoke:remote'
	);
	process.exit(1);
}

runSmoke(baseUrl).catch((error) => {
	console.error(error);
	process.exit(1);
});
