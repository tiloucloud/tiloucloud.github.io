/*
 * Waraqa PDF — brand & behaviour configuration.
 * Everything a buyer usually wants to rebrand lives in this one file.
 * (Also update manifest.webmanifest, privacy.html and the icons in /icons for a full rebrand.)
 */
window.APP_CONFIG = {
  appName: { ar: 'ورقة PDF', fr: 'Waraqa PDF', en: 'Waraqa PDF' },
  tagline: {
    ar: 'أدوات PDF على جهازك',
    fr: 'Outils PDF sur votre appareil',
    en: 'PDF tools on your device'
  },

  // Brand colours (CSS colours). Applied at start-up.
  colors: {
    primary: '#0F766E',      // buttons, highlights
    primaryDark: '#115E59',
    accent: '#F59E0B'        // handles, badges
  },

  // First-launch language: 'auto' picks from the device language, falling back to 'ar'.
  defaultLanguage: 'auto',
  languages: ['ar', 'fr', 'en'],

  // Default compression level: 'light' | 'medium' | 'strong'
  defaultCompression: 'medium',

  // Page size used when images are turned into PDF pages: 'a4' | 'letter' | 'fit'
  defaultImagePageSize: 'a4',

  // Biggest side (px) kept for photos added to a PDF. Higher = sharper, bigger files.
  maxImageSide: 2600,

  // Saved files (on the device) kept in "My files". Older ones are removed first.
  maxSavedFiles: 60,

  // Android app (Trusted Web Activity) with AdMob: show a "Privacy & ads" link in Settings that opens
  // Google's consent options inside the app. Turn on together with ads_enabled in the Android project.
  ads: {
    androidConsentLink: false,
    androidPackage: 'com.tiloucloud.waraqapdf',
    androidScheme: 'waraqapdf'
  },

  /* "Suggest a feature" form inside the app. Messages are POSTed as JSON to this endpoint and arrive by
     e-mail. Works with FormSubmit (https://formsubmit.co/ajax/you@example.com: the first message sends you
     an activation e-mail to confirm) or any service that accepts a JSON POST. Empty = the form opens
     the user's e-mail app addressed to supportEmail instead. */
  feedback: {
    endpoint: 'https://formsubmit.co/ajax/galaxystudiosupport@gmail.com'
  },

  /* Your other apps, shown in the top bar ("More apps") and in Settings. Leave the list empty to hide them.
     { name: { ar, fr, en }, desc: { ar, fr, en }, icon: 'https://…/icon.png', url: 'https://play.google.com/store/apps/details?id=…' } */
  moreApps: {
    developer: 'Galaxy Studio',
    apps: [
      {
        name: { ar: 'ورقة Scan', fr: 'Waraqa Scan', en: 'Waraqa Scan' },
        desc: {
          ar: 'صوّر أوراقك وحوّلها إلى PDF واضح',
          fr: 'Scannez vos documents en PDF net',
          en: 'Scan paper documents to clean PDFs'
        },
        icon: 'https://tiloucloud.github.io/waraqa-scan/icons/icon-192.png',
        url: 'https://play.google.com/store/apps/details?id=com.tiloucloud.waraqa'
      }
    ]
  },

  // Shown in Settings > About. Replace with your own pages before publishing.
  developer: 'Galaxy Studio',
  privacyPolicyUrl: 'https://tiloucloud.github.io/waraqa-pdf/privacy.html',
  supportEmail: 'galaxystudiosupport@gmail.com'
};
