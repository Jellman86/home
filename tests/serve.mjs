// Serves ./build the way GitHub Pages does: folders redirect to their last
// slash, /name finds name.html, and anything else gets 404.html.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const types = {
	'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
	'.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4',
	'.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.xml': 'application/xml', '.txt': 'text/plain',
	'.glb': 'model/gltf-binary'
};
const stat = (path) => statSync(path, { throwIfNoEntry: false });

export function serve(port = 0, root = 'build') {
	const server = createServer((request, response) => {
		const url = new URL(request.url, 'http://localhost');
		const path = join(root, normalize(decodeURIComponent(url.pathname)));
		const send = (file, status = 200) => {
			const { size } = statSync(file);
			const type = types[extname(file)] ?? 'application/octet-stream';
			const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
			const start = range ? +range[1] : 0;
			const end = range && range[2] ? Math.min(+range[2], size - 1) : size - 1;
			response.writeHead(range ? 206 : status, {
				'content-type': type,
				'content-length': end - start + 1,
				'accept-ranges': 'bytes',
				...(range && { 'content-range': `bytes ${start}-${end}/${size}` })
			});
			createReadStream(file, { start, end }).pipe(response);
		};
		if (url.pathname.endsWith('/') && stat(join(path, 'index.html'))) return send(join(path, 'index.html'));
		if (stat(path)?.isFile()) return send(path);
		if (!url.pathname.endsWith('/') && stat(`${path}.html`)) return send(`${path}.html`);
		if (!url.pathname.endsWith('/') && stat(join(path, 'index.html'))) {
			response.writeHead(301, { location: `${url.pathname}/${url.search}` });
			return response.end();
		}
		send(join(root, '404.html'), 404);
	});
	return new Promise((resolve) =>
		server.listen(port, '127.0.0.1', () =>
			resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })
		)
	);
}

if (import.meta.url === `file://${process.argv[1]}`)
	console.log(`Serving build on ${(await serve(Number(process.env.PORT) || 4173)).url}`);
