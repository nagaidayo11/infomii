import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canUseDevBusinessOverride } from '../src/lib/dev-business-override.ts';
const keys = ['DEV_BUSINESS_OVERRIDE','NEXT_PUBLIC_DEV_BUSINESS_OVERRIDE','DEV_BUSINESS_OVERRIDE_EMAILS','NEXT_PUBLIC_DEV_BUSINESS_OVERRIDE_EMAILS','VERCEL_ENV','ALLOW_DEV_BUSINESS_OVERRIDE_IN_PROD'];
test('only verified allowlist or trusted admin-controlled role can use the override', () => {
  const snapshot = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  try {
    for (const key of keys) delete process.env[key];
    process.env.DEV_BUSINESS_OVERRIDE = 'true';
    process.env.VERCEL_ENV = 'production';
    process.env.ALLOW_DEV_BUSINESS_OVERRIDE_IN_PROD = 'true';
    process.env.DEV_BUSINESS_OVERRIDE_EMAILS = 'owner@example.test';
    assert.equal(canUseDevBusinessOverride({ email:'owner@example.test',email_confirmed_at:'2026-01-01' }), true);
    assert.equal(canUseDevBusinessOverride({ email:'owner@example.test' }), false);
    assert.equal(canUseDevBusinessOverride({ email:'ordinary@example.test',user_metadata:{ role:'admin' } }), false);
    assert.equal(canUseDevBusinessOverride({ email:'ordinary@example.test',app_metadata:{ role:'developer' } }), true);
    process.env.VERCEL_ENV = 'preview';
    delete process.env.DEV_BUSINESS_OVERRIDE_EMAILS;
    assert.equal(canUseDevBusinessOverride({ email:'ordinary@example.test' }), false);
    assert.equal(canUseDevBusinessOverride({ user_metadata:{ role:'developer' } }), false);
    process.env.VERCEL_ENV = 'production';
    delete process.env.ALLOW_DEV_BUSINESS_OVERRIDE_IN_PROD;
    assert.equal(canUseDevBusinessOverride({ app_metadata:{ role:'developer' } }), false);
  } finally {
    for (const key of keys) snapshot[key] === undefined ? delete process.env[key] : process.env[key] = snapshot[key];
  }
});
