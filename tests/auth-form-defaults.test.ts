import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('Screen1Login starts with empty auth fields and clear placeholders', () => {
  const filePath = path.resolve(process.cwd(), 'src', 'screens', 'Screen1Login.tsx');
  const src = fs.readFileSync(filePath, 'utf8');

  // No hardcoded personal defaults in initial state
  assert.ok(src.includes("useState('')"), 'Login inputs should initialize empty');
  assert.ok(src.includes("farmerName: ''"), 'Sign up farmerName must initialize empty');
  assert.ok(src.includes("phoneNumber: ''"), 'Sign up phoneNumber must initialize empty');
  assert.ok(!src.includes("useState('9443287610')"), 'Must not prefill hardcoded phone number');
  assert.ok(!src.includes("useState('dairy@2026')"), 'Must not prefill hardcoded password');
  assert.ok(!src.includes("phoneNumber: '9443287610'"), 'Must not prefill signup phone number');
  assert.ok(!src.includes('94432 87610'), 'Must not use sample phone number as placeholder');

  // Proper placeholders and labels
  assert.ok(src.includes('placeholder="Enter your full name"'));
  assert.ok(src.includes('placeholder="Enter your phone number"'));
  assert.ok(src.includes('placeholder="Enter your password"'));
  assert.ok(src.includes('placeholder="Confirm your password"'));
  assert.ok(src.includes('Phone Number'));
  assert.ok(src.includes('Set Password'));
  assert.ok(src.includes('Confirm Password'));
});
