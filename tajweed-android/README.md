# تجويد العائلة · Android

Trusted Web Activity wrapper around https://tiloucloud.github.io/tajweed/ for Google Play.

- Built by `.github/workflows/tajweed-android.yml` on every change in this folder, signed with the same upload key (secrets `ANDROID_KEYSTORE_B64` / `ANDROID_KEYSTORE_PASSWORD`).
- Output: https://tiloucloud.github.io/tajweed/app/tajweed.aab (Play Console) and `.apk` (direct install).
- Package: `com.tiloucloud.tajweed`. Add the Play App Signing fingerprint of this app to `/.well-known/assetlinks.json` after the first upload.
