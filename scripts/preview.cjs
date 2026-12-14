// Serve the emulator build and the same order handler used by Vercel.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
process.env.FIREBASE_PROJECT_ID = 'demo-giftlane';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const orders = require('../api/orders');
const root = path.resolve('build-local');
const types = { '.css': 'text/css', '.js': 'application/javascript', '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml', '.html': 'text/html', '.json': 'application/json' };

const server = http.createServer(async (req, res) => {
    res.setHeader('Content-Security-Policy', "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080");
    if (req.url === '/api/orders') {
        try {
            let body = '';
            for await (const chunk of req) {
                body += chunk;
                if (body.length > 32768) throw new Error();
            }
            req.body = JSON.parse(body);
            res.status = code => { res.statusCode = code; return res; };
            res.json = data => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
            await orders(req, res);
        } catch {
            res.writeHead(400).end();
        }
        return;
    }
    let file = path.resolve(root, '.' + req.url.split('?')[0]);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        file = path.join(root, 'index.html');
    }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).on('error', () => res.writeHead(404).end()).pipe(res);
});

if (require.main === module) server.listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'));
module.exports = server;
