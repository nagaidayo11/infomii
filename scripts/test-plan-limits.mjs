import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAN_PAGE_LIMITS, normalizeMaxPublishedPages, resolveEffectivePageLimit } from '../src/lib/plan-limits.ts';
import { PLAN_MONTHLY_YEN, PLAN_ANNUAL_YEN } from '../src/lib/plan-pricing.ts';

test('new plan ceilings and legacy stored limits', () => {
  assert.deepEqual(PLAN_PAGE_LIMITS, { free: 1, pro: 5, business: 999 });
  assert.equal(normalizeMaxPublishedPages('free', 3), 1);
  assert.equal(normalizeMaxPublishedPages('pro', 20), 5);
  for (const [plan, existingCount, expected] of [
    ['free', 0, true], ['free', 1, false], ['free', 3, false],
    ['pro', 4, true], ['pro', 5, false], ['pro', 20, false],
    ['business', 998, true], ['business', 999, false],
  ]) {
    const limit = resolveEffectivePageLimit({plan, storedMax: 20, existingCount});
    assert.equal(existingCount < limit, expected, plan + ':' + existingCount);
  }
});

test('monthly and annual prices retain the two-month discount', () => {
  assert.deepEqual(PLAN_MONTHLY_YEN, {pro:580,business:1980});
  assert.deepEqual(PLAN_ANNUAL_YEN, {pro:5800,business:19800});
});
