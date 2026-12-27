// Runs the real main.js in Electron with a throwaway profile, and drives the
// File menu and the organization export with the file dialogs answered by the
// test. Never touches a user's data.
//   npx electron scripts/test-desktop.cjs     (after: npm run build-app)
const { app, dialog, Menu, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'timetrack-desktop-'));
app.setPath('userData', path.join(root, 'profile'));

let answer = null;        // path returned by the next file dialog
const errors = [];        // error boxes shown
dialog.showSaveDialog = async () => ({ canceled: !answer, filePath: answer });
dialog.showOpenDialog = async () => ({ canceled: !answer, filePaths: answer ? [answer] : [] });
dialog.showErrorBox = (title, message) => errors.push(`${title}: ${message}`);

require('../main.js');

const BASE = 'http://127.0.0.1:5000';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(label, fn) {
  for (let i = 0; i < 150; i++) {
    try { const v = await fn(); if (v) return v; } catch { /* not yet */ }
    await wait(200);
  }
  throw new Error(`Timed out: ${label}. Errors shown: ${errors.join(' | ')}`);
}
const api = async (method, url, body) => {
  const r = await fetch(BASE + url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  assert(r.ok, `${method} ${url}: ${r.status}`);
  return r.json();
};
const orgNames = async () => (await api('GET', '/api/organizations')).map((o) => o.name);
const registry = () => JSON.parse(fs.readFileSync(path.join(root, 'profile', 'files.json'), 'utf8'));
const menu = (label) => {
  const item = Menu.getApplicationMenu().items[0].submenu.items.find((i) => i.label === label);
  assert(item, `File menu item missing: ${label}`);
  return item.click();
};
const pass = (name) => console.log(`PASS ${name}`);

async function run() {
  const win = await until('main window', () => {
    const w = BrowserWindow.getAllWindows()[0];
    return w && w.webContents.getURL().startsWith(BASE) && !w.webContents.isLoading() && w;
  });
  const inPage = (code) => win.webContents.executeJavaScript(code);
  await until('page content', () => inPage('document.querySelector("#root").innerText.length > 50'));
  pass('app starts and the window shows the page');

  // The page's own requests are accepted, including ones with and without a body.
  const org = await inPage(`fetch('/api/organizations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Original Org', color: '#01696F' }) }).then(r => r.json())`);
  const extra = await inPage(`fetch('/api/organizations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Other Org', color: '#01696F' }) }).then(r => r.json())`);
  const temp = await api('POST', '/api/organizations', { name: 'Temp', color: '#01696F' });
  assert.equal(await inPage(`fetch('/api/organizations/${temp.id}', { method: 'DELETE' }).then(r => r.status)`), 200);
  pass('the window can read, save and delete');

  const dept = await api('POST', '/api/departments', { name: 'Dept', organizationId: org.id });
  const project = await api('POST', '/api/projects', { name: 'Project', color: '#01696F', departmentIds: [dept.id] });
  for (const o of [org, extra]) {
    await api('POST', '/api/time-entries', { date: '2026-11-02', minutes: 60, organizationId: o.id, departmentIds: [dept.id], projectId: project.id, description: `Entry for ${o.name}` });
  }
  await api('POST', '/api/recurring', { organizationId: org.id, departmentIds: [dept.id], projectId: project.id, description: 'Weekly', minutes: 30, frequency: 'weekly', startDate: '2099-01-01', enabled: 1 });
  const original = registry()[0].path;

  answer = path.join(root, 'copy.db');
  await menu('Save As…');
  await until('Save As', () => registry()[0].path === answer);
  await api('POST', '/api/organizations', { name: 'Only In Copy', color: '#01696F' });
  assert((await orgNames()).includes('Original Org'));
  pass('Save As copies the data and switches to the copy');

  await menu(registry().find((f) => f.path === original).name);
  await until('switch back', () => registry()[0].path === original);
  assert(!(await orgNames()).includes('Only In Copy'));
  pass('choosing a file in the menu switches back; the original is unchanged');

  answer = path.join(root, 'new.db');
  await menu('New File…');
  await until('New File', () => registry()[0].path === answer);
  assert(!(await orgNames()).includes('Original Org'));
  pass('New File starts an empty database');

  answer = path.join(root, 'copy.db');
  await menu('Open File…');
  await until('Open File', () => registry()[0].path === answer);
  assert((await orgNames()).includes('Only In Copy'));
  pass('Open File opens the chosen database with its saved data');

  answer = path.join(root, 'export.db');
  const result = await inPage(`window.timetrackFiles.exportOrg(${org.id})`);
  assert.deepEqual(result, { ok: true, path: answer });
  const missing = await inPage('window.timetrackFiles.exportOrg(99999)');
  assert.match(missing.error, /not found/);
  await menu('Open File…');
  await until('open export', () => registry()[0].path === answer);
  assert.deepEqual(await orgNames(), ['Original Org']);
  const entries = await api('GET', '/api/time-entries');
  assert.deepEqual(entries.map((e) => e.description), ['Entry for Original Org']);
  assert.equal((await api('GET', '/api/departments')).length, 1);
  assert.equal((await api('GET', '/api/projects')).length, 1);
  assert.equal((await api('GET', '/api/recurring')).length, 1);
  pass('organization export contains only that organization');

  // A file that cannot be used leaves the current one open and is untouched.
  assert.deepEqual(errors, []);
  const junk = path.join(root, 'junk.db');
  fs.writeFileSync(junk, 'This is not a database. '.repeat(100));
  const before = fs.readFileSync(junk);
  answer = junk;
  await menu('Open File…');
  await until('error dialog', () => errors.length === 1);
  assert.equal(registry()[0].path, path.join(root, 'export.db'));
  assert.deepEqual(await orgNames(), ['Original Org']);
  await api('POST', '/api/organizations', { name: 'After Error', color: '#01696F' });
  await wait(1000);
  assert(before.equals(fs.readFileSync(junk)));
  assert((await orgNames()).includes('After Error'));
  pass('a damaged file shows an error, is not altered, and the previous file stays open');

  answer = path.join(root, 'wrong-type.txt');
  fs.writeFileSync(answer, 'x');
  await menu('Open File…');
  await until('error dialog', () => errors.length === 2);
  assert.equal(registry()[0].path, path.join(root, 'export.db'));
  pass('a file that is not a .db is refused');

  // A web page from another site, open in a real browser engine.
  const http = require('http');
  const site = http.createServer((_q, r) => r.setHeader('content-type', 'text/html').end('<h1>other site</h1>')).listen(0, '127.0.0.1');
  await until('test site', () => site.address());
  const other = new BrowserWindow({ show: false });
  await other.loadURL(`http://localhost:${site.address().port}/`);
  await other.webContents.executeJavaScript(`(async () => {
    const f = document.createElement('iframe'); f.name = 't'; document.body.append(f);
    const form = Object.assign(document.createElement('form'), { method: 'POST', target: 't', action: '${BASE}/api/organizations' });
    form.innerHTML = '<input name=name value=Attack><input name=color value=red>'; document.body.append(form); form.submit();
    for (const type of ['text/plain', 'application/json'])
      await fetch('${BASE}/api/organizations', { method: 'POST', mode: type === 'text/plain' ? 'no-cors' : 'cors', headers: { 'Content-Type': type }, body: '{"name":"Attack","color":"#aaa"}' }).catch(() => {});
    await new Promise(r => setTimeout(r, 1000));
  })()`);
  assert(!(await orgNames()).includes('Attack'));
  other.destroy(); site.close();
  pass('another website in a browser cannot change data');
}

app.whenReady().then(run).then(() => { console.log('ALL DESKTOP TESTS PASSED'); app.exit(0); },
  (err) => { console.error('FAIL', err); app.exit(1); });
