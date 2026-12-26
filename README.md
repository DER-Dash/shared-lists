# Shared lists

Shopping and to-do lists that sync between phones and can be sent by WhatsApp or any other messaging app.

- `index.html`: the whole app. Set `DB` near the top of the script to the Firebase Realtime Database address to turn on live sharing.
- `firebase-rules.json`: paste into the database's Rules tab.
- `sw.js`: lets the app open with no signal. Change the version in `C` with each release.
- `manifest.json`, `icon.png`: for adding the app to a home screen.
