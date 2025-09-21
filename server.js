#!/usr/bin/env node

/**
 * StepTwo Gallery Scraper Development Server
 * Simple HTTP server for testing the extension during development
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import url from 'url';

const PORT = process.env.PORT || 3000;

// MIME types for common files
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Get MIME type from file extension
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return mimeTypes[ext] || 'application/octet-stream';
}

// Simple static file server
function serveStaticFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end('<h1>404 Not Found</h1>');
      return;
    }

    const mimeType = getMimeType(filePath);
    res.writeHead(200, { 'Content-Type': mimeType });
    res.end(data);
  });
}

// Create test gallery pages for testing the extension
function createTestGalleryPage() {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Gallery - StepTwo Extension Test</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; }
        .gallery-item { border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
        .gallery-item img { width: 100%; height: 150px; object-fit: cover; }
        .gallery-item .info { padding: 10px; }
        .navigation { margin: 20px 0; text-align: center; }
        .nav-button { background: #007cba; color: white; border: none; padding: 10px 20px; margin: 0 5px; border-radius: 4px; cursor: pointer; }
    </style>
</head>
<body>
    <h1>🖼️ Test Gallery Page for StepTwo Extension</h1>
    <p>This page contains sample images to test the StepTwo Gallery Scraper extension.</p>
    
    <div class="navigation">
        <button class="nav-button" onclick="loadMoreImages()">Load More Images</button>
        <button class="nav-button" onclick="location.reload()">Reset Gallery</button>
    </div>

    <div class="gallery" id="gallery">
        <!-- Initial test images -->
        ${generateTestImages(12)}
    </div>

    <div class="navigation">
        <button class="nav-button" onclick="showNextPage()">Next Page</button>
    </div>

    <script>
        let imageCount = 12;
        
        function generateImageUrl(id, width = 300, height = 200) {
            return \`https://picsum.photos/\${width}/\${height}?random=\${id}\`;
        }
        
        function loadMoreImages() {
            const gallery = document.getElementById('gallery');
            const newImages = generateTestImagesHTML(8, imageCount);
            gallery.innerHTML += newImages;
            imageCount += 8;
        }
        
        function generateTestImagesHTML(count, startId = 1) {
            let html = '';
            for (let i = 0; i < count; i++) {
                const id = startId + i;
                html += \`
                    <div class="gallery-item">
                        <img src="\${generateImageUrl(id)}" alt="Test Image \${id}" loading="lazy" />
                        <div class="info">
                            <h3>Test Image \${id}</h3>
                            <p>Sample description for image \${id}</p>
                            <a href="\${generateImageUrl(id, 800, 600)}" target="_blank">View Full Size</a>
                        </div>
                    </div>
                \`;
            }
            return html;
        }
        
        function showNextPage() {
            window.location.href = '/test-gallery-2.html';
        }
        
        // Simulate dynamic content loading
        setTimeout(() => {
            const dynamicContainer = document.createElement('div');
            dynamicContainer.innerHTML = '<h2>🔄 Dynamically Loaded Content</h2>' + generateTestImagesHTML(4, 100);
            document.body.appendChild(dynamicContainer);
        }, 2000);
    </script>
</body>
</html>
  `;
}

function generateTestImages(count) {
  let html = '';
  for (let i = 1; i <= count; i++) {
    html += `
      <div class="gallery-item">
        <img src="https://picsum.photos/300/200?random=${i}" alt="Test Image ${i}" loading="lazy" />
        <div class="info">
          <h3>Test Image ${i}</h3>
          <p>Sample description for image ${i}</p>
          <a href="https://picsum.photos/800/600?random=${i}" target="_blank">View Full Size</a>
        </div>
      </div>
    `;
  }
  return html;
}

// Create HTTP server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Enable CORS for extension development
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle OPTIONS preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Route handlers
  if (pathname === '/' || pathname === '/test-gallery.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(createTestGalleryPage());
    return;
  }

  if (pathname === '/test-gallery-2.html') {
    const page2 = createTestGalleryPage()
      .replace('Test Gallery - StepTwo Extension Test', 'Test Gallery Page 2')
      .replace('🖼️ Test Gallery Page', '🖼️ Test Gallery Page 2')
      .replace('startId = 1', 'startId = 50');
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(page2);
    return;
  }

  if (pathname === '/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      server: 'StepTwo Development Server',
      status: 'running',
      port: PORT,
      routes: [
        '/ - Test gallery page',
        '/test-gallery.html - Test gallery page',
        '/test-gallery-2.html - Test gallery page 2',
        '/status - Server status'
      ]
    }));
    return;
  }

  // Try to serve static files from extension directory
  const filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname.substring(1));

  // Security check - prevent directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/html' });
    res.end('<h1>403 Forbidden</h1>');
    return;
  }

  // Check if file exists
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end(`
        <h1>404 Not Found</h1>
        <p>The requested resource was not found.</p>
        <p><a href="/">Go to test gallery</a></p>
        <p><a href="/status">Server status</a></p>
      `);
      return;
    }

    serveStaticFile(res, filePath);
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 StepTwo Development Server running on http://localhost:${PORT}`);
  console.log(`📝 Test gallery available at http://localhost:${PORT}/test-gallery.html`);
  console.log(`📊 Server status at http://localhost:${PORT}/status`);
  console.log('🛑 Press Ctrl+C to stop');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\nReceived SIGINT, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
