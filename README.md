# Quiet Counter

A shared counter for two people.

[Download the latest APK](https://github.com/thetrashkid/quiet-counter/releases/latest/download/app-release.apk) · [Latest release and notes](https://github.com/thetrashkid/quiet-counter/releases/latest)

Quiet Counter keeps a shared scorecard in sync between two people, including when either phone is offline. It includes score history, account profiles, personal colour themes and a daily reminder.

The app checks for updates when it opens. It downloads the new APK from GitHub, checks the file and asks Android to install it.

## Firebase

The app uses Firebase Authentication and Cloud Firestore in the quiet-counter project. Enable Email/Password and Anonymous sign-in, then publish the repository's firestore.rules before using a new installation.

When updating an existing installation, link any anonymous account to an email and password before changing phones or clearing app data. Install updates over the existing app; do not uninstall it.

## Builds

GitHub Actions builds and publishes signed Android APKs. The release key and password are stored in encrypted repository secrets, not in this source archive.
