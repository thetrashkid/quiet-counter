# Quiet Counter — Android

Private repository for the native Android two-person counter app.

## Source and releases

The latest Android Studio project is stored in Quiet-Counter-Android-Source.tar.xz. GitHub Actions tests the notification digest code, builds debug and release APKs, uploads both build artifacts, and publishes the release APK as a GitHub Release.

Open Releases to download app-release.apk. The APK is signed with the Android debug key for direct installation on the two paired phones; it is not signed for Google Play.

Package name: com.quietcounter.app  
Firebase project: quiet-counter

## Firebase

The app uses Firebase Anonymous Authentication and Cloud Firestore. Publish the rules in firestore.rules to the quiet-counter project's default Firestore database. Enable Anonymous sign-in in Firebase Authentication.

## Local daily reminder

Each phone can independently enable a Daily score reminder on the leaderboard. It schedules a local Android notification at 9:00 pm using that phone's own time zone and only sends it if that person's score has not been changed during the local calendar day.

The reminder uses Android AlarmManager and is restored after reboot, app replacement, time changes, and time-zone changes. Android 13+ asks for notification permission. Android 12+ may ask for exact-alarm special access; if that access is declined, the app uses an inexact alarm that Android may delay. Force-stopping the app in system settings suspends alarms until the app is opened again.

Daily reminders are entirely on-device and do not require Firebase Cloud Functions, Cloud Tasks, or the Blaze billing plan.

## Score-change push digests

The optional remote score-change digest feature requires the Firebase Functions deployment described in the Android project's README. It is separate from the local daily reminder.
