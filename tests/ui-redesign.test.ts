import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('BottomNavigation implements coordinated U-notch, floating emerald circle, and stationary labels', () => {
  const nav = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'BottomNavigation.tsx'),
    'utf8'
  );
  assert.ok(nav.includes('surface-ivory'));
  assert.ok(nav.includes('bg-[#0E4937]'));
  assert.ok(nav.includes('calc(${activeIndex * 20}% + 10% - 32px)'));
  assert.ok(nav.includes('calc(${activeIndex * 20}% + 10% - 24px)'));
  assert.ok(nav.includes('-translate-y-[26px]'));
  assert.ok(nav.includes('motion-reduce:transition-none'));
  assert.ok(nav.includes('env(safe-area-inset-bottom)'));

  const header = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'AndroidSystemBar.tsx'),
    'utf8'
  );
  assert.ok(header.includes('fixed top-0 left-0 right-0'));

  const css = fs.readFileSync(path.resolve(process.cwd(), 'src', 'index.css'), 'utf8');
  assert.ok(css.includes('.liquid-glass-champagne'));
});

test('My Cows and CowDetailView use Liquid Glass and circular portrait', () => {
  const myCows = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'screens', 'Screen4MyCows.tsx'),
    'utf8'
  );
  const cowDetail = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'CowDetailView.tsx'),
    'utf8'
  );
  const organicBadge = fs.readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'OrganicCowBadge.tsx'),
    'utf8'
  );
  assert.ok(myCows.includes('liquid-glass-elevated'));
  assert.ok(myCows.includes('liquid-morph'));
  assert.ok(myCows.includes('OrganicCowBadge'));
  assert.ok(organicBadge.includes('getBoundingClientRect'));
  assert.ok(myCows.includes('aria-modal="true"'));
  assert.ok(myCows.includes("e.key === 'Escape'"));
  assert.ok(!myCows.includes('4 Telemetry Stat Badges Row'), 'Default My Cows row must not display sensor telemetry grid');
  assert.ok(cowDetail.includes('rounded-full'));
});
