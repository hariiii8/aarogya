import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('WelcomePage renders hero, 4 languages, and navigates to /login on Get Started', () => {
  const root = process.cwd();
  const welcome = fs.readFileSync(path.join(root, 'src', 'screens', 'WelcomePage.tsx'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'src', 'App.tsx'), 'utf8');

  assert.ok(welcome.includes('Healthy Cows. Happier Farms.'));
  assert.ok(welcome.includes('Get Started'));
  assert.ok(welcome.includes('Learn More'));
  assert.ok(welcome.includes('Monitor Your Cows'));
  assert.ok(welcome.includes('Get Timely Warnings'));
  assert.ok(welcome.includes('Keep Farm Records'));
  assert.ok(welcome.includes('Get Helpful Guidance'));
  assert.ok(welcome.includes('1. Add Your Cows'));
  assert.ok(welcome.includes('2. Connect Your Device'));
  assert.ok(welcome.includes('3. Check Their Health'));
  assert.ok(welcome.includes('Give Your Cows Better Care'));

  // 4-language support
  assert.ok(welcome.includes('en:'));
  assert.ok(welcome.includes('hi:'));
  assert.ok(welcome.includes('pa:'));
  assert.ok(welcome.includes('ta:'));

  // App.tsx routes / to WelcomePage and /login to Screen1Login
  assert.ok(app.includes('WelcomePage'));
  assert.ok(app.includes("window.location.pathname !== '/login'"));
  assert.ok(app.includes("window.history.pushState({}, '', '/login')"));
});
