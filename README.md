# Quiet Counter
WARNING this is intended for private use, auto updates within the app require a public repo hence why it's public.
A shared counter for two people.

[Download the latest APK](https://github.com/thetrashkid/quiet-counter/releases/latest/download/app-release.apk) · [Latest release and notes](https://github.com/thetrashkid/quiet-counter/releases/latest)

Quiet Counter keeps a shared scorecard in sync between two people, including when either phone is offline. It includes score history, account profiles, personal colour themes and a daily reminder.

The app checks for updates when it opens. It downloads the new APK from GitHub, checks the file and asks Android to install it.

When updating an existing installation, link any anonymous account to an email and password before changing phones or clearing app data. Install updates over the existing app; do not uninstall it.

## Builds

GitHub Actions builds and publishes signed Android APKs. The release key and password are stored in encrypted repository secrets, not in this source archive.

## Notifications and reminders

The **Daily reminder** switch is in **Manage account → Notifications**. It schedules a local 9:00 pm reminder on this phone and only reminds you if you have not updated your score that day. Android handles the scheduled alarm, so the app does not need to be running and no Firebase Cloud Functions or paid service is required. Allow Quiet Counter notifications in Android when prompted. Android's force-stop action prevents scheduled alarms from running until the app is opened again; after a normal restart, the app restores the reminder.

**Score-change alerts** are a separate optional remote push feature for changes made by the other person. They require the Firebase Cloud Functions backend. Deploying Cloud Functions requires Firebase's Blaze billing plan, so leave that feature undeployed if you want to keep the project on the no-billing Spark plan. The local daily reminder does not depend on score-change alerts.

## Room profile pictures

The leaderboard shows each person's profile picture in a square tile beside their name, with the full image fitted inside instead of being cropped to a circle. Only the avatar is copied into that person's score document in a room; email and the rest of the account profile remain private to the owner.

Publish the updated Firestore security rules once so members can read the avatar copy in their shared room. The rules also keep notification registration tokens private to their owner and restrict nested-record deletion to the app's room-wide deletion flow:

    firebase deploy --only firestore:rules --project quiet-counter

This deploys Firestore Rules only. It does not deploy Cloud Functions or require enabling Firebase Blaze billing.
