# Android release signing and in-app updates

Malachite release APKs must always use the same Android signing key. Never commit the keystore, passwords, or their base64 representation to this repository.

## Create the permanent key once (Termux)

Run these commands on the owner's Android device in Termux. Keep the keystore and passwords in a safe backup.

```sh
pkg update
pkg install openjdk-17 coreutils
mkdir -p ~/malachite-signing
cd ~/malachite-signing
keytool -genkeypair -v \
  -keystore malachite-release.jks \
  -alias malachite \
  -keyalg RSA -keysize 4096 -validity 10000
base64 -w 0 malachite-release.jks > malachite-release.b64
```

Choose and retain a strong keystore password and key password. The alias in this example is `malachite`.

## Add GitHub Actions repository secrets

In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:

- `MALACHITE_ANDROID_KEYSTORE_BASE64`: the complete one-line contents of `malachite-release.b64`.
- `MALACHITE_ANDROID_STORE_PASSWORD`: the keystore password.
- `MALACHITE_ANDROID_KEY_ALIAS`: `malachite`.
- `MALACHITE_ANDROID_KEY_PASSWORD`: the key password.

Do not paste the keystore, base64 contents, or passwords into issues, pull requests, commits, or chat. Do not regenerate this key after the first public release.

## Publish an Android update

1. Increase `versionCode` and `versionName` in `app/build.gradle.kts`.
2. Set the matching `versionCode` and `versionName` in `android/latest.json`.
3. Merge the reviewed changes to the default branch.
4. Run **Actions → Malachite Android builds and updates → Run workflow** on the default branch.

The workflow builds a release-signed APK and publishes the asset as `Malachite.apk` on a versioned GitHub Release. The app checks `android/latest.json`, downloads the APK with a real byte-based percentage, and opens Android's installer. Android requires the user to confirm installation.

## QA rule

The debug APK artifact is for testing only. It has a different application ID and debug signing identity; it is not the APK to give end users for in-place upgrades. Only the release-signed APK is suitable for the permanent installation/update chain.
