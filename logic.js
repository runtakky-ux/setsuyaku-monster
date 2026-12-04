/* 節約モンスター 計算ロジック（画面とは分けてある。node でもテストできる） */
(function (root) {
  'use strict';
  var KEY = 'setsuyaku_monster_v1', KEY_TEST = 'setsuyaku_monster_v1_test';
  var LV = [0, 20, 60, 120, 200];          // Lv1〜Lv5 に必要な累計経験値
  var FORM_DAYS = [0, 3, 7, 30];              // 第1〜第4形態に必要な「一番長い連続」
  var FORM_NAMES = ['第1形態', '第2形態', '第3形態', '第4形態'];
  var BUDGET_MIN = 1000, BUDGET_MAX = 10000000, CAP_DEFAULT = 150000, CAP_MIN_DAYS = 15, CAP_MAX = 1000000000, CAP_FLOOR = 30000;
  var MAX_AMOUNT = 1000000, NONE_XP = 5, YEN_PER_XP = 100, DAY_XP_MAX = 30, MEMO_MAX = 50, NAME_MAX = 12;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return fmt(d); }
  function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fmt(parse(s)) === s; }

  // 端末の時計から日本時間の日付を出す
  function jstToday(now) {
    now = now || new Date();
    var j = new Date(now.getTime() + 9 * 3600000);
    return j.getUTCFullYear() + '-' + pad(j.getUTCMonth() + 1) + '-' + pad(j.getUTCDate());
  }
  // ?date=YYYY-MM-DD があればそれを今日にする（テスト用）
  function testDate(search) {
    var m = /[?&]date=([^&]*)/.exec(search || '');
    if (m && isDate(decodeURIComponent(m[1]))) return decodeURIComponent(m[1]);
    return null;
  }
  function today(search) { return testDate(search) || jstToday(); }
  // 1日の基本経験値：100円ごとに1（切り捨て、30まで）、使ってない日は5
  // 予算モード：その日の一番最後の記録のモードで計算し、そのモードの記録だけを合計する
  function dayMode(day) { return day && day.items && day.items.length && day.items[day.items.length - 1].mode === 'b' ? 'b' : 'n'; }
  function modeSum(day, mode) {
    return day && day.items ? day.items.reduce(function (a, it) { return a + ((it.mode === 'b' ? 'b' : 'n') === mode ? it.amount : 0); }, 0) : 0;
  }
  function daysInMonth(ym) { var p = ym.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  // その月の予算：その月の記録がなければ、前の月で一番近いもの（なければ後の月）
  function budgetFor(st, ym) {
    var b = (st && st.budgets) || {};
    if (b[ym]) return b[ym];
    var ks = Object.keys(b).sort(), prev = null, next = null;
    ks.forEach(function (k) { if (k < ym) prev = k; else if (k > ym && !next) next = k; });
    return prev ? b[prev] : next ? b[next] : 0;
  }
  function prevMonth(ym) { var y = +ym.slice(0, 4), m = +ym.slice(5); m--; if (m === 0) { m = 12; y--; } return y + '-' + pad(m); }
  // 予算の上限：前の月に予算モードで記録した日が15日以上なら、その月に実際に使った合計。15日未満なら150,000円
  function computeCap(st, ym) {
    var pm = prevMonth(ym), n = 0, spent = 0;
    Object.keys(st.days || {}).forEach(function (d) {
      if (d.slice(0, 7) !== pm) return;
      var day = st.days[d];
      if (day.none || dayMode(day) !== 'b') return;
      n++; spent += modeSum(day, 'b');
    });
    return n >= CAP_MIN_DAYS ? Math.max(CAP_FLOOR, spent) : CAP_DEFAULT;
  }
  // 上限は月が変わった時点で決めて保存する（保存がない月はその場で計算）
  function capFor(st, ym) { var c = st && st.caps; return c && Number.isInteger(c[ym]) ? c[ym] : computeCap(st, ym); }
  function ensureCap(st, ym) { st.caps = st.caps || {}; if (Number.isInteger(st.caps[ym])) return false; st.caps[ym] = computeCap(st, ym); return true; }
  // 経験値の計算に使う予算 ＝ 入れた予算と上限の小さいほう
  function effectiveBudget(st, ym) { return Math.min(budgetFor(st, ym), capFor(st, ym)); }
  // 経験値の計算に使う1日の額（上限が効く）
  function dailyBudget(st, dateStr) { var ym = dateStr.slice(0, 7); return Math.floor(effectiveBudget(st, ym) / daysInMonth(ym)); }
  // 画面に出す1日の目安（入れた予算のまま）
  function shownDaily(st, dateStr) { var ym = dateStr.slice(0, 7); return Math.floor(budgetFor(st, ym) / daysInMonth(ym)); }
  // 1日の基本経験値：100円ごとに1（切り捨て、30まで）、使ってない日は5
  // 予算モードの日：（1日の目安−使った額）÷100 切り捨て（0未満は0）、使った額0円なら+5、30まで
  function baseXp(day, st, dateStr) {
    if (day.none) return NONE_XP;
    if (dayMode(day) === 'b') {
      var spent = modeSum(day, 'b');
      var x = Math.floor(Math.max(0, dailyBudget(st, dateStr) - spent) / YEN_PER_XP) + (spent === 0 ? NONE_XP : 0);
      return Math.min(DAY_XP_MAX, x);
    }
    return Math.min(DAY_XP_MAX, Math.floor(modeSum(day, 'n') / YEN_PER_XP));
  }

  // 額の入力チェック。OKなら {ok:true, value}、だめなら {ok:false, msg}
  function parseAmount(raw, allowZero) {
    var s = String(raw == null ? '' : raw).trim()
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[,，]/g, '');
    if (s === '') return { ok: false, msg: '金額を入れてください。' };
    if (!/^[0-9]+$/.test(s)) return { ok: false, msg: '金額は1以上の整数（数字だけ）で入れてください。' };
    var v = Number(s);
    if (v < (allowZero ? 0 : 1)) return { ok: false, msg: '1円以上で入れてください。' };
    if (v > MAX_AMOUNT) return { ok: false, msg: '1回に入れられるのは1,000,000円までです。' };
    return { ok: true, value: v };
  }

  // lv5Offer：Lv5の案内 0=まだ 1=出し始めた（途中で閉じた） 2=最後まで見た
  function fresh() { return { version: 1, name: '', days: {}, budgetMode: false, budgets: {}, caps: {}, lv5Offer: 0 }; }
  function okOffer(v) { return v === 0 || v === 1 || v === 2; }
  function okCap(v) { return Number.isInteger(v) && v >= 0 && v <= CAP_MAX; }
  function isMonth(s) { return typeof s === 'string' && /^\d{4}-\d{2}$/.test(s) && +s.slice(5) >= 1 && +s.slice(5) <= 12; }
  function okBudget(v) { return Number.isInteger(v) && v >= BUDGET_MIN && v <= BUDGET_MAX; }
  function okItem(it) { return it && typeof it === 'object' && Number.isInteger(it.amount) && it.amount >= (it.mode === 'b' ? 0 : 1) && it.amount <= MAX_AMOUNT && (it.mode == null || it.mode === 'b'); }

  // 保存データを読み込み、壊れた部分は捨てる
  function sanitize(o) {
    var st = fresh();
    if (!o || typeof o !== 'object') return st;
    if (typeof o.name === 'string') st.name = o.name.slice(0, NAME_MAX);
    st.budgetMode = o.budgetMode === true;
    if (okOffer(o.lv5Offer)) st.lv5Offer = o.lv5Offer;
    if (o.budgets && typeof o.budgets === 'object') Object.keys(o.budgets).forEach(function (k) { if (isMonth(k) && okBudget(o.budgets[k])) st.budgets[k] = o.budgets[k]; });
    if (o.caps && typeof o.caps === 'object') Object.keys(o.caps).forEach(function (k) { if (isMonth(k) && okCap(o.caps[k])) st.caps[k] = o.caps[k]; });
    var days = o.days && typeof o.days === 'object' ? o.days : {};
    Object.keys(days).forEach(function (d) {
      if (!isDate(d)) return;
      var v = days[d];
      if (!v || typeof v !== 'object') return;
      if (v.none === true) { st.days[d] = { none: true }; return; }
      var items = Array.isArray(v.items) ? v.items.filter(okItem).map(function (it) {
        var x = { id: String(it.id || Math.random().toString(36).slice(2)), amount: it.amount, memo: String(it.memo || '').slice(0, MEMO_MAX) };
        if (it.mode === 'b') x.mode = 'b';
        return x;
      }) : [];
      if (items.length) st.days[d] = { items: items };
    });
    return st;
  }

  function daySum(day) { return day && day.items ? day.items.reduce(function (a, it) { return a + it.amount; }, 0) : 0; }

  // すべての数字を記録から計算し直す（今日より後の記録は入れない）
  function compute(st, todayStr) {
    var dates = Object.keys(st.days).filter(function (d) { return d <= todayStr; }).sort();
    var per = {}, prev = null, streak = 0, total = 0, maxStreak = 0;
    dates.forEach(function (d) {
      var day = st.days[d];
      streak = (prev && addDays(prev, 1) === d) ? streak + 1 : 1;
      var mult = streak >= 7 ? 15 : streak >= 3 ? 12 : 10; // 10分の1単位
      var mode = day.none ? 'n' : dayMode(day);
      var sum = mode === 'n' ? modeSum(day, 'n') : 0;          // 我慢した額（通常モード）
      var spent = mode === 'b' ? modeSum(day, 'b') : 0;        // 使った額（予算モード）
      var base = baseXp(day, st, d);
      var xp = Math.floor(base * mult / 10);
      per[d] = { date: d, none: !!day.none, mode: mode, sum: sum, spent: spent, base: base, streak: streak, mult: mult / 10, xp: xp };
      total += xp;
      if (streak > maxStreak) maxStreak = streak;
      prev = d;
    });
    var y = addDays(todayStr, -1);
    var current = per[todayStr] ? per[todayStr].streak : per[y] ? per[y].streak : 0;
    var lvIdx = 0;
    for (var i = 0; i < LV.length; i++) if (total >= LV[i]) lvIdx = i;
    var isMax = lvIdx === LV.length - 1;
    var formIdx = 0;
    for (var k = 0; k < FORM_DAYS.length; k++) if (maxStreak >= FORM_DAYS[k]) formIdx = k;
    var month = todayStr.slice(0, 7), monthSum = 0, allSum = 0, monthSpent = 0;
    dates.forEach(function (d) { allSum += per[d].sum; if (d.slice(0, 7) === month) { monthSum += per[d].sum; monthSpent += per[d].spent; } });
    var monthBudget = budgetFor(st, month), monthCap = capFor(st, month);
    var nextForm = formIdx < FORM_DAYS.length - 1 ? FORM_DAYS[formIdx + 1] : null;
    return {
      today: todayStr, per: per, dates: dates, total: total, level: lvIdx + 1, isMax: isMax,
      lvFloor: LV[lvIdx], lvNext: isMax ? null : LV[lvIdx + 1], toNextLevel: isMax ? 0 : LV[lvIdx + 1] - total,
      currentStreak: current, maxStreak: maxStreak, formIdx: formIdx, formName: FORM_NAMES[formIdx],
      nextFormDays: nextForm, toNextForm: nextForm == null ? null : Math.max(1, nextForm - current),
      todayRecorded: !!per[todayStr], todayMult: (function () {
        var s = per[todayStr] ? per[todayStr].streak : current + 1;
        return s >= 7 ? 1.5 : s >= 3 ? 1.2 : 1;
      })(),
      monthSum: monthSum, allSum: allSum, monthSpent: monthSpent, monthBudget: monthBudget, monthCap: monthCap, capActive: monthCap < monthBudget, dailyBudget: shownDaily(st, todayStr), xpDaily: dailyBudget(st, todayStr)
    };
  }


  /* ---------- データの書き出し・読み込み ---------- */
  var FILE_APP = 'setsuyaku-monster', FILE_FORMAT = 1, FILE_MAX_BYTES = 2000000;
  function exportFile(st, nowIso) {
    return JSON.stringify({ app: FILE_APP, format: FILE_FORMAT, exportedAt: nowIso || new Date().toISOString(), data: sanitize(st) }, null, 1);
  }
  // 読み込むファイルを厳しく確かめる。1か所でもおかしければ受け付けない
  function parseImport(text, todayStr) {
    var bad = { ok: false, msg: 'このファイルは読み込めません。節約モンスターで書き出したファイルを選んでください。' };
    if (typeof text !== 'string' || text.length === 0) return bad;
    if (text.length > FILE_MAX_BYTES) return { ok: false, msg: 'ファイルが大きすぎます。' };
    var o;
    try { o = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { return { ok: false, msg: 'ファイルが壊れています（形式が読めません）。' }; }
    if (!o || typeof o !== 'object' || o.app !== FILE_APP) return bad;
    if (o.format !== FILE_FORMAT) return { ok: false, msg: 'このファイルは、このアプリより新しい版で書き出されたため読み込めません。' };
    var d = o.data;
    var broken = { ok: false, msg: 'ファイルの中身が壊れています。別のファイルを選んでください。' };
    if (!d || typeof d !== 'object' || Array.isArray(d)) return broken;
    if (d.name != null && (typeof d.name !== 'string' || d.name.length > NAME_MAX)) return broken;
    if (d.budgetMode != null && typeof d.budgetMode !== 'boolean') return broken;
    if (d.lv5Offer != null && !okOffer(d.lv5Offer)) return broken;
    if (d.budgets != null) {
      if (typeof d.budgets !== 'object' || Array.isArray(d.budgets)) return broken;
      var bk = Object.keys(d.budgets);
      for (var q = 0; q < bk.length; q++) if (!isMonth(bk[q]) || !okBudget(d.budgets[bk[q]])) return broken;
    }
    if (d.caps != null) {
      if (typeof d.caps !== 'object' || Array.isArray(d.caps)) return broken;
      var ck = Object.keys(d.caps);
      for (var w = 0; w < ck.length; w++) if (!isMonth(ck[w]) || !okCap(d.caps[ck[w]])) return broken;
    }
    if (!d.days || typeof d.days !== 'object' || Array.isArray(d.days)) return broken;
    var keys = Object.keys(d.days), items = 0;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], v = d.days[k];
      if (!isDate(k) || !v || typeof v !== 'object') return broken;
      if (todayStr && k > todayStr) return broken;   // 未来の日付は記録画面でも入れられないので断る
      if (v.none === true) { if (v.items != null) return broken; continue; }
      if (!Array.isArray(v.items) || v.items.length === 0) return broken;
      for (var j = 0; j < v.items.length; j++) {
        var it = v.items[j];
        if (!okItem(it)) return broken;
        if (it.memo != null && (typeof it.memo !== 'string' || it.memo.length > MEMO_MAX)) return broken;
      }
      items += v.items.length;
    }
    var st = sanitize(d);
    var sorted = keys.slice().sort();
    return { ok: true, state: st, days: keys.length, items: items, first: sorted[0] || null, last: sorted[sorted.length - 1] || null, exportedAt: typeof o.exportedAt === 'string' ? o.exportedAt : null };
  }

  var api = {
    KEY: KEY, KEY_TEST: KEY_TEST, YEN_PER_XP: YEN_PER_XP, DAY_XP_MAX: DAY_XP_MAX, testDate: testDate, baseXp: baseXp, LV: LV, FORM_DAYS: FORM_DAYS, FORM_NAMES: FORM_NAMES, MAX_AMOUNT: MAX_AMOUNT,
    NONE_XP: NONE_XP, MEMO_MAX: MEMO_MAX, NAME_MAX: NAME_MAX,
    addDays: addDays, isDate: isDate, jstToday: jstToday, today: today, parseAmount: parseAmount,
    BUDGET_MIN: BUDGET_MIN, BUDGET_MAX: BUDGET_MAX, budgetFor: budgetFor, dailyBudget: dailyBudget, shownDaily: shownDaily, CAP_FLOOR: CAP_FLOOR, capFor: capFor, computeCap: computeCap, ensureCap: ensureCap, effectiveBudget: effectiveBudget, CAP_DEFAULT: CAP_DEFAULT, dayMode: dayMode, modeSum: modeSum, daysInMonth: daysInMonth,
    fresh: fresh, sanitize: sanitize, exportFile: exportFile, parseImport: parseImport, daySum: daySum, compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SM = api;
})(this);
