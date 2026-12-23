/* Google Drive ka chhupa folder (appDataFolder). Customer ka apna Drive, Zahi Tech ka koi server nahi. */
(function () {
  const API = 'https://www.googleapis.com/';
  let tok = '', till = 0;
  const token = async (silent, email) => {
    if (tok && Date.now() < till) return tok;
    const g = Z.P('GDrive'); if (!g) throw Object.assign(new Error('Google login is mobile par nahi'), { code: 'none' });
    tok = (await g.authorize({ silent: !!silent, email: email || '' })).token; till = Date.now() + 45 * 60000; return tok;
  };
  const call = async (url, o = {}, email) => {
    const go = async () => fetch(API + url, { ...o, headers: { ...(o.headers || {}), Authorization: 'Bearer ' + (await token(true, email)) } });
    let r = await go(); if (r.status === 401) { till = 0; r = await go(); }
    if (!r.ok) throw Object.assign(new Error('Google ' + r.status), { code: r.status }); return r;
  };
  window.Drive = {
    login: async () => { tok = ''; till = 0; await token(false); return (await (await call('oauth2/v3/userinfo')).json()).email.toLowerCase(); },
    logout: () => { tok = ''; till = 0; },
    list: async (email) => { const all = []; let p = ''; do { const j = await (await call('drive/v3/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name)' + (p ? '&pageToken=' + p : ''), {}, email)).json(); all.push(...j.files); p = j.nextPageToken; } while (p); return all; },
    get: async (id, email) => call('drive/v3/files/' + id + '?alt=media', {}, email),
    rename: (id, name, email) => call('drive/v3/files/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }, email),
    put: async (name, blob, id, email) => {
      if (id) return (await call('upload/drive/v3/files/' + id + '?uploadType=media', { method: 'PATCH', body: blob }, email)).json();
      const b = 'zahi' + Z.uid(), body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`, blob, `\r\n--${b}--`]);
      return (await call('upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body }, email)).json();
    },
  };
})();
