// ==UserScript==
// @name         Nexus Mods Mass Endorse
// @namespace    https://github.com/kt-nyx/nexus-mass-endorse
// @version      2.1.1
// @description  Mass-endorse (or abstain) every mod in your Nexus download history using the v2 GraphQL API. Controls integrated into the native My Content header. Optional per-game filter, on-page progress log.
// @author       kt-nyx
// @license      MIT
// @match        https://www.nexusmods.com/users/myaccount?tab=download+history*
// @match        https://www.nexusmods.com/*/users/myaccount?tab=download+history*
// @run-at       document-idle
// @grant        none
// @homepageURL  https://github.com/kt-nyx/nexus-mass-endorse
// @supportURL   https://github.com/kt-nyx/nexus-mass-endorse/issues
// @downloadURL  https://raw.githubusercontent.com/kt-nyx/nexus-mass-endorse/main/nexus-mass-endorse.user.js
// @updateURL    https://raw.githubusercontent.com/kt-nyx/nexus-mass-endorse/main/nexus-mass-endorse.user.js
// Greasyfork:   https://greasyfork.org/en/scripts/587428-nexus-mods-mass-endorse
// ==/UserScript==

(function () {
  'use strict';

  const GQL     = 'https://api.nexusmods.com/v2/graphql';
  const HISTORY = '/Core/Libs/Common/Managers/Mods?GetDownloadHistory';

  // Download-history row columns (0-indexed), as returned by GetDownloadHistory:
  const COL_NAME = 1;   // mod name
  const COL_GAME = 9;   // game domain, e.g. "baldursgate3"
  const COL_UID  = 14;  // mod UID -> feeds straight into createModEndorsement(modUid:)

  let running = false;
  const ui = {};
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function gql(query) {
    const res = await fetch(GQL, {
      method: 'POST',
      credentials: 'include',                       // rides your logged-in session; no API key needed
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  }

  async function fetchHistory() {
    const res = await fetch(HISTORY, { credentials: 'include' });
    return (await res.json()).data || [];
  }

  function buildList(rows, gameFilter) {
    const seen = new Map();                          // uid -> {uid, name, game}; dedupes multi-file mods
    for (const r of rows) {
      const uid = String(r[COL_UID]);
      if (!uid || uid === 'undefined' || uid === 'null') continue;
      if (gameFilter && r[COL_GAME] !== gameFilter) continue;
      if (!seen.has(uid)) seen.set(uid, { uid, name: r[COL_NAME], game: r[COL_GAME] });
    }
    return [...seen.values()];
  }

  async function endorseOne(uid, mutation) {
    const { status, json } = await gql(`mutation{${mutation}(modUid:"${uid}"){success}}`);
    if (status === 429) return { rateLimited: true };
    const field = json && json.data && json.data[mutation];
    if (field && field.success) return { ok: true };
    const err = json && json.errors && json.errors[0] && json.errors[0].message;
    return { ok: false, error: err || ('HTTP ' + status) };
  }

  async function run(mutation) {
    if (running) return;
    running = true;
    ui.logEl.innerHTML = '';        // clear previous run's output
    ui.statusEl.textContent = '';
    const delay = Math.max(0, parseInt(ui.delay.value, 10) || 750);
    const gameFilter = ui.game.value.trim() || null;

    log('Fetching download history…');
    let rows;
    try { rows = await fetchHistory(); }
    catch (e) { log('✗ Failed to fetch history: ' + e); running = false; return; }

    const list = buildList(rows, gameFilter);
    log(`${rows.length} files → ${list.length} unique mods ` +
        (gameFilter ? `for "${gameFilter}"` : '(all games)') + '. Starting…');

    let done = 0, okc = 0, fail = 0;
    for (const m of list) {
      if (!running) { log('■ Stopped by user.'); break; }
      let res = await endorseOne(m.uid, mutation);
      if (res.rateLimited) { log('Rate limited — waiting 60s…'); await sleep(60000); res = await endorseOne(m.uid, mutation); }
      done++;
      if (res.ok) okc++; else fail++;
      status(`${done}/${list.length}  ok:${okc} fail:${fail}  — ${m.name} [${m.game}]` + (res.ok ? '' : '  ✗ ' + res.error));
      await sleep(delay);
    }
    log(`Finished: ${okc} succeeded, ${fail} failed, of ${list.length} mods.`);
    running = false;
  }

  // ---------- on-page UI ----------
  function log(m)    { ui.logEl.innerHTML += m + '<br>'; ui.logEl.scrollTop = ui.logEl.scrollHeight; }
  function status(m) { ui.statusEl.textContent = m; }

  // Styling mimics Nexus's native header buttons (transparent, thin white border, Inter)
  const CSS = `
    #me_wrap{margin:12px 0 4px;font-family:Inter,sans-serif;color:#eee}
    #me_wrap .me-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}
    #me_wrap .me-btn{background:rgba(0,0,0,0);border:1px solid rgba(255,255,255,.3);border-radius:4px;
      color:#fff;font:600 14px Inter,sans-serif;padding:7px 12px;cursor:pointer;
      transition:background .12s,border-color .12s}
    #me_wrap .me-btn:hover{background:rgba(255,255,255,.1)}
    #me_wrap .me-btn.primary{border-color:#f60;color:#f60}
    #me_wrap .me-btn.primary:hover{background:rgba(255,102,0,.14)}
    #me_wrap .me-field{display:flex;flex-direction:column;gap:4px}
    #me_wrap .me-field > span{font:600 10px Inter,sans-serif;color:#9a9a9a;
      text-transform:uppercase;letter-spacing:.5px}
    #me_wrap .me-input{background:#1e1e1e;border:1px solid rgba(255,255,255,.3);border-radius:4px;
      color:#fff;padding:7px 9px;font:14px Inter,sans-serif;outline:none;
      transition:border-color .12s,box-shadow .12s}
    #me_wrap .me-input:hover{border-color:rgba(255,255,255,.5)}
    #me_wrap .me-input:focus{border-color:#f60;box-shadow:0 0 0 2px rgba(255,102,0,.25)}
    #me_wrap .me-input::placeholder{color:#6a6a6a}
    #me_wrap #me_status{margin-top:12px;font:13px/1.4 monospace;color:#ddd;min-height:16px}
    #me_wrap #me_log{margin-top:6px;padding:8px 10px;max-height:140px;overflow:auto;
      font:12px/1.5 monospace;color:#8fbf8f;background:#0e0e0e;border:1px solid #333;border-radius:4px}`;

  // Slot the controls into Nexus's own header: their own row, below the
  // Blocked users / Analytics / My profile buttons and just above the tab bar.
  function findAnchor() {
    const tabs = [...document.querySelectorAll('ul,nav,div')].find(e =>
      /DOWNLOAD HISTORY/i.test(e.textContent) && /MY FILES/i.test(e.textContent) &&
      e.textContent.replace(/\s+/g, ' ').trim().length < 160);
    if (tabs) return { el: tabs, mode: 'before' };
    const ma = document.querySelector('.modactions');
    if (ma) return { el: ma, mode: 'after' };
    return { el: document.body, mode: 'prepend' };
  }

  function panel() {
    if (document.getElementById('me_wrap')) return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'me_wrap';
    wrap.innerHTML = `
      <div class="me-controls">
        <button class="me-btn primary" id="me_endorse" type="button">Endorse all mods</button>
        <button class="me-btn" id="me_abstain" type="button">Abstain all</button>
        <button class="me-btn" id="me_stop" type="button">Stop</button>
        <label class="me-field"><span>Delay (ms)</span>
          <input class="me-input" id="me_delay" type="number" value="750" style="width:80px"></label>
        <label class="me-field"><span>Game domain — blank = all</span>
          <input class="me-input" id="me_game" placeholder="baldursgate3" style="width:160px"></label>
      </div>
      <div id="me_status"></div>
      <div id="me_log"></div>`;

    const a = findAnchor();
    if (a.mode === 'before')      a.el.parentElement.insertBefore(wrap, a.el);
    else if (a.mode === 'after')  a.el.parentElement.insertBefore(wrap, a.el.nextSibling);
    else                          a.el.insertBefore(wrap, a.el.firstChild);

    ui.delay = wrap.querySelector('#me_delay');
    ui.game = wrap.querySelector('#me_game');
    ui.statusEl = wrap.querySelector('#me_status');
    ui.logEl = wrap.querySelector('#me_log');
    wrap.querySelector('#me_endorse').onclick = () => run('createModEndorsement');
    wrap.querySelector('#me_abstain').onclick = () => run('abstainFromModEndorsement');
    wrap.querySelector('#me_stop').onclick = () => { running = false; };
  }

  // Wait for the page header to exist before injecting (up to ~10s), then place.
  (function init(tries) {
    if (document.querySelector('.modactions') ||
        /DOWNLOAD HISTORY/i.test(document.body.textContent)) { panel(); return; }
    if (tries > 0) setTimeout(() => init(tries - 1), 500);
    else panel();
  })(20);
})();
