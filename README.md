# Quiet Counter — Android

Private repository for the native Android two-person scorecard.

## Latest release

[Download Quiet Counter v1.1.16 (APK)](https://github.com/thetrashkid/quiet-counter/releases/download/v1.1.16/app-release.apk) · [Release notes](https://github.com/thetrashkid/quiet-counter/releases/tag/v1.1.16)

The APK is signed with the persistent Quiet Counter release key stored in encrypted GitHub Actions secrets. Future releases use the same signing identity and install as updates.

The older v1.1.12 APK used a temporary CI debug key that was not retained. Android does not permit an APK signed with a different key to update an installed app. Moving from v1.1.12 therefore requires one final uninstall/reinstall and may require creating a fresh counter and restoring the current scores. Once v1.1.16 is installed, later releases can update in place.

## What's included

- Two-person shared scorecard with offline queueing and manual score edits.
- Dedicated History page with timestamped score-change tiles.
- On-device 9:00 pm Daily reminder, independently scheduled in each phone's local time zone. It does not require Firebase Cloud Functions or a paid Firebase plan.
- Launcher icon using the supplied heart-shaped crop.

## Firebase setup

The app uses Firebase Anonymous Authentication and Cloud Firestore in project quiet-counter. Enable Anonymous sign-in and publish the rules in firestore.rules. Do not replace them with open test rules.

## Source and builds

The Android Studio source is stored in Quiet-Counter-Android-Source.tar.xz. GitHub Actions tests the digest logic, builds debug and release APKs, uploads the artifacts, and publishes the release APK.

Release signing uses these encrypted GitHub Actions repository secrets:

- ANDROID_SIGNING_KEYSTORE_BASE64
- ANDROID_SIGNING_PASSWORD

The keystore must remain in GitHub Actions secrets and must never be committed to the repository.

Package name: com.quietcounter.app
Firebase project: quiet-counter
