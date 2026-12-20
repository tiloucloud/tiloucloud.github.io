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

## Claude review, branch claude-bandwidth · 2026-12-20

Built on development (4d9c523), which is kept unchanged. Not deployed; main untouched; no Firebase data or rules changed.

- Khatma: fast fields (khatma, members, fs, rq, xp) every 30 s, every 60 s while the mushaf is open; history, prayers, honor board, companions and extra khatma every 5 minutes, on the first sync and on return after a minute away. Fast cycles keep the local copies of those slow fields, so local ticks are never undone.
- Khatma: separate reads are not one snapshot. If the khatma looks changed, or this phone is ahead of the server, the khatma is read again and the cycle retried if it moved. Before pushing pages, a progress that went backwards on the server, or a new khatma key (start|r), holds the push; a new khatma now increments r so a same-day restart is recognisable. This also fixes an older case in main where pages read offline were pushed into a khatma restarted meanwhile. A same-day restart made by a phone still on v84 is not recognisable (as in main).
- Haqibati notifier: one run reads each class and school once; a write through wr() forgets the cached paths it touches, so lessons relayed earlier in the run still notify in the same run. Offline comparison with development on a fixture: same notifications, same writes, identical final state, fewer reads.
- Haqibati stats: twice a day instead of every 30 minutes (owner dashboard only).
- Nightly backup: logs sizes per family field summed over all families (no codes) from the copy it already downloads.

Checks: `node --test haqibati-tests/*.test.cjs` (32 pass; three expectations updated for the field lists and the extra khatma re-read). `npm i --no-save jsdom@24`, then `node haqibati-tests/khatma-sync.e2e.cjs khatma/index.html <scenario>` loads the whole page against an in-memory database. With two 1 MiB attachments in the family, 10 syncs read about 21 MB on main, 42 KB on development and 21 KB here; restart-race keeps the new khatma at 0 (development and main push 60).
