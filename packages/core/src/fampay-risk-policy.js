export const FAMPAY_RISK_POLICY = Object.freeze({
  id: 'FAMPAY_AMOUNT_TIME_120S',
  notificationPackage: 'com.fampay.in',
  maxConfirmationDifferenceMs: 120000
});

export function isFamPayRiskObservation({
  enabled,
  source,
  notificationPackage,
  rawText,
  amountPaise,
  notificationId
}) {
  let paise;
  try { paise = BigInt(amountPaise); } catch { return false; }
  return enabled === true
    && String(source || '').toUpperCase() === 'ANDROID_OBSERVER'
    && String(notificationPackage || '').toLowerCase() === FAMPAY_RISK_POLICY.notificationPackage
    && /#fampaid/i.test(String(rawText || ''))
    && Boolean(String(notificationId || '').trim())
    && paise > 0n;
}

export function isWithinFamPayConfirmationWindow(notificationAt, confirmationAt, windowMs = FAMPAY_RISK_POLICY.maxConfirmationDifferenceMs) {
  const notificationTime = notificationAt instanceof Date ? notificationAt.getTime() : new Date(notificationAt).getTime();
  const confirmationTime = confirmationAt instanceof Date ? confirmationAt.getTime() : new Date(confirmationAt).getTime();
  if (!Number.isFinite(notificationTime) || !Number.isFinite(confirmationTime)) return false;
  // The notification must arrive after the customer confirms payment, not before it.
  const elapsedMs = notificationTime - confirmationTime;
  return elapsedMs >= 0 && elapsedMs <= windowMs;
}
