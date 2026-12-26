/* Shared lists: passes notifications on to phones.
   At script.google.com make a new project, replace everything with this, then
   Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
   Messages arrive already scrambled, so this script can't read them, and it stores nothing. */
const PHONES = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

function doGet() {
  return ContentService.createTextOutput('The Shared lists notifier is working.');
}

function doPost(e) {
  let codes = [];
  try {
    const push = JSON.parse(e.postData.contents).push.slice(0, 20);
    codes = push.map(function (p) {
      if (!PHONES.test(p.url) || String(p.body).length > 6000) return 400;
      try {
        return UrlFetchApp.fetch(p.url, {
          method: 'post',
          contentType: 'application/octet-stream',
          headers: { Authorization: p.auth, 'Content-Encoding': 'aes128gcm', TTL: '86400', Urgency: 'high' },
          payload: Utilities.base64Decode(p.body),
          muteHttpExceptions: true,
          followRedirects: false
        }).getResponseCode();
      } catch (err) { return 500; }
    });
  } catch (err) {}
  return ContentService.createTextOutput(JSON.stringify({ codes: codes })).setMimeType(ContentService.MimeType.JSON);
}
