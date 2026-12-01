/* 節約モンスター 計算ロジック（画面とは分けてある。node でもテストできる） */
(function (root) {
  'use strict';
  var KEY = 'setsuyaku_monster_v1', KEY_TEST = 'setsuyaku_monster_v1_test';
  var LV = [0, 20, 60, 120, 200];          // Lv1〜Lv5 に必要な累計経験値
  var FORM_DAYS = [0, 3, 7, 30];              // 第1〜第4形態に必要な「一番長い連続」
  var FORM_NAMES = ['第1形態', '第2形態', '第3形態', '第4形態'];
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
  function baseXp(day) { return day.none ? NONE_XP : Math.min(DAY_XP_MAX, Math.floor(daySum(day) / YEN_PER_XP)); }

  // 額の入力チェック。OKなら {ok:true, value}、だめなら {ok:false, msg}
  function parseAmount(raw) {
    var s = String(raw == null ? '' : raw).trim()
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[,，]/g, '');
    if (s === '') return { ok: false, msg: '金額を入れてください。' };
    if (!/^[0-9]+$/.test(s)) return { ok: false, msg: '金額は1以上の整数（数字だけ）で入れてください。' };
    var v = Number(s);
    if (v < 1) return { ok: false, msg: '1円以上で入れてください。' };
    if (v > MAX_AMOUNT) return { ok: false, msg: '1回に入れられるのは1,000,000円までです。' };
    return { ok: true, value: v };
  }

  function fresh() { return { version: 1, name: '', days: {} }; }

  // 保存データを読み込み、壊れた部分は捨てる
  function sanitize(o) {
    var st = fresh();
    if (!o || typeof o !== 'object') return st;
    if (typeof o.name === 'string') st.name = o.name.slice(0, NAME_MAX);
    var days = o.days && typeof o.days === 'object' ? o.days : {};
    Object.keys(days).forEach(function (d) {
      if (!isDate(d)) return;
      var v = days[d];
      if (!v || typeof v !== 'object') return;
      if (v.none === true) { st.days[d] = { none: true }; return; }
      var items = Array.isArray(v.items) ? v.items.filter(function (it) {
        return it && Number.isInteger(it.amount) && it.amount >= 1 && it.amount <= MAX_AMOUNT;
      }).map(function (it) {
        return { id: String(it.id || Math.random().toString(36).slice(2)), amount: it.amount, memo: String(it.memo || '').slice(0, MEMO_MAX) };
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
      var sum = daySum(day);
      var base = baseXp(day);
      var xp = Math.floor(base * mult / 10);
      per[d] = { date: d, none: !!day.none, sum: sum, base: base, streak: streak, mult: mult / 10, xp: xp };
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
    var month = todayStr.slice(0, 7), monthSum = 0, allSum = 0;
    dates.forEach(function (d) { allSum += per[d].sum; if (d.slice(0, 7) === month) monthSum += per[d].sum; });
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
      monthSum: monthSum, allSum: allSum
    };
  }

  var api = {
    KEY: KEY, KEY_TEST: KEY_TEST, YEN_PER_XP: YEN_PER_XP, DAY_XP_MAX: DAY_XP_MAX, testDate: testDate, baseXp: baseXp, LV: LV, FORM_DAYS: FORM_DAYS, FORM_NAMES: FORM_NAMES, MAX_AMOUNT: MAX_AMOUNT,
    NONE_XP: NONE_XP, MEMO_MAX: MEMO_MAX, NAME_MAX: NAME_MAX,
    addDays: addDays, isDate: isDate, jstToday: jstToday, today: today, parseAmount: parseAmount,
    fresh: fresh, sanitize: sanitize, daySum: daySum, compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SM = api;
})(this);
