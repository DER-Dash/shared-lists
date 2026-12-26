# Shared lists

Shopping and to-do lists that sync between phones and can be sent by WhatsApp or any other messaging app.

- `index.html`: the whole app. Set `DB` near the top of the script to the Firebase Realtime Database address to turn on live sharing.
- `firebase-rules.json`: paste into the database's Rules tab.
- `sw.js`: lets the app open with no signal.
- `version.json`: the latest version number. For each release raise it here, in `VER` and `NEWS` in `index.html`, and in `C` in `sw.js`. Open apps then offer the update.
- `google/Notifier.gs`: the Google Script that passes on notifications. Put its web app address in `RELAY` in `index.html`.
- `manifest.json`, `icon.png`: for adding the app to a home screen.
