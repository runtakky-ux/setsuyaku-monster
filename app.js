/* 節約モンスター 画面の動き */
(function () {
  'use strict';
  var SM = window.SM;
  var TEST_DATE = SM.testDate(location.search);
  var IS_TEST = !!TEST_DATE;
  var STORE_KEY = IS_TEST ? SM.KEY_TEST : SM.KEY;   // テスト中は本番と別の保存場所
  var TODAY = TEST_DATE || SM.jstToday();
  var state = load();
  var openDay = null; // 履歴で開いている日

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function yen(n) { return n.toLocaleString('ja-JP') + '円'; }
  function num(n) { return n.toLocaleString('ja-JP'); }
  function md(d) { var p = d.split('-'); var w = '日月火水木金土'[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; return (+p[1]) + '/' + (+p[2]) + '（' + w + '）'; }
  function ymd(d) { var p = d.split('-'); return (+p[0]) + '/' + (+p[1]) + '/' + (+p[2]); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function load() {
    try { var raw = localStorage.getItem(STORE_KEY); return raw ? SM.sanitize(JSON.parse(raw)) : SM.fresh(); }
    catch (e) { return SM.fresh(); }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
    catch (e) { alertBox('保存できませんでした', 'ブラウザの保存領域が使えません。プライベートブラウズを切ってお試しください。'); return false; }
  }
  function displayName() { return state.name || 'モンスター'; }

  /* ---------- モンスターの絵（SVGの図形だけ） ---------- */
  function monsterSvg(i) {
    var eyes = '<circle cx="82" cy="98" r="7" fill="#222"/><circle cx="118" cy="98" r="7" fill="#222"/><circle cx="84" cy="96" r="2.5" fill="#fff"/><circle cx="120" cy="96" r="2.5" fill="#fff"/>';
    var mouth = '<path d="M90 118 Q100 128 110 118" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>';
    var s = '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + SM.FORM_NAMES[i] + '">';
    s += '<ellipse cx="100" cy="184" rx="60" ry="8" fill="#000" opacity=".12"/>';
    if (i === 0) {
      s += '<ellipse cx="100" cy="112" rx="52" ry="68" fill="#fff6dc" stroke="#d9c48f" stroke-width="3"/>';
      s += '<circle cx="80" cy="90" r="9" fill="#9ad3a8"/><circle cx="118" cy="128" r="12" fill="#9ad3a8"/><circle cx="112" cy="76" r="6" fill="#9ad3a8"/>';
      s += '<path d="M62 120 l12 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l12 8" stroke="#d9c48f" stroke-width="3" fill="none"/>';
    } else if (i === 1) {
      s += '<path d="M40 170 Q40 70 100 64 Q160 70 160 170 Z" fill="#7cc99a" stroke="#3f8f60" stroke-width="3"/>';
      s += eyes + mouth;
    } else if (i === 2) {
      s += '<path d="M70 70 L62 36 L86 62 Z" fill="#f0a020"/><path d="M130 70 L138 36 L114 62 Z" fill="#f0a020"/>';
      s += '<ellipse cx="70" cy="172" rx="16" ry="9" fill="#3f8f60"/><ellipse cx="130" cy="172" rx="16" ry="9" fill="#3f8f60"/>';
      s += '<path d="M36 168 Q34 60 100 56 Q166 60 164 168 Z" fill="#4fb07a" stroke="#2f7d5b" stroke-width="3"/>';
      s += eyes + mouth + '<circle cx="70" cy="114" r="7" fill="#f7a6a6" opacity=".7"/><circle cx="130" cy="114" r="7" fill="#f7a6a6" opacity=".7"/>';
    } else {
      s += '<path d="M42 110 Q4 70 14 40 Q40 70 56 84 Z" fill="#8e7cc3" stroke="#5e4b9a" stroke-width="3"/>';
      s += '<path d="M158 110 Q196 70 186 40 Q160 70 144 84 Z" fill="#8e7cc3" stroke="#5e4b9a" stroke-width="3"/>';
      s += '<path d="M72 62 L60 22 L90 54 Z" fill="#f0a020"/><path d="M128 62 L140 22 L110 54 Z" fill="#f0a020"/>';
      s += '<ellipse cx="70" cy="174" rx="18" ry="9" fill="#2f6e8f"/><ellipse cx="130" cy="174" rx="18" ry="9" fill="#2f6e8f"/>';
      s += '<path d="M34 170 Q30 52 100 48 Q170 52 166 170 Z" fill="#4aa3c9" stroke="#2f6e8f" stroke-width="3"/>';
      s += '<ellipse cx="100" cy="146" rx="34" ry="20" fill="#d6f0fa"/>';
      s += eyes + mouth + '<path d="M86 40 l6 -14 l8 10 l8 -10 l6 14 Z" fill="#ffd54f" stroke="#c9a000" stroke-width="2"/>';
    }
    return s + '</svg>';
  }

  /* ---------- モンスターの絵（コマリンの画像。読めないときは上のSVG） ---------- */
  function monsterArt(i) {
    return '<img class="mon-img" src="img/komarin_' + (i + 1) + '.webp" alt="' + SM.FORM_NAMES[i] + '" data-form="' + i + '" draggable="false">';
  }
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('mon-img')) { var i = +t.dataset.form || 0; var w = document.createElement('span'); w.innerHTML = monsterSvg(i); t.replaceWith(w.firstChild); }
    if (t && t.tagName === 'IMG' && t.closest && t.closest('#lv5Shadows')) { var sh = t.closest('.sh'); if (sh) sh.hidden = true; }
  }, true);

  /* ---------- Lv5の案内（お祝い→ネナ社長→影7体→説明と値段→買う／あとで） ---------- */
  var SHADOWS = [
    ['zerokko', '使ってない日が得意そう', '静か。何も買わない日が、いちばんのごちそう。'],
    ['gamanmaru', '我慢した額が得意そう', 'しっかり者。我慢した額をコツコツ喜ぶ。'],
    ['tsuzukeru', '毎日続けることが得意そう', '毎日同じリズムが好き。'],
    ['iesuma', '決めた予算を守るのが得意そう', 'きちょうめん。決めた予算を守るのが得意。'],
    ['haraheri', '食費の我慢が得意そう', '食いしんぼうだけど、今日の食費は我慢する。'],
    ['sarari', '小さな額を何度でも書くのが得意そう', '軽い気持ちで、小さな額も何度でも書く。'],
    ['tsukiakari', '1か月を振り返るのが得意そう', '落ち着いている。1か月を振り返るのが好き。']
  ];
  var lv5Built = false;
  function lv5Step(n) {
    for (var k = 1; k <= 4; k++) $('lv5s' + k).hidden = k !== n;
    $('lv5').scrollTop = 0;
  }
  function setOffer(v) { mutate(function (st) { if ((st.lv5Offer || 0) >= v) return false; st.lv5Offer = v; }); }
  function openLv5() {
    if (!lv5Built) {
      lv5Built = true;
      $('lv5Shadows').innerHTML = SHADOWS.map(function (s, i) {
        return '<button class="sh" data-sh="' + i + '"><img src="img/shadow_' + s[0] + '.webp" alt="まだ会っていない子" draggable="false"><div><b>？？？</b><span>' + s[1] + '</span></div></button>';
      }).join('');
      $('lv5Shadows').addEventListener('click', function (e) {
        var b = e.target.closest('[data-sh]'); if (!b) return;
        Array.prototype.forEach.call($('lv5Shadows').children, function (x) { x.classList.toggle('on', x === b); });
        $('lv5ShText').textContent = SHADOWS[+b.dataset.sh][2];
      });
    }
    var c = SM.compute(state, TODAY);
    $('lv5Mon').innerHTML = monsterArt(c.formIdx);
    $('lv5Text').textContent = displayName() + 'が、無料の一段落まで育ったよ。';
    $('lv5ShText').textContent = '影を押すと、その子の性格が少し分かるよ。';
    Array.prototype.forEach.call($('lv5Shadows').children, function (x) { x.classList.remove('on'); });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    clearTimeout(toastTimer); $('toast').hidden = true;   // お祝いの見出しに重ならないように
    $('lv5').hidden = false;
    document.body.classList.add('noscroll');
    lv5Step(1);
    setOffer(1);
  }
  function closeLv5() { $('lv5').hidden = true; document.body.classList.remove('noscroll'); setOffer(2); }
  $('lv5Next1').addEventListener('click', function () { lv5Step(2); });
  $('lv5Next2').addEventListener('click', function () { lv5Step(3); });
  $('lv5Next3').addEventListener('click', function () { lv5Step(4); });
  $('lv5Later').addEventListener('click', function () { closeLv5(); flash('わかったよ。記録はこれまでどおり続けられるよ。'); });
  $('lv5Buy').addEventListener('click', function () { closeLv5(); alertBox('準備中です', 'もう少しお待ちください。'); });
  // 記録して累計が200に届いたその場で1回だけ
  // Lv5の案内を出すかどうか（2026-12-04 480円見送りのため止めている。true に戻せば出る）
  var LV5_OFFER_ON = false;
  var lv5Pending = false;
  function maybeLv5(before, after) {
    var top = SM.LV[SM.LV.length - 1];
    if (!LV5_OFFER_ON || lv5Pending || !(before < top && after >= top) || state.lv5Offer > 0) return;
    lv5Pending = true;
    setTimeout(function () { lv5Pending = false; if (!(state.lv5Offer > 0)) openLv5(); }, 400);
  }

  /* ---------- 確認の小窓 ---------- */
  var modalResolve = null, modalValidate = null;
  function ask(opt) {
    $('modalTitle').textContent = opt.title || '';
    $('modalBody').textContent = opt.body || '';
    $('modalError').textContent = '';
    var box = $('modalInputs'); box.innerHTML = '';
    (opt.inputs || []).forEach(function (f) {
      var l = document.createElement('label'); l.className = 'lbl'; l.textContent = f.label; l.htmlFor = 'mi_' + f.id;
      var inp = document.createElement('input'); inp.id = 'mi_' + f.id; inp.type = 'text'; inp.value = f.value == null ? '' : f.value;
      if (f.maxlength) inp.maxLength = f.maxlength;
      if (f.inputmode) inp.inputMode = f.inputmode;
      inp.autocomplete = 'off';
      box.appendChild(l); box.appendChild(inp);
    });
    (opt.menu || []).forEach(function (m) {
      var b = document.createElement('button'); b.className = 'secondary wide' + (m.danger ? ' danger' : ''); b.textContent = m.label;
      b.addEventListener('click', function () { if (m.onClick) m.onClick(); close(m.value); });
      box.appendChild(b);
    });
    $('modalOk').hidden = !!opt.menu;
    $('modalOk').textContent = opt.ok || 'OK';
    $('modalOk').className = opt.danger ? 'primary danger-bg' : 'primary';
    $('modalCancel').hidden = !!opt.noCancel;
    $('modalCancel').textContent = opt.cancel || 'やめる';
    modalValidate = opt.validate || null;
    $('modal').hidden = false;
    var first = box.querySelector('input'); if (first) first.focus();
    return new Promise(function (res) { modalResolve = res; });
  }
  function close(v) { $('modal').hidden = true; var r = modalResolve; modalResolve = null; if (r) r(v); }
  function alertBox(t, b) { return ask({ title: t, body: b, noCancel: true }); }
  $('modalCancel').addEventListener('click', function () { close(null); });
  $('modalOk').addEventListener('click', function () {
    var vals = {};
    Array.prototype.forEach.call($('modalInputs').querySelectorAll('input'), function (i) { vals[i.id.slice(3)] = i.value; });
    if (modalValidate) { var msg = modalValidate(vals); if (msg) { $('modalError').textContent = msg; return; } }
    close(Object.keys(vals).length ? vals : true);
  });
  $('modalInputs').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') $('modalOk').click(); });

  /* ---------- 育ったよカード（1080×1080の画像。金額・記録の中身・メモ・予算は入れない。記録は変えない） ---------- */
  var CARD_SIZE = 1080, CARD_NAME = 'setsuyaku-monster-card.png';
  var CARD_URL = 'https://runtakky-ux.github.io/setsuyaku-monster/';
  var CARD_FONT = 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif';
  var cardDataUrl = null, cardFile = null, cardBusy = false, cardSeq = 0;

  function loadImg(src) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im.naturalWidth ? im : null); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  function svgImg(i) {
    // 大きさを書いておかないと描けないブラウザがあるので width/height を足す
    var s = monsterSvg(i).replace('<svg ', '<svg width="200" height="200" ');
    return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // 幅に収まるまで文字を小さくして、真ん中に書く
  function fitText(ctx, text, cx, cy, maxW, size, weight, color) {
    var min = 20;
    ctx.font = weight + ' ' + size + 'px ' + CARD_FONT;
    while (size > min && ctx.measureText(text).width > maxW) { size -= 2; ctx.font = weight + ' ' + size + 'px ' + CARD_FONT; }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy, maxW);   // それでも長いときは横に縮める
  }
  function drawCard(canvas, art, name, maxStreak) {
    var S = CARD_SIZE, ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, S, S);
    // 背景（アプリの緑）
    var g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#2f7d5b'); g.addColorStop(1, '#3f9a72');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    // アプリ名
    fitText(ctx, '節約モンスター', S / 2, 82, 900, 60, '800', '#ffffff');
    // 角丸の白いカード
    var cx = 60, cy = 140, cw = S - 120, ch = 800;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
    roundRect(ctx, cx, cy, cw, ch, 48); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
    // モンスターの絵（大きく・縦横比はそのまま）
    var box = 540, bx = (S - box) / 2, by = cy + 36;
    if (art) {
      var iw = art.naturalWidth || art.width || box, ih = art.naturalHeight || art.height || box;
      var k = Math.min(box / iw, box / ih), dw = iw * k, dh = ih * k;
      ctx.save();
      roundRect(ctx, bx, by, box, box, 36); ctx.clip();
      ctx.drawImage(art, bx + (box - dw) / 2, by + (box - dh) / 2, dw, dh);
      ctx.restore();
    }
    // 名前・いちばん長く続けた日数
    fitText(ctx, name, S / 2, by + box + 84, cw - 100, 88, '800', '#2b2b2b');
    fitText(ctx, 'いちばん長く続けた日数：' + maxStreak + '日', S / 2, by + box + 170, cw - 100, 52, '700', '#2f7d5b');
    // URL
    fitText(ctx, CARD_URL, S / 2, 1012, S - 100, 34, '600', '#e8f5ee');
    ctx.restore();
  }
  // 画像が描けない・書き出せない（file:// で開いたときなど）ときは、SVGの絵→絵なしの順に描き直す
  function renderCard(c, name) {
    var canvas = document.createElement('canvas');
    canvas.width = CARD_SIZE; canvas.height = CARD_SIZE;
    function tryDraw(art) {
      drawCard(canvas, art, name, c.maxStreak);
      try { return canvas.toDataURL('image/png'); } catch (e) { return null; }
    }
    return loadImg('img/komarin_' + (c.formIdx + 1) + '.webp').then(function (im) {
      var url = im ? tryDraw(im) : null;
      if (url) return url;
      return svgImg(c.formIdx).then(function (sv) {
        return (sv && tryDraw(sv)) || tryDraw(null);
      });
    }).then(function (url) { return url ? { canvas: canvas, url: url } : null; });
  }
  function closeCard() {
    cardSeq++;
    $('cardModal').hidden = true;
    $('cardImg').removeAttribute('src');
    cardDataUrl = null; cardFile = null;
  }
  function openCard() {
    if (cardBusy) return;
    cardBusy = true; $('btnCard').disabled = true;
    var seq = ++cardSeq;
    var c = SM.compute(state, TODAY), name = displayName();
    renderCard(c, name).then(function (r) {
      cardBusy = false; $('btnCard').disabled = false;
      if (seq !== cardSeq) return;
      if (!r) { alertBox('カードを作れませんでした', 'このブラウザでは画像を作れませんでした。'); return; }
      cardDataUrl = r.url; cardFile = null;
      $('cardImg').alt = '育ったよカード：' + name + '（' + c.formName + '）。いちばん長く続けた日数' + c.maxStreak + '日';
      $('cardImg').src = r.url;
      $('cardError').textContent = '';
      $('cardModal').hidden = false;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      // 共有はボタンを押したその場で呼ぶ必要があるので、PNGのファイルを先に作っておく
      cardFile = dataUrlToFile(r.url);
    }, function () {
      cardBusy = false; $('btnCard').disabled = false;
      if (seq === cardSeq) alertBox('カードを作れませんでした', 'このブラウザでは画像を作れませんでした。');
    });
  }
  function downloadCard() {
    if (!cardDataUrl) return;
    try {
      var a = document.createElement('a'); a.href = cardDataUrl; a.download = CARD_NAME;
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {
      $('cardError').textContent = '保存できませんでした。画像を長押しして保存してください。';
    }
  }
  function shareCard() {
    if (!cardDataUrl) return;
    $('cardError').textContent = '';
    // 待つと「押した直後」でなくなり共有が断られるので、ファイルはその場で（同期で）用意する
    if (!cardFile) cardFile = dataUrlToFile(cardDataUrl);
    if (cardFile) shareFile(cardFile); else downloadCard();
  }
  // data: URL → PNGファイル（同期。作れなければ null）
  function dataUrlToFile(url) {
    try {
      if (typeof File !== 'function') return null;
      var bin = atob(url.slice(url.indexOf(',') + 1)), n = bin.length, u8 = new Uint8Array(n);
      for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
      return new File([u8], CARD_NAME, { type: 'image/png' });
    } catch (e) { return null; }
  }
  function shareFile(f) {
    var canShare = false;
    try { canShare = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })); } catch (e) { canShare = false; }
    if (!canShare) { downloadCard(); return; }
    navigator.share({ files: [f], title: '節約モンスター' }).catch(function (e) {
      if (e && e.name === 'AbortError') return;   // 取り消したときは何もしない
      downloadCard();
    });
  }
  $('btnCard').addEventListener('click', openCard);
  $('cardClose').addEventListener('click', closeCard);
  $('cardShare').addEventListener('click', shareCard);

  /* ---------- ホームのモンスターの動き（タップで跳ねる／記録の保存が成功したら喜ぶ） ----------
     動きは style.css の class だけ。データには何も書かない。 */
  var monWrap = $('homeMonWrap');
  var monBusy = false, joyPending = false, monTimer = null;
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function monEnd() { clearTimeout(monTimer); monWrap.classList.remove('mon-hop', 'mon-joy'); monBusy = false; }
  function monPlay(cls) {
    if (reducedMotion()) { monEnd(); return; }
    clearTimeout(monTimer);
    monWrap.classList.remove('mon-hop', 'mon-joy');
    void monWrap.offsetWidth;          // 同じ class でも最初から動かし直す
    monBusy = true;
    monWrap.classList.add(cls);
    monTimer = setTimeout(monEnd, 1500); // animationend が来ないとき（画面が裏に回った等）の保険
  }
  monWrap.addEventListener('animationend', function (e) { if (e.target === monWrap) monEnd(); });
  monWrap.addEventListener('click', function () { if (!monBusy) monPlay('mon-hop'); });
  function homeVisible() { return current === 'home' && !$('tab-home').hidden; }
  function showJoyIfHome() { if (joyPending && homeVisible()) { joyPending = false; monPlay('mon-joy'); } }
  function markJoy() { joyPending = true; showJoyIfHome(); }

  /* ---------- タブ ---------- */
  var current = 'home';
  function go(tab) {
    current = tab;
    ['home', 'record', 'history', 'growth'].forEach(function (t) { $('tab-' + t).hidden = t !== tab; });
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) { b.classList.toggle('on', b.dataset.go === tab); });
    if (tab !== 'record') $('recResult').hidden = true;
    render();
    window.scrollTo(0, 0);
    showJoyIfHome();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (b) {
    b.addEventListener('click', function () { go(b.dataset.go); });
  });

  /* ---------- 表示 ---------- */
  function render() {
    var c = SM.compute(state, TODAY);
    if (IS_TEST) { $('testDate').hidden = false; $('testDate').textContent = 'テスト中 ' + TODAY; }

    // ホーム
    $('homeMonster').innerHTML = monsterArt(c.formIdx);
    $('btnName').textContent = displayName() + ' ✎';
    $('homeForm').textContent = c.formName;
    $('homeLevel').textContent = c.isMax ? 'Lv5（MAX）' : 'Lv' + c.level;
    $('homeXp').textContent = '経験値 ' + num(c.total);
    var pct = c.isMax ? 100 : Math.floor((c.total - c.lvFloor) * 100 / (c.lvNext - c.lvFloor));
    $('homeBar').style.width = pct + '%';
    $('homeNext').textContent = c.isMax ? 'レベルは最大です' : '次のレベルまで あと' + num(c.toNextLevel);
    $('homeStreak').textContent = c.currentStreak + '日';
    $('homeToday').textContent = c.todayRecorded ? '済み' : 'まだ';
    $('homeMonth').textContent = yen(c.monthSum);
    var BM = !!state.budgetMode;
    $('homeMonthCard').hidden = BM; $('homeBudget').hidden = !BM;
    if (BM) {
      $('hbBudget').textContent = yen(c.monthBudget);
      $('hbSpent').textContent = yen(c.monthSpent);
      var left = c.monthBudget - c.monthSpent;
      $('hbLeft').textContent = left >= 0 ? yen(left) : yen(-left) + 'オーバー';
      $('hbLeft').className = left >= 0 ? '' : 'over';
      $('hbDaily').textContent = '1日の目安 ' + yen(c.dailyBudget) + '。' + (c.capActive ? '経験値は月' + yen(c.monthCap) + 'までの予算で計算します（1日' + yen(c.xpDaily) + 'より少なく済んだ分が経験値になります）。' : '目安より少なく済んだ分が経験値になります。');
    }
    var msg;
    if (c.todayRecorded) {
      if (c.currentStreak >= 7) msg = c.currentStreak + '日連続！ 経験値1.5倍が続いているよ。';
      else if (c.currentStreak >= 3) msg = c.currentStreak + '日連続！ 経験値1.2倍だよ。この調子。';
      else msg = '今日もえらい！ 記録できたね。';
    } else if (c.currentStreak > 0) {
      msg = '連続' + c.currentStreak + '日が今日で途切れそう。使わなかった日も『使ってない』で記録できるよ。';
    } else {
      msg = BM ? '今日の記録はまだだよ。今日使った額を入れてみよう。' : '今日の記録はまだだよ。我慢したお金を入れてみよう。';
    }
    msg = 'ネナ社長：「' + msg + '」';
    $('homeMsg').textContent = msg;

    // 記録
    var rd = $('recDate');
    rd.max = TODAY;
    if (!rd.value || rd.value > TODAY || !SM.isDate(rd.value)) rd.value = TODAY;
    var d = rd.value, day = state.days[d];
    var isToday = d === TODAY;
    $('recAmountLbl').textContent = BM ? (isToday ? '今日' : 'この日に') + '使った額（円）' : '我慢した額（円）';
    $('recAmount').placeholder = BM ? '例：800（0円も入れられます）' : '例：500';
    $('btnNone').textContent = (isToday ? '今日は' : 'この日は') + (BM ? '使ってない（+' + num(noneGain(d)) + '）' : '使ってない（+' + SM.NONE_XP + '）');
    var info = '';
    if (day && day.none) info = (isToday ? '今日' : md(d)) + 'は「使ってない」で記録済みです。';
    else if (day) {
      var dm = SM.dayMode(day);
      info = (isToday ? '今日' : md(d)) + (dm === 'b' ? 'に使った額：' : 'の合計：') + yen(SM.modeSum(day, dm)) + '（' + day.items.filter(function (x) { return (x.mode === 'b' ? 'b' : 'n') === dm; }).length + '回）';
      if (dm === 'b') info += '　1日の目安 ' + yen(SM.shownDaily(state, d));
    }
    else if (BM) info = (isToday ? '今日' : md(d)) + 'はまだ記録がありません。1日の目安は' + yen(SM.shownDaily(state, d)) + 'です。';
    else info = (isToday ? '今日' : md(d)) + 'はまだ記録がありません。';
    $('recDayInfo').textContent = info;
    var noneBlocked = BM ? !!(day && day.none) : !!day;
    $('btnNone').disabled = noneBlocked;
    $('noneInfo').textContent = BM ? (day && day.none ? 'この日は「使ってない」で記録済みです。' : '0円で記録します。') : day && !day.none ? '額が入っている日は押せません。切り替えたいときは履歴で消してから入れ直してください。' : (day && day.none ? 'この日はもう記録済みです。' : '');
    $('btnSave').disabled = !!(day && day.none);

    // 履歴
    $('histMonth').textContent = yen(c.monthSum);
    $('histAll').textContent = yen(c.allSum);
    var list = $('histList');
    if (!c.dates.length) { list.innerHTML = '<li class="empty">まだ記録がありません</li>'; }
    else {
      list.innerHTML = c.dates.slice().reverse().map(function (dt) {
        var p = c.per[dt], dd = state.days[dt];
        var mult = p.mult > 1 ? ' ×' + p.mult : '';
        var h = '<li><button class="head" data-day="' + dt + '"><span class="d">' + md(dt) + '</span><span class="v">' +
          (p.none ? '使ってない' : p.mode === 'b' ? '使った ' + yen(p.spent) : yen(p.sum)) + '</span><span class="x">+' + num(p.xp) + mult + '</span></button>';
        if (openDay === dt) {
          h += '<div class="detail">';
          if (dd.none) h += '<div class="item"><span class="t">使ってない（+' + SM.NONE_XP + '）</span></div>';
          else dd.items.forEach(function (it) {
            h += '<div class="item"><span class="t">' + (it.mode === 'b' ? '使った ' : '') + yen(it.amount) + (it.memo ? '　' + esc(it.memo) : '') + '</span>' +
              '<button data-edit="' + dt + '|' + esc(it.id) + '">直す</button><button class="danger" data-del="' + dt + '|' + esc(it.id) + '">消す</button></div>';
          });
          h += '<div class="daybtns"><button class="danger" data-delday="' + dt + '">この日の記録をすべて消す</button></div></div>';
        }
        return h + '</li>';
      }).join('');
    }

    // 成長
    $('grLevel').textContent = c.isMax ? 'Lv5（MAX）' : 'Lv' + c.level;
    $('grToLevel').textContent = c.isMax ? 'MAX' : 'あと' + num(c.toNextLevel) + '経験値';
    $('grStreak').textContent = c.currentStreak + '日';
    $('grMax').textContent = c.maxStreak + '日';
    $('grToForm').textContent = c.nextFormDays == null ? '最後の姿です' : 'あと' + c.toNextForm + '日（' + SM.FORM_NAMES[c.formIdx + 1] + '・連続' + c.nextFormDays + '日）';
    $('grForms').innerHTML = SM.FORM_NAMES.map(function (n, i) {
      var cls = 'f' + (i === c.formIdx ? ' now' : '') + (i > c.formIdx ? ' locked' : '');
      return '<div class="' + cls + '">' + monsterArt(i) + '<div>' + n + (i === c.formIdx ? '<br>◀今' : '<br>連続' + (SM.FORM_DAYS[i] || 1) + '日') + '</div></div>';
    }).join('');
    $('grBudgetNote').hidden = !BM;
    if (BM) $('grBudgetNote').textContent = '予算モード中：1日の目安（月の予算÷その月の日数）から使った額を引いた残り100円ごとに経験値1。使った額が0円の日は+5。使いすぎた日も、記録すれば連続は切れません。';
    return c;
  }

  // 予算モードで「使ってない（0円）」を押したら実際に増える経験値（連続の倍率も入れた合計の差）
  function noneGain(d) {
    var dd = state.days[d];
    if (dd && dd.none) return 0;
    var st2 = JSON.parse(JSON.stringify(state));
    if (!st2.days[d]) st2.days[d] = { items: [] };
    st2.days[d].items.push({ id: 'tmp', amount: 0, memo: '', mode: 'b' });
    return Math.max(0, SM.compute(st2, TODAY).total - SM.compute(state, TODAY).total);
  }

  /* ---------- 記録の保存 ---------- */
  function showGain(before, label, d) {
    var cc = SM.compute(state, TODAY);
    var gain = cc.total - before;
    var r = $('recResult');
    // 減ったときは「+-15」ではなく、その日の経験値の合計で知らせる
    if (gain < 0 && d && cc.per[d]) r.textContent = label + '　' + (d === TODAY ? '今日' : md(d)) + 'の経験値は' + num(cc.per[d].xp) + 'になりました';
    else r.textContent = label + '　+' + num(Math.max(0, gain)) + '経験値';
    r.hidden = false;
    // スマホでは結果が画面の下（キーボードや下のタブの裏）に出て見えないことがあるので、
    // 入力のフォーカスを外してキーボードを閉じ、結果が見える位置までスクロールする
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // 結果は画面の上に大きく2秒ほど出す（記録画面のまま）
    var t = $('toast');
    t.textContent = r.textContent;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2000);
  }
  var toastTimer = null;
  $('recDate').addEventListener('change', function () { $('recError').textContent = ''; $('recResult').hidden = true; render(); });

  /* 変更はすべてここを通す：保存の直前に保存データを読み直し、そこに変更を足して保存する
     （ほかのタブで入れた記録を上書きして消さないため） */
  function mutate(fn) {
    state = load();
    var before = SM.compute(state, TODAY).total;
    var backup = JSON.stringify(state);
    var res = fn(state);
    if (res === false) { render(); return null; }
    if (!save()) { state = SM.sanitize(JSON.parse(backup)); render(); return null; }
    render();
    maybeLv5(before, SM.compute(state, TODAY).total);   // 記録・直す・使ってない、どの変更でも200をまたいだら
    return { before: before, res: res };
  }

  $('btnSave').addEventListener('click', function () {
    $('recError').textContent = '';
    var d = $('recDate').value;
    if (!SM.isDate(d) || d > TODAY) { $('recError').textContent = '日付が正しくありません（未来の日は入れられません）。'; return; }
    var BMs = !!state.budgetMode;
    var r = SM.parseAmount($('recAmount').value, BMs);
    if (!r.ok) { $('recError').textContent = r.msg; return; }
    var memo = $('recMemo').value.trim();
    if (memo.length > SM.MEMO_MAX) { $('recError').textContent = 'メモは50字までです。'; return; }
    var day = state.days[d];
    if (day && day.none) { $('recError').textContent = 'この日は「使ってない」で記録済みです。履歴で消してから入れ直してください。'; return; }
    ask({ title: '保存しますか？', body: md(d) + (BMs ? '\n使った額：' : '\n我慢した額：') + yen(r.value) + (memo ? '\nメモ：' + memo : ''), ok: '保存する' }).then(function (ok) {
      if (!ok) return;
      var m = mutate(function (st) {
        var dd = st.days[d];
        if (dd && dd.none) return false;
        if (!dd) dd = st.days[d] = { items: [] };
        var it = { id: newId(), amount: r.value, memo: memo }; if (BMs) it.mode = 'b';
        dd.items.push(it);
      });
      if (!m) { if (state.days[d] && state.days[d].none) $('recError').textContent = 'この日はほかの画面で「使ってない」が記録されました。保存していません。'; return; }
      $('recAmount').value = ''; $('recMemo').value = '';
      showGain(m.before, (BMs ? '使った額' : '') + yen(r.value) + 'を記録', d);
      markJoy();
    });
  });

  $('btnNone').addEventListener('click', function () {
    var d = $('recDate').value;
    if (!SM.isDate(d) || d > TODAY) return;
    if (state.budgetMode) {
      if (state.days[d] && state.days[d].none) return;
      ask({ title: '保存しますか？', body: md(d) + 'を「使った額0円」で記録します。', ok: '保存する' }).then(function (ok) {
        if (!ok) return;
        var m = mutate(function (st) { var dd = st.days[d]; if (dd && dd.none) return false; if (!dd) dd = st.days[d] = { items: [] }; dd.items.push({ id: newId(), amount: 0, memo: '', mode: 'b' }); });
        if (!m) { $('recError').textContent = 'この日はほかの画面で「使ってない」が記録されました。保存していません。'; return; }
        showGain(m.before, '使った額0円', d);
        markJoy();
      });
      return;
    }
    if (state.days[d]) { $('recError').textContent = 'この日はもう記録があります。'; return; }
    ask({ title: '保存しますか？', body: md(d) + 'を「使ってない」で記録します（+' + SM.NONE_XP + '）。', ok: '保存する' }).then(function (ok) {
      if (!ok) return;
      var m = mutate(function (st) { if (st.days[d]) return false; st.days[d] = { none: true }; });
      if (!m) { $('recError').textContent = 'この日はほかの画面で記録が入りました。保存していません。'; return; }
      showGain(m.before, '使ってない日', d);
      markJoy();
    });
  });

  /* ---------- 履歴の直す・消す ---------- */
  function findItem(st, d, id) {
    var day = st.days[d]; if (!day || !day.items) return null;
    return day.items.filter(function (x) { return x.id === id; })[0] || null;
  }
  $('histList').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.day) { openDay = openDay === b.dataset.day ? null : b.dataset.day; render(); return; }
    var key = b.dataset.edit || b.dataset.del;
    if (key) {
      var parts = key.split('|'), d = parts[0], id = parts[1];
      var it = findItem(state, d, id); if (!it) return;
      if (b.dataset.edit) {
        ask({
          title: md(d) + 'の記録を直す', ok: '直す',
          inputs: [{ id: 'amount', label: it.mode === 'b' ? '使った額（円）' : '我慢した額（円）', value: it.amount, inputmode: 'numeric' }, { id: 'memo', label: 'メモ（50字まで）', value: it.memo, maxlength: 50 }],
          validate: function (v) { var r = SM.parseAmount(v.amount, it.mode === 'b'); if (!r.ok) return r.msg; if (v.memo.trim().length > SM.MEMO_MAX) return 'メモは50字までです。'; return null; }
        }).then(function (v) {
          if (!v) return;
          mutate(function (st) {
            var x = findItem(st, d, id); if (!x) return false;
            x.amount = SM.parseAmount(v.amount, x.mode === 'b').value; x.memo = v.memo.trim();
          });
        });
      } else {
        ask({ title: '消しますか？', body: md(d) + '：' + (it.mode === 'b' ? '使った ' : '') + yen(it.amount) + (it.memo ? '　' + it.memo : ''), ok: '消す', danger: true }).then(function (ok) {
          if (!ok) return;
          mutate(function (st) {
            var day = st.days[d]; if (!day || !day.items) return false;
            day.items = day.items.filter(function (x) { return x.id !== id; });
            if (!day.items.length) delete st.days[d];
          });
        });
      }
      return;
    }
    if (b.dataset.delday) {
      var dd = b.dataset.delday;
      ask({ title: '消しますか？', body: md(dd) + 'の記録をすべて消します。', ok: '消す', danger: true }).then(function (ok) {
        if (!ok) return;
        openDay = null;
        mutate(function (st) { if (!st.days[dd]) return false; delete st.days[dd]; });
      });
    }
  });

  /* ほかのタブで保存されたら、表示を新しくする（入力途中の内容はそのまま） */
  window.addEventListener('storage', function (e) {
    if (e.key !== null && e.key !== STORE_KEY) return;
    state = load(); render();
  });

  /* ---------- 名前・設定 ---------- */
  function changeName() {
    ask({
      title: '名前を変える', ok: '決める',
      inputs: [{ id: 'name', label: '名前（12字まで）', value: state.name, maxlength: SM.NAME_MAX }],
      validate: function (v) { var n = v.name.trim(); if (!n) return '名前を入れてください。'; if (n.length > SM.NAME_MAX) return '12字までです。'; return null; }
    }).then(function (v) {
      if (!v) return;
      mutate(function (st) { st.name = v.name.trim(); });
    });
  }
  $('btnName').addEventListener('click', changeName);
  $('btnSettings').addEventListener('click', function () {
    ask({ title: IS_TEST ? '設定（テスト中）' : '設定', menu: [{ label: '名前を変える', value: 'name' }].concat(state.budgetMode ? [{ label: '予算を変える', value: 'budget' }, { label: '予算モードをオフにする', value: 'budgetOff' }] : [{ label: '予算モードをオンにする', value: 'budgetOn' }]).concat([{ label: 'データを書き出す（保存）', value: 'export' }, { label: 'データを読み込む（戻す）', value: 'import', onClick: pickFile }, { label: IS_TEST ? 'テスト用の記録を消す' : '全データを消す', value: 'wipe', danger: true }]), cancel: '閉じる' }).then(function (v) {
      if (v === 'name') changeName();
      if (v === 'export') exportData();
      if (v === 'budgetOn' || v === 'budget') askBudget(v === 'budgetOn');
      if (v === 'budgetOff') budgetOff();
      if (v === 'wipe') {
        ask({ title: IS_TEST ? 'テスト用の記録を消しますか？' : '全データを消しますか？', body: IS_TEST ? 'テスト用の記録・名前だけを消します。本番の記録は消えません。' : '記録・経験値・名前がすべて消えます。元に戻せません。', ok: '消す', danger: true }).then(function (ok1) {
          if (!ok1) return;
          ask({ title: '本当に消しますか？（2回目の確認）', body: 'Lv1・連続0日から始まります。', ok: '全部消す', danger: true }).then(function (ok2) {
            if (!ok2) return;
            try { localStorage.removeItem(STORE_KEY); } catch (e) { }
            state = SM.fresh(); openDay = null; go('home');
          });
        });
      }
    });
  });

  /* ---------- 予算モード ---------- */
  function askBudget(turningOn) {
    var ym = TODAY.slice(0, 7);
    var cur = SM.budgetFor(state, ym);
    ask({
      title: turningOn ? '予算モードをオンにする' : '予算を変える', ok: turningOn ? 'オンにする' : '変える',
      body: (turningOn ? '「節約した額」の代わりに「実際に使った額」を入れるモードです。1日の目安（月の予算÷その月の日数）より少なく済んだ分が経験値になります。今までの記録は消えません。\n' : '') + (+ym.slice(5)) + '月の予算を入れてください。' + (turningOn ? '' : '今月の経験値は新しい予算で計算し直します。前の月は変わりません。'),
      inputs: [{ id: 'budget', label: '月の予算（円）', value: cur || '', inputmode: 'numeric' }],
      validate: function (v) {
        var r = SM.parseAmount(v.budget);
        if (!r.ok || r.value < SM.BUDGET_MIN || r.value > SM.BUDGET_MAX) return '予算は1,000円〜10,000,000円の整数で入れてください。';
        return null;
      }
    }).then(function (v) {
      if (!v) return;
      var val = SM.parseAmount(v.budget).value;
      var m = mutate(function (st) { st.budgets = st.budgets || {}; st.budgets[ym] = val; st.budgetMode = true; SM.ensureCap(st, ym); });
      if (m) flash(turningOn ? '予算モードをオンにしました' : '予算を' + yen(val) + 'にしました');
    });
  }
  function budgetOff() {
    ask({ title: '予算モードをオフにしますか？', body: '今までの記録と予算は消えません。予算モードで入れた日は、そのまま予算モードの計算で残ります。', ok: 'オフにする' }).then(function (ok) {
      if (!ok) return;
      var m = mutate(function (st) { st.budgetMode = false; });
      if (m) flash('予算モードをオフにしました');
    });
  }

  /* ---------- データの書き出し・読み込み ---------- */
  function flash(text) {
    var t = $('toast'); t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2000);
  }
  function exportData() {
    state = load();
    var text = SM.exportFile(state);
    var name = 'setsuyaku-monster_' + TODAY + (IS_TEST ? '_test' : '') + '.json';
    try {
      var url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      var a = document.createElement('a'); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      alertBox('書き出しました', '「' + name + '」を保存しました。機種変更やデータが消えたときは、設定の「データを読み込む」でこのファイルを選ぶと戻せます。');
    } catch (e) {
      alertBox('書き出せませんでした', 'このブラウザではファイルに保存できませんでした。');
    }
  }
  // ファイル選びは押した瞬間に開く（iPhoneのSafariは後からだと開かないため）
  function pickFile() { var f = $('importFile'); f.value = ''; f.click(); }
  function readText(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result)); };
      r.onerror = function () { rej(r.error); };
      r.readAsText(file);
    });
  }
  $('importFile').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    if (file.size > 2000000) { alertBox('読み込めませんでした', 'ファイルが大きすぎます。'); return; }
    readText(file).then(function (text) {
      var r = SM.parseImport(text, TODAY);
      if (!r.ok) { alertBox('読み込めませんでした', r.msg + '今のデータはそのままです。'); return; }
      var body = 'ファイルの中身：記録' + r.days + '日分' + (r.last ? '（' + ymd(r.first) + '〜' + ymd(r.last) + '）' : '') + '。\n'
        + (IS_TEST ? 'テスト用の今のデータは上書きされます。' : '今のデータは上書きされます。') + '元に戻せません。';
      return ask({ title: '読み込みますか？', body: body, ok: '上書きして読み込む', danger: true }).then(function (ok) {
        if (!ok) return;
        var backup = JSON.stringify(load());
        state = r.state;
        if (!save()) { state = SM.sanitize(JSON.parse(backup)); render(); return; }
        openDay = null; go('home');
        flash('読み込みました（' + r.days + '日分）');
      });
    }, function () { alertBox('読み込めませんでした', 'ファイルを開けませんでした。今のデータはそのままです。'); });
  });

  /* ---------- 日またぎ：画面に戻ったときと1分ごとに日付を確かめる ---------- */
  function checkDay() {
    if (IS_TEST) return;            // テスト中は ?date の日に固定
    var t = SM.jstToday();
    if (t === TODAY) return;
    var rd = $('recDate'), wasToday = rd.value === TODAY;
    TODAY = t;
    if (wasToday) rd.value = TODAY;  // 入力中の額・メモはそのまま
    render();
    fixCap();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkDay(); });
  window.addEventListener('focus', checkDay);
  setInterval(checkDay, 60000);

  function fixCap() { if (state.budgetMode && !(state.caps && Number.isInteger(state.caps[TODAY.slice(0, 7)]))) mutate(function (st) { if (!st.budgetMode || !SM.ensureCap(st, TODAY.slice(0, 7))) return false; }); }
  go('home');
  fixCap();
})();
