(() => {
  'use strict';
  const KEY = 'tabisuru-drill-v1';
  const SET_SIZE = 5, PASS = 4;
  const Q = window.PD_QUESTIONS, LV = window.PD_LEVELS, SUB = window.PD_SUBJECTS;
  const byId = Object.fromEntries(Q.map((q) => [q.id, q]));
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), dialog = $('#dialog');

  // ---- 保存 ----
  const def = () => ({ lv: { sci: 0, soc: 0 }, era: {}, stars: 0, review: [], settings: { vibe: true, sound: false, speak: false } });
  let st = def();
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r) st = { ...def(), ...r, lv: { ...def().lv, ...r.lv }, era: { ...(r.era || {}) }, settings: { ...def().settings, ...r.settings } }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  // ---- 部品 ----
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NUM = ['①', '②', '③'];

  // ---- 効果音・振動・読み上げ ----
  let actx;
  const beep = (ok) => {
    if (!st.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      (ok ? [[660, 0], [880, 0.12]] : [[220, 0], [180, 0.15]]).forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = ok ? 'sine' : 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.18, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.18);
        o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.2);
      });
    } catch (e) {}
  };
  const buzz = (ok) => { if (st.settings.vibe && navigator.vibrate) navigator.vibrate(ok ? 120 : [120, 80, 120]); };
  const tts = 'speechSynthesis' in window;
  const stopSpeak = () => { try { tts && speechSynthesis.cancel(); } catch (e) {} };
  const speak = (text, done) => {
    if (!tts) { done && done(); return; }
    stopSpeak();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.95;
    if (done) { u.onend = done; u.onerror = done; }
    speechSynthesis.speak(u);
  };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  const stopListen = () => { try { rec && rec.abort(); } catch (e) {} rec = null; };

  // ---- 状態 ----
  let run = null;
  const stage = (s) => LV[Math.min(st.lv[s], LV.length - 1)];

  // ---- 画面 ----
  const go = (name, arg) => { stopSpeak(); stopListen(); window.scrollTo(0, 0); ({ home, quiz, result, guide, eras })[name](arg); };

  function home() {
    run = null;
    const revN = st.review.filter((id) => byId[id]).length;
    const A = window.PD_ART;
    const card = (s) => `<button class="subject ${SUB[s].cls}" data-start="${s}"><span class="art">${s === 'soc' ? A.haniwa() : A.rabbit()}</span><strong>${SUB[s].name}</strong><small>いまの段階：${stage(s)}<br>${st.lv[s] + 1} / ${LV.length} 段階</small><span class="arrow">›</span></button>`;
    main.innerHTML = `
      <section class="hero"><svg class="scene" viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${A.snowScene().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg><div class="title"><span class="micro">TABI × STUDY</span><h1>たびするドリル</h1></div><div class="pals">${A.haniwa()}${A.rabbit()}</div></section>
      <div class="section"><h2>教科をえらぶ</h2><span class="muted">5問で1セット。4問以上正解で次の段階へ。</span></div>
      <div class="cards">${card('sci')}${card('soc')}</div>
      <button class="wide" data-nav="eras"><span class="art">${A.haniwa()}</span><span><strong>社会｜れきし 時代べつ</strong><small>縄文から令和まで・${Object.values(st.era).filter((x) => x.clear).length} / ${window.PD_ERAS.length} 時代クリア</small></span><span class="arrow">›</span></button>
      <div class="section"><h2>きろく</h2></div>
      <div class="paper"><div class="metrics"><div><b>★ ${st.stars}</b><small>集めた星</small></div><div><b>${stage('sci')}</b><small>理科</small></div><div><b>${stage('soc')}</b><small>社会</small></div></div></div>
      <div class="section row"><h2>復習</h2><span class="muted">まちがえた問題 ${revN}問</span></div>
      <div class="actions"><button class="primary" data-review ${revN ? '' : 'disabled'}>まちがえた問題を復習する</button></div>`;
  }

  const pickEra = (era, weakOnly) => {
    const done = new Set((st.era[era] || {}).right || []);
    const pool = Q.filter((q) => q.era === era);
    const rank = (q) => (weakOnly ? (q.weak ? 0 : 9) : (done.has(q.id) ? 2 : 1) - (q.weak ? 0.5 : 0));
    return shuffle(pool).sort((x, y) => rank(x) - rank(y)).slice(0, SET_SIZE);
  };
  function buildSet(s, mode) {
    if (mode === 'review') return shuffle(st.review.filter((id) => byId[id]).map((id) => byId[id])).sort((x, y) => (y.weak || 0) - (x.weak || 0)).slice(0, SET_SIZE);
    return shuffle(Q.filter((q) => q.s === s && q.lv === st.lv[s])).slice(0, SET_SIZE);
  }

  function start(s, mode, items) {
    items = items || buildSet(s, mode);
    if (!items.length) return home();
    run = { s, mode, items, i: 0, ok: 0, starsGot: 0, wrong: [], locked: false, order: [], era: null };
    go('quiz');
  }

  function startEra(era, weakOnly) {
    let items;
    if (weakOnly) {
      items = shuffle(Q.filter((q) => q.era && q.weak && (!era || q.era === era))).slice(0, SET_SIZE);
    } else items = pickEra(era, false);
    if (!items.length) return go('eras');
    start('soc', weakOnly ? 'weak' : 'era', items);
    run.era = weakOnly ? (era || null) : era;
  }

  function eras() {
    run = null;
    const A = window.PD_ART;
    const weakN = Q.filter((q) => q.era && q.weak).length;
    main.innerHTML = `
      <div class="section"><h2>れきし 時代べつ</h2><span class="muted">時代をえらんで5問。4問以上でクリア。</span></div>
      <div class="eras">${window.PD_ERAS.map((e) => {
        const tot = Q.filter((q) => q.era === e.key).length, ok = ((st.era[e.key] || {}).right || []).length, clr = (st.era[e.key] || {}).clear;
        return `<button class="era ${clr ? 'clear' : ''}" data-era="${e.key}"><span class="thumb">${A.sceneOf(e.key)}</span><span class="nm"><strong>${e.name}</strong><small>${clr ? '★ クリア ・ ' : ''}${ok} / ${tot}問</small></span></button>`;
      }).join('')}</div>
      <div class="actions"><button class="primary" data-weak="">にがて印の問題だけ（${weakN}問）</button><button class="link" data-nav="home">表紙へ</button></div>`;
  }

  function quiz() {
    const q = run.items[run.i];
    run.locked = false;
    run.order = shuffle([0, 1, 2]);
    const subj = SUB[q.s];
    const A = window.PD_ART;
    main.innerHTML = `
      <section class="quiz">
        <div class="band ${q.s}"><svg class="scene" viewBox="0 0 360 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${A.scene(q).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg><span class="tag">${subj.name}・${q.era ? '歴史' : LV[q.lv]}${run.mode === 'review' ? '・復習' : run.mode === 'weak' ? '・にがて' : ''}</span><div class="guide-ch" id="guide">${q.s === 'soc' ? A.haniwa() : A.rabbit()}</div></div>
        <div class="row"><span class="count">${run.i + 1} / ${run.items.length}</span><span class="trail" aria-label="獲得した星">${'★'.repeat(run.starsGot) || '☆'}</span></div>
        <progress max="${run.items.length}" value="${run.i}"></progress>
        <div class="qcard"><h2 id="qtext">${esc(q.q)}</h2></div>
        <div id="choices">${run.order.map((o, k) => `<button class="choice" data-pick="${k}"><b>${k + 1}</b>${esc(q.c[o])}</button>`).join('')}</div>
        <div id="fb" aria-live="polite"></div>
        <div class="actions" id="tools"></div>
        <div class="actions"><button class="link" data-nav="home">やめて表紙へ</button></div>
      </section>`;
    const tools = $('#tools');
    const btns = [];
    if (st.settings.speak && tts) btns.push('<button class="link" data-reread>🔊 もう一度きく</button>');
    if (SR) btns.push('<button class="link" data-voice>🎤 声で答える</button>');
    tools.innerHTML = btns.join('');
    if (st.settings.speak) readQuestion();
  }

  function readQuestion() {
    if (!run || run.locked) return;
    const q = run.items[run.i];
    speak(q.q + '。' + run.order.map((o, k) => `${k + 1}番、${q.c[o]}。`).join(''));
  }

  function pick(k) {
    if (!run || run.locked) return;
    run.locked = true; stopListen(); stopSpeak();
    const q = run.items[run.i], chosen = run.order[k], ok = chosen === q.a, right = run.order.indexOf(q.a);
    document.querySelectorAll('.choice').forEach((b, idx) => { b.disabled = true; if (idx === right) b.classList.add('good'); else if (idx === k) b.classList.add('bad'); });
    buzz(ok); beep(ok);
    if (ok) { run.ok++; run.starsGot++; st.stars++; st.review = st.review.filter((id) => id !== q.id); if (q.era) { const e = st.era[q.era] = st.era[q.era] || { right: [], clear: false }; if (!e.right.includes(q.id)) e.right.push(q.id); } }
    else { run.wrong.push(q.id); if (!st.review.includes(q.id)) st.review.push(q.id); }
    save();
    const last = run.i + 1 >= run.items.length;
    $('#fb').innerHTML = `<div class="feedback"><strong>${ok ? '⭕ せいかい！ ★' : '✕ ざんねん'}</strong><p>${ok ? '' : `正解は ${right + 1}番「${esc(q.c[q.a])}」。`}${esc(q.e)}</p></div>`;
    $('#tools').innerHTML = `<button class="primary" data-next>${last ? '結果を見る' : '次へ'}</button>`;
    $('.trail').textContent = '★'.repeat(run.starsGot) || '☆';
    reaction(ok, q.s);
    if (st.settings.speak) speak((ok ? '正解。' : `不正解。正解は${right + 1}番。`) + q.e);
    $('[data-next]').focus();
  }

  function reaction(ok, subj) {
    const g = $('#guide'); if (g) g.classList.add(ok ? 'hop' : 'lie');
    if (!ok) return;
    cheer(subj === 'soc' ? 3 : 2, subj);
  }
  function cheer(n, subj) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const A = window.PD_ART, box = document.createElement('div'); box.className = 'stage';
    for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'pop'; d.style.left = (12 + (76 / n) * i + Math.random() * 8) + '%'; d.style.animationDelay = (i * 0.1) + 's'; d.innerHTML = subj === 'sci' ? A.rabbit() : A.haniwa(); box.append(d); }
    document.body.append(box); setTimeout(() => box.remove(), 1800);
  }

  function next() {
    if (!run || !run.locked) return;
    run.locked = false;
    if (++run.i >= run.items.length) return go('result');
    go('quiz');
  }

  function result() {
    const r = run, n = r.items.length;
    let msg = '', up = false;
    if (r.mode === 'normal') {
      if (r.ok >= PASS && st.lv[r.s] < LV.length - 1) { st.lv[r.s]++; up = true; save(); msg = `🎉 進級！ 「${stage(r.s)}」に進みます。`; }
      else if (r.ok >= PASS) msg = '🏆 最高の段階をクリア！ このまま挑戦をくり返せます。';
      else msg = `あと${PASS - r.ok}問で進級です。解説を読んで、もう一度挑戦しよう。`;
    } else if (r.mode === 'era') {
      const nm = window.PD_ERAS.find((e) => e.key === r.era).name, e = st.era[r.era] = st.era[r.era] || { right: [], clear: false };
      if (r.ok >= PASS) { const first = !e.clear; e.clear = true; save(); msg = first ? `🎉 「${nm}」クリア！ ★` : `「${nm}」をまた突破！`; }
      else msg = `あと${PASS - r.ok}問で「${nm}」クリアです。解説を読んで、もう一度挑戦しよう。`;
    } else if (r.mode === 'weak') msg = r.wrong.length ? 'にがて問題は、くり返すと身につくよ。まちがえた問題は復習にたまりました。' : 'にがて問題をぜんぶ正解！すごい！';
    else msg = r.wrong.length ? 'まだ復習が必要な問題が残っています。' : '復習した問題はぜんぶ正解！';
    const revN = st.review.filter((id) => byId[id]).length;
    const perfect = r.ok === n && n > 0;
    const A = window.PD_ART, ch = (r.s || r.items[0].s) === 'soc' ? A.haniwa : A.rabbit;
    main.innerHTML = `
      <section class="quiz big">
        <div class="big-ch ${perfect ? 'party' : ''}">${ch()}</div>
        <h2>${perfect ? '✨ ぜんぶ せいかい！ ✨' : '結果'}</h2>
        <div class="paper"><div class="metrics"><div><b>${r.ok} / ${n}</b><small>正解</small></div><div><b>★ ${r.starsGot}</b><small>今回の星</small></div><div><b>★ ${st.stars}</b><small>ぜんぶの星</small></div></div></div>
        <div class="feedback"><strong>${msg}</strong>${(r.mode === 'normal' && !up && r.ok < PASS) || (r.mode === 'era' && r.ok < PASS) ? '<p>復習だけではクリアできません。4問以上を目指そう。</p>' : ''}</div>
        <div class="actions">
          ${r.mode === 'review' ? '' : r.mode === 'era' ? `<button class="primary" data-era="${r.era}">もう5問</button>` : r.mode === 'weak' ? `<button class="primary" data-weak="${r.era || ''}">もう5問</button>` : `<button class="primary" data-start="${r.s}">もう5問</button>`}
          ${r.mode === 'era' || r.mode === 'weak' ? '<button class="primary" data-nav="eras">時代いちらん</button>' : ''}
          ${revN ? `<button class="primary" data-review>復習する（${revN}問）</button>` : ''}
          <button class="link" data-nav="home">表紙へ</button>
        </div>
      </section>`;
    beep(r.ok >= PASS);
    if (perfect) cheer(8, (r.s || r.items[0].s));
  }

  function guide() {
    location.href = 'guide.html';
  }

  // ---- 設定 ----
  function settings() {
    const row = (k, t, extra) => `<label><span>${t}${extra || ''}</span><input type="checkbox" data-set="${k}" ${st.settings[k] ? 'checked' : ''}></label>`;
    dialog.innerHTML = `<h2>設定</h2>
      ${row('vibe', '振動で知らせる', navigator.vibrate ? '' : '<br><small>この端末では使えません</small>')}
      ${row('sound', '効果音')}
      ${row('speak', '問題を読み上げる', tts ? '' : '<br><small>この端末では使えません</small>')}
      <p class="muted">声で答えるときは、問題画面の「🎤 声で答える」を押したときだけマイクを使います。</p>
      <div class="actions"><button class="link" data-reset>進度をリセット</button><button class="primary" data-close>とじる</button></div>`;
    dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
  }

  // ---- 声で答える ----
  const KAN = { 'いち': 1, '一': 1, '1': 1, 'に': 2, '二': 2, '2': 2, 'さん': 3, '三': 3, '3': 3 };
  function parseVoice(text, q) {
    const t = text.replace(/\s/g, '').replace(/[１２３]/g, (c) => '１２３'.indexOf(c) + 1).replace(/[。、！？]/g, '');
    const hits = new Set();
    for (const [w, n] of Object.entries(KAN)) {
      if (new RegExp(`^(${w})(ばん|番)?$`).test(t) || new RegExp(`(${w})(ばん|番)`).test(t)) hits.add(n - 1);
    }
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
      const alt = [...e.results[0]];
      const best = alt[0];
      if (best.confidence && best.confidence < 0.5) return say('よく聞き取れませんでした。もう一度「🎤 声で答える」を押してね。');
      let k = -1; for (const a of alt) { k = parseVoice(a.transcript, q); if (k >= 0) break; }
      if (k < 0) return say(`「${esc(best.transcript)}」…どれか決められませんでした。もう一度どうぞ。`);
      pick(k);
    };
    rec.onerror = (e) => { got = true; say(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'マイクが使えません。タップで答えてね。' : e.error === 'no-speech' ? '声が聞こえませんでした。もう一度どうぞ。タップでも答えられます。' : '声の認識がうまくいきませんでした。タップで続けられます。'); };
    rec.onend = () => { if (rec === my) rec = null; if (!got && run && !run.locked) say('声が聞こえませんでした。もう一度どうぞ。タップでも答えられます。'); };
    try { rec.start(); } catch (e) { say('声の認識を始められませんでした。タップで続けてね。'); }
  }
  function say(html) { const f = $('#fb'); if (f && run && !run.locked) f.innerHTML = `<div class="feedback"><p>${html}</p></div>`; }

  // ---- イベント ----
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.nav === 'home') return go('home');
    if (t.dataset.nav === 'eras') return go('eras');
    if (t.dataset.era) return startEra(t.dataset.era, false);
    if (t.hasAttribute('data-weak')) return startEra(t.dataset.weak || null, true);
    if (t.dataset.nav === 'settings') return settings();
    if (t.dataset.start) return start(t.dataset.start, 'normal');
    if (t.hasAttribute('data-review')) return start(null, 'review');
    if (t.dataset.pick !== undefined) return pick(+t.dataset.pick);
    if (t.hasAttribute('data-next')) return next();
    if (t.hasAttribute('data-reread')) return readQuestion();
    if (t.hasAttribute('data-voice')) return voice();
    if (t.hasAttribute('data-close')) return dialog.close ? dialog.close() : dialog.removeAttribute('open');
    if (t.hasAttribute('data-reset') && confirm('集めた星・進度・復習をリセットします。よろしいですか？')) { const s = st.settings; st = def(); st.settings = s; save(); dialog.close(); go('home'); }
  });
  dialog.addEventListener('change', (e) => { const k = e.target.dataset.set; if (!k) return; st.settings[k] = e.target.checked; save(); if (!e.target.checked && k === 'speak') stopSpeak(); if (e.target.checked && k === 'sound') beep(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSpeak(); stopListen(); } });
  window.addEventListener('pagehide', () => { stopSpeak(); stopListen(); });

  home();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
