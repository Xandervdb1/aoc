import http from 'node:http';
import { readFile } from 'node:fs/promises';

// Serve only these files. The project root and .env are never served.
const routes = new Map([
    ['/', ['./index.html', 'text/html; charset=utf-8']],
    ['/index.html', ['./index.html', 'text/html; charset=utf-8']],
    ['/style.css', ['./style.css', 'text/css; charset=utf-8']],
    ['/sketch.js', ['./sketch.js', 'text/javascript; charset=utf-8']],
    ['/p5.min.js', ['./p5.min.js', 'text/javascript; charset=utf-8']],
    ['/data.json', ['../data.json', 'application/json; charset=utf-8']]
]);

const server = http.createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const route = routes.get(pathname);
    if (!route || request.method !== 'GET') {
        response.writeHead(404);
        response.end('Not found');
        return;
    }

    try {
        const data = await readFile(new URL(route[0], import.meta.url));
        response.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-store' });
        response.end(data);
    } catch {
        response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        response.end(pathname === '/data.json' ? 'Run the day 1 solver to create data.json.' : 'File not found');
    }
});

const port = Number(process.env.PORT ?? 4173);
server.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
        ? `Port ${port} is already in use. Stop that server or set PORT to a different number.`
        : error.message);
    process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
    console.log(`Day 1 visualization: http://127.0.0.1:${server.address().port}`);
    console.log('Press Ctrl+C to stop.');
});
