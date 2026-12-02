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
      b.addEventListener('click', function () { close(m.value); });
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

  /* ---------- タブ ---------- */
  var current = 'home';
  function go(tab) {
    current = tab;
    ['home', 'record', 'history', 'growth'].forEach(function (t) { $('tab-' + t).hidden = t !== tab; });
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) { b.classList.toggle('on', b.dataset.go === tab); });
    if (tab !== 'record') $('recResult').hidden = true;
    render();
    window.scrollTo(0, 0);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function (b) {
    b.addEventListener('click', function () { go(b.dataset.go); });
  });

  /* ---------- 表示 ---------- */
  function render() {
    var c = SM.compute(state, TODAY);
    if (IS_TEST) { $('testDate').hidden = false; $('testDate').textContent = 'テスト中 ' + TODAY; }

    // ホーム
    $('homeMonster').innerHTML = monsterSvg(c.formIdx);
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
    var msg;
    if (c.todayRecorded) {
      if (c.currentStreak >= 7) msg = c.currentStreak + '日連続！ 経験値1.5倍が続いているよ。';
      else if (c.currentStreak >= 3) msg = c.currentStreak + '日連続！ 経験値1.2倍だよ。この調子。';
      else msg = '今日もえらい！ 記録できたね。';
    } else if (c.currentStreak > 0) {
      msg = '連続' + c.currentStreak + '日が今日で途切れそう。使わなかった日も『使ってない』で記録できるよ。';
    } else {
      msg = '今日の記録はまだだよ。我慢したお金を入れてみよう。';
    }
    msg = 'ネナ社長：「' + msg + '」';
    $('homeMsg').textContent = msg;

    // 記録
    var rd = $('recDate');
    rd.max = TODAY;
    if (!rd.value || rd.value > TODAY || !SM.isDate(rd.value)) rd.value = TODAY;
    var d = rd.value, day = state.days[d];
    var isToday = d === TODAY;
    $('btnNone').textContent = (isToday ? '今日は' : 'この日は') + '使ってない（+' + SM.NONE_XP + '）';
    var info = '';
    if (day && day.none) info = (isToday ? '今日' : md(d)) + 'は「使ってない」で記録済みです。';
    else if (day) info = (isToday ? '今日' : md(d)) + 'の合計：' + yen(SM.daySum(day)) + '（' + day.items.length + '回）';
    else info = (isToday ? '今日' : md(d)) + 'はまだ記録がありません。';
    $('recDayInfo').textContent = info;
    var noneBlocked = !!day;
    $('btnNone').disabled = noneBlocked;
    $('noneInfo').textContent = day && !day.none ? '額が入っている日は押せません。切り替えたいときは履歴で消してから入れ直してください。' : (day && day.none ? 'この日はもう記録済みです。' : '');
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
          (p.none ? '使ってない' : yen(p.sum)) + '</span><span class="x">+' + num(p.xp) + mult + '</span></button>';
        if (openDay === dt) {
          h += '<div class="detail">';
          if (dd.none) h += '<div class="item"><span class="t">使ってない（+' + SM.NONE_XP + '）</span></div>';
          else dd.items.forEach(function (it) {
            h += '<div class="item"><span class="t">' + yen(it.amount) + (it.memo ? '　' + esc(it.memo) : '') + '</span>' +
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
      return '<div class="' + cls + '">' + monsterSvg(i) + '<div>' + n + (i === c.formIdx ? '<br>◀今' : '<br>連続' + (SM.FORM_DAYS[i] || 1) + '日') + '</div></div>';
    }).join('');
    return c;
  }

  /* ---------- 記録の保存 ---------- */
  function showGain(before, label) {
    var after = SM.compute(state, TODAY).total;
    var gain = after - before;
    var r = $('recResult');
    r.textContent = label + '　+' + num(gain) + '経験値';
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
    return { before: before, res: res };
  }

  $('btnSave').addEventListener('click', function () {
    $('recError').textContent = '';
    var d = $('recDate').value;
    if (!SM.isDate(d) || d > TODAY) { $('recError').textContent = '日付が正しくありません（未来の日は入れられません）。'; return; }
    var r = SM.parseAmount($('recAmount').value);
    if (!r.ok) { $('recError').textContent = r.msg; return; }
    var memo = $('recMemo').value.trim();
    if (memo.length > SM.MEMO_MAX) { $('recError').textContent = 'メモは50字までです。'; return; }
    var day = state.days[d];
    if (day && day.none) { $('recError').textContent = 'この日は「使ってない」で記録済みです。履歴で消してから入れ直してください。'; return; }
    ask({ title: '保存しますか？', body: md(d) + '\n我慢した額：' + yen(r.value) + (memo ? '\nメモ：' + memo : ''), ok: '保存する' }).then(function (ok) {
      if (!ok) return;
      var m = mutate(function (st) {
        var dd = st.days[d];
        if (dd && dd.none) return false;
        if (!dd) dd = st.days[d] = { items: [] };
        dd.items.push({ id: newId(), amount: r.value, memo: memo });
      });
      if (!m) { if (state.days[d] && state.days[d].none) $('recError').textContent = 'この日はほかの画面で「使ってない」が記録されました。保存していません。'; return; }
      $('recAmount').value = ''; $('recMemo').value = '';
      showGain(m.before, yen(r.value) + 'を記録');
    });
  });

  $('btnNone').addEventListener('click', function () {
    var d = $('recDate').value;
    if (!SM.isDate(d) || d > TODAY) return;
    if (state.days[d]) { $('recError').textContent = 'この日はもう記録があります。'; return; }
    ask({ title: '保存しますか？', body: md(d) + 'を「使ってない」で記録します（+' + SM.NONE_XP + '）。', ok: '保存する' }).then(function (ok) {
      if (!ok) return;
      var m = mutate(function (st) { if (st.days[d]) return false; st.days[d] = { none: true }; });
      if (!m) { $('recError').textContent = 'この日はほかの画面で記録が入りました。保存していません。'; return; }
      showGain(m.before, '使ってない日');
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
          inputs: [{ id: 'amount', label: '我慢した額（円）', value: it.amount, inputmode: 'numeric' }, { id: 'memo', label: 'メモ（50字まで）', value: it.memo, maxlength: 50 }],
          validate: function (v) { var r = SM.parseAmount(v.amount); if (!r.ok) return r.msg; if (v.memo.trim().length > SM.MEMO_MAX) return 'メモは50字までです。'; return null; }
        }).then(function (v) {
          if (!v) return;
          mutate(function (st) {
            var x = findItem(st, d, id); if (!x) return false;
            x.amount = SM.parseAmount(v.amount).value; x.memo = v.memo.trim();
          });
        });
      } else {
        ask({ title: '消しますか？', body: md(d) + '：' + yen(it.amount) + (it.memo ? '　' + it.memo : ''), ok: '消す', danger: true }).then(function (ok) {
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
    ask({ title: IS_TEST ? '設定（テスト中）' : '設定', menu: [{ label: '名前を変える', value: 'name' }, { label: IS_TEST ? 'テスト用の記録を消す' : '全データを消す', value: 'wipe', danger: true }], cancel: '閉じる' }).then(function (v) {
      if (v === 'name') changeName();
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

  /* ---------- 日またぎ：画面に戻ったときと1分ごとに日付を確かめる ---------- */
  function checkDay() {
    if (IS_TEST) return;            // テスト中は ?date の日に固定
    var t = SM.jstToday();
    if (t === TODAY) return;
    var rd = $('recDate'), wasToday = rd.value === TODAY;
    TODAY = t;
    if (wasToday) rd.value = TODAY;  // 入力中の額・メモはそのまま
    render();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkDay(); });
  window.addEventListener('focus', checkDay);
  setInterval(checkDay, 60000);

  go('home');
})();
