/* 式が1問ずつパッと出るアプリ（明治図書2冊目 No.20・21・22 共通） */
(() => {
  'use strict';

  const MODES = {
    tashizan: { no: '20', title: 'たし算' },
    hikizan:  { no: '21', title: 'ひき算' },
    hikeru:   { no: '22', title: '一の位、引ける？引けない？' },
  };
  const mode = document.body.dataset.mode || '';
  const root = mode ? '../' : './';

  /* ---------- 音（Web Audio で合成・開いたときは鳴らない） ---------- */
  let ac = null;
  let soundOn = false;
  const ctx = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
  function tone(freq, dur, { type = 'sine', vol = 0.18, at = 0, slide = 0 } = {}) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + at;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SE = {
    flip()  { if (!soundOn) return; tone(880, 0.09, { type: 'triangle', vol: 0.12, slide: 1.25 }); },
    show()  { if (!soundOn) return; tone(660, 0.12, { type: 'sine', vol: 0.14 }); },
    tap()   { if (!soundOn) return; tone(520, 0.06, { type: 'triangle', vol: 0.10 }); },
    ok()    { if (!soundOn) return; tone(784, 0.12, { vol: 0.16 }); tone(1175, 0.2, { vol: 0.14, at: 0.09 }); },
    miss()  { if (!soundOn) return; tone(196, 0.16, { type: 'square', vol: 0.05, slide: 0.85 }); },
    batsu() { if (!soundOn) return; tone(330, 0.08, { type: 'triangle', vol: 0.12 }); tone(262, 0.1, { type: 'triangle', vol: 0.12, at: 0.13 }); },
  };

  /* ---------- 小道具 ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('book02.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('book02.' + k, JSON.stringify(v)); } catch (e) {} },
  };
  const ICON = {
    menu: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path class="wave" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="off-line" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    batsu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  };

  /* ============================================================
     メニュー（book02/ を開いたとき）
     ============================================================ */
  if (!mode) {
    document.title = '算数アプリ';
    document.body.classList.add('menu');
    const tate = '<span class="ex col"><span></span><span>1</span><span>3</span><span>−</span><span></span><span>8</span><span class="bar"></span></span>';
    const menu = h(`<main id="menu"><div class="items">
      <a href="20/"><span class="ex">9 + 4</span><span class="lbl">たし算</span><span class="no">No.20</span></a>
      <a href="21/"><span class="ex">14 − 9</span><span class="lbl">ひき算</span><span class="no">No.21</span></a>
      <a href="22/">${tate}<span class="lbl">一の位、<br>引ける？引けない？</span><span class="no">No.22</span></a>
    </div></main>`);
    document.body.appendChild(menu);
    return;
  }

  document.title = MODES[mode].title;

  /* ============================================================
     問題をつくる
     ============================================================ */
  function makeDeck() {
    const list = [];
    if (mode === 'tashizan') {
      // くり上がりのある 1けた＋1けた（教科書どおり、大きい数に小さい数をたす形＝後ろの数を分ける）
      for (let a = 2; a <= 9; a++) for (let b = 2; b <= a; b++) if (a + b >= 11) list.push({ a, b });
      return shuffle(list);
    }
    if (mode === 'hikizan') {
      // くり下がりのある 十いくつ − 1けた
      for (let m = 11; m <= 18; m++) for (let s = 2; s <= 9; s++) if (s > m % 10) list.push({ m, s });
      return shuffle(list);
    }
    // hikeru：引ける問題と引けない問題を同じ数ずつ混ぜる
    const can = [], cannot = [];
    for (let m = 11; m <= 19; m++) for (let s = 1; s <= 9; s++) {
      (m % 10 >= s ? can : cannot).push({ m, s, can: m % 10 >= s });
    }
    shuffle(can); shuffle(cannot);
    const n = Math.min(can.length, cannot.length, 16);
    const half = [];
    // 同じ種類が3回より多く続かないように並べる
    const pool = shuffle(can.slice(0, n).concat(cannot.slice(0, n)));
    let run = 0, last = null;
    while (pool.length) {
      let i = pool.findIndex((q) => !(run >= 3 && q.can === last));
      if (i < 0) i = 0;
      const q = pool.splice(i, 1)[0];
      run = q.can === last ? run + 1 : 1; last = q.can;
      half.push(q);
    }
    return half;
  }
  const keyOf = (q) => JSON.stringify(q);
  let deck = [], prevKey = '';
  function nextQ() {
    if (!deck.length) {
      deck = makeDeck();
      if (keyOf(deck[0]) === prevKey && deck.length > 1) deck.push(deck.shift());
    }
    const q = deck.shift(); prevKey = keyOf(q); return q;
  }

  /* ============================================================
     画面
     ============================================================ */
  document.body.insertAdjacentHTML('beforeend', `
    <div id="tools">
      <a class="tool" id="btnMenu" href="${root}" aria-label="メニュー">${ICON.menu}</a>
      <div class="seg" role="group" aria-label="答え方">
        <button id="segFlip" type="button">めくる</button>
        <button id="segBtn" type="button">ボタン</button>
      </div>
      <button class="tool" id="btnAuto" type="button" aria-label="自動で次へ"></button>
      <button class="tool muted" id="btnSound" type="button" aria-label="音">${ICON.sound}</button>
      <button class="tool" id="btnFull" type="button" aria-label="画面いっぱい">${ICON.full}</button>
    </div>
    <main id="play">
      <div id="card"></div>
      <div id="pad"></div>
    </main>
    <div id="autoBar"></div>`);
  const card = $('#card'), pad = $('#pad'), bar = $('#autoBar');

  /* ---------- 問題の描き方 ---------- */
  let q = null;      // いまの問題
  let step = 0;      // めくった回数
  let steps = 0;     // その問題で めくれる回数
  let stage = '';    // ボタン型：いま何を聞いているか
  let busy = false;

  function draw() {
    if (mode === 'tashizan') {
      const r = q.a + q.b - 10, p = 10 - q.a;
      steps = 2;
      card.innerHTML = `<div class="yoko"><div class="row">
        <span class="t">${q.a}</span><span class="op">+</span>
        <span class="t">${q.b}<span class="under reveal" data-s="1">${p}と${r}</span></span>
        <span class="eq" data-s="2"><span>=</span><span class="acc">${q.a + q.b}</span></span>
      </div></div>`;
    } else if (mode === 'hikizan') {
      steps = 2;
      card.innerHTML = `<div class="yoko"><div class="row">
        <span class="t">${q.m}</span><span class="op">−</span>
        <span class="t">${q.s}<span class="under reveal" data-s="1">${10 - q.s}</span></span>
        <span class="eq" data-s="2"><span>=</span><span class="acc">${q.m - q.s}</span></span>
      </div></div>`;
    } else {
      steps = q.can ? 1 : 2;
      const ones = q.m % 10;
      card.innerHTML = `<div class="tate"><div class="g">
          <span></span><span>1</span><span>${ones}</span>
          <span>−</span><span></span><span>${q.s}</span>
          <span class="bar"></span>
          <span class="ans reveal" data-s="${q.can ? 1 : 9}">${q.m - q.s}</span>
        </div>
        ${q.can ? '' : `<div class="batsu" data-s="1"><svg viewBox="0 0 30 90"><path d="M4 8 L26 82"/><path d="M26 8 L4 82"/></svg></div>
        <div class="pair reveal" data-s="2">${10 - q.s}</div>`}
      </div>`;
    }
  }
  function showUpTo(n) {
    card.querySelectorAll('[data-s]').forEach((el) => { if (+el.dataset.s <= n) el.classList.add('show'); });
  }

  /* ---------- めくる ---------- */
  function advance() {
    if (busy) return;
    if (step < steps) {
      step++;
      showUpTo(step);
      if (mode === 'hikeru' && !q.can && step === 1) { SE.batsu(); card.classList.add('shake'); setTimeout(() => card.classList.remove('shake'), 450); }
      else SE.show();
      armAuto();
    } else {
      newQuestion();
    }
  }
  function newQuestion() {
    busy = true;
    card.classList.add('out');
    setTimeout(() => {
      q = nextQ(); step = 0; draw();
      card.classList.remove('out'); card.classList.add('in');
      void card.offsetWidth;
      card.classList.remove('in');
      buildPad();
      SE.flip();
      busy = false;
      armAuto();
    }, 200);
  }

  /* ---------- ボタンで答える ---------- */
  function buildPad() {
    pad.classList.remove('lock');
    if (!btnMode) { pad.innerHTML = ''; return; }
    if (mode === 'hikeru') {
      stage = 'judge';
      pad.innerHTML = `<button class="wide" data-v="can" type="button">引ける</button>
                       <button class="wide" data-v="cannot" type="button">${ICON.batsu}<span>引けない</span></button>`;
    } else {
      stage = 'num';
      digits();
    }
  }
  function digits() {
    pad.innerHTML = Array.from({ length: 9 }, (_, i) => `<button data-v="${i + 1}" type="button">${i + 1}</button>`).join('');
  }
  function rightAnswer() {
    if (mode === 'tashizan') return String(q.a + q.b - 10);      // 10と□で1□ の□
    if (mode === 'hikizan') return String(q.m - q.s);
    if (stage === 'judge') return q.can ? 'can' : 'cannot';
    return String(10 - q.s);                                     // ペアの数
  }
  function answer(v, el) {
    if (busy || pad.classList.contains('lock')) return;
    SE.tap();
    if (v !== rightAnswer()) {
      SE.miss();
      if (el) { el.classList.remove('ng'); void el.offsetWidth; el.classList.add('ng'); setTimeout(() => el.classList.remove('ng'), 450); }
      return;
    }
    if (el) el.classList.add('ok');
    if (mode === 'hikeru' && stage === 'judge' && !q.can) {
      // 引けない → バツを出して、ペアの数を聞く
      step = 1; showUpTo(1); SE.batsu();
      card.classList.add('shake'); setTimeout(() => card.classList.remove('shake'), 450);
      pad.classList.add('lock');
      setTimeout(() => { stage = 'pair'; pad.classList.remove('lock'); digits(); }, 550);
      return;
    }
    step = steps; showUpTo(steps); SE.ok();
    pad.classList.add('lock');
    setTimeout(newQuestion, 1100);
  }
  pad.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) answer(b.dataset.v, b); });

  /* ---------- 自動で次へ（めくる のときだけ） ---------- */
  const SPEEDS = [0, 3, 2, 1.2];        // 1回めくるまでの秒数（0＝自動なし）
  let speedIdx = store.get('speed', 0);
  let autoTimer = 0;
  function armAuto() {
    clearTimeout(autoTimer);
    bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)';
    const sec = SPEEDS[speedIdx];
    if (!sec || btnMode || !q) return;
    void bar.offsetWidth;
    bar.style.transition = `transform ${sec}s linear`; bar.style.transform = 'scaleX(1)';
    autoTimer = setTimeout(advance, sec * 1000);
  }
  function paintAuto() {
    const b = $('#btnAuto'), sec = SPEEDS[speedIdx];
    b.classList.toggle('on', !!sec);
    b.innerHTML = sec ? `<span class="txt">${sec}秒</span>` : ICON.play;
  }
  $('#btnAuto').addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % SPEEDS.length; store.set('speed', speedIdx); paintAuto(); SE.tap(); armAuto();
  });

  /* ---------- 答え方の切りかえ ---------- */
  let btnMode = store.get('btnMode', false);
  function paintMode() {
    document.body.classList.toggle('btnmode', btnMode);
    $('#segFlip').classList.toggle('on', !btnMode);
    $('#segBtn').classList.toggle('on', btnMode);
  }
  function setMode(v) {
    if (btnMode === v) return;
    btnMode = v; store.set('btnMode', v); paintMode(); SE.tap();
    step = 0; draw(); buildPad(); armAuto();
  }
  $('#segFlip').addEventListener('click', () => setMode(false));
  $('#segBtn').addEventListener('click', () => setMode(true));

  /* ---------- 音・画面いっぱい ---------- */
  const btnSound = $('#btnSound');
  btnSound.addEventListener('click', () => {
    soundOn = !soundOn; btnSound.classList.toggle('muted', !soundOn); btnSound.classList.toggle('on', soundOn);
    if (soundOn) { ctx(); SE.show(); }
  });
  const btnFull = $('#btnFull');
  const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFull) btnFull.style.display = 'none';
  function toggleFull() {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  }
  btnFull.addEventListener('click', toggleFull);

  /* ---------- さわらないと道具が消える ---------- */
  let idleTimer = 0;
  function wake() {
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('idle'), 3000);
  }
  ['pointermove', 'pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));

  /* ---------- めくる：画面をタップ・キー ---------- */
  card.addEventListener('click', () => { if (!btnMode) advance(); });
  $('#play').addEventListener('click', (e) => { if (!btnMode && e.target === e.currentTarget) advance(); });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'f' || k === 'F') { if (canFull) toggleFull(); return; }
    if (k === 'm' || k === 'M') { btnSound.click(); return; }
    if (!btnMode && (k === ' ' || k === 'Enter' || k === 'ArrowRight')) { e.preventDefault(); advance(); return; }
    if (btnMode) {
      if (/^[1-9]$/.test(k)) { const b = pad.querySelector(`[data-v="${k}"]`); if (b) answer(k, b); }
      else if (stage === 'judge' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
        const v = k === 'ArrowLeft' ? 'can' : 'cannot'; answer(v, pad.querySelector(`[data-v="${v}"]`));
      }
    }
  });

  /* ---------- はじめ ---------- */
  paintMode(); paintAuto();
  q = nextQ(); draw(); buildPad(); armAuto(); wake();
})();
