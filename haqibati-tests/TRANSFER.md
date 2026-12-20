# Firebase download review · 2026-12-20

Development only. This work incorporates the Khatma v84 changes at adcc6da and the offline tests at da079e9. Keep the latest branch history when continuing in Claude. Do not copy an old project export over these files.

Run from the repository root with Node 22+ and Python 3.

    node --test haqibati-tests/offline.test.cjs haqibati-tests/bandwidth.test.cjs

The tests use synthetic fixtures and a disposable web build. Outside that test, the normal web build still targets production by default. Do not run connected clients or scheduled jobs against real families for testing.

- Khatma sync reads ten named fields in parallel. Progress preflight reads members only and leaves changes pending if it fails. The push worker selects fields per slot, retaining initial council marker handling.
- Haqibati omits an unused name query, resets the school list on refresh, and reads announcements and the display name instead of downloading the school. Hidden teacher and director pages suspend periodic display refresh. Teacher outbox retries remain active.
- Adhkar skips the linked member lookup when no notification subscription exists. Tasks and Tajweed already use scoped reads in the reviewed code. The nightly backup deliberately retains its full data scope.

## Before production

Use an isolated database with the actual rules and fake families. Verify cold join, offline progress, concurrent reset and member edits, switching families, school detachment, teacher outbox and notification delivery. Independent reads do not provide an atomic snapshot. Check child read permissions and compare total wire bytes, latency and error counts for both small and attachment-heavy families. Ten requests can cost more than one for small records. The fixture excludes a 1 MiB attachment from Khatma responses, not a measurement of billed usage. No production data, billing or rules were changed. No deployment approved.
