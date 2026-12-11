import {
  GRADES, getState, currentProfile, addProfile, switchProfile, updateProfile,
  addPoints, addItem, removeItem, addQuiz, removeQuiz, gradeBucket, gradeLabel, today, daysUntil, save, exportData, importData,
} from './store.js';
import { buildDaily, quizQuestions, POINTS_PER_CORRECT, CLEAR_BONUS } from './quests.js';
import { runQuestions } from './runner.js';
import { parseImport } from './importer.js';
import { h, toast, daysLabel } from './ui.js';
import { todayTasks, completeStep, undoStep, buildSteps, migrateHomework, urgentHomework } from './planner.js';
import { homeRangeBar, itemRangeBar, openRangeSheet, rangePanel, nextTestGroup, rangeNeedsRow } from './rangebar.js';
import { startTutorial } from './tutorial.js';
import { openRescue } from './rescue.js';
import { scanButton } from './scan.js';
import { feedbackCard } from './feedback.js';
import { photosCard } from './photos.js';
import { openAsk } from './ask.js';
import { townAskButton, openTownAsk } from './townask.js';
import { openAvatarNaming } from './avatarname.js';
import { openDressup } from './dressup.js';
import { hasAvatarName, avatarName } from './avatar.js';
import { initEggs, offerEggs, piyoSay } from './eggui.js';
import { initBank } from './bankui.js';
import { initCamera, openCamera } from './cameraui.js';
import { initAlbum } from './albumui.js';
import { hasEggs, addWarmth, questSubjectFor, TUNE as EGG_TUNE } from './eggs.js';
import { currentIslandId, START as START_ISLE } from './islands.js';
import { bindControls } from './controls.js';
import { levelOf, streak, week } from './progress.js';
import { renderTimerTab, startTimer, resumeIfRunning, restoreTimers, matchRuns, kindForItem, minutesOn } from './timer.js';
import { drillRows, pointsCard, openRecommend, startDrill, progressParts, lookProgress } from './bonus.js';
import { DRILLS } from './quests.js';
import { icon } from './icons.js';
import { openGacha, stones, capsuleIcon, checkFree } from './gacha.js';
import { askAI, aiLeft, aiUsedToday, DAY_LIMIT } from './ai.js';
import { recordResults, dueForTopics, settleReview } from './review.js';
import { openTestEntry, testHistory } from './tests.js';
import { startSync } from './sync.js';
import { syncCard, openLogin, openPicker, askPin, pinField, pinFor } from './account.js';
import { openPlanChat, startCheck, summary as planSummary, PLAN_BONUS, dailyBase, extraQuestions, dailyLabel, activeExtras, stockMisses, missWork, daysToTest, ensurePool, hasPool, isKanjiRange, isTestRange, poolKey, kanjiWriteOnly, dropKanjiReads, perDayFor } from './coach.js';
import { startNotify, notifyCard } from './notify.js';
import { isAdult, todayRoutines, checkRoutine, renderRoutineTab, consultCta, openConsult, ROUTINE_POINTS } from './adult.js';
import { subjectNames, subjectColor, openSubjectEditor } from './subjects.js';
import { setStudyHooks, studyButton, openStudy, testSoon } from './study.js';
import { cardsButton } from './cards.js';
import { openStoryList } from './story.js';
import { brainCard, brainPanel } from './brain.js';
import { readBook, nextStage } from './thinking-progress.js';
import { STAGES as THINK_STAGES } from './thinking-bank.js';
import { openDiary, diaryFab } from './diary.js';
import { sortPinned, togglePin } from './pins.js';
import { mineToday, toggleMine, removeMine, renameMine, mineAdder, MINE_POINTS } from './mytodo.js';
import { aiPractice, practiceSubjects } from './challenge.js';
import { initBack } from './back.js';
import { maybeDaily1 } from './daily1.js';

const POINTS_HOMEWORK = 20;
const POINTS_TEST = 50;
const POINTS_STEP = 10;
const POINTS_PAGE = 5;   // 宿題は1ページずつなので、1ページ5
// ステップ1つのポイント
const stepPoints = (item) => (item?.type === 'homework' && item.perPage ? POINTS_PAGE : POINTS_STEP);

const panel = document.getElementById('panel');
const hud = document.getElementById('hud');
// どの勉強の画面からも押せる「ピヨ先生に しつもん」（右下）
const askFab = h('button', { class: 'ask-fab', type: 'button', hidden: true, 'aria-label': 'ピヨ先生に しつもん', onclick: () => { const p = currentProfile(); if (p) openAsk(p); } },
  h('img', { src: 'assets/icons/icon-192.png', alt: '', width: 34, height: 34 }), h('span', {}, 'しつもん'));
document.body.append(askFab);
// 下に固定の「ふりかえり」。いつでも ひらけて、スタンプと 月カレンダーが 見られる
const diaryBtn = diaryFab(() => { const p = currentProfile(); if (p) openDiary(p, () => diaryStats(p), { render: () => render(), kids: !isAdult(p) }); });
document.body.append(diaryBtn);
const bubble = document.getElementById('bubble');
const pad = document.getElementById('pad');
bindControls(pad);
let cardOpen = false;   // ホームの「きょうのカード」。ふだんは たたんで、バッジつきのマークだけ
let lastStamp = '';     // さっきスタンプをおしたマス（ポンと出す）
let listOpen = false;
let mineOpen = false;    // 「＋ TODO」で 書くところを ひらく
let mineFocus = false;   // じぶんで書いたあと、また すぐ書けるように
let lastDone = '';
const tabs = document.querySelectorAll('.tabs button');
let world = null;

// null や false の子は入れない
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
let tab = 'home';
let todoOpen = false;   // 「TODO を 書く」を ひらいている間は たたまない
let todayAll = false;   // 「やること」のリストを ぜんぶ 見せる
// 「勉強」タブの 3つ: まいにち（きょうやること・漢字・英単語・計算）／ミニゲーム（ひらめきパズル）／考える教室。
// アプリを ひらいた ときは いつも「まいにち」（すぐ 勉強を はじめられるように。2026-11-17 フミオさん）
let questView = 'daily';
let goalAdd = false;   // 「目標」タブで 入れるフォームを ひらいて見せる（ホームの ＋ ボタンから）

// 起動画面は、勉強の画面ができたらすぐ消す。3Dの草原は そのあと裏で読み込む（起動を早くするため）
const splash = document.getElementById('splash');
function hideSplash() {
  if (!splash || splash.classList.contains('gone')) return;
  splash.classList.add('gone');
  setTimeout(() => splash.remove(), 500);
}
const worldEl = document.getElementById('world');
let worldReady;
const worldLoaded = new Promise((r) => { worldReady = r; });
worldEl.classList.add('loading');
requestAnimationFrame(() => setTimeout(() => {
  hideSplash();
  // 小6は ひらくたびに「きょうの1もん」（js/daily1.js）。起動画面が 消えたら すぐ出す（3Dの草原は その うらで 読みこむ）
  { const p = currentProfile(); if (p?.tutorialDone) maybeDaily1(p, bonusDeps); }
  // 起動画面が消えて 勉強の画面が見えてから、草原を作りはじめる
  setTimeout(() => {
    import('./world.js')
      .then((m) => {
        world = m.createWorld(worldEl);
        world.setActive(tab === 'home');
        // ピヨ先生を タップすると「まちの つかいかた」を きける
        world.onTapPiyo = () => { const p = currentProfile(); if (p && !document.querySelector('.tour, .avatar-name, .egg-intro, .egg-born, .egg-plant')) openTownAsk(p); };
        // 教科の たまご: タッチで ようすを 見る・「〇〇を べんきょうする」で タイマーへ（教科を えらんだ ところから）
        initEggs(world, { isHome: () => tab === 'home' && !covered(), study: (p, subject) => studySubject(p, subject) });
        // カメラ: 理科の たまごが 孵化したら ひらく（町の 右がわの ボタン）
        initCamera(world, { isHome: () => tab === 'home' && !covered() });
        // アルバム: 社会の たまごが 孵化したら ひらく（カメラの ボタンの 下）。カメラの 写真が ページに たまる
        initAlbum({ isHome: () => tab === 'home' && !covered(), openCamera });
        initBank({ isHome: () => tab === 'home' && !covered(), say: (t) => piyoSay(t), render: () => render() });
        // 時計塔（Lv10）を タップすると 町の 時計を まわせる（空が 朝・昼・夕方・夜に かわる）
        world.onTapClock = () => { if (!document.querySelector('.tour, .avatar-name, .clock-dial, .wlevel, .egg-intro, .egg-born, .egg-plant')) import('./clockdial.js').then((m) => m.openClockDial(world)).catch(() => {}); };
        worldReady();
        requestAnimationFrame(() => worldEl.classList.replace('loading', 'ready'));
      })
      // 3D は読み込みに失敗してもアプリ自体は使えるようにする
      .catch(() => { worldEl.classList.remove('loading'); worldEl.classList.add('no-3d'); worldReady(); });
  }, 450);
}, 150));

// クエスト・タイマー・シートで草原が かくれている間は、3Dの描画を止める（電池と発熱のため）
function covered() { return document.body.classList.contains('running') || !!document.querySelector('.timer-run, .sheet'); }
let wasCovered = false;
new MutationObserver(() => {
  const c = covered();
  if (c === wasCovered) return;
  wasCovered = c;
  world?.setActive(tab === 'home' && !c);
  if (!c && tab === 'home') retryHome();   // シートを とじたら、出せなかった 名前・チュートリアルを
}).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });

// 保存まわりのお知らせ
let saveWarned = 0;
window.addEventListener('manabi-save-error', () => {
  if (Date.now() - saveWarned < 60000) return; // 1分に1回まで
  saveWarned = Date.now();
  toast('ほぞんできなかったよ。おうちの人に「せってい」の「データを書き出す」を おねがいしてね', 6000);
});
window.addEventListener('manabi-restored', () => toast('データがこわれていたので、きのうまでの分に もどしたよ', 6000));
// ほかのタブで進んだら、こちらの画面も新しくする
window.addEventListener('manabi-synced', () => { matchRuns(getState().profiles); render(); });
// ほかの端末と そろえる（ログインしているときだけ）
startSync();
window.addEventListener('manabi-sync-merged', () => toast('ほかの端末の 同じ名前の人と、進みを ひとつに まとめたよ', 5000));
// ログインしたら「だれが つかう？」
function afterLogin() {
  toast('ログインしたよ。進みを そろえたよ');
  if (getState().profiles.length > 1 || !currentProfile()) openPicker((id) => { switchProfile(id); show('home'); resumeIfRunning(currentProfile(), timerDeps); setTimeout(() => startHome(currentProfile()), 500); }, { closable: !!currentProfile() });
  else show('home');
}

// オフラインでも開けるようにする（https か localhost のときだけ動く）
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

tabs.forEach((b) => b.addEventListener('click', () => { document.body.classList.remove('menu-open'); show(b.dataset.tab); }));

// 横向き（遊ぶ画面）では、タブを左にしまっておき メニューのボタンで出す
const menuBtn = document.getElementById('menuBtn');
menuBtn.append(icon('menu'));
document.querySelectorAll('.tabs [data-ic]').forEach((el) => el.append(icon(el.dataset.ic)));
menuBtn.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  menuBtn.replaceChildren(icon(open ? 'x' : 'menu'));
});

function gain(p, n, reason, opts) {
  const before = levelOf(p).lv;
  addPoints(p, n, reason, opts);
  const after = levelOf(p).lv;
  if (after > before) {
    toast(`レベルアップ！ Lv${after}`);
    setTimeout(() => world?.celebrate(), 300);
  } else {
    toast(`+${n} ポイント！`);
  }
  world?.celebrate();
}

// 1回目で「ほんとうに？」にかわり、もう1回おすとけす
function deleteButton(onDelete) {
  let armed = false;
  const b = h('button', { class: 'link', onclick: () => {
    if (armed) { onDelete(); return; }
    armed = true;
    b.textContent = 'ほんとうにけす？';
    b.classList.add('armed');
    setTimeout(() => { armed = false; b.textContent = 'けす'; b.classList.remove('armed'); }, 3000);
  } }, 'けす');
  return b;
}

// タイマーにわたす道具
const timerDeps = {
  fill, gain, addPoints, deleteButton, render: () => render(),
  completeStepFor(item, label) {
    completeStep(item);
    lastDone = label;
    gain(currentProfile(), stepPoints(item), `${item.title}: ${label}`);
    save();
    render();
  },
  // TODO・ルーティーンを タイマーで はじめたあと「できた！」
  completeOwn(t) {
    const p = currentProfile();
    if (t.mineId) {
      if (mineToday(p).find((x) => x.id === t.mineId)?.done) { render(); return; }
      toggleMine(p, t.mineId, { gain, addPoints });
    } else if (t.routineId) {
      const r = todayRoutines(p).find((x) => x.r.id === t.routineId);
      if (r && !r.done) checkRoutine(p, r.r, { gain, addPoints, render: () => render() });
    }
    lastDone = t.stepLabel;
    render();
  },
};

// ボーナスにわたす道具（ポイントをあげたら上のバーも直す）
const bonusDeps = {
  gain: (p, n, reason, opts) => { gain(p, n, reason, opts); save(); render(); },
  render: () => render(),
  startDaily: (p) => startDaily(p),   // 作戦会議の あとに すぐ デイリーへ
  celebrate: () => world?.celebrate(),
  goTab: (t) => show(t),   // ボーナスから そのページへ
  openRecommend: () => openRecommend(currentProfile(), recommendations(currentProfile()), bonusDeps),
  // ガチャで もらった 帽子を すぐ かぶる（きせかえ）
  dressup: (p) => { show('home'); worldLoaded.then(() => openDressup(p, { world, onDone: () => render() })); },
};

// ピヨちゃんと 勉強する（デイリーの あとも つづけて とける）
const moreDeps = {
  ...bonusDeps,
  makeAI: (p, subject, n) => aiPractice(p, subject, n),
  aiSubjects: (p) => practiceSubjects(p, subjectNames(p)),
};
// 「テスト勉強をする」の きょうの分 = デイリーの パーツ
setStudyHooks({ parts: (p) => dailyParts(p), done: (p) => partsDone(p), start: (p, part) => startDaily(p, part) });

// たまごの カードの「〇〇を べんきょうする」: タイマーの 教科を その教科に して ひらく
function studySubject(p, subject) {
  if (subjectNames(p).includes(subject)) { p.timerPrefs = { ...(p.timerPrefs || {}), subject }; save(); }
  show('timer');
}

function show(next) {
  tab = next;
  tabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  render();
  if (tab === 'home') retryHome();
}

function render() {
  const p = currentProfile();
  if (!p) { askFab.hidden = true; diaryBtn.hidden = true; renderWelcome(); return; }
  // むかしの宿題（3ページで1ステップ）をページ単位に
  if (p.items.map(migrateHomework).some(Boolean)) save();
  const lv = levelOf(p);
  const st = streak(p);
  checkFree(p);   // きょうの ガチャ石・レベルアップの石
  fill(hud,
    h('div', { class: 'who', role: 'button', tabindex: 0, 'aria-label': '進み具合を 見る', onclick: () => show('todo'), onkeydown: (e) => { if (e.key === 'Enter') show('todo'); } },
      h('span', { class: 'lv' }, `Lv${lv.lv}`),
      h('span', { class: 'name' }, p.name),
      h('span', { class: 'xp', title: `あと${lv.left}でレベルアップ` }, h('i', { style: `width:${Math.round((lv.into / lv.need) * 100)}%` }))),
    h('div', { class: 'stats' },
      h('span', { class: `fire ${st.doneToday ? 'on' : ''}`, title: 'れんぞく日数' }, icon('flame'), `${st.n}`),
      h('span', { class: 'points' }, icon('sprout'), `${p.points}`),
      h('button', { class: 'bonus-btn gacha-btn', 'aria-label': 'ガチャ', onclick: () => openGacha(p, bonusDeps) },
        capsuleIcon(), stones(p) ? h('i', { class: 'badge stone' }, stones(p)) : null)),
      // 上の バーは ガチャ だけ（ポイントの お題・ひらめき パズルは「勉強」タブの 中。2026-11-17 フミオさん）
  );
  hud.hidden = false;
  askFab.hidden = tab === 'home';
  diaryBtn.hidden = tab === 'home' || tab === 'timer';
  diaryBtn.paint(p);
  document.querySelector('.tabs').hidden = false;
  // 目標が まだ ないときは「目標」タブに 印
  { const gb = document.querySelector('.tabs [data-tab="todo"]');
    gb.querySelector('.tab-badge')?.remove();
    if (!p.items.some((i) => !i.done)) gb.append(h('i', { class: 'tab-badge dot' }, '!')); }
  menuBtn.hidden = false;
  // 子どもは「勉強」、おとなは ルーティーンなので「やること」
  document.querySelector('.tabs [data-tab="quest"] .tab-name').textContent = isAdult(p) ? 'やること' : '勉強';
  document.body.dataset.tab = tab;
  if (tab !== 'home') { document.body.classList.remove('menu-open'); menuBtn.replaceChildren(icon('menu')); }
  const home = tab === 'home';
  world?.setActive(home && !covered());
  panel.hidden = home;
  bubble.hidden = !home;
  pad.hidden = !home;
  if (home) {
    renderHome(p);
    if (mineFocus) { mineFocus = false; bubble.querySelector('.mine-input')?.focus(); }
  } else if (tab === 'todo') renderTodo(p);   // タブ名は「進み具合」: 進みを見る → 目標・テスト・宿題を 決める
  else if (tab === 'quest') (isAdult(p) ? renderRoutineTab(panel, p, { gain, addPoints, deleteButton, render: () => render(), todayCard: () => [todayCard(p), pointsCard(p, bonusDeps), brainCard(p, bonusDeps)] }) : renderQuest(p));   // タブ名は「やること」: きょうの内容を 見る・足す
  else if (tab === 'timer') renderTimerTab(panel, p, timerDeps);
  else renderSettings(p);
  if (!home && mineFocus) { mineFocus = false; panel.querySelector('.mine-input')?.focus(); }
}

// ---- ようこそ（はじめての人の登録） ----------------------------------------

function renderWelcome() {
  world?.setActive(true);
  pad.hidden = true;
  hud.hidden = true;
  bubble.hidden = true;
  document.querySelector('.tabs').hidden = true;
  panel.hidden = false;
  fill(panel, profileForm('はじめまして！ピヨだよ。きみの名前と学年をおしえてね。', 'はじめる'),
    h('button', { class: 'btn', onclick: () => openLogin(afterLogin) }, icon('cloud'), ' ほかの端末で もう つかっている（ログイン）'));
}

function profileForm(message, label) {
  const name = h('input', { type: 'text', maxlength: 12, placeholder: 'なまえ', required: true });
  const grade = h('select', {}, GRADES.map((g) => h('option', { value: g.id }, g.label)));
  grade.value = 'e4';
  return h('form', { class: 'card', onsubmit: (e) => {
    e.preventDefault();
    if (!name.value.trim()) return;
    addProfile(name.value.trim(), grade.value);
    show('home');
    setTimeout(() => startHome(currentProfile()), 400);
  } },
  h('p', { class: 'lead' }, message),
  h('label', {}, 'なまえ', name),
  h('label', {}, '学年', grade),
  h('button', { class: 'btn primary', type: 'submit' }, label));
}

// ---- ホーム ----------------------------------------------------------------

// きょうやることを1列に（クエストが先頭）
function homeTasks(p) {
  const adult = isAdult(p);
  // きょうのクエストは 教科ごとの パーツ。リストには「つぎの パーツ」を出す（おすと すぐ その教科が はじまる）
  const np = adult ? null : nextPart(p);
  const parts = adult ? [] : dailyParts(p);
  const daily = { kind: 'daily', label: np ? `${np.label} ${np.n}もん` : 'きょうのクエスト', tag: parts.length > 1 ? `クエスト ${parts.filter((t) => partsDone(p)[t.id]).length}/${parts.length}` : 'まいにち', done: !!p.daily[today()] };
  const steps = [];
  todayTasks(p.items).forEach(({ item, steps: list }) => list.forEach((st) => steps.push({
    kind: 'step', item, st, label: st.label, done: st.done,
    tag: adult ? `${item.subject}・${item.type === 'test' ? '試験' : '目標'}` : `${item.subject}${item.type === 'test' ? 'テスト' : item.type === 'goal' ? '目標' : '宿題'}`,
  })));
  // じぶんで 書いた やること（TODO、いちばん うしろ）
  const mine = mineToday(p).map((m) => ({ kind: 'mine', id: m.id, label: m.text, tag: 'TODO', done: m.done }));
  // おとなは 子ども用クエストのかわりに ルーティーン
  if (adult) return sortPinned(p, [...todayRoutines(p), ...steps, ...mine]);
  // きょう提出（すぎたものも）の宿題は、クエストより先に
  const due = (t) => t.item.type === 'homework' && daysUntil(t.item.date) <= 0;
  return sortPinned(p, [...steps.filter(due), daily, ...steps.filter((t) => !due(t)), ...mine]);
}

// チェックをつける・もどす
function toggleTask(p, t) {
  if (t.kind === 'daily') { show('quest'); return; }
  if (t.kind === 'mine') {
    const was = t.done;
    toggleMine(p, t.id, { gain, addPoints });
    lastDone = was ? '' : t.label;
    render();
    return;
  }
  if (t.kind === 'routine') {
    const on = checkRoutine(p, t.r, { gain, addPoints, render: () => render() });
    lastDone = on ? t.label : '';
    render();
    return;
  }
  if (t.done) {
    if (undoStep(t.item)) addPoints(p, -stepPoints(t.item), `とりけし: ${t.item.title}`);
    lastDone = '';
  } else {
    completeStep(t.item);
    lastDone = t.label;
    gain(p, stepPoints(t.item), `${t.item.title}: ${t.label}`);
  }
  save();
  render();
}

// ピヨ先生の「きょうのおすすめ」（3つくらい）
function recommendations(p) {
  const tasks = homeTasks(p);
  const next = tasks.find((t) => !t.done);
  const recs = [];
  if (next) {
    recs.push({ ic: 'pencil', text: next.label, sub: `つぎは これ！・${next.tag}`,
      act: () => (next.kind === 'daily' ? startDaily(p) : openStep(p, next, (t) => toggleTask(p, t))) });
  } else {
    recs.push({ ic: 'party-popper', text: 'きょうの分は ぜんぶ できた！', sub: '草原で あそぼう', act: () => show('home') });
  }
  const test = p.items.filter((i) => !i.done && i.type === 'test' && daysUntil(i.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (test) {
    const total = buildSteps(test).length;
    recs.push({ ic: 'target', text: `${test.subject}テストまで ${daysLabel(daysUntil(test.date))}`, sub: `すすみ ${Math.min(total, test.stepsDone || 0)} / ${total}`, act: () => openRangeSheet(p, rangeDeps(p)) });
  }
  if (minutesOn(p, today()) < 30) recs.push({ ic: 'clock-3', text: 'タイマーで 15分 やってみよう', sub: `きょう ${minutesOn(p, today())}分`, act: () => show('timer') });
  const day = p.bonus?.days?.[today()] || {};
  const drills = isAdult(p) ? [] : DRILLS.filter((d) => !day[`drill:${d.id}`]);
  if (drills.length) {
    const d = drills[new Date().getDate() % drills.length];
    recs.push({ ic: d.ic, text: `${d.label}で ポイントをあつめよう`, sub: '5もん・ボーナス', act: () => startDrill(p, d, bonusDeps) });
  }
  return recs.slice(0, 4);
}

function renderHome(p) {
  const tasks = homeTasks(p);
  const doneCount = tasks.filter((t) => t.done).length;
  const nextTask = tasks.find((t) => !t.done);
  const st = streak(p);

  // ピヨ先生のひとこと（小さな1歩をすすめる・できたことを具体的にほめる）
  const hour = new Date().getHours();
  const hello = hour < 11 ? 'おはよう！' : hour >= 18 ? 'おかえり！' : '';
  let words;
  if (!nextTask) words = `きょうの分 ぜんぶできた！${st.n > 1 ? `${st.n}日れんぞく！` : 'すごい！'}`;
  else if (doneCount === 0) words = `${hello}${!st.doneToday && st.n > 0 ? `1こやると ${st.n + 1}日れんぞく！` : 'まずは1こだけ やってみよう'}`;
  else if (lastDone) words = `「${lastDone}」できたね！ あと${tasks.length - doneCount}こ`;
  else words = `いいちょうし！ あと${tasks.length - doneCount}こ`;
  const urgent = urgentHomework(p.items);
  const first = urgent.find((u) => u.done < u.total && u.days <= 0);
  if (first && !lastDone) words = `${first.item.title}は ${first.days < 0 ? 'ていしゅつ日を すぎてるよ' : 'きょう ていしゅつ'}！ ${first.pages.length ? `p.${first.pages[first.done]}から やろう` : 'いまから やろう'}`;

  if (isAdult(p)) {
    const left = tasks.length - doneCount;
    if (!tasks.length) words = `${hello || 'こんにちは。'}まずは ピヨと相談して、やることを決めましょう`;
    else if (!nextTask) words = `きょうの分は ぜんぶ できました。${st.n > 1 ? `${st.n}日れんぞく！` : 'おつかれさまでした'}`;
    else if (lastDone) words = `「${lastDone}」できましたね。あと${left}こ`;
    else if (doneCount === 0) words = `${hello}${!st.doneToday && st.n > 0 ? `1こやると ${st.n + 1}日れんぞく` : 'まずは1こだけ やってみましょう'}`;
    else words = `いいペースです。あと${left}こ`;
  }
  const toggle = (t) => toggleTask(p, t);

  const goBtn = nextTask
    ? h('button', { class: 'go', onclick: () => (nextTask.kind === 'daily' ? startDaily(p) : openStep(p, nextTask, toggle)) },
      h('span', { class: 'go-label' }, 'つぎは これ！', h('span', { class: 'chip' }, nextTask.tag)),
      h('span', { class: 'go-task' }, nextTask.label),
      h('span', { class: 'go-arrow', 'aria-hidden': 'true' }, icon('chevron-right')))
    : !tasks.length ? null   // まだ 何も ない（おとな）ときは「ぜんぶ おわり」と 言わない
      : h('div', { class: 'go done' }, h('span', { class: 'go-task' }, icon('party-popper'), ' きょうは ぜんぶ おわり！草原で あそぼう'));

  // 12こより多いときは 1本の バーに（細い線が ならびすぎないように）
  const segs = tasks.length > 12
    ? h('div', { class: 'segs one' }, h('i', { class: 'on', style: `width:${Math.round((doneCount / tasks.length) * 100)}%` }))
    : h('div', { class: 'segs' }, tasks.map((t) => h('i', { class: t.done ? 'on' : '' })));
  const bar = h('div', { class: 'home-bar' },
    segs,
    h('button', { class: 'count', 'aria-label': '進み具合を 見る', onclick: () => show('todo') }, `${doneCount} / ${tasks.length}`),
    h('button', { class: 'mins', onclick: () => show('timer') }, icon('clock-3'), `${minutesOn(p, today())}分`));

  const list = h('ul', { class: 'tasks' }, tasks.map((t) => h('li', { class: `task ${t.done ? 'checked' : ''}` },
    h('button', { class: 'check', 'aria-label': t.done ? 'もどす' : 'できた', onclick: () => toggle(t) }, t.done ? icon('check') : ''),
    h('button', { class: 'task-label', onclick: () => (t.kind === 'daily' ? show('quest') : openStep(p, t, toggle)) },
      h('span', { class: 'chip soft' }, t.pin ? icon('pin') : null, t.tag), ` ${t.label}`,
      t.item ? h('small', {}, ` ${daysLabel(daysUntil(t.item.date))}`) : null))));

  bubble.classList.toggle('mini', !cardOpen);
  const left = tasks.length - doneCount;   // まだ終わっていない、きょうやることの数
  const hot = urgent.some((u) => u.days <= 0);   // きょう提出（すぎたもの）がある
  fill(bubble,
    h('button', { class: `quest-mark ${hot ? 'hot' : ''} ${left ? '' : 'clear'}`, 'aria-label': left ? `きょうやること あと${left}こ` : 'きょうやること ぜんぶおわり', onclick: () => { cardOpen = true; render(); } },
      icon('book-open'),
      h('span', { class: 'quest-label' }, hot ? 'きょう ていしゅつ！' : left ? 'きょうやること' : 'ぜんぶ できた！'),
      left ? h('span', { class: 'quest-badge' }, String(left)) : null),
    townAskButton(p),   // まちづくりの つかいかたを ピヨに しつもん（たたんだ ときだけ 見える）
    // 上から: ピヨのひとこと → つぎは これ！（主役）→ きょうの進み → いそぎの宿題・テスト範囲（2026-11-09「ぱっと見 ここからやれば いいと 迷わない」）
    h('div', { class: 'card-body' },
      h('div', { class: 'coach' },
      h('button', { class: 'coach-face', 'aria-label': 'きょうのおすすめ', onclick: () => bonusDeps.openRecommend() },
        h('img', { src: 'assets/icons/icon-192.png', alt: '', width: 40, height: 40 })),
      h('p', {}, words),
      h('button', { class: 'fold', 'aria-label': 'とじる', onclick: () => { cardOpen = false; render(); } }, icon('x'))),
    h('div', { class: 'today-body' },
      isAdult(p) ? (tasks.length ? null : consultCta(p, bonusDeps)) : p.coach ? null : h('button', { class: 'plan-cta', onclick: () => openPlanChat(p, bonusDeps) },
        icon('sparkles'), h('span', {}, h('b', {}, 'はじめに ピヨ先生と 作戦会議'), h('small', {}, `進め方を いっしょに決めよう・+${PLAN_BONUS}`))),
      goBtn,
      studyButton(p, moreDeps),   // 「テスト勉強をする／勉強をする」: きょうの分と 教科を えらぶ 1まい（2026-11-15）
      bar,
      dueCard(p, urgent),
      // テスト範囲の すすみバー（タップで 教科ごと）。問題の 進みは「テスト勉強をする」の中
      homeRangeBar(p, rangeDeps(p)),
      rangeNeedsRow(p, rangeDeps(p)),  // 範囲が まだの 教科は「テスト範囲を 入れてね」
      h('details', { class: 'all-tasks', open: listOpen || null, ontoggle: (e) => { listOpen = e.target.open; } },
        h('summary', {}, 'きょうのリスト'),
        list,
        mineOpen ? mineAdder(p, { kids: !isAdult(p), render: () => { listOpen = true; mineFocus = true; render(); } }) : null,
        h('button', { class: 'btn small', 'data-tour': 'add', onclick: () => { goalAdd = !isAdult(p); show(isAdult(p) ? 'quest' : 'todo'); } }, isAdult(p) ? '＋ ルーティーン' : '＋ テスト・宿題・目標'),
        h('button', { class: 'btn small', onclick: () => { mineOpen = true; listOpen = true; mineFocus = true; render(); } }, '＋ TODO'),
        isAdult(p) ? h('button', { class: 'btn small', onclick: () => { goalAdd = true; show('todo'); } }, '＋ 目標・試験') : null),
    ),
    // 下に ついてくる「とじる」（リストを ひらいて 下へ スクロールしても 上の × が 見えなくなるので）
    cardHandle(() => { cardOpen = false; render(); })),
  );
}

// カードの下の「つまみ」: 上へ ひっぱると とじる
function cardHandle(close) {
  let y0 = null;
  const el = h('button', { class: 'card-close', type: 'button', 'aria-label': '上へひっぱってとじる' },
    h('i', { class: 'grip' }));
  el.addEventListener('pointerdown', (e) => { y0 = e.clientY; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (y0 != null) el.style.transform = `translateY(${Math.min(0, e.clientY - y0)}px)`; });
  const end = (e) => {
    if (y0 == null) return;
    const dy = e.clientY - y0; y0 = null; el.style.transform = '';
    if (dy < -30) close();   // 上へ ひっぱったときだけ（タップでは とじない）
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { y0 = null; el.style.transform = ''; });
  return el;
}

// 枠の外（草原）を ちょん と タップしても、ひらいているカードを とじる
{
  let down = null;
  document.addEventListener('pointerdown', (e) => { down = e.target.tagName === 'CANVAS' ? { x: e.clientX, y: e.clientY } : null; });
  document.addEventListener('pointerup', (e) => {
    const d = down; down = null;
    if (!d || !cardOpen || tab !== 'home' || document.body.classList.contains('wedit-on')) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;   // ドラッグ（回す）は とじない
    cardOpen = false; render();
  });
}

// いそぎの宿題（きょう・あした提出、すぎたもの）。1ページ1マスで、できたらタップしてスタンプ
function dueCard(p, list) {
  if (!list.length) return null;
  return h('div', { class: 'due-list' }, list.map((u) => {
    const { item, pages, total, done, doneToday, days } = u;
    const left = total - done;
    const head = days < 0 ? `${-days}日 すぎてる！` : days === 0 ? 'きょう ていしゅつ！' : 'あした ていしゅつ';
    const sub = left
      ? (pages.length ? `p.${pages[done]} から・あと ${left}ページ` : 'まだ おわってないよ')
      : 'ぜんぶ できた！ わすれずに だそう';
    const stamp = () => {
      const label = pages.length ? `p.${pages[done]}` : item.title;
      lastStamp = `${item.id}:${done}`;
      setTimeout(() => { lastStamp = ''; }, 700);
      toggleTask(p, { kind: 'step', item, label, done: false });
      if (done + 1 >= total) toast(`${item.title} ぜんぶ できた！`);
    };
    const undo = () => { lastStamp = ''; toggleTask(p, { kind: 'step', item, label: '', done: true }); };
    const cells = (pages.length ? pages : [null]).map((n, idx) => {
      const on = idx < done;
      const canUndo = on && idx === done - 1 && doneToday > 0;
      // スタンプは前から順に。おせるのは「つぎのマス」と「さっき押したマス（もどす）」だけ
      const tappable = idx === done || canUndo;
      return h('button', {
        disabled: !tappable,
        class: `cell ${on ? 'on' : ''} ${idx === done ? 'next' : ''} ${lastStamp === `${item.id}:${idx}` ? 'pop' : ''}`,
        'aria-label': on ? (canUndo ? `${n ?? ''} もどす` : `${n ?? ''} できた`) : `${n ?? ''} できたら タップ`,
        onclick: () => (canUndo ? undo() : idx === done ? stamp() : null),
      }, on ? icon('check') : h('span', {}, n ?? 'できた'));
    });
    return h('div', { class: `due ${days <= 0 && left ? 'hot' : ''} ${left ? '' : 'clear'}` },
      h('div', { class: 'due-head' },
        h('span', { class: 'due-when' }, head),
        h('b', { class: 'due-title' }, item.title),
        h('span', { class: 'due-count' }, `${done} / ${total}`)),
      h('p', { class: 'due-sub' }, sub),
      h('div', { class: 'cells' }, cells),
      left && pages.length ? h('button', { class: 'btn small due-timer', onclick: () => startTimer(p, { kind: kindForItem(item), subject: item.subject, item, stepLabel: `p.${pages[done]} をやる` }, timerDeps) },
        icon('clock-3'), ` p.${pages[done]} を タイマーで はじめる`) : null,
      left ? h('button', { class: 'btn small rescue-btn', onclick: () => openRescue(p, item, bonusDeps) },
        icon('message-circle'), days < 0 ? ' おくれちゃった？ ピヨ先生と そうだん' : ' まにあわなそう？ ピヨ先生と そうだん') : null,
      left ? null : h('button', { class: 'btn small primary', onclick: () => {
        item.done = true;
        gain(p, POINTS_HOMEWORK, `宿題: ${item.title}`);
        save();
        render();
      } }, 'だした！ ', icon('sprout'), `+${POINTS_HOMEWORK}`));
  }));
}

// テスト範囲バーの「つぎを タイマーで はじめる」
const rangeDeps = (p) => ({ openPlan: (ask) => { document.querySelectorAll('.sheet').forEach((s) => s.remove()); openPlanChat(p, { ...bonusDeps, ask }); }, startStep: (item, label) => startTimer(p, { kind: kindForItem(item), subject: item.subject, item, stepLabel: label }, timerDeps) });

// 1つのステップに集中する小さな画面（やったら「できた！」）
function openStep(p, t, toggle) {
  if (t.kind === 'routine') { openRoutine(p, t, toggle); return; }
  if (t.kind === 'mine') { openMine(p, t, toggle); return; }
  const close = () => sheet.remove();
  const sheet = h('div', { class: 'sheet', onclick: (e) => { if (e.target === sheet) close(); } },
    h('div', { class: 'sheet-card' },
      h('span', { class: 'chip' }, t.tag),
      h('p', { class: 'sheet-title' }, t.label),
      h('p', { class: 'sheet-sub' }, `${t.item.title}・${daysLabel(daysUntil(t.item.date))}`),
      t.done
        ? h('button', { class: 'btn', onclick: () => { close(); toggle(t); } }, 'まだだった（もどす）')
        : h('button', { class: 'btn primary big-btn', onclick: () => { close(); startTimer(p, { kind: kindForItem(t.item), subject: t.item.subject, item: t.item, stepLabel: t.label }, timerDeps); } }, icon('clock-3'), ' タイマーで はじめる'),
      t.done ? null : h('button', { class: 'btn', onclick: () => { close(); toggle(t); } }, 'もう できた！ ', icon('sprout'), '+10'),
      t.done ? null : pinButton(p, t, close),
      h('button', { class: 'link', onclick: close }, 'あとで')));
  document.body.append(sheet);
}

// ピン留め（きょう 優先したい ことを いちばん上に）ボタン
function pinButton(p, t, close) {
  return h('button', { class: 'btn', onclick: () => { close(); togglePin(p, t); toast(t.pin ? 'ピンを はずしたよ' : 'いちばん上に 出すよ'); render(); } },
    icon('pin'), t.pin ? ' ピンを はずす' : ' きょう 優先（ピン留め）');
}

// じぶんで 書いた やることの小さな画面（できた・タイマー・けす）
function openMine(p, t, toggle) {
  const close = () => sheet.remove();
  const sheet = h('div', { class: 'sheet', onclick: (e) => { if (e.target === sheet) close(); } },
    h('div', { class: 'sheet-card' },
      h('span', { class: 'chip' }, t.tag),
      h('p', { class: 'sheet-title' }, t.label),
      t.done
        ? h('button', { class: 'btn', onclick: () => { close(); toggle(t); } }, 'まだだった（もどす）')
        : h('button', { class: 'btn primary big-btn', onclick: () => { close(); toggle(t); } }, icon('check'), ' できた！ ', icon('sprout'), `+${MINE_POINTS}`),
      t.done ? null : h('button', { class: 'btn', onclick: () => { close(); startTimer(p, { stepLabel: t.label, mineId: t.id }, timerDeps); } }, icon('clock-3'), ' タイマーで はじめる'),
      h('button', { class: 'btn', onclick: () => { const v = prompt('やること を なおす', t.label); if (v != null && renameMine(p, t.id, v)) { close(); render(); } } }, icon('pencil'), ' なおす'),
      pinButton(p, t, close),
      h('button', { class: 'link', onclick: () => { close(); removeMine(p, t.id, addPoints); render(); } }, 'リストから けす'),
      h('button', { class: 'link', onclick: close }, 'とじる')));
  document.body.append(sheet);
}

// ルーティーンの小さな画面（タイマーでも、すぐ「できた」でも）
function openRoutine(p, t, toggle) {
  const close = () => sheet.remove();
  const sheet = h('div', { class: 'sheet', onclick: (e) => { if (e.target === sheet) close(); } },
    h('div', { class: 'sheet-card' },
      h('span', { class: 'chip' }, t.tag),
      h('p', { class: 'sheet-title' }, t.label),
      t.done
        ? h('button', { class: 'btn', onclick: () => { close(); toggle(t); } }, 'まだだった（もどす）')
        : h('button', { class: 'btn primary big-btn', onclick: () => { close(); toggle(t); } }, icon('check'), ' できた！ ', icon('sprout'), `+${ROUTINE_POINTS}`),
      t.done ? null : h('button', { class: 'btn', onclick: () => { close(); startTimer(p, { stepLabel: t.label, routineId: t.r.id }, timerDeps); } }, icon('clock-3'), ' タイマーで はじめる'),
      pinButton(p, t, close),
      h('button', { class: 'link', onclick: close }, 'あとで')));
  document.body.append(sheet);
}

// ---- やること（テスト・宿題） -------------------------------------------------

// n日後の日付 (YYYY-MM-DD)
function toISOin(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function renderTodo(p) {
  const adult = isAdult(p);
  const open = p.items.filter((i) => !i.done).sort((a, b) => a.date.localeCompare(b.date));
  const done = p.items.filter((i) => i.done).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);

  const card = (i) => {
    const days = daysUntil(i.date);
    const isTest = i.type === 'test';
    const isGoal = i.type === 'goal';
    const canFinish = isGoal ? days <= 0 : (!isTest || days <= 0);
    const kind = isTest ? (adult ? '試験' : 'テスト') : isGoal ? '目標' : '宿題';
    return h('li', { class: `item ${isTest ? 'test' : 'homework'} ${days < 0 && !i.done ? 'late' : ''}` },
      h('div', { class: 'item-main' },
        h('span', { class: 'chip' }, kind),
        h('span', { class: 'chip soft' }, i.subject),
        h('p', { class: 'item-title' }, i.title),
        i.range ? h('p', { class: 'item-range' }, `はんい: ${i.range}`) : null,
        !i.done ? itemRangeBar(p, i) : null,
      ),
      h('div', { class: 'item-side' },
        h('span', { class: 'days' }, i.done ? 'おわり' : daysLabel(days)),
        !i.done && canFinish ? h('button', { class: 'btn small primary', onclick: () => finish(i) }, isTest ? 'おわった！' : isGoal ? 'できた！' : 'だした！') : null,
        deleteButton(() => { removeItem(p, i.id); render(); }),
      ),
    );
  };

  const type = adult
    ? h('select', {}, h('option', { value: 'goal' }, '目標'), h('option', { value: 'test' }, '試験'))
    : h('select', {}, h('option', { value: 'test' }, 'テスト'), h('option', { value: 'homework' }, '宿題'), h('option', { value: 'goal' }, '目標'));
  const subject = h('select', {}, subjectNames(p).map((s) => h('option', { value: s }, s)));
  const title = h('input', { type: 'text', placeholder: adult ? 'れい: 簿記3級 / 英語のリスニング' : 'れい: 2学期期末テスト', required: true });
  const range = h('input', { type: 'text', placeholder: adult ? 'れい: テキスト p.1〜120（なくてもOK）' : 'れい: p.40〜52（なくてもOK）' });
  const minutes = h('select', {}, [10, 15, 20, 30, 45, 60].map((m) => h('option', { value: m }, `${m}分`)));
  minutes.value = '15';
  const date = h('input', { type: 'date', value: adult ? toISOin(30) : today(), required: true });
  const form = h('form', { class: 'card form', onsubmit: (e) => {
    e.preventDefault();
    if (!title.value.trim() || !date.value) return;
    addItem(p, { type: type.value, subject: subject.value, title: title.value.trim(), range: range.value.trim(), date: date.value, ...(adult ? { minutes: Number(minutes.value) } : {}) });
    const n = buildSteps(p.items[p.items.length - 1]).length;
    toast(`${n}こに わけたよ。ホームを見てね`);
    render();
  } },
  h('h3', {}, 'ついかする'),
  h('p', { class: 'hint' }, adult ? 'ざっくりでOK。ページを書くと、試験日まで毎日の分に分けます' : 'ざっくりでOK。ページを書くと、毎日の分にわけるよ'),
  h('div', { class: 'row' }, h('label', {}, 'しゅるい', type), h('label', {}, adult ? 'ジャンル' : 'きょうか', subject)),
  h('label', {}, 'なに？', title),
  h('label', {}, 'はんい', range),
  adult ? h('label', {}, '1日の時間（目標）', minutes) : null,
  h('label', {}, adult ? 'いつまで・試験の日' : 'しめきり・テストの日', date),
  h('button', { class: 'btn primary', type: 'submit', 'data-tour': 'submit' }, 'ついか'));

  const addOpen = goalAdd;
  goalAdd = false;
  lookProgress(p, bonusDeps);
  // いちばん近いテスト（同じ週のテストはまとめて）は テスト範囲のカードに 1教科1行で出すので、下の一覧には 出さない
  const group = adult ? null : nextTestGroup(p);
  const inGroup = new Set((group?.list || []).map((x) => x.item.id));
  const finish = (i) => {
    const kind = i.type === 'test' ? (adult ? '試験' : 'テスト') : i.type === 'goal' ? '目標' : '宿題';
    i.done = true;
    save();
    gain(p, i.type === 'homework' ? POINTS_HOMEWORK : POINTS_TEST, `${kind}: ${i.title}`);
    render();
  };
  const rangeCard = adult ? null : rangePanel(p, { ...rangeDeps(p), finish });
  const others = open.filter((i) => !inGroup.has(i.id));
  const groupItems = open.filter((i) => inGroup.has(i.id));

  // 進み具合タブ: まず 進み（レベル・時間・テスト範囲）→ 目標・テスト・宿題を 決める・なおす（きょうの内容は「やること」タブ）
  fill(panel,
    h('h2', {}, '進み具合'),
    h('div', { class: 'card prog-view' }, progressParts(p, { items: false })),
    rangeCard ? h('div', { class: 'card' }, rangeCard) : null,
    adult ? null : rescueCard(p),
    others.length ? h('h3', {}, adult ? '目標・試験' : 'テスト・宿題・目標') : null,
    others.length ? h('ul', { class: 'items' }, others.map(card)) : null,
    groupItems.length ? h('details', { class: 'fold-sec' },
      h('summary', {}, icon('pencil'), ` ${group.title}を なおす・けす`),
      h('ul', { class: 'items' }, groupItems.map(card))) : null,
    h('h3', {}, adult ? '目標を 決める' : '目標を 決める・入れる'),
    adult ? consultCta(p, bonusDeps) : planCard(p),
    h('details', { class: 'fold-add goal-add', open: addOpen || null },
      h('summary', { class: 'btn' }, icon('plus'), adult ? ' 目標・試験を いれる' : ' テスト・宿題・目標を いれる', p.items.some((i) => !i.done) ? null : h('i', { class: 'tab-badge inline' }, '!')),
      adult ? null : scanButton(p, bonusDeps),
      form),
    adult ? null : h('details', { class: 'fold-sec' }, h('summary', {}, icon('calendar-check'), ' これからの予定・実力テスト'), scheduleCard(p), scoreCard(p)),
    done.length ? h('details', { class: 'done' }, h('summary', {}, 'おわったもの'), h('ul', { class: 'items' }, done.map(card))) : null,
  );
}

// ---- クエスト ----------------------------------------------------------------

// ---- きょうのクエスト（教科ごとの パーツ） --------------------------------------------
// 長女（2026-11-09）「今日の漢字が やりたいのに 出てこない」→ テスト前に 9教科ぶんを 1つの長いクエストに まとめていたのを、
// 教科ごとの 小さな パーツに わける。漢字が いちばん先。ほかの教科の 問題づくりを またずに すぐ はじめられる。
// 1パーツ おわるごとに ポイント。ぜんぶ おわったら p.daily[きょう] に まとめて 入れる（れんぞく・ボーナスは これまでどおり）
const PART_NAME = { kanji: '漢字', english: '英単語', math: '計算' };
const PART_ORDER = { kanji: 0, english: 1, math: 2 };
function dailyParts(p) {
  const base = dailyBase(p).map((b) => ({ id: b, core: b, label: PART_NAME[b] || b, n: 3 }));
  const extras = activeExtras(p).map((x) => {
    const core = isKanjiRange(x) ? 'kanji' : /英語/.test(x.subject) ? 'english' : /数学|算数/.test(x.subject) ? 'math' : null;
    const label = core === 'kanji' ? '漢字' : x.subject;
    return { id: poolKey(x), core, x, label: `${label}${isTestRange(x) ? '（テスト範囲）' : ''}`, n: Math.max(1, perDayFor(p, x)) };
  });
  const rank = (t) => (t.core != null ? PART_ORDER[t.core] : 3);
  return [...base, ...extras].sort((a, b) => rank(a) - rank(b) || String(a.x?.until || '').localeCompare(String(b.x?.until || '')));
}
function partsDone(p) {
  const key = today();
  if (p.dailyParts?.day !== key) p.dailyParts = { day: key, done: {} };
  return p.dailyParts.done;
}
const nextPart = (p) => { if (p.daily[today()]) return null; const done = partsDone(p); return dailyParts(p).find((t) => !done[t.id]); };

// パーツの 問題をそろえる（範囲の 問題が まだなら その教科だけ 作る。漢字が 作れなければ 学年の 漢字で）
async function partQuestions(p, part) {
  const key = today();
  if (!part.x) return { qs: buildDaily(gradeBucket(p), `${p.id}:${key}:${part.id}`, [part.core], undefined, { writeOnly: kanjiWriteOnly(p) }), again: [] };
  if (!hasPool(p, part.x)) {
    toast(`${part.label}の 問題を 作り中…`, 8000);
    await ensurePool(p, part.x);
  } else ensurePool(p, part.x);   // とちゅうまでしか 作れていない 範囲は、うしろで つづきを 作る（いまある 問題で すぐ はじめる）
  // 同じ topic の 範囲が ほかの教科にも あるときに まざらないよう、教科も くらべる
  const mine = (q) => q.topic === part.x.topic && (!q.subject || q.subject === part.x.subject);
  const again = dropKanjiReads(p, dueForTopics(p, [part.x.topic]).filter(mine));
  const fresh = dropKanjiReads(p, extraQuestions(p, key)).filter((q) => mine(q) && !again.some((a) => a.prompt === q.prompt && a.big === q.big));
  if (!fresh.length && !again.length) {
    return null;   // 範囲の問題が 作れなかったときも 学年の問題には しない（テスト前に 範囲外が 出ないように）
  }
  return { qs: [...again, ...fresh], again };
}

// part を わたさなければ、まだの パーツの いちばん先（ぜんぶ おわっていたら 1つめを れんしゅう）
async function startDaily(p, part) {
  const key = today();
  const parts = dailyParts(p);
  part = part || nextPart(p) || parts[0];
  if (!part) { toast('デイリーの 問題が まだ ないよ。作戦会議で きめてね'); return; }
  const got = await partQuestions(p, part);
  if (!got) { toast(`${part.label}の 問題が まだ 作れなかった…インターネットを たしかめて もういちど おしてね`, 5000); return; }
  const againSet = new Set(got.again);
  runQuestions(part.label, got.qs, (score, total, results) => {
    settleReview(p, results.filter((r) => againSet.has(r.q)));
    recordResults(p, results.filter((r) => !againSet.has(r.q)), 'きょうのクエスト');
    stockMisses(p, results);
    stockRetry(p, results);
    const done = partsDone(p);
    if (done[part.id] || p.daily[key]) { save(); return 'れんしゅうなので ポイントはないよ'; }
    done[part.id] = { score, total };
    // 教科の たまご・たねも あたたまる（タイマーは 記録から 数えるので、ここは クエストの分だけ）
    addWarmth(p, questSubjectFor(p, part, subjectNames(p)), EGG_TUNE.questMin, `quest:${key}:${part.id}`);
    let pts = score * POINTS_PER_CORRECT;
    const all = dailyParts(p).every((t) => done[t.id]);
    if (all) {
      const sum = Object.values(done).reduce((a, r) => ({ score: a.score + r.score, total: a.total + r.total }), { score: 0, total: 0 });
      p.daily[key] = sum;
      if (sum.score === sum.total) pts += CLEAR_BONUS;
    }
    if (pts > 0) gain(p, pts, `きょうのクエスト: ${part.label}`); else save();
    render();
    return all ? `+${pts} ポイント！きょうのクエスト ぜんぶ クリア！` : `+${pts} ポイント！`;
  }, { onAbort: async (score, total, all) => {
    // とちゅうで やめても、答えた 問題は 記録する（ワークの ことばを「出した」に して、つぎは つづきから）。ポイントは パーツを おえた ときだけ
    // 書き方「テスト」の 採点まちは おわるのを まってから（まだの 答えを まちがいに しない）。採点できなかった 答えは 入れない
    await Promise.allSettled(all.map((r) => r.job).filter(Boolean));
    const results = all.filter((r) => !r.wait);
    if (!results.length) return;
    settleReview(p, results.filter((r) => againSet.has(r.q)));
    recordResults(p, results.filter((r) => !againSet.has(r.q)), 'きょうのクエスト');
    stockMisses(p, results);
    stockRetry(p, results);
    save();
    render();
  }, again: () => {
    const nx = nextPart(p);
    return nx ? { label: `つぎ: ${nx.label} ${nx.n}もん`, onClick: () => startDaily(p, nx) } : retryAgain(p);
  } });
}

// やることタブの クエストカード: パーツを ならべて、どれからでも 1タップで
function partRows(p) {
  const done = partsDone(p);
  const next = nextPart(p);
  return h('ul', { class: 'quest-list daily-parts' }, dailyParts(p).map((t) => {
    const r = done[t.id] || (p.daily[today()] ? { cleared: true } : null);   // まえの 1つの クエストで クリアずみの日
    return h('li', { class: `quest-row ${r ? 'done' : ''} ${next === t ? 'ready' : ''}`, onclick: () => startDaily(p, t), style: 'cursor:pointer' },
      h('span', { class: 'q-ic' }, icon(t.core === 'kanji' ? 'pen-line' : t.core === 'english' ? 'languages' : t.core === 'math' ? 'calculator' : 'book-open')),
      h('span', { class: 'q-main' }, h('b', {}, t.label), h('small', {}, r ? (r.cleared ? 'クリアずみ' : `${r.score} / ${r.total} せいかい`) : `${t.n}もん`)),
      r ? h('span', { class: 'q-done' }, icon('check')) : h('button', { class: `q-go ${next === t ? 'claim' : ''}`, 'aria-label': `${t.label}を はじめる` }, 'やる'));
  }));
}

// ---- まちがえた問題を その日のうちに もう一度 ----------------------------------
// きょうの デイリーで まちがえた問題を p.retry にためて、おわったあと すぐ／やることタブから もう一度。
// ぜんぶ なおせるまで くりかえせる（ポイントは なし。あしたの やりなおしにも 入っている）
const retryKey = (q) => [q.kind, q.prompt, q.big || '', q.topic || ''].join('|');
function retryList(p) {
  return p.retry?.day === today() && Array.isArray(p.retry.qs) ? p.retry.qs : [];
}
function stockRetry(p, results) {
  const have = retryList(p);
  const seen = new Set(have.map(retryKey));
  const add = results.filter((r) => !r.ok && r.q).map((r) => JSON.parse(JSON.stringify(r.q))).filter((q) => !seen.has(retryKey(q)) && seen.add(retryKey(q)));
  p.retry = { day: today(), qs: [...have, ...add] };
  save();
  return retryAgain(p);
}
const retryAgain = (p) => (retryList(p).length ? { label: `まちがえた ${retryList(p).length}もんを もう一度`, onClick: () => runRetry(p) } : null);
function runRetry(p) {
  const qs = retryList(p);
  if (!qs.length) return;
  runQuestions('まちがえた問題を もう一度', qs, (score, total, results) => {
    const left = new Set(results.filter((r) => !r.ok).map((r) => retryKey(r.q)));
    const done = new Set(results.map((r) => retryKey(r.q)));
    p.retry.qs = qs.filter((q) => left.has(retryKey(q)) || !done.has(retryKey(q)));
    save();
    render();
    return p.retry.qs.length ? `あと ${p.retry.qs.length}もん！` : 'ぜんぶ なおせたね！';
  }, { again: () => retryAgain(p) });
}

// テスト前の 見直しワーク: デイリーで まちがえた 一問一答を まとめて もういちど（テスト3日前から 目立たせる）
function missCard(p) {
  const work = missWork(p);
  if (!work.length) return null;
  const d = daysToTest(p);
  const soon = d != null && d <= 3;
  const topics = [...new Set(work.map((m) => m.q.topic))];
  return h('div', { class: `card quest${soon ? ' due-soon' : ''}` },
    h('h3', {}, icon('notebook-pen'), soon ? ` テスト${d <= 0 ? 'の日' : `まで あと${d}日`}！見直しワーク` : ' 見直しワーク'),
    h('p', {}, `デイリーで まちがえた ${work.length}もん（${topics.join('・')}）を まとめて 見直すよ。`),
    h('button', { class: soon ? 'btn primary' : 'btn', onclick: () => runQuestions('見直しワーク', work.map((m) => m.q), (score, total, results) => {
      results.forEach(({ q, ok }) => { const m = work.find((w) => w.q === q); if (m) m.ok = ok ? (m.ok || 0) + 1 : 0; });
      const pts = score * 5;
      if (pts > 0) gain(p, pts, '見直しワーク'); else save();
      render();
      return `${score} / ${total} せいかい！ +${pts} ポイント`;
    }) }, soon ? 'いますぐ 見直す' : '見直す'));
}

function renderQuest(p) {
  const key = today();
  const result = p.daily[key];

  const quizzes = p.quizzes.map((quiz) => h('li', { class: 'item' },
    h('div', { class: 'item-main' },
      h('span', { class: 'chip' }, '小テスト'),
      quiz.subject ? h('span', { class: 'chip soft' }, quiz.subject) : null,
      h('p', { class: 'item-title' }, quiz.title),
      h('p', { class: 'item-range' }, `${quiz.questions.length}もん${quiz.cleared ? '・クリアずみ' : ''}`),
    ),
    h('div', { class: 'item-side' },
      h('button', { class: 'btn small primary', onclick: () => runQuestions(quiz.title, quizQuestions(quiz), (score, total, results) => {
        recordResults(p, results, quiz.title);
        if (quiz.cleared || score * 5 < total * 4) return quiz.cleared ? 'れんしゅうなので ポイントはないよ' : '8わり せいかいで クリア！もういちどやってみよう';
        quiz.cleared = true;
        gain(p, score * POINTS_PER_CORRECT, `小テスト: ${quiz.title}`);
        render();
        return `クリア！ +${score * POINTS_PER_CORRECT} ポイント`;
      }) }, quiz.cleared ? 'もういちど' : 'やってみる'),
      deleteButton(() => { removeQuiz(p, quiz.id); render(); }),
    ),
  ));

  // 「勉強」タブ: 上に 3つの 種類（まいにち／ミニゲーム／考える教室）。2026-11-17 フミオさん「勉強するときに すぐ 始められるように」
  const kinds = [['daily', 'book-open', 'まいにち'], ['game', 'puzzle', 'ミニゲーム'], ['think', 'lightbulb', '考える教室']];
  const seg = h('div', { class: 'quest-seg', role: 'tablist', 'aria-label': '勉強の しゅるい' },
    kinds.map(([v, ic, label]) => h('button', { type: 'button', role: 'tab', class: questView === v ? 'on' : '', 'aria-selected': String(questView === v),
      onclick: () => { questView = v; render(); panel.scrollTop = 0; } }, icon(ic), h('span', {}, label))));
  if (questView === 'game') { fill(panel, h('h2', {}, '勉強'), seg, brainPanel(p, bonusDeps)); return; }
  if (questView === 'think') { fill(panel, h('h2', {}, '勉強'), seg, thinkCard(p)); return; }

  // まいにち: つぎは これ！（1タップで はじまる）→ きょうのクエスト（漢字・英単語・計算）→ もっと 5もん →
  // テスト勉強（教科を えらぶ）→ きょうの リスト → ポイントの お題 → そのほか（たたむ）
  const next = homeTasks(p).find((t) => !t.done);
  const toggle = (t) => toggleTask(p, t);
  const allDaily = !!result;
  fill(panel,
    h('h2', {}, '勉強'),
    seg,
    // おまかせ（つぎの 1つが すぐ はじまる）／じぶんで えらぶ（教科を えらぶ）の 2つ（2026-11-17 フミオさん）
    h('div', { class: 'pick-two' },
      next
        ? h('button', { class: 'go quest-go', onclick: () => (next.kind === 'daily' ? startDaily(p) : openStep(p, next, toggle)) },
          h('span', { class: 'go-label' }, icon('sparkles'), ' おまかせ'),
          h('span', { class: 'go-task' }, next.label),
          h('span', { class: 'go-arrow', 'aria-hidden': 'true' }, icon('chevron-right')))
        : h('div', { class: 'go done quest-go' }, h('span', { class: 'go-task' }, icon('party-popper'), ' きょうの分は ぜんぶ できた！')),
      isAdult(p) ? null : h('button', { class: 'self-pick', onclick: () => openStudy(p, moreDeps) },
        h('span', { class: 'go-label' }, icon('pointer'), ' じぶんで えらぶ'),
        h('span', { class: 'go-task' }, '教科を えらぶ'),
        testSoon(p)[0] ? h('small', {}, `${testSoon(p)[0].name}テスト ${daysLabel(testSoon(p)[0].days)}`) : null)),
    h('div', { class: 'card quest' },
      h('h3', {}, icon('repeat'), ' まいにちの クエスト', allDaily ? h('small', { class: 'today-left' }, ' ぜんぶ クリア！') : null),
      partRows(p),
      retryList(p).length && allDaily
        ? h('button', { class: 'btn primary', onclick: () => runRetry(p) }, icon('repeat'), ` まちがえた ${retryList(p).length}もんを もう一度`)
        : null,
      // もう 5もん（ポイント）: きょうの クエストが おわるまでは たたむ（つぎに やる ことを 1つに）
      isAdult(p) ? null : h('details', { class: 'more-drills', open: allDaily || null }, h('summary', {}, 'もっと やる（漢字・英単語・計算 5もん）'), drillRows(p, bonusDeps)),
      isAdult(p) ? null : h('button', { class: 'link', onclick: () => openPlanChat(p, bonusDeps) }, '中身を かえる（ピヨ先生と 作戦会議）')),
    missCard(p),
    todayCard(p),
    pointsCard(p, bonusDeps),
    h('details', { class: 'fold-sec' }, h('summary', {}, icon('notebook-pen'), ' 小テスト・動画・しつもん・印刷'),
    isAdult(p) ? null : h('button', { class: 'btn', onclick: () => openStoryList({ p, gain, render }) }, icon('film'), ' ながれ動画（社会・理科）'),
    cardsButton(p),
    h('h3', {}, '小テスト'),
    quizzes.length ? h('ul', { class: 'items' }, quizzes) : h('p', { class: 'empty' }, 'テスト範囲のプリントをClaudeに送ると、小テストを作ってもらえるよ。もらったコードは「せってい」の「とりこみ」に貼ってね。'),
    h('div', { class: 'card quest' },
      h('h3', {}, icon('message-circle'), ' ピヨ先生に しつもん'),
      h('p', {}, 'わからない問題を 書くか、写真で 見せてね。図で せつめい・英語の 読み上げ・英会話も できるよ'),
      h('div', { class: 'ask-quick' },
        h('button', { class: 'btn', onclick: () => openAsk(p) }, icon('camera'), ' しつもん'),
        h('button', { class: 'btn', onclick: () => openAsk(p, { mode: 'zu' }) }, icon('shapes'), ' 図で'),
        h('button', { class: 'btn', onclick: () => openAsk(p, { mode: 'yomu' }) }, icon('volume-2'), ' 読み上げ'),
        h('button', { class: 'btn', onclick: () => openAsk(p, { mode: 'talk' }) }, icon('languages'), ' 英会話')))));
}

// 「勉強」タブの「考える教室」: ピヨちゃんの考える教室（絵本の すごろく）の 入口
function thinkCard(p) {
  const book = readBook(p);
  const at = nextStage(book);
  const daily = book.stamps.filter((s) => s.day === today()).length;
  return h('div', { class: 'card quest think-card' },
    h('img', { class: 'think-piyo', src: 'assets/brain/piyo-paper.svg', alt: '', width: 70, height: 96 }),
    h('h3', {}, 'ピヨちゃんの 考える教室'),
    h('p', {}, '1問ずつ じっくり 考える 絵本の すごろく。ヒントも あるよ'),
    h('div', { class: 'think-prog' }, h('span', { class: 'rbar' }, h('i', { style: `width:${Math.round((at / THINK_STAGES) * 100)}%` })),
      h('small', {}, at >= THINK_STAGES ? 'さいごまで 読んだ！' : `${at} / ${THINK_STAGES}マス${daily ? `・きょう ${daily}もん` : ''}`)),
    h('button', { class: 'btn primary', type: 'button', onclick: async (e) => {
      const button = e.currentTarget;
      if (button.disabled) return;
      button.disabled = true;
      try {
        (await import('./thinking.js')).openThinkingClassroom(p);
        // 教室を とじたら 進みの バーを 直す
        const mo = new MutationObserver(() => { if (!document.querySelector('.thinking-overlay')) { mo.disconnect(); render(); } });
        mo.observe(document.body, { childList: true });
      } catch { toast('教室を ひらけなかったよ。もう一度 ためしてね'); } finally { button.disabled = false; }
    } }, icon('book-open'), book.introduced ? ' つづきから 考える' : ' 教室を ひらく'));
}

// きょうの ふりかえり用の まとめ（できた数・勉強の分）
function diaryStats(p) {
  const tasks = homeTasks(p);
  return { done: tasks.filter((t) => t.done).length, total: tasks.length, minutes: minutesOn(p, today()) };
}

// 「やること」のいちばん上: きょうの リスト。チェックも、書いて たすのも ここで（ホームと同じ中身）
function todayCard(p) {
  const tasks = homeTasks(p);
  const doneN = tasks.filter((t) => t.done).length;
  const toggle = (t) => toggleTask(p, t);
  const adult = isAdult(p);
  const left = tasks.length - doneN;
  const shown = todayAll ? tasks : tasks.slice(0, 6);
  return h('div', { class: 'card quest today-card' },
    h('h3', {}, `きょう ${doneN} / ${tasks.length}`, h('small', { class: 'today-left' }, tasks.length ? (left ? ` あと${left}こ` : ' ぜんぶ できた！') : '')),
    tasks.length ? h('div', { class: 'today-bar' }, h('i', { style: `width:${Math.round((doneN / tasks.length) * 100)}%` })) : null,
    tasks.length
      ? h('ul', { class: 'tasks' }, shown.map((t) => h('li', { class: `task ${t.done ? 'checked' : ''}` },
        h('button', { class: 'check', 'aria-label': t.done ? 'もどす' : 'できた', onclick: () => toggle(t) }, t.done ? icon('check') : ''),
        h('button', { class: 'task-label', onclick: () => (t.kind === 'daily' ? startDaily(p) : openStep(p, t, toggle)) },
          t.kind === 'mine' ? null : h('span', { class: 'chip soft' }, t.pin ? icon('pin') : null, t.tag), `${t.kind === 'mine' ? '' : ' '}${t.label}`,
          t.item ? h('small', {}, ` ${daysLabel(daysUntil(t.item.date))}`) : null))))
      : h('p', { class: 'empty' }, 'まだ ありません。下に 書いて たしてね'),
    tasks.length > 6 ? h('button', { class: 'link', onclick: () => { todayAll = !todayAll; render(); } }, todayAll ? 'たたむ' : `ぜんぶ見る（あと${tasks.length - 6}こ）`) : null,
    h('div', { class: 'today-write' }, mineAdder(p, { kids: !isAdult(p), render: () => { mineFocus = true; toast('リストに 入れたよ'); render(); } })),
    h('button', { class: 'link', onclick: () => { goalAdd = true; show('todo'); } }, adult ? '目標・試験を いれる（進み具合へ）' : 'テスト・宿題を いれる（進み具合へ）'));
}

// まにあわなそうな宿題（きょう・あした提出、すぎたもの）を ピヨ先生と相談
function rescueCard(p) {
  const list = urgentHomework(p.items).filter((u) => u.done < u.total);
  if (!list.length) return null;
  return h('div', { class: 'card quest' },
    h('h3', {}, icon('message-circle'), ' まにあわなそう？'),
    h('ul', { class: 'quest-list' }, list.map((u) => h('li', { class: 'quest-row' },
      h('span', { class: 'q-ic' }, icon('clipboard-list')),
      h('span', { class: 'q-main' }, h('b', {}, u.item.title), h('small', {}, `${u.days < 0 ? `${-u.days}日 すぎてる` : u.days === 0 ? 'きょう ていしゅつ' : 'あした ていしゅつ'}・あと${u.total - u.done}`)),
      h('button', { class: 'q-go', onclick: () => openRescue(p, u.item, bonusDeps) }, 'そうだん')))));
}

// これからの予定（2週間分）
function scheduleCard(p) {
  const soon = p.items.filter((i) => !i.done && daysUntil(i.date) <= 14).sort((a, b) => a.date.localeCompare(b.date));
  const kind = (i) => (i.type === 'test' ? 'テスト' : i.type === 'goal' ? '目標' : '宿題');
  return h('div', { class: 'card quest' },
    h('h3', {}, icon('calendar-check'), ' これからの予定'),
    soon.length
      ? h('ul', { class: 'sched' }, soon.map((i) => {
        const d = daysUntil(i.date);
        return h('li', { class: d <= 1 ? 'hot' : '' },
          h('span', { class: 'sched-date' }, `${Number(i.date.slice(5, 7))}/${Number(i.date.slice(8))}`),
          h('span', { class: 'chip soft' }, `${i.subject}${kind(i)}`),
          h('b', {}, i.title),
          h('small', {}, daysLabel(d)));
      }))
      : h('p', { class: 'empty' }, 'まだ 予定が ないよ。上の「いれる」から テストや宿題を 入れよう'));
}

// 実力テストの点数（入れるとボーナス。にがては「勉強する」に出る）
function scoreCard(p) {
  const hist = testHistory(p);
  return h('div', { class: 'card quest tests' },
    h('h3', {}, icon('trophy'), ' 実力テスト'),
    h('p', {}, 'テストがかえってきたら 点数を入れよう。ボーナスがもらえるよ'),
    h('button', { class: 'btn primary', onclick: () => openTestEntry(p, { gain, render }) }, '点数を入れる'),
    hist.length ? h('ul', { class: 'test-hist' }, hist.map((t) => h('li', {},
      h('span', {}, `${t.date.slice(5).replace('-', '/')} ${t.subject}`), h('b', {}, `${t.score} / ${t.total}`)))) : null);
}

// ---- せってい ----------------------------------------------------------------
// データの書き出し・もどす（保存できないとき、機種をかえるときに）
function dataCard() {
  const box = h('textarea', { class: 'data-out', rows: 3, placeholder: '書き出したデータを ここに貼ると もどせます' });
  return h('details', { class: 'card form' },
    h('summary', {}, 'データを書き出す・もどす（おうちの人むけ）'),
    h('p', {}, '「書き出す」でデータをコピーします。メモなどに貼って とっておいてください。'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: async () => {
        const raw = exportData();
        box.value = raw;
        try { await navigator.clipboard.writeText(raw); toast('コピーしたよ'); } catch (e) { box.select(); toast('下の文字を ぜんぶ コピーしてね'); }
      } }, '書き出す'),
      h('button', { class: 'btn', onclick: () => {
        if (!box.value.trim()) { toast('書き出したデータを 貼ってね'); return; }
        if (importData(box.value)) { toast('もどしたよ'); render(); } else toast('読めないデータだったよ');
      } }, 'もどす')),
    box);
}

// AI（ピヨ先生のヒント）が使えるか、おうちの人が確認するところ
// 作戦会議のまとめと、やりなおし
function planCard(p) {
  if (isAdult(p)) {
    return h('div', { class: 'card form' },
      h('h3', {}, 'ピヨと相談'),
      p.consultMemo ? h('p', { class: 'ai-status' }, p.consultMemo) : h('p', { class: 'ai-status' }, 'ルーティーンや目標を、会話で いっしょに決めます'),
      h('button', { class: 'btn', onclick: () => openConsult(p, bonusDeps) }, p.consultAt ? 'もういちど 相談する' : '相談を はじめる'));
  }
  return h('div', { class: 'card form' },
    h('h3', {}, 'ピヨ先生と 作戦会議'),
    p.coach ? planSummary(p.coach, p) : h('p', { class: 'ai-status' }, '進め方・とくい にがて・理解度チェックを、ピヨ先生と いっしょに決めます'),
    h('button', { class: p.coach ? 'btn' : 'btn primary', onclick: () => openPlanChat(p, bonusDeps) }, p.coach ? 'もういちど 作戦会議' : '作戦会議を はじめる'),
    p.coach?.check?.length ? h('button', { class: 'btn', onclick: () => startCheck(p, bonusDeps) }, '理解度チェック') : null);
}

function aiCard() {
  const status = h('p', { class: 'ai-status' }, DAY_LIMIT ? `ヒントは 1日 ${DAY_LIMIT}回まで（のこり ${aiLeft()}回）` : `AI は いま 回数の上限なし（この端末で きょう ${aiUsedToday()}回）`);
  // 今月の AI 料金（Supabase に記録した推定額。Anthropic の残高そのものではない）
  const usage = h('p', { class: 'ai-status' }, '今月の AI 料金: しらべ中…');
  askAI({ action: 'usage' }, { count: false, timeout: 8000 }).then((u) => {
    const yen = (n) => `約${Math.round(n * (u.yenPerUsd || 150)).toLocaleString('ja-JP')}円`;
    const mark = u.level === 'alert' ? '⚠️ ' : u.level === 'warn' ? '△ ' : '';
    const who = Object.entries(u.byWho || {}).sort((a, b) => b[1].usd - a[1].usd).map(([w, v]) => `${w} ${yen(v.usd)}（${v.calls}回）`).join('・');
    usage.textContent = `${mark}今月の AI 料金: ${yen(u.monthUsd)}／上限 ${yen(u.limitUsd)}（${Math.round(u.ratio * 100)}%）・月末の見込み ${yen(u.forecastUsd)}${who ? `。人ごと: ${who}` : ''}`;
  }).catch(() => { usage.textContent = '今月の AI 料金: 読みこめませんでした'; });
  return h('div', { class: 'card form' },
    h('h3', {}, 'ピヨ先生のヒント（AI）'),
    status,
    usage,
    h('button', { class: 'btn', onclick: async (e) => {
      e.target.disabled = true;
      status.textContent = 'たしかめ中…';
      try {
        const r = await askAI({ action: 'ping' }, { count: false });
        status.textContent = r.ready ? 'つながりました。ヒントが使えます' : 'まだ APIキーが 置かれていません';
      } catch (err) {
        status.textContent = `つながりませんでした（${String(err.message || err).slice(0, 60)}）`;
      }
      e.target.disabled = false;
    } }, 'つながりを たしかめる'));
}


function renderSettings(p) {
  const s = getState();
  const name = h('input', { type: 'text', maxlength: 12, value: p.name });
  const grade = h('select', {}, GRADES.map((g) => h('option', { value: g.id }, g.label)));
  grade.value = p.grade;
  const code = h('textarea', { rows: 5, placeholder: 'Claudeからもらった とりこみコードを ここに貼る' });
  const pin = pinField(p, (v) => { updateProfile(p, { pinHash: v }); render(); });

  fill(panel, 
    h('h2', {}, 'せってい'),
    h('form', { class: 'card form', onsubmit: async (e) => {
      e.preventDefault();
      if (!name.value.trim()) return;
      if (pin.box.value && pin.box.value.length !== 4) { toast('あいことばは 4けたの数字にしてね'); return; }
      const fields = { name: name.value.trim(), grade: grade.value };
      if (pin.box.value) fields.pinHash = await pinFor(p, pin.box.value);
      updateProfile(p, fields);
      toast(pin.box.value ? 'ほぞんしたよ。あいことばを わすれないでね' : 'ほぞんしたよ');
      render();
    } },
    h('h3', {}, 'じぶん'),
    h('label', {}, 'なまえ', name),
    h('div', { class: 'avatar-row' },
      h('span', {}, 'まちの 女の子', h('b', {}, hasAvatarName(p) ? avatarName(p) : 'まだ なまえが ないよ')),
      h('button', { class: 'btn small', type: 'button', onclick: () => { show('home'); worldLoaded.then(() => openAvatarNaming(p, { world, onDone: () => render() })); } }, hasAvatarName(p) ? 'かえる' : 'つける'),
      h('button', { class: 'btn small', type: 'button', onclick: () => bonusDeps.dressup(p) }, 'きせかえ')),
    h('label', {}, '学年', grade),
    pin.el,
    h('button', { class: 'btn primary', type: 'submit' }, 'ほぞん')),

    h('div', { class: 'card form' },
      h('h3', {}, isAdult(p) ? 'ジャンル' : 'きょうか'),
      h('div', { class: 'subj-preview' }, subjectNames(p).map((s) => h('span', { class: 'chip', style: `background:${subjectColor(p, s)}` }, s))),
      h('button', { class: 'btn', type: 'button', onclick: () => openSubjectEditor(p, render) }, icon('pencil'), ' へんしゅうする')),

    syncCard(afterLogin),
    notifyCard(p, { rerender: () => render() }),

    h('div', { class: 'card form' },
      h('h3', {}, 'とりこみ'),
      h('p', {}, 'テストや宿題、小テストの問題をまとめて入れられます。'),
      code,
      h('button', { class: 'btn primary', onclick: () => {
        const result = parseImport(code.value);
        if (result.error) { toast(result.error); return; }
        result.items.forEach((i) => addItem(p, i));
        result.quizzes.forEach((q) => addQuiz(p, q));
        code.value = '';
        toast(`テスト・宿題 ${result.items.length}こ、小テスト ${result.quizzes.length}こ を入れたよ`);
      } }, 'とりこむ'),
    ),

    isAdult(p) ? planCard(p) : null,   // 子どもは 勉強タブの「作戦会議」へ うつした
    feedbackCard(p, 'settings', 'v52'),
    aiCard(),
    photosCard(p),
    dataCard(),

    h('div', { class: 'card form' },
      h('h3', {}, 'つかう人をかえる'),
      h('ul', { class: 'people' }, s.profiles.map((x) => h('li', {},
        h('button', { class: `btn ${x.id === p.id ? 'primary' : ''}`, onclick: async () => { if (x.id === p.id || await askPin(x)) { switchProfile(x.id); show('home'); resumeIfRunning(currentProfile(), timerDeps); setTimeout(() => startHome(currentProfile()), 500); } } },
          `${x.name}（${gradeLabel(x)}） `, icon('sprout'), `${x.points}`, x.pinHash ? icon('lock') : null),
      ))),
      h('details', {}, h('summary', {}, 'あたらしく ついか'), profileForm('きょうだいも ここで ついかできます。', 'ついか')),
    ),
    h('button', { class: 'btn', onclick: () => { show('home'); setTimeout(() => runTutorial(p), 300); } }, 'つかいかたを もういちど見る'),
    h('p', { class: 'note' }, 'データは この端末にも 保存されます。ログインすると ほかの端末とも そろいます。'),
  );
}

// 町を ひらいたとき: 女の子に 名前が まだ なければ つける → チュートリアルが まだなら つづけて
let namingLater = false;   // 「あとで」を おしたら、この回は もう 出さない
let homePending = null;    // ほかの画面・シートで 出せなかったとき、ホームに もどったら もういちど
function retryHome() {
  const p = currentProfile();
  if (!homePending || !p || p.id !== homePending) return;
  homePending = null;
  setTimeout(() => startHome(currentProfile()), 300);
}
function startHome(p) {
  if (!p) return;
  // 名前 → チュートリアル → 教科の たまごを もらう（はじまりの島に いるとき）
  const eggsStep = () => worldLoaded.then(() => {
    if (currentProfile() !== p || hasEggs(p) || !world?.eggs || currentIslandId(p) !== START_ISLE) return;
    if (tab !== 'home' || document.body.classList.contains('running') || document.querySelector('.tour, .sheet, .avatar-name, .egg-intro')) { homePending = p.id; return; }
    offerEggs(p, () => render());
  });
  const tutorial = () => { if (!p.tutorialDone && currentProfile() === p) runTutorial(p, eggsStep); else eggsStep(); };
  if (hasAvatarName(p) || namingLater) { tutorial(); return; }
  worldLoaded.then(() => {
    if (currentProfile() !== p) return;
    if (tab !== 'home' || document.body.classList.contains('running') || document.querySelector('.tour, .sheet, .avatar-name')) { homePending = p.id; return; }
    openAvatarNaming(p, { world, onDone: (named) => { if (!named) namingLater = true; render(); setTimeout(tutorial, 300); } });
  });
}

function runTutorial(p, then) {
  if (!p) return;
  startTutorial({ show, who: hasAvatarName(p) ? avatarName(p) : '女の子', onDone: () => { updateProfile(p, { tutorialDone: true }); render(); if (then) setTimeout(then, 500); } });
}

render();
startNotify();
// お知らせを おしてひらいたとき、そのタブへ（ルーティーンなど）
const TABS = ['home', 'todo', 'quest', 'timer', 'settings'];
const openTab = (t) => { if (TABS.includes(t) && currentProfile() && !document.querySelector('.who-sheet')) show(t); };
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.type === 'open-tab') openTab(e.data.tab); });
const startTab = new URLSearchParams(location.search).get('tab');
if (startTab) { history.replaceState(null, '', location.pathname); if (getState().profiles.length === 1) openTab(startTab); }
// アプリが落ちても タイマーは つづきから（ほかの人のタイマーも、その人に かえたら つづきから）
initBack({ tab: () => tab, goHome: () => show('home'), menuBtn });   // スマホの戻るボタン
restoreTimers(getState().profiles);
resumeIfRunning(currentProfile(), timerDeps);
if (currentProfile()) setTimeout(() => startHome(currentProfile()), 1200);
// アプリに もどってきたときも、1時間 あいていて まだなら「きょうの1もん」
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const p = currentProfile();
  if (p?.tutorialDone) setTimeout(() => maybeDaily1(p, bonusDeps, { resume: true }), 600);
});
