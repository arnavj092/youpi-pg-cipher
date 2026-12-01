import test from 'node:test';
import assert from 'node:assert/strict';
import { isFamPayRiskObservation, isWithinFamPayConfirmationWindow } from '../fampay-risk-policy.js';

test('FamApp risk matching only accepts the enabled allowlisted package and #fampaid marker', () => {
  const base = {
    enabled: true,
    source: 'ANDROID_OBSERVER',
    notificationPackage: 'com.fampay.in',
    rawText: '#fampaid ₹49.37',
    amountPaise: 4937,
    notificationId: 'com.fampay.in:key:1700000000000'
  };
  assert.equal(isFamPayRiskObservation(base), true);
  assert.equal(isFamPayRiskObservation({ ...base, enabled: false }), false);
  assert.equal(isFamPayRiskObservation({ ...base, notificationPackage: 'com.fake.app' }), false);
  assert.equal(isFamPayRiskObservation({ ...base, rawText: '₹49.37 paid' }), false);
  assert.equal(isFamPayRiskObservation({ ...base, amountPaise: 0 }), false);
  assert.equal(isFamPayRiskObservation({ ...base, notificationId: '' }), false);
  assert.equal(isFamPayRiskObservation({ ...base, source: 'SMS' }), false);
});

test('FamApp observation must be within two minutes of payment confirmation', () => {
  const confirmation = new Date('2026-12-01T12:00:00.000Z');
  assert.equal(isWithinFamPayConfirmationWindow('2026-12-01T12:02:00.000Z', confirmation), true);
  assert.equal(isWithinFamPayConfirmationWindow('2026-12-01T11:58:00.000Z', confirmation), false);
  assert.equal(isWithinFamPayConfirmationWindow('2026-12-01T11:59:59.999Z', confirmation), false);
  assert.equal(isWithinFamPayConfirmationWindow('2026-12-01T12:00:00.000Z', confirmation), true);
  assert.equal(isWithinFamPayConfirmationWindow('2026-12-01T12:02:00.001Z', confirmation), false);
  assert.equal(isWithinFamPayConfirmationWindow('invalid', confirmation), false);
});
