(() => {
  'use strict';
  const KEY = 'tabisuru-drill-v1';
  const SET_SIZE = 5, PASS = 4, UNIT_MAX = 6;
  const Q = window.PD_QUESTIONS, LV = window.PD_LEVELS, SUB = window.PD_SUBJECTS, G = window.PD_GROUPS, A = window.PD_ART;
  const byId = Object.fromEntries(Q.map((q) => [q.id, q]));
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), dialog = $('#dialog');
  const img = (n, cls = '', alt = '') => `<img src="img/${n}.png" class="${cls}" alt="${alt}" decoding="async">`;

  // ---- 保存 ----
  const def = () => ({ lv: { sci: 0, soc: 0 }, unit: {}, stars: 0, review: [], settings: { vibe: true, sound: true, bgm: false, speak: false, v: 2 } });
  let st = def(), legacy = false;
  try { const r = JSON.parse(localStorage.getItem(KEY)); legacy = !!r && !(r.settings && r.settings.v); if (r) st = { ...def(), ...r, lv: { ...def().lv, ...r.lv }, unit: { ...(r.unit || {}) }, settings: { ...def().settings, ...r.settings } }; } catch (e) {}
  if (legacy) { st.settings.sound = true; st.settings.v = 2; }   // 旧版で保存された「効果音オフ」を一度だけオンに（以後は設定どおり）
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- 効果音・振動・読み上げ ----
  let actx;
  // iPhoneのマナー（消音）スイッチでも鳴らすため、最初のタップで「再生用」の音声セッションにする
  let unlocked = false;
  const unlock = () => {
    if (unlocked) return; unlocked = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { const au = document.createElement('audio'); au.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; au.loop = true; au.volume = 0.01; au.play().catch(() => {}); window.__keep = au; } catch (e) {}
    ctx();
  };
  document.addEventListener('pointerdown', unlock, { once: true, passive: true });
  document.addEventListener('touchend', unlock, { once: true, passive: true });
  const ctx = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; };
  const note = (c, f, t, d, type, vol) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05); };
  const SFX = {
    ok: [[784, 0, .16], [988, .09, .16], [1319, .18, .3]],
    ng: [[330, 0, .22], [262, .16, .34]],
    clear: [[523, 0, .18], [659, .12, .18], [784, .24, .18], [1047, .36, .5], [784, .36, .5]],
    tick: [[880, 0, .06]]
  };
  const beep = (kind) => {
    if (!st.settings.sound) return;
    const c = ctx(); if (!c) return;
    const k = kind === true ? 'ok' : kind === false ? 'ng' : kind, t = c.currentTime;
    (SFX[k] || []).forEach(([f, d, len]) => note(c, f, t + d, len, k === 'ng' ? 'triangle' : k === 'tick' ? 'sine' : 'triangle', k === 'tick' ? 0.07 : 0.17));
  };
  // かんたんなBGM（オルゴール風。設定でオン）
  let bgmTimer = null, bgmStep = 0;
  const SCALE = [523, 587, 659, 784, 880, 1047, 880, 784, 659, 587];
  const bgmStart = () => {
    if (bgmTimer || !st.settings.bgm) return;
    const c = ctx(); if (!c) return;
    bgmTimer = setInterval(() => { const cc = actx; if (!cc || document.hidden) return; const t = cc.currentTime; const f = SCALE[(bgmStep * 3 + (bgmStep >> 2)) % SCALE.length]; note(cc, f, t, 0.9, 'sine', 0.035); if (bgmStep % 4 === 0) note(cc, f / 2, t, 1.4, 'sine', 0.03); bgmStep++; }, 520);
  };
  const bgmStop = () => { clearInterval(bgmTimer); bgmTimer = null; };
  const buzz = (ok) => { if (st.settings.vibe && navigator.vibrate) navigator.vibrate(ok ? 120 : [120, 80, 120]); };
  const tts = 'speechSynthesis' in window;
  const stopSpeak = () => { try { tts && speechSynthesis.cancel(); } catch (e) {} };
  const speak = (text) => { if (!tts) return; stopSpeak(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.95; speechSynthesis.speak(u); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  const stopListen = () => { try { rec && rec.abort(); } catch (e) {} rec = null; };

  // ---- 単元 ----
  const unitQs = (u) => u.ids.map((id) => byId[id]).filter(Boolean);
  const unitRight = (u) => new Set((st.unit[u.id] || {}).right || []);
  const unitRatio = (u) => { const n = u.ids.length; return n ? unitRight(u).size / n : 0; };
  const starsOf = (u) => { const r = unitRatio(u); return r >= 1 ? 3 : r >= 2 / 3 ? 2 : r > 0 ? 1 : 0; };
  const starHtml = (n) => `<span class="stars" aria-label="星${n}">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  const groupStars = (g) => Math.round(g.units.reduce((a, u) => a + starsOf(u), 0) / g.units.length);
  const findUnit = (id) => { for (const g of G) for (const u of g.units) if (u.id === id) return { g, u }; return null; };
  const unitSet = (u) => {
    const done = unitRight(u);
    const rank = (q) => (done.has(q.id) ? 2 : 1) - (q.weak ? 0.5 : 0);
    return shuffle(unitQs(u)).sort((x, y) => rank(x) - rank(y)).slice(0, UNIT_MAX);
  };
  const stageLabel = (s) => LV[Math.min(st.lv[s], LV.length - 1)];

  // ---- 画面の遷移 ----
  let run = null, view = 'home', viewArg = null;
  const go = (name, arg) => { stopSpeak(); stopListen(); view = name; viewArg = arg; window.scrollTo(0, 0); ({ home, soc, units, quiz, feedback, result, records })[name](arg); };

  const header = (cls, title, back, chip, deco) => `<div class="hd ${cls}">${deco || ''}<button class="back" data-go="${back}" aria-label="もどる">‹</button><span class="ttl">${title}</span>${chip ? `<span class="chip">${esc(chip)}</span>` : ''}</div>`;

  function home() {
    run = null;
    const revN = st.review.filter((id) => byId[id]).length;
    main.innerHTML = `
      <div class="hero">${img('home_hero', '', 'たびするドリル')}<button class="gear" data-nav="settings" aria-label="設定">⚙</button></div>
      <div class="stack">
        <button class="pill sci" data-start="sci"><span class="ic">${img('ic_sci')}</span><span class="tx">理科<small>いまの段階：${stageLabel('sci')}</small></span><span class="chev">›</span></button>
        <button class="pill soc" data-go="soc"><span class="ic">${img('ic_soc')}</span><span class="tx">社会<small>時代べつ・ステップ学習</small></span><span class="chev">›</span></button>
      </div>
      <div class="mini">
        <button class="pill k" data-go="records"><span class="ic">${img('ic_kiroku')}</span><span class="tx">きろく</span></button>
        <button class="pill f" data-review ${revN ? '' : 'disabled style="opacity:.6"'}><span class="ic">${img('ic_fuku')}</span><span class="tx">復習${revN ? '' : ''}</span></button>
      </div>
      <div class="foot"><span>集めた星 ★ ${st.stars}</span>${revN ? `<span>復習 ${revN}問</span>` : ''}<a href="guide.html">遊び方</a><a href="credits.html">画像の出典</a></div>`;
  }

  function soc() {
    run = null;
    const weakN = Q.filter((q) => q.era && q.weak).length;
    const rows = G.map((g) => {
      const ic = g.icon ? `<span class="ic">${img(g.icon)}</span>` : `<span class="ic">${A.sceneOf(g.scene)}</span>`;
      return `<button class="row" style="background:${g.color}" data-group="${g.key}">${ic}<span class="nm ${g.name.length > 6 ? 'sm' : ''}">${g.name}</span>${starHtml(groupStars(g))}<span class="chev">›</span></button>`;
    }).join('');
    main.innerHTML = `${header('soc', '📖 社会', 'home', '', img('hd2', 'deco'))}
      <div class="list">${rows}
        <button class="row" style="background:#fffaf0" data-start="soc"><span class="ic" style="width:60px"></span><span class="nm">ステップ学習<small>${stageLabel('soc')}の段階（地理・公民など）</small></span><span class="chev">›</span></button>
        <button class="row" style="background:#fffaf0" data-weak><span class="ic" style="width:60px"></span><span class="nm">にがて印の問題<small>${weakN}問</small></span><span class="chev">›</span></button>
      </div>`;
  }

  function units(key) {
    run = null;
    const g = G.find((x) => x.key === key) || G[0];
    const deco = g.key === 'edo' ? img('hd3', 'deco') : '';
    const us = g.units.map((u) => {
      const ic = u.icon ? img(u.icon) : A.sceneOf(u.scene);
      const n = unitQs(u).length, ok = unitRight(u).size;
      return `<button class="unit" data-unit="${u.id}"><span class="ic">${ic}</span><span class="nm">${u.name}<small>${ok} / ${n}問せいかい</small></span>${starHtml(starsOf(u))}</button>`;
    }).join('');
    const bottom = g.key === 'edo' ? `<div class="btm">${img('edo_bottom')}</div>` : `<div class="btm" style="height:130px;position:relative"><div class="scene" style="height:120px;margin:0">${A.sceneOf(g.units[0].scene || g.scene)}</div></div>`;
    main.innerHTML = `<div class="hd" style="background:${g.color}">${deco}<button class="back" data-go="soc" aria-label="もどる">‹</button><span class="ttl">${g.name}</span></div>
      <div class="list" style="gap:10px">${us}</div>${bottom}`;
  }

  // ---- 出題 ----
  function start(s, mode, items, unitId) {
    if (!items.length) return home();
    run = { s, mode, items, i: 0, ok: 0, starsGot: 0, wrong: [], locked: false, order: [], unitId: unitId || null, retry: false, last: null };
    go('quiz');
  }
  const startStage = (s) => start(s, 'stage', shuffle(Q.filter((q) => q.s === s && q.lv === st.lv[s])).slice(0, SET_SIZE));
  const startReview = () => start(null, 'review', shuffle(st.review.filter((id) => byId[id]).map((id) => byId[id])).sort((x, y) => (y.weak || 0) - (x.weak || 0)).slice(0, SET_SIZE));
  const startWeak = () => start('soc', 'weak', shuffle(Q.filter((q) => q.era && q.weak)).slice(0, SET_SIZE));
  const startUnit = (id) => { const f = findUnit(id); if (f) start('soc', 'unit', unitSet(f.u), id); };

  function sceneFor(q) {
    if (q.s === 'sci') return A.scene(q);
    if (q.era === 'edo' || q.era === 'azuchi' || q.id === 'his-edo-1') return img('q_scene');
    return A.scene(q);
  }

  function quiz() {
    const q = run.items[run.i];
    run.locked = false; run.order = shuffle([0, 1, 2]);
    const chip = run.mode === 'unit' ? findUnit(run.unitId).g.name : run.mode === 'review' ? '復習' : run.mode === 'weak' ? 'にがて' : q.era ? '歴史' : LV[q.lv];
    const n = run.items.length;
    const dots = Array.from({ length: n }, (_, k) => `<span class="dot ${k < run.i ? 'on' : ''}"><i></i></span>`).join('');
    const back = run.mode === 'unit' ? 'unit' : run.mode === 'stage' && q.s === 'soc' ? 'soc' : 'home';
    main.innerHTML = `${header(q.s, `${q.s === 'soc' ? '📖' : '🔎'} ${SUB[q.s].name}`, back, chip)}
      <div class="route"><span class="fl">🚩</span><div class="dots">${dots}</div><span class="cnt">${run.i + 1}/${n}</span></div>
      <div class="bubble">${q.img ? `<img class="qimg" src="${esc(q.img)}" alt="${esc(q.imgAlt || '')}">` : ''}<h2 id="qtext" class="${q.q.length > 48 ? 'long' : q.q.length > 26 ? 'mid' : ''}">${esc(q.q)}</h2></div>
      <div class="scene" aria-hidden="true">${sceneFor(q)}</div>
      <div class="choices" id="choices">${run.order.map((o, k) => `<button class="ch c${k}" data-pick="${k}"><b>${k + 1}</b><span>${esc(q.c[o])}</span></button>`).join('')}</div>
      <div id="fb" aria-live="polite"></div>
      <div class="tools">${st.settings.speak && tts ? '<button class="tool" data-reread>🔊 もう一度きく</button>' : ''}${SR ? '<button class="tool" data-voice>🎤 声で答える</button>' : ''}</div>
      <div class="corner">${img(q.s === 'sci' ? 'h_read' : 'h_think')}<button class="quit" data-go="home">やめて表紙へ</button></div>`;
    if (st.settings.speak) readQuestion();
  }

  function readQuestion() {
    if (!run || run.locked) return;
    const q = run.items[run.i];
    speak(q.q + '。' + run.order.map((o, k) => `${k + 1}番、${q.c[o]}。`).join(''));
  }

  function pick(k) {
    if (!run || run.locked || view !== 'quiz') return;
    run.locked = true; stopListen(); stopSpeak();
    const q = run.items[run.i], chosen = run.order[k], ok = chosen === q.a;
    buzz(ok); beep(ok);
    if (!run.retry) {
      if (ok) {
        run.ok++; run.starsGot++; st.stars++; st.review = st.review.filter((id) => id !== q.id);
        if (q.era) { const f = G.flatMap((g) => g.units).filter((u) => u.ids.includes(q.id)); f.forEach((u) => { const e = st.unit[u.id] = st.unit[u.id] || { right: [], pass: false }; if (!e.right.includes(q.id)) e.right.push(q.id); }); }
      } else { run.wrong.push(q.id); if (!st.review.includes(q.id)) st.review.push(q.id); }
      save();
    }
    run.last = { q, ok, retried: run.retry };
    go('feedback');
  }

  function feedback() {
    const { q, ok, retried } = run.last;
    const last = run.i + 1 >= run.items.length;
    const ans = q.c[q.a];
    const pieces = ok ? ['p1', 'p2', 'p3'].map((p, k) => `<img class="p" src="img/${p}.png" alt="" style="--dx:${(k - 1) * 70}px;--dy:${-50 - (k % 2) * 28}px;--rot:${(k - 1) * 40}deg;left:${20 + k * 36}%;top:${10 + (k % 2) * 8}%;animation-delay:${k * 0.06}s">`).join('') : '';
    main.innerHTML = `<div class="fb" style="padding-top:18px">
      ${img(ok ? 'ok_ribbon' : 'ng_ribbon', 'rib', ok ? 'せいかい' : 'ざんねん')}
      <div class="ch-img ${ok ? 'hop' : 'lie'}">${ok ? img('h_happy') + pieces : img('h_lie')}</div>
      <div class="say">${ok ? '' : `<b>正解は ${esc(ans)} だよ。</b><br>`}${esc(q.e)}</div>
      <div class="acts">${ok || retried ? '' : '<button class="go y" data-retry>↻ もう一度とく</button>'}<button class="go" data-next>${last ? '結果を見る' : 'つぎの問題へ'} ›</button></div>
      <div class="btm" style="margin-top:14px">${img(ok ? 'ok_bottom' : 'ng_bottom')}</div></div>`;
    if (st.settings.speak) speak((ok ? '正解。' : `不正解。正解は${ans}。`) + q.e);
    $('[data-next]').focus();
  }

  function retry() { if (!run) return; run.retry = true; go('quiz'); }
  function next() {
    if (!run) return;
    run.retry = false;
    if (++run.i >= run.items.length) return go('result');
    go('quiz');
  }

  function result() {
    const r = run, n = r.items.length, perfect = r.ok === n && n > 0;
    let msg = '', again = '';
    if (r.mode === 'stage') {
      if (r.ok >= PASS && st.lv[r.s] < LV.length - 1) { st.lv[r.s]++; save(); msg = `🎉 進級！ 「${stageLabel(r.s)}」に進みます。`; }
      else if (r.ok >= PASS) msg = '🏆 最高の段階をクリア！ このまま挑戦をくり返せます。';
      else msg = `あと${PASS - r.ok}問で進級です。解説を読んで、もう一度挑戦しよう。`;
      again = `<button class="go" data-start="${r.s}">もう一度 ›</button>`;
    } else if (r.mode === 'unit') {
      const f = findUnit(r.unitId), need = Math.ceil(n * 0.75), e = st.unit[r.unitId] = st.unit[r.unitId] || { right: [], pass: false };
      if (r.ok >= need) { const first = !e.pass; e.pass = true; save(); msg = first ? `🎉 「${f.u.name}」クリア！ ★` : `「${f.u.name}」をまた突破！`; }
      else msg = `あと${need - r.ok}問で「${f.u.name}」クリアです。解説を読んで、もう一度挑戦しよう。`;
      again = `<button class="go" data-unit="${r.unitId}">もう一度 ›</button>`;
    } else if (r.mode === 'weak') { msg = r.wrong.length ? 'にがて問題は、くり返すと身につくよ。まちがえた問題は復習にたまりました。' : 'にがて問題をぜんぶ正解！すごい！'; again = '<button class="go" data-weak>もう一度 ›</button>'; }
    else msg = r.wrong.length ? 'まだ復習が必要な問題が残っています。' : '復習した問題はぜんぶ正解！';
    const revN = st.review.filter((id) => byId[id]).length;
    const toList = r.mode === 'unit' ? `<button class="go y" data-group="${findUnit(r.unitId).g.key}">単元いちらん</button>` : r.mode === 'weak' || (r.mode === 'stage' && r.s === 'soc') ? '<button class="go y" data-go="soc">社会へ</button>' : '';
    main.innerHTML = `<div class="res">
      <div class="big-img">${perfect ? img('h_burst') : img(r.ok >= n / 2 ? 'h_happy' : 'h_wave', '', '')}</div>
      <h2>${perfect ? '✨ ぜんぶ せいかい！ ✨' : '結果'}</h2>
      <div class="paper"><div class="metrics"><div><b>${r.ok} / ${n}</b><small>正解</small></div><div><b>★ ${r.starsGot}</b><small>今回の星</small></div><div><b>★ ${st.stars}</b><small>ぜんぶの星</small></div></div></div>
      <div class="note">${msg}</div>
      <div class="acts">${again}${revN ? `<button class="go y" data-review>復習 ${revN}問</button>` : ''}${toList}<button class="go y" data-go="home">表紙へ</button></div></div>`;
    beep(r.ok >= Math.ceil(n * 0.75) ? 'clear' : 'ng');
  }

  function records() {
    run = null;
    const rows = G.map((g) => `<div class="unit" style="min-height:48px"><span class="nm">${g.name}<small>${g.units.map((u) => `${u.name} ${starsOf(u)}★`).join('・')}</small></span>${starHtml(groupStars(g))}</div>`).join('');
    main.innerHTML = `${header('soc', '📊 きろく', 'home')}
      <div class="paper" style="margin:16px 18px"><div class="metrics"><div><b>★ ${st.stars}</b><small>集めた星</small></div><div><b>${stageLabel('sci')}</b><small>理科</small></div><div><b>${stageLabel('soc')}</b><small>社会ステップ</small></div></div></div>
      <div class="sec">社会 時代べつ</div><div class="list" style="gap:8px">${rows}</div>
      <div class="acts"><button class="link" data-reset>進度をリセット</button></div>`;
  }

  // ---- 設定 ----
  function settings() {
    const row = (k, t, extra) => `<label><span>${t}${extra || ''}</span><input type="checkbox" data-set="${k}" ${st.settings[k] ? 'checked' : ''}></label>`;
    dialog.innerHTML = `<h2>設定</h2>
      ${row('vibe', '振動で知らせる', navigator.vibrate ? '' : '<br><small>この端末では使えません</small>')}
      ${row('sound', '効果音')}
      ${row('bgm', 'BGM（やさしい音楽）')}
      ${row('speak', '問題を読み上げる', tts ? '' : '<br><small>この端末では使えません</small>')}
      <p style="font-size:13px;color:var(--ink2)">声で答えるときは、問題画面の「🎤 声で答える」を押したときだけマイクを使います。</p>
      <div class="acts"><button class="go" data-close>とじる</button></div>`;
    dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
  }

  // ---- 声で答える ----
  const KAN = { 'いち': 1, '一': 1, '1': 1, 'に': 2, '二': 2, '2': 2, 'さん': 3, '三': 3, '3': 3 };
  function parseVoice(text, q) {
    const t = text.replace(/\s/g, '').replace(/[１２３]/g, (c) => '１２３'.indexOf(c) + 1).replace(/[。、！？]/g, '');
    const hits = new Set();
    for (const [w, n] of Object.entries(KAN)) if (new RegExp(`^(${w})(ばん|番)?$`).test(t) || new RegExp(`(${w})(ばん|番)`).test(t)) hits.add(n - 1);
    run.order.forEach((o, k) => { const names = [q.c[o]].concat(o === q.a ? (q.alt || []) : []); if (names.some((n) => { const c = n.replace(/\s/g, ''); return t === c || (c.length >= 2 && (t.includes(c) || (c.includes(t) && t.length >= 2))); })) hits.add(k); });
    return hits.size === 1 ? [...hits][0] : -1;
  }
  function voice() {
    if (!run || run.locked) return;
    if (!SR) return say('この端末では声の回答が使えません。タップで答えてね。');
    stopSpeak(); stopListen();
    const q = run.items[run.i];
    rec = new SR(); rec.lang = 'ja-JP'; rec.interimResults = false; rec.maxAlternatives = 3;
    const my = rec; let got = false;
    say('🎤 聞いています… 「2番」や答えの言葉を話してね');
    rec.onresult = (e) => {
      got = true;
      const alt = [...e.results[0]], best = alt[0];
      if (best.confidence && best.confidence < 0.5) return say('よく聞き取れませんでした。もう一度「🎤 声で答える」を押してね。');
      let k = -1; for (const a of alt) { k = parseVoice(a.transcript, q); if (k >= 0) break; }
      if (k < 0) return say(`「${esc(best.transcript)}」…どれか決められませんでした。もう一度どうぞ。`);
      pick(k);
    };
    rec.onerror = (e) => { got = true; say(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'マイクが使えません。タップで答えてね。' : e.error === 'no-speech' ? '声が聞こえませんでした。もう一度どうぞ。タップでも答えられます。' : '声の認識がうまくいきませんでした。タップで続けられます。'); };
    rec.onend = () => { if (rec === my) rec = null; if (!got && run && !run.locked) say('声が聞こえませんでした。もう一度どうぞ。タップでも答えられます。'); };
    try { rec.start(); } catch (e) { say('声の認識を始められませんでした。タップで続けてね。'); }
  }
  function say(html) { const f = $('#fb'); if (f && run && !run.locked) f.innerHTML = `<div class="msg">${html}</div>`; }

  // ---- イベント ----
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (st.settings.bgm) bgmStart();
    if (d.pick === undefined && !t.hasAttribute('data-set')) beep('tick');
    if (d.go) return go(d.go === 'unit' ? 'units' : d.go, d.go === 'unit' && run && run.unitId ? findUnit(run.unitId).g.key : undefined);
    if (d.nav === 'settings') return settings();
    if (d.start) return startStage(d.start);
    if (d.group) return go('units', d.group);
    if (d.unit) return startUnit(d.unit);
    if (t.hasAttribute('data-weak')) return startWeak();
    if (t.hasAttribute('data-review')) return t.disabled ? undefined : startReview();
    if (d.pick !== undefined) return pick(+d.pick);
    if (t.hasAttribute('data-next')) return next();
    if (t.hasAttribute('data-retry')) return retry();
    if (t.hasAttribute('data-reread')) return readQuestion();
    if (t.hasAttribute('data-voice')) return voice();
    if (t.hasAttribute('data-close')) return dialog.close ? dialog.close() : dialog.removeAttribute('open');
    if (t.hasAttribute('data-reset') && confirm('集めた星・進度・復習をリセットします。よろしいですか？')) { const s = st.settings; st = def(); st.settings = s; save(); go('home'); }
  });
  dialog.addEventListener('change', (e) => { const k = e.target.dataset.set; if (!k) return; st.settings[k] = e.target.checked; save(); if (!e.target.checked && k === 'speak') stopSpeak(); if (e.target.checked && k === 'sound') beep('ok'); if (k === 'bgm') { e.target.checked ? bgmStart() : bgmStop(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSpeak(); stopListen(); bgmStop(); } else if (st.settings.bgm) bgmStart(); });
  window.addEventListener('pagehide', () => { stopSpeak(); stopListen(); });

  go('home');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
