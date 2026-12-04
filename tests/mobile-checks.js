#!/usr/bin/env node
'use strict';

/* Le Vampire de la nuit — harnais de tests mobiles automatisés (tâche 9).
   Chromium headless piloté via CDP (WebSocket natif Node, zéro dépendance).
   Vérifie :
     1. Viewport 360x640 : parcours complet par clics, pas de débordement
        horizontal, boutons >= 44px.
     2. prefers-reduced-motion: reduce : animations CSS coupées, app usable.
     3. Hors ligne (Network.emulateNetworkConditions) : rechargement servi
        depuis le cache du service worker.
     4. Navigation clavier (Tab/Enter) : atteindre et activer le bouton
        d'entrée, répondre à une question.
   Usage : node tests/mobile-checks.js
   Exit 0 si tout passe, 1 sinon. */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = 8123;
const CDP_PORT = 9300 + (process.pid % 500); // unique par exécution
const CHROMIUM = '/snap/bin/chromium';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

/* ---------- Serveur statique local ---------- */
function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let file = urlPath === '/' || urlPath === './' ? '/index.html' : urlPath;
      const full = path.join(ROOT, path.normalize(file).replace(/^\//, ''));
      fs.readFile(full, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

/* ---------- Client CDP minimal ---------- */
class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const l of this.listeners) l(msg.method, msg.params);
      }
    });
  }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res);
      ws.addEventListener('error', () => rej(new Error('ws open failed')));
    });
    return new CDP(ws);
  }
  send(method, params) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  onEvent(fn) { this.listeners.push(fn); }
}

async function waitForLoad(cdp, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs); // fallback timeout
    cdp.onEvent((method) => {
      if (method === 'Page.loadEventFired') { clearTimeout(timer); setTimeout(resolve, 50); }
    });
  });
}

/* Évalue une expression JS dans la page (awaitPromise). */
async function evalJS(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (r.exceptionDetails) throw new Error('page JS error: ' + JSON.stringify(r.exceptionDetails.exception || {}));
  return r.result.value;
}

async function poll(cdp, expression, tries = 100) {
  for (let i = 0; i < tries; i++) {
    const v = await evalJS(cdp, expression);
    if (v) return v;
    await new Promise(r => setTimeout(r, 100));
  }
  return null;
}

/* 'keyDown' (et non 'rawKeyDown') : laisse Chromium appliquer
   l'action par défaut (activation d'un <button> avec Entrée).
   Pour Entrée, 'text' = '\r' est indispensable : sans lui,
   Chromium ne déclenche pas le clic par défaut sur le bouton. */
async function pressKey(cdp, key, keyCode, code) {
  var text = key === 'Enter' ? '\r' : (key === ' ' ? ' ' : '');
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyDown', key, code, text: text || undefined,
    windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode
  });
  if (text) {
    await cdp.send('Input.dispatchKeyEvent', {
      type: 'char', key, code, text: text,
      windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode
    });
  }
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyUp', key, code,
    windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode
  });
}

/* ---------- Résultats ---------- */
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
  console.log((ok ? 'PASS' : 'FAIL') + ' - ' + name + (detail ? ' (' + detail + ')' : ''));
}

/* ---------- Scénario principal ---------- */
async function main() {
  const server = await startServer();
  const base = 'http://127.0.0.1:' + PORT;
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'vn-chrome-'));
  /* ulimit -n relevé : Chromium (snap) épuise les fd sinon et le
     serveur DevTools ne répond pas. bash -c + exec pour que le pid
     reste celui de Chromium (kill par groupe de processus fiable). */
  const chrome = spawn('bash', ['-c',
    'ulimit -n 4096 2>/dev/null; exec "$0" "$@"',
    CHROMIUM,
    '--headless=new', '--no-sandbox', '--disable-gpu',
    '--remote-debugging-port=' + CDP_PORT,
    '--user-data-dir=' + userData,
    'about:blank'
  ], { stdio: 'ignore', detached: true });

  try {
    // Attendre le endpoint de debug
    let targets = null;
    for (let i = 0; i < 60; i++) {
      try {
        const res = await fetch('http://127.0.0.1:' + CDP_PORT + '/json/list');
        targets = await res.json();
        if (targets.some(t => t.type === 'page')) break;
      } catch (e) { /* retry */ }
      await new Promise(r => setTimeout(r, 500));
    }
    if (!targets) { throw new Error('DevTools unreachable after 30s'); }
    const page = targets.find(t => t.type === 'page');
    const cdp = await CDP.connect(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    try { await cdp.send('Page.bringToFront'); } catch (e) { /* optionnel */ }
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 360, height: 640, mobile: true, deviceScaleFactor: 2
    });
    /* Collecteur d'erreurs console/page injecté avant tout chargement. */
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(function () {
        window.__errors = [];
        window.addEventListener('error', function (e) { window.__errors.push(String(e.message)); });
        window.addEventListener('unhandledrejection', function (e) { window.__errors.push('rejection: ' + String(e.reason)); });
        var oe = console.error;
        console.error = function () {
          window.__errors.push('console.error: ' + Array.prototype.slice.call(arguments).join(' '));
          oe.apply(console, arguments);
        };
      })()`
    });

    /* ===== Test 1 : parcours complet 360x640 ===== */
    {
      const loadP = waitForLoad(cdp);
      await cdp.send('Page.navigate', { url: base + '/index.html' });
      await loadP;
      const ready = await poll(cdp, 'window.VN && VN.els && VN.els.zone ? true : false');
      check('Chargement initial (VN initialisé)', !!ready);

      const summary = await evalJS(cdp, `(async () => {
        const out = { clicks: 0 };
        const sleep = () => new Promise(r => setTimeout(r, 30));
        // Accueil -> entrer
        const enter = document.querySelector('[data-vn-action="enter"]');
        if (!enter) { out.error = 'no enter button'; return out; }
        enter.click(); out.clicks++; await sleep();
        // Boucle zones
        for (let guard = 0; guard < 50; guard++) {
          const result = document.getElementById('result');
          if (result && !result.hidden) break;
          const answerBtns = [...document.querySelectorAll('#zone-questions [data-vn-answer="yes"]')]
            .filter(b => !Object.prototype.hasOwnProperty.call(VN.answers, b.getAttribute('data-vn-id')));
          if (answerBtns.length) { answerBtns[0].click(); out.clicks++; await sleep(); continue; }
          const next = document.querySelector('[data-vn-action="next-zone"]');
          if (next) { next.click(); out.clicks++; await sleep(); continue; }
          break;
        }
        const result = document.getElementById('result');
        const score = result.querySelector('[data-vn-score]');
        const cards = result.querySelectorAll('.action-card');
        // Débordement horizontal
        const de = document.documentElement, b = document.body;
        out.noOverflow = (de.scrollWidth <= de.clientWidth) && (b.scrollWidth <= b.clientWidth);
        out.deScroll = de.scrollWidth; out.deClient = de.clientWidth;
        // Boutons >= 44px (écran résultat)
        out.smallButtons = [...document.querySelectorAll('button, .btn-back, [role="button"]')]
        .filter(el => el.offsetParent !== null) // visible uniquement
        .map(el => {
          const r = el.getBoundingClientRect();
          return { id: el.id || el.getAttribute('data-vn-action') || el.className, w: Math.round(r.width), h: Math.round(r.height) };
        }).filter(x => x.h < 44 || x.w < 44);
        // Écran zone : boutons Oui/Non aussi >= 44 (mesurés après navigation)
        out.finished = result && !result.hidden;
        out.score = score ? score.textContent.trim() : null;
        out.cards = cards.length;
        out.consoleErrors = (window.__errors || []);
        return out;
      })()`);
      check('Parcours complet par clics (résultat atteint)', !!summary.finished,
        'score=' + summary.score + ', ' + summary.cards + ' gestes, ' + summary.clicks + ' clics');
      check('Aucun débordement horizontal (résultat)', summary.noOverflow === true,
        'scrollWidth=' + summary.deScroll + ' / clientWidth=' + summary.deClient);
      check('Boutons >= 44px (écran résultat)', (summary.smallButtons || []).length === 0,
        JSON.stringify(summary.smallButtons));

      // Revenir à une zone et mesurer les boutons Oui/Non + accueil
      const zoneInfo = await evalJS(cdp, `(async () => {
        const sleep = () => new Promise(r => setTimeout(r, 30));
        const restart = document.querySelector('[data-vn-action="restart"]');
        if (restart) { restart.click(); await sleep(); }
        const enter = document.querySelector('[data-vn-action="enter"]');
        if (enter) { enter.click(); await sleep(); }
        const btns = [...document.querySelectorAll('#zone-questions [data-vn-answer]')];
        const banner = document.getElementById('fever-banner').getBoundingClientRect();
        const bad = btns.map(el => {
          const r = el.getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height) };
        }).filter(x => x.h < 44 || x.w < 44);
        return { bad, banner: { h: Math.round(banner.height), w: Math.round(banner.width) },
                 noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth };
      })()`);
      check('Boutons Oui/Non >= 44px (écran zone)', (zoneInfo.bad || []).length === 0, JSON.stringify(zoneInfo.bad));
      check('Bandeau fièvre >= 44px', zoneInfo.banner.h >= 44 && zoneInfo.banner.w >= 44,
        zoneInfo.banner.w + 'x' + zoneInfo.banner.h);
      check('Aucun débordement horizontal (zone)', zoneInfo.noOverflow === true);

      // Animation du vampire active en mode normal (couper uniquement en reduced-motion)
      const wingAnim = await evalJS(cdp, `(() => {
        const w = document.querySelector('.vampire-wing');
        if (!w) return { found: false };
        const cs = getComputedStyle(w);
        return { found: true, name: cs.animationName, dur: cs.animationDuration };
      })()`);
      check('Vampire animé (ailes, mode normal)', wingAnim.found &&
        wingAnim.name !== 'none' && parseFloat(wingAnim.dur) > 0,
        'animation=' + wingAnim.name + '/' + wingAnim.dur);

      /* ---- Test 4 (clavier) : depuis une page fraîche ---- */
      await cdp.send('Page.navigate', { url: base + '/index.html' });
      await waitForLoad(cdp);
      await poll(cdp, 'window.VN && VN.els && VN.els.zone ? true : false');
      await evalJS(cdp, 'document.activeElement && document.activeElement.blur(); document.body.focus(); true');
      let activated = false;
      for (let i = 0; i < 12 && !activated; i++) {
        await pressKey(cdp, 'Tab', 9, 'Tab');
        const state = await evalJS(cdp, `(() => {
          const a = document.activeElement;
          return { id: a && a.id, action: a && a.getAttribute('data-vn-action'),
                   tag: a && a.tagName };
        })()`);
        if (process.env.VN_DEBUG) console.log('  [kbd]', i, JSON.stringify(state));        if (state && state.action === 'enter') {
          await evalJS(cdp, `(() => { window.__clicks = 0; document.addEventListener('click', () => { window.__clicks++; }, true); return true; })()`);
          await pressKey(cdp, 'Enter', 13, 'Enter');
          await new Promise(r => setTimeout(r, 200));
          const dbg = await evalJS(cdp, `(() => ({ clicks: window.__clicks || 0, state: VN.screenState, focused: (document.activeElement && document.activeElement.getAttribute('data-vn-action')) || document.activeElement && document.activeElement.tagName }))()`);
          if (process.env.VN_DEBUG) console.log('  [enter]', JSON.stringify(dbg));
          activated = dbg.state === 'zone';
        }
      }
      check('Clavier : Tab jusqu\'au bouton d\'entrée + Enter', activated);

      // Tab vers un bouton Oui puis Enter (réponse à la première question)
      let questionAnswered = false;
      for (let i = 0; i < 14 && !questionAnswered; i++) {
        await pressKey(cdp, 'Tab', 9, 'Tab');
        const state = await evalJS(cdp, `(() => {
          const a = document.activeElement;
          return a && a.getAttribute && a.getAttribute('data-vn-answer');
        })()`);
        if (state === 'yes') {
          await pressKey(cdp, 'Enter', 13, 'Enter');
          await new Promise(r => setTimeout(r, 100));
          const n = await evalJS(cdp, 'Object.keys(VN.answers).length');
          questionAnswered = n > 0;
        }
      }
      check('Clavier : répondre à une question (Tab + Enter)', questionAnswered,
        'réponses=' + (await evalJS(cdp, 'Object.keys(VN.answers).length')));

      /* ---- Test 5 : suivi santé (journal personnel local) ---- */
      {
        const r = await evalJS(cdp, `(async () => {
          const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
          const out = {};
          // (a) clavier : champs du résumé atteignables (plus de tabindex -1)
          const fields = ['#tracker-symptoms-text', '#tracker-urgent', '#tracker-save-summary',
                          '#tracker-consult', '#share-btn', '#open-tracker-summary'];
          out.focusable = fields.every((sel) => {
            const el = document.querySelector(sel);
            return !!el && el.tabIndex !== -1 && el.offsetParent !== null;
          });
          // (b) modal s'ouvre, enregistre une entrée, alerte urgente
          const btn = document.getElementById('health-tracker-btn');
          if (!btn) { out.error = 'no tracker button'; return out; }
          btn.click(); await sleep(120);
          const modal = document.getElementById('tracker-modal');
          out.modalOpen = !!modal;
          if (modal) {
            modal.querySelector('#tracker-age-modal').value = '34';
            modal.querySelector('#tracker-temp').value = '38.5';
            modal.querySelector('#tracker-symptoms-text-modal').value = 'fièvre';
            modal.querySelector('#tracker-urgent-modal').checked = true;
            modal.querySelector('#tracker-save').click(); await sleep(120);
            const stored = JSON.parse(localStorage.getItem('vn-tracker') || '[]');
            out.savedEntry = stored.length > 0 && stored[0].urgent === true &&
                             String(stored[0].age) === '34' && String(stored[0].temp) === '38.5';
            const a = modal.querySelector('.tracker-alert');
            out.urgentAlert = !!(a && !a.hidden && /centre de sant/i.test(a.textContent));
            modal.querySelector('.tracker-close').click(); await sleep(60);
            out.modalClosed = !document.getElementById('tracker-modal');
          }
          // (c) bouton Rappel santé : message officiel, aucun wa.me
          window.__openCalled = false;
          window.open = function () { window.__openCalled = true; return null; };
          document.getElementById('tracker-consult').click(); await sleep(120);
          const rem = document.getElementById('tracker-reminder');
          out.consultReminder = !!(rem && !rem.hidden && /test de dépistage/i.test(rem.textContent));
          out.noWaMe = window.__openCalled === false;
          // (d) alerte urgente depuis le formulaire du résumé
          const st = document.getElementById('tracker-symptoms-text');
          const ug = document.getElementById('tracker-urgent');
          if (st) st.value = 'frissons';
          if (ug) ug.checked = true;
          document.getElementById('tracker-save-summary').click(); await sleep(120);
          const alert = document.getElementById('tracker-urgent-alert');
          out.urgentAlertSummary = !!(alert && !alert.hidden && /centre de sant/i.test(alert.textContent));
          // (e) i18n : bascule fr/en traduit les libellés du suivi
          const tBefore = document.querySelector('#tracker-summary-title span');
          const before = tBefore ? tBefore.textContent : '';
          document.getElementById('lang-toggle').click(); await sleep(400);
          const tAfter = document.querySelector('#tracker-summary-title span');
          const after = tAfter ? tAfter.textContent : '';
          const dis = document.querySelector('.tracker-disclaimer');
          const disT = dis ? dis.textContent : '';
          out.i18nSwitch = before !== after && /journal/i.test(after) && /device/i.test(disT);
          // retour en français
          document.getElementById('lang-toggle').click(); await sleep(400);
          // (f) badge de niveau suit le score
          VN.updateLevelBadge(85);
          const cls85 = document.getElementById('level-badge').className;
          VN.updateLevelBadge(10);
          const cls10 = document.getElementById('level-badge').className;
          out.levelBadge = cls85.indexOf('maitre') !== -1 && cls10.indexOf('novice') !== -1;
          out.errors = window.__errors || [];
          return out;
        })()`);
        check('Suivi : champs du résumé atteignables au clavier', r.focusable === true,
          JSON.stringify(r.error || ''));
        check('Suivi : modal ouvert et fermé', r.modalOpen === true && r.modalClosed === true);
        check('Suivi : entrée enregistrée dans localStorage', r.savedEntry === true);
        check('Suivi : case urgente → message officiel (modal)', r.urgentAlert === true);
        check('Suivi : bouton Rappel santé affiche le message officiel', r.consultReminder === true);
        check('Suivi : aucun appel wa.me / window.open', r.noWaMe === true);
        check('Suivi : alerte urgente depuis le résumé', r.urgentAlertSummary === true);
        check('i18n : libellés du suivi traduits fr/en', r.i18nSwitch === true,
          'title=' + (r.i18nSwitch ? 'ok' : 'ko'));
        check('Badge de niveau suit le score', r.levelBadge === true);
        check('Console : zéro erreur', (r.errors || []).length === 0,
          JSON.stringify(r.errors));
      }


      /* ---- Test 3 : hors ligne après premier chargement (SW) ---- */
      // Recharger une fois pour laisser le SW s'activer
      const swReady = await evalJS(cdp, `(async () => {
        if (!('serviceWorker' in navigator)) return { supported: false };
        try {
          const reg = await navigator.serviceWorker.ready;
          return { supported: true, active: !!reg.active };
        } catch (e) { return { supported: true, active: false, err: String(e) }; }
      })()`);
      check('Service worker enregistré et actif', swReady.active === true,
        'supported=' + swReady.supported);

      await cdp.send('Network.emulateNetworkConditions', {
        offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
      });
      const loadP2 = waitForLoad(cdp);
      await cdp.send('Page.reload', { ignoreCache: false });
      await loadP2;
      const offlineOk = await poll(cdp, 'window.VN && VN.els && VN.screenState ? true : false', 60);
      const offlineState = offlineOk ? await evalJS(cdp, `(async () => {
        await new Promise(r => setTimeout(r, 300));
        return { state: VN.screenState,
                 buttons: document.querySelectorAll('button').length,
                 features: typeof VN.updateLevelBadge === 'function',
                 title: document.querySelector('.app-title') ? document.querySelector('.app-title').textContent : '' };
      })()`) : null;
      check('Hors ligne : rechargement servi depuis le cache', !!offlineOk && !!offlineState && offlineState.buttons > 2,
        offlineOk ? ('state=' + offlineState.state + ', ' + offlineState.buttons + ' boutons') : 'page non chargée');
      check('Hors ligne : features.js servi depuis le cache (SW)', !!(offlineState && offlineState.features === true));

      // Parcours hors ligne : entrer fonctionne
      const offlineEnter = offlineOk ? await evalJS(cdp, `(async () => {
        const enter = document.querySelector('[data-vn-action="enter"]');
        if (!enter) return false;
        enter.click();
        await new Promise(r => setTimeout(r, 100));
        return VN.screenState === 'zone';
      })()`) : false;
      check('Hors ligne : parcours utilisable (entrée)', offlineEnter === true);
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1
      });

      /* ---- Test 2 : prefers-reduced-motion ---- */
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
      });
      const loadP3 = waitForLoad(cdp);
      await cdp.send('Page.navigate', { url: base + '/index.html' });
      await loadP3;
      await poll(cdp, 'window.VN && VN.els ? true : false');
      const prm = await evalJS(cdp, `(() => {
        const wing = document.querySelector('.vampire-wing');
        const csWing = wing ? getComputedStyle(wing) : null;
        const anyBtn = document.querySelector('.btn');
        const csBtn = anyBtn ? getComputedStyle(anyBtn) : null;
        const enter = document.querySelector('[data-vn-action="enter"]');
        return {
          wingAnimation: csWing ? csWing.animationName + '/' + csWing.animationDuration : 'none',
          wingAnimationNone: csWing ? (csWing.animationName === 'none' || csWing.animationDuration === '0s') : true,
          btnTransition: csBtn ? csBtn.transitionDuration : '',
          enterUsable: !!enter,
          media: matchMedia('(prefers-reduced-motion: reduce)').matches
        };
      })()`);
      check('prefers-reduced-motion : média détecté', prm.media === true);
      check('prefers-reduced-motion : animations inactives', prm.wingAnimationNone === true,
        'animation=' + prm.wingAnimation);
      check('prefers-reduced-motion : app utilisable', prm.enterUsable === true);

      // Vérification complémentaire : navigation via harness (profil complet)
    }
  } finally {
    try { process.kill(-chrome.pid, 'SIGKILL'); } catch (e) { try { chrome.kill('SIGKILL'); } catch (e2) { /* ignore */ } }
    server.close();
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }

  const failed = results.filter(r => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' vérifications passées.');
  if (failed.length) {
    console.log('ÉCHECS :');
    failed.forEach(f => console.log('  - ' + f.name + ' : ' + f.detail));
    process.exit(1);
  }
  /* Connexions keep-alive de Chromium : fermeture forcée pour
     que le processus node se termine réellement. */
  if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
  server.close();
  process.exit(0);
}

main().catch(err => { console.error('ERREUR HARNAIS :', err); process.exit(1); });
