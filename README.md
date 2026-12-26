# Quiet Counter — Android

Private repository for the native Android two-person scorecard.

## Latest release

[Download the latest APK](https://github.com/thetrashkid/quiet-counter/releases/latest/download/app-release.apk) · [View releases](https://github.com/thetrashkid/quiet-counter/releases)

The APK is signed with a persistent release key stored in encrypted GitHub Actions secrets. Future releases use the same signing identity and install as in-place updates.

## Features

- Two-person shared scorecard with offline queueing and manual score edits.
- A room list showing every counter linked to the signed-in account.
- Permanent shared-room deletion: scores and history are deleted for both people.
- Dedicated History page and a box showing the latest ten increments.
- Email/password login and password reset.
- Existing anonymous accounts can be linked to email/password without changing the Firebase UID.
- Account settings with a display name and profile picture.
- On-device 9:00 pm Daily reminder, independently scheduled in each phone's local time zone. No Cloud Functions or paid push-notification service is required for this reminder.

## Firebase setup

The app uses Firebase Authentication and Cloud Firestore in project quiet-counter.

In **Authentication → Sign-in method**, enable **Email/Password**. Keep **Anonymous** enabled while existing installations are linking their current anonymous user to email/password. This link operation preserves the existing Firebase UID and therefore the user's existing room access.

Before installing this app version, publish the repository's root [firestore.rules](firestore.rules) to the default Firestore database:

1. Open the Firebase Console and select project quiet-counter.
2. Open **Firestore Database → Rules**.
3. Replace the editor with the contents of [firestore.rules](firestore.rules).
4. Click **Publish**.

The new rules cover private account profiles, membership-filtered room queries, the latest-additions feed and member-only shared deletion. The room list queries rooms by the signed-in UID in the members array. The published rules must include the same member-only list condition. Older rules may reject room-list queries or the existing scoreUpdatedAt field and produce a Firestore permission error.

Profile pictures are stored as small compressed JPEG strings in each user's Firestore profile document. Firebase Storage is not required.

## Preserve existing counters

On the original phone, install the update without clearing app data. When prompted, choose **Create account and keep my counter** and link that existing anonymous Firebase account to an email/password. This keeps the same UID, room membership, score and history.

Only after each person's original installation has been linked should they use that email/password to log in on a replacement phone. Do not uninstall the old installation or sign out before linking it.

## Source, signing and builds

The Android Studio project is stored in Quiet-Counter-Android-Source.tar.xz. GitHub Actions tests the notification digest logic, builds debug and release APKs, uploads artifacts and publishes a GitHub Release.

Release signing uses these encrypted GitHub Actions repository secrets:

- ANDROID_SIGNING_KEYSTORE_BASE64
- ANDROID_SIGNING_PASSWORD

Never commit the release keystore or its password.

Package name: com.quietcounter.app  
Firebase project: quiet-counter


## v1.1.18 Firebase rule change

This version uses a query over the rooms collection with whereArrayContains("members", signedInUid) rather than separate per-user room-index documents. Its firestore.rules therefore allows room-list reads only when the query is constrained to the current user's UID. Publish the updated rules from this repository before using v1.1.18.


## Personal Discord-inspired colour themes

Manage account includes a horizontally swipeable carousel of 32 personal colour palettes (four base appearance styles and 28 additional themed schemes). The selected theme recolours the app locally and is saved per signed-in Firebase UID on that device. It does not modify shared rooms or affect the other participant's display. A theme must be selected again when setting up a new phone.

The Android launcher icon has been restored with standard and round adaptive icon assets plus legacy density assets.
