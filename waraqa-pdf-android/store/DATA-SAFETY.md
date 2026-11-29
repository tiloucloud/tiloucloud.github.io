# Waraqa PDF — Play Console answers (App content)

## Data safety
Does the app collect or share user data? **Yes** (only because of the optional suggestion form, and AdMob once ads are on).
Is all data encrypted in transit? **Yes** (HTTPS). Can users request deletion? **Yes** (e-mail galaxystudiosupport@gmail.com).

PDFs, images, signatures and passwords: processed **only on the device**, never sent → not "collected" (Google's definition excludes on-device processing).

| Data type | Collected | Shared | Optional | Purpose |
|---|---|---|---|---|
| Messages → Other in-app messages (suggestion text) | Yes | No | Yes (user sends it) | App functionality, Developer communications |
| Personal info → Email address (optional contact field) | Yes | No | Yes | Developer communications |
| Personal info → Phone number (optional contact field) | Yes | No | Yes | Developer communications |

**Only when ads are switched on (production)** add, all "Shared" with Google and not optional, purpose "Advertising or marketing", "Analytics", "Fraud prevention":
- Location → Approximate location (from IP)
- App activity → App interactions
- App info and performance → Crash logs, Diagnostics
- Device or other IDs → Device or other IDs (advertising ID)
and declare the **AD_ID permission** under "Advertising ID". While `ads_enabled=false` the AdMob SDK is still in the bundle: answering "Yes, contains ads" + the AdMob rows already now avoids a rejection later (same choice as Waraqa Scan).

## Other App content forms
- Ads: **Yes, my app contains ads** (AdMob, switched off in the closed test).
- App access: **All functionality is available without special access** (no login).
- Content rating (IARC): Utility/Productivity, no violence/sex/gambling, no user-to-user interaction → Everyone / PEGI 3.
- Target audience: **18+** (not designed for children) — same as Waraqa Scan.
- News app: No. Government app: No. Financial features: None. Health: No.
- Data deletion URL: not required (no account). 
