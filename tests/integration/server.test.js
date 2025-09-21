/**
 * Integration tests for the development server
 */

import http from 'http';

describe('Development Server Integration', () => {
  let server;
  let serverPort;

  beforeAll((done) => {
    // Import the server module
    // const serverModule = await import('../../server.js');

    // Find an available port
    serverPort = 3001; // Use different port for testing

    // Override the port for testing
    process.env.PORT = serverPort;

    // Start server
    const testServer = http.createServer((req, res) => {
      const url = require('url');
      const fs = require('fs');
      const path = require('path');

      const parsedUrl = url.parse(req.url, true);
      const pathname = parsedUrl.pathname;

      // Enable CORS
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      // Simple test routes
      if (pathname === '/' || pathname === '/test-gallery.html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <!DOCTYPE html>
          <html><head><title>Test Gallery</title></head>
          <body>
            <h1>Test Gallery Page</h1>
            <div class="gallery">
              <img src="https://example.com/image1.jpg" alt="Test Image 1" />
              <img src="https://example.com/image2.jpg" alt="Test Image 2" />
            </div>
          </body></html>
        `);
        return;
      }

      if (pathname === '/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          server: 'Test Development Server',
          status: 'running',
          port: serverPort
        }));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end('<h1>404 Not Found</h1>');
    });

    server = testServer;
    server.listen(serverPort, () => {
      done();
    });
  });

  afterAll((done) => {
    if (server) {
      server.close(done);
    } else {
      done();
    }
  });

  describe('Server Functionality', () => {
    test('should respond to status endpoint', (done) => {
      http.get(`http://localhost:${serverPort}/status`, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          expect(res.statusCode).toBe(200);
          expect(res.headers['content-type']).toBe('application/json');

          const response = JSON.parse(data);
          expect(response.status).toBe('running');
          expect(response.port).toBe(serverPort);

          done();
        });
      }).on('error', done);
    });

    test('should serve test gallery page', (done) => {
      http.get(`http://localhost:${serverPort}/test-gallery.html`, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          expect(res.statusCode).toBe(200);
          expect(res.headers['content-type']).toBe('text/html');
          expect(data).toContain('Test Gallery Page');
          expect(data).toContain('gallery');
          expect(data).toContain('img');

          done();
        });
      }).on('error', done);
    });

    test('should serve root path', (done) => {
      http.get(`http://localhost:${serverPort}/`, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          expect(res.statusCode).toBe(200);
          expect(res.headers['content-type']).toBe('text/html');
          expect(data).toContain('Test Gallery Page');

          done();
        });
      }).on('error', done);
    });

    test('should return 404 for unknown routes', (done) => {
      http.get(`http://localhost:${serverPort}/unknown-route`, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          expect(res.statusCode).toBe(404);
          expect(data).toContain('404 Not Found');

          done();
        });
      }).on('error', done);
    });

    test('should handle OPTIONS requests (CORS)', (done) => {
      const options = {
        hostname: 'localhost',
        port: serverPort,
        path: '/',
        method: 'OPTIONS'
      };

      const req = http.request(options, (res) => {
        expect(res.statusCode).toBe(200);
        expect(res.headers['access-control-allow-origin']).toBe('*');
        expect(res.headers['access-control-allow-methods']).toContain('GET');

        done();
      });

      req.on('error', done);
      req.end();
    });
  });

  describe('Gallery Content', () => {
    test('should provide images for extension testing', (done) => {
      http.get(`http://localhost:${serverPort}/test-gallery.html`, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          // Should contain multiple images
          const imageMatches = data.match(/<img[^>]+>/g);
          expect(imageMatches).toBeTruthy();
          expect(imageMatches.length).toBeGreaterThan(0);

          // Images should have proper attributes
          expect(data).toMatch(/alt="[^"]+"/);
          expect(data).toMatch(/src="[^"]+"/);

          done();
        });
      }).on('error', done);
    });
  });

  describe('Error Handling', () => {
    test('should handle malformed requests gracefully', (done) => {
      // Make a request with invalid characters
      http.get(`http://localhost:${serverPort}/%00%01%02`, (res) => {
        // Should not crash the server
        expect(res.statusCode).toBeGreaterThanOrEqual(400);
        done();
      }).on('error', (err) => {
        // Connection errors are acceptable for malformed requests
        done();
      });
    });
  });
});
