# Quiet Counter
WARNING this is intended for private use, auto updates within the all require public repo hence why it's public.
A shared counter for two people.

[Download the latest APK](https://github.com/thetrashkid/quiet-counter/releases/latest/download/app-release.apk) · [Latest release and notes](https://github.com/thetrashkid/quiet-counter/releases/latest)

Quiet Counter keeps a shared scorecard in sync between two people, including when either phone is offline. It includes score history, account profiles, personal colour themes and a daily reminder etc.

The app checks for updates when it opens. It downloads the new APK from GitHub, checks the file and asks Android to install it.


When updating an existing installation, link any anonymous account to an email and password before changing phones or clearing app data. Install updates over the existing app; do not uninstall it.

## Builds

GitHub Actions builds and publishes signed Android APKs. The release key and password are stored in encrypted repository secrets, not in this source archive.

## Score-change notifications

The counter screen has a separate **Score-change alerts** switch for push notifications from the other person. Allow Quiet Counter notifications in Android when prompted. This is separate from the 9:00 pm daily reminder.

The Firebase project must have the repository Cloud Functions and Firestore rules deployed. From the repository root, run:

    npm --prefix functions install
    npm --prefix functions test
    firebase deploy --only functions,firestore:rules --project quiet-counter

Install app updates over the existing installation; do not uninstall or clear app data.
