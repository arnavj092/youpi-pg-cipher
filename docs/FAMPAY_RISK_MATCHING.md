# CIPHER FamApp amount/time risk matching

This is an optional, experimental matching path for the CIPHER merchant. It
supports the FamApp notification shape reported by the merchant: a paired
Android observer receives a notification from `com.fampay.in` containing
`#fampaid`, an amount, and possibly no UTR.

## Exact checks

A notification is considered for risk matching only when all of these are true:

1. The event came from an active paired Android observer with a valid device
   HMAC and replay-window timestamp.
2. The Android OS package name is exactly `com.fampay.in` and the notification
   includes `#fampaid`.
3. The server resolves the receiving account from the paired device's merchant;
   a client-supplied account ID cannot override it.
4. The server independently parses a positive currency amount in paise from the
   raw notification text and requires it to equal the amount sent by the paired
   device. The exact server-parsed amount must equal the pending YOUPI session.
5. The customer has moved the payment session to `PROCESSING` by pressing the
   checkout's payment-confirmation control.
6. Exactly one `ACTIVE` or `PROCESSING` order on that receiving account has
   the exact amount, and it is the session being attributed.
7. The FamApp notification's Android post time is within an absolute 120 seconds
   before or after `processing_started_at`. This accommodates a push arriving
   shortly before the customer taps the checkout confirmation control.
8. The Android notification ID is included in the signed payload and used as
   the observation's deduplication fingerprint.

Payer name, sender name, sender VPA and UTR are not required for this FamApp
policy and are not compared. A UTR may be retained if the notification happens
to contain one.

## Outcome

- A unique exact-amount match inside the 120-second window may emit
  `OBSERVED_SUCCESS` with a `metadata.fampayRiskMatch` evidence object.
- Multiple matching sessions, wrong state, server/device amount disagreement,
  a different session amount, missing verified receiving-account context, or
  an event outside the window are held for `MANUAL_REVIEW`.
- Duplicate notification deliveries are ignored. A later FamApp notification
  for a session already in `OBSERVED_SUCCESS` is recorded as a duplicate and
  cannot downgrade or reopen that session.
- `OBSERVED_SUCCESS` from ordinary observers does not grant entitlement.

This is **risk-based push-notification attribution, not bank-statement
reconciliation and not authoritative proof of settled funds**. A genuine
FamApp notification can still be delayed, misleading, or incorrectly attributed.
CIPHER therefore stores this as `risk_accepted`, separately from the normal
statement-reconciled `captured` status.

## Feature switches

Both switches must be enabled deliberately:

- YOUPI API: `YOUPI_FAMPAY_AMOUNT_TIME_MATCH_ENABLED=true`
- CIPHER backend: `CIPHER_YOUPI_FAMPAY_RISK_AUTO_ACTIVATE=true`

Both default to `false`. The processing timer defaults to five minutes so delayed
observer events can still be held for review; the FamApp auto-match rule itself
remains strictly limited to an absolute 120-second window around payment confirmation.

## Mandatory validation before enabling

Test on the actual FamApp version, Android version, paired device and receiving
account. Confirm the real notification text includes both `#fampaid` and a
currency-prefixed amount. Also test delayed notifications, a repeated
notification callback, multiple equal-amount orders, a payment made from a
different UPI app/person, wrong amounts, an inactive or unpaired observer,
a forged package name, invalid/replayed HMAC, and timestamps just inside and
outside the two-minute boundary.

Do not treat the feature switch as legal or banking approval. The YOUPI
repository remains experimental and needs an appropriate legal account holder,
commercial-use permission and operational approval before real collections.
