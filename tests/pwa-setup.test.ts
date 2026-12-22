import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('PWA manifest, service worker, and install banner are configured safely', () => {
  const root = process.cwd();
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public', 'manifest.webmanifest'), 'utf8'));

  assert.equal(manifest.name, 'AAROGYA');
  assert.equal(manifest.short_name, 'AAROGYA');
  assert.equal(manifest.theme_color, '#005F46');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

  const sw = fs.readFileSync(path.join(root, 'public', 'sw.js'), 'utf8');
  assert.ok(sw.includes("url.pathname.startsWith('/api/')"), 'Service worker must exclude /api/ from caching');
  assert.ok(sw.includes('SKIP_WAITING'), 'Service worker must support update activation');

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('href="/manifest.webmanifest"'));
  assert.ok(html.includes('content="#005F46"'));

  const banner = fs.readFileSync(path.join(root, 'src', 'components', 'PwaInstallBanner.tsx'), 'utf8');
  assert.ok(banner.includes('beforeinstallprompt'));
  assert.ok(banner.includes('Add to Home Screen'));
  assert.ok(banner.includes("Your herd&apos;s health, always within reach."));
  assert.ok(banner.includes('Install App'));
  assert.ok(banner.includes('Maybe Later'));
  assert.ok(banner.includes('localStorage.setItem'));
});
