# Waraqa Scan — turning on real ads (AdMob)

Everything is ready in the code but **switched off**. Turn it on only when the app is about to go to production
(not during the closed test: family testers clicking real ads can get the AdMob account suspended).

## 1. Android project (`waraqa-android/app/src/main/res/values/ads.xml`)

```xml
<bool name="ads_enabled">true</bool>
<string name="admob_app_id" translatable="false">ca-app-pub-5414755897400086~4849966917</string>
<string name="admob_app_open_unit" translatable="false">ca-app-pub-5414755897400086/9790256228</string>
```

Commit → the GitHub workflow builds a new signed AAB in `waraqa-scan/app/` → upload it to Play.

What the app then does:
- 1st launch: never an ad.
- Later launches (max once every 4 hours, only online): users in the EEA / UK / Switzerland first see
  Google's GDPR consent form (UMP SDK, once), then one App Open ad if consent allows it.
- `waraqa://privacy` opens Google's privacy options form so users can change their choice (GDPR requirement).

## 2. Web app (`waraqa-scan/js/config.js`)

```js
androidConsentLink: true,
androidPackage: 'com.tiloucloud.waraqa'
```

Settings → "الخصوصية والإعلانات / Privacy & ads" link appears, only inside the Android app.
Bump `VERSION` in `waraqa-scan/sw.js`.

## 3. AdMob console

- Privacy & messaging → European regulations (GDPR) message: published for the "Waraqa Scan" app
  (privacy policy: https://tiloucloud.github.io/waraqa-scan/privacy.html).
- After the app is live on Play: Apps → Waraqa Scan → App settings → link the Google Play listing,
  so AdMob can review the app ("Examen requis" → "Prêt").
- `app-ads.txt` at https://tiloucloud.github.io/app-ads.txt already has the publisher line.

## 4. Play Console

- App content → Ads: "Yes, contains ads" (already declared).
- Data safety and Advertising ID: already declared for AdMob.
