/* Shared lists: passes notifications on to phones, and sends daily reminders.
   At script.google.com make a new project, replace everything with this, then
   Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
   Messages arrive already scrambled, so this script can't read them.
   It keeps scrambled reminders until the morning they are sent. */
const PHONES = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

function doGet() {
  return ContentService.createTextOutput('The Shared lists notifier is working.');
}

function doPost(e) {
  let out = {};
  try {
    const m = JSON.parse(e.postData.contents);
    out = m.plan ? { ok: keep_(m.plan) } : { codes: (m.push || []).slice(0, 20).map(post_) };
  } catch (err) { out = { ok: false, codes: [] }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function good_(p) {
  return PHONES.test(p.url) && String(p.body).length <= 6000 && String(p.auth).length <= 1000 && String(p.url).length <= 1000;
}

function post_(p) {
  if (!good_(p)) return 400;
  try {
    return UrlFetchApp.fetch(p.url, {
      method: 'post',
      contentType: 'application/octet-stream',
      headers: { Authorization: p.auth, 'Content-Encoding': 'aes128gcm', TTL: '43200', Urgency: 'high' },
      payload: Utilities.base64Decode(p.body),
      muteHttpExceptions: true,
      followRedirects: false
    }).getResponseCode();
  } catch (err) { return 500; }
}

// Replaces one phone's reminders with a new set.
function keep_(plan) {
  if (!/^[A-Za-z0-9]{22}$/.test(plan.id)) return false;
  const msgs = plan.msgs.slice(0, 40).filter(function (p) { return p.at > Date.now() && good_(p); });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const store = PropertiesService.getScriptProperties(), all = store.getProperties();
    let size = 0;
    Object.keys(all).forEach(function (k) {
      if (k.indexOf('r_' + plan.id + '_') === 0) store.deleteProperty(k); else size += k.length + all[k].length;
    });
    const add = {};
    msgs.forEach(function (p, i) {
      add['r_' + plan.id + '_' + i] = JSON.stringify({ at: p.at, url: p.url, auth: p.auth, body: p.body });
    });
    if (size + JSON.stringify(add).length > 450000) return false;
    if (msgs.length) {
      store.setProperties(add);
      const set = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sendDue'; });
      if (!set) ScriptApp.newTrigger('sendDue').timeBased().everyMinutes(15).create();
    }
    return true;
  } finally { lock.releaseLock(); }
}

// Runs by itself every 15 minutes.
function sendDue() {
  const lock = LockService.getScriptLock(), now = Date.now(), ready = [];
  lock.waitLock(20000);
  try {
    const store = PropertiesService.getScriptProperties(), all = store.getProperties();
    Object.keys(all).forEach(function (k) {
      if (k.indexOf('r_') !== 0) return;
      const p = JSON.parse(all[k]);
      if (p.at > now) return;
      store.deleteProperty(k);
      if (now - p.at < 6 * 3600 * 1000) ready.push(p);
    });
  } finally { lock.releaseLock(); }
  ready.forEach(post_);
}
