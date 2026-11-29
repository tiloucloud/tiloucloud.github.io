# Waraqa PDF — turning on real ads (AdMob)

Everything is ready in the code but **switched off**. Turn it on only when the app is about to go to production
(not during the closed test: family testers clicking real ads can get the AdMob account suspended).
The GDPR message in AdMob → Privacy & messaging must also include the Waraqa PDF app.

## 1. Android project (`waraqa-pdf-android/app/src/main/res/values/ads.xml`)

```xml
<bool name="ads_enabled">true</bool>
<string name="admob_app_id" translatable="false">ca-app-pub-5414755897400086~(Waraqa PDF app ID)</string>
<string name="admob_app_open_unit" translatable="false">ca-app-pub-5414755897400086/(Waraqa PDF App Open unit)</string>
```

First create the app in AdMob (Apps → Add app → Android → com.tiloucloud.waraqapdf) and an **App open** ad unit.

Commit → the GitHub workflow builds a new signed AAB in `waraqa-pdf/app/` → upload it to Play.

What the app then does:
- 1st launch: never an ad.
- Later launches (max once every 4 hours, only online): users in the EEA / UK / Switzerland first see
  Google's GDPR consent form (UMP SDK, once), then one App Open ad if consent allows it.
- `waraqapdf://privacy` opens Google's privacy options form so users can change their choice (GDPR requirement).

## 2. Web app (`waraqa-pdf/js/config.js`)

```js
androidConsentLink: true,
androidPackage: 'com.tiloucloud.waraqapdf'
```

Settings → "الخصوصية والإعلانات / Privacy & ads" link appears, only inside the Android app.
Bump `VERSION` in `waraqa-pdf/sw.js`.

## 3. AdMob console

- Privacy & messaging → European regulations (GDPR) message: published for the "Waraqa PDF" app
  (privacy policy: https://tiloucloud.github.io/waraqa-pdf/privacy.html).
- After the app is live on Play: Apps → Waraqa PDF → App settings → link the Google Play listing,
  so AdMob can review the app ("Examen requis" → "Prêt").
- `app-ads.txt` at https://tiloucloud.github.io/app-ads.txt already has the publisher line.

## 4. Play Console

- App content → Ads: "Yes, contains ads".
- Data safety: add the AdMob data (see store/DATA-SAFETY.md) and declare the Advertising ID permission.
