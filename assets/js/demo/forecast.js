/* AIのデモ: 仕込み数の予測。架空の販売データから、ブラウザの中で実際に計算する（曜日・天気・イベントごとの平均を使う簡単な方法） */
(function () {
  'use strict';

  var WD = ['月', '火', '水', '木', '金', '土'];
  var WX = { sun: '晴れ', cloud: 'くもり', rain: '雨' };

  /* ---- 架空の販売データ（8週間・月〜土）を、決まった乱数で作る ---- */
  var seed = 20261152;
  function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  var BASE = [92, 85, 88, 84, 106, 70];
  var TRUE_WX = { sun: 1, cloud: 0.95, rain: 0.8 };
  var HIST = [];
  for (var w = 0; w < 8; w++) {
    for (var d = 0; d < 6; d++) {
      var r = rnd();
      var wx = r < 0.55 ? 'sun' : r < 0.8 ? 'cloud' : 'rain';
      var ev = rnd() < 0.1;
      var noise = 1 + (rnd() + rnd() + rnd() - 1.5) * 0.2;
      HIST.push({ w: w, d: d, wx: wx, ev: ev, n: Math.round(BASE[d] * TRUE_WX[wx] * (ev ? 1.25 : 1) * noise) });
    }
  }

  /* ---- 予測のしかた: 曜日の基準 × 天気の係数 × イベントの係数。係数は過去のデータから求める ---- */
  function fit(rows) {
    var base = [0, 0, 0, 0, 0, 0], wf = { sun: 1, cloud: 1, rain: 1 }, ef = 1;
    for (var it = 0; it < 4; it++) {
      for (var d = 0; d < 6; d++) {
        var xs = rows.filter(function (x) { return x.d === d; });
        base[d] = xs.reduce(function (s, x) { return s + x.n / (wf[x.wx] * (x.ev ? ef : 1)); }, 0) / xs.length;
      }
      ['cloud', 'rain'].forEach(function (k) {
        var xs = rows.filter(function (x) { return x.wx === k && !x.ev; });
        if (xs.length) wf[k] = xs.reduce(function (s, x) { return s + x.n / base[x.d]; }, 0) / xs.length;
      });
      var es = rows.filter(function (x) { return x.ev; });
      if (es.length) ef = es.reduce(function (s, x) { return s + x.n / (base[x.d] * wf[x.wx]); }, 0) / es.length;
    }
    var res = rows.map(function (x) { return x.n / (base[x.d] * wf[x.wx] * (x.ev ? ef : 1)) - 1; });
    var sd = Math.sqrt(res.reduce(function (s, v) { return s + v * v; }, 0) / Math.max(1, res.length - 1));
    return { base: base, wf: wf, ef: ef, sd: sd, hasEvent: es.length > 0 };
  }
  function predict(m, d, wx, ev) { return m.base[d] * m.wf[wx] * (ev && m.hasEvent ? m.ef : 1); }

  var M = fit(HIST);

  /* ---- 過去2週間で試す（その日より前のデータだけで予測して、実際と比べる） ---- */
  var errModel = [], errNaive = [];
  for (var i = 36; i < 48; i++) {
    var m = fit(HIST.slice(0, i));
    var x = HIST[i];
    errModel.push(Math.abs(predict(m, x.d, x.wx, x.ev) - x.n));
    errNaive.push(Math.abs(HIST[i - 6].n - x.n));
  }
  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }

  /* ---- 画面 ---- */
  var wxBox = document.getElementById('fcWx');
  var NEXT = [
    { wx: 'sun', ev: false }, { wx: 'cloud', ev: false }, { wx: 'rain', ev: false },
    { wx: 'sun', ev: false }, { wx: 'sun', ev: false }, { wx: 'sun', ev: true }
  ];
  wxBox.innerHTML = NEXT.map(function (n, d) {
    return '<div class="wx-day"><p class="d">' + WD[d] + '</p>' +
      '<select data-wx="' + d + '" aria-label="来週' + WD[d] + '曜の天気">' + Object.keys(WX).map(function (k) { return '<option value="' + k + '"' + (k === n.wx ? ' selected' : '') + '>' + WX[k] + '</option>'; }).join('') + '</select>' +
      '<label><input type="checkbox" data-ev="' + d + '"' + (n.ev ? ' checked' : '') + '>イベント</label></div>';
  }).join('');

  var policy = 'safe';
  document.querySelectorAll('[data-policy]').forEach(function (b) {
    b.addEventListener('click', function () {
      policy = b.getAttribute('data-policy');
      document.querySelectorAll('[data-policy]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      draw();
    });
  });
  wxBox.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-wx')) NEXT[+t.getAttribute('data-wx')].wx = t.value;
    if (t.hasAttribute('data-ev')) NEXT[+t.getAttribute('data-ev')].ev = t.checked;
    draw();
  });

  function pct(v) { return Math.round(v * 100); }
  document.getElementById('fcModel').innerHTML =
    '<li><b>曜日の基準</b><span>' + WD.map(function (w, d) { return w + Math.round(M.base[d]); }).join('・') + '（食・晴れの日）</span></li>' +
    '<li><b>天気</b><span>くもりの日は晴れの' + pct(M.wf.cloud) + '%、雨の日は' + pct(M.wf.rain) + '%</span></li>' +
    '<li><b>イベント</b><span>近くでイベントがある日は' + pct(M.ef) + '%（過去' + HIST.filter(function (x) { return x.ev; }).length + '日分から）</span></li>' +
    '<li><b>ばらつき</b><span>予測とのずれは、おおむね±' + pct(M.sd * 1.28) + '%の中に収まる（過去の8割の日）</span></li>';
  document.getElementById('fcErr').innerHTML =
    '<div><p class="k">このデモの予測</p><p class="v">±' + mean(errModel).toFixed(1) + '<small>食</small></p><p class="s">1日あたりの平均のずれ</p></div>' +
    '<div><p class="k">「先週の同じ曜日と同じ数」</p><p class="v">±' + mean(errNaive).toFixed(1) + '<small>食</small></p><p class="s">比べるための、いちばん簡単な決め方</p></div>' +
    '<div><p class="k">試した期間</p><p class="v">12<small>日</small></p><p class="s">直近2週間。その日より前のデータだけで予測</p></div>';

  function draw() {
    var rows = NEXT.map(function (n, d) {
      /* 表に出す値（整数）で計算し、表の数字と合計・仕込み数が食い違わないようにする */
      var raw = predict(M, d, n.wx, n.ev);
      var p = Math.round(raw);
      var lo = Math.round(raw * (1 - 1.28 * M.sd)), hi = Math.round(raw * (1 + 1.28 * M.sd));
      var prep = policy === 'safe' ? hi : p;
      return { d: d, n: n, p: p, lo: lo, hi: hi, prep: prep };
    });
    document.getElementById('fcBody').innerHTML = rows.map(function (r) {
      return '<tr><td>' + WD[r.d] + '</td><td>' + WX[r.n.wx] + (r.n.ev ? '・イベント' : '') + '</td><td class="num">' + r.p + '</td><td class="num">' + r.lo + '〜' + r.hi + '</td><td class="num"><b>' + r.prep + '</b></td></tr>';
    }).join('');
    var tp = rows.reduce(function (s, r) { return s + r.p; }, 0);
    var tprep = rows.reduce(function (s, r) { return s + r.prep; }, 0);
    document.getElementById('fcFoot').innerHTML = '<tr><td colspan="2">来週の合計</td><td class="num">' + tp + '</td><td></td><td class="num">' + tprep + '</td></tr>';
    chart(rows);
  }

  function chart(rows) {
    /* スマホでは直近2週間に絞り、文字が小さくなりすぎない座標で描く */
    var narrow = window.innerWidth <= 600;
    var past = HIST.slice(narrow ? 36 : 24);
    var W = narrow ? 430 : 1000, H = narrow ? 320 : 300, L = narrow ? 34 : 44, R = 6, T = 16, B = 44;
    var fs = narrow ? 13 : 12;
    var n = past.length + rows.length + 2;
    var bw = (W - L - R) / n;
    var max = 150;
    function y(v) { return T + (H - T - B) * (1 - v / max); }
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="直近4週間の販売数（灰色）と、来週の予測（青）と予測の幅">';
    [0, 50, 100, 150].forEach(function (v) {
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#d6dce3" stroke-width="1"/>';
      s += '<text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="' + fs + '" fill="#636e7c">' + v + '</text>';
    });
    past.forEach(function (x, i) {
      var cx = L + bw * i;
      s += '<rect x="' + (cx + bw * 0.18) + '" y="' + y(x.n) + '" width="' + (bw * 0.64) + '" height="' + (y(0) - y(x.n)) + '" fill="' + (x.wx === 'rain' ? '#aab4c2' : '#d6dce3') + '"><title>' + (x.w === 7 ? '先週' : (8 - x.w) + '週前') + 'の' + WD[x.d] + '曜・' + WX[x.wx] + (x.ev ? '・イベント' : '') + ': ' + x.n + '食</title></rect>';
      if (x.d === 0) s += '<text x="' + (cx + bw * 3) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="' + fs + '" fill="#596779">' + (x.w === 7 ? '先週' : (8 - x.w) + '週前') + '</text>';
    });
    var off = past.length + 2;
    s += '<line x1="' + (L + bw * (off - 1)) + '" x2="' + (L + bw * (off - 1)) + '" y1="' + T + '" y2="' + y(0) + '" stroke="#636e7c" stroke-dasharray="3 4"/>';
    rows.forEach(function (r, i) {
      var cx = L + bw * (off + i);
      s += '<rect x="' + (cx + bw * 0.18) + '" y="' + y(r.p) + '" width="' + (bw * 0.64) + '" height="' + (y(0) - y(r.p)) + '" fill="#245fca"><title>来週' + WD[r.d] + '曜の予測: ' + Math.round(r.p) + '食（' + Math.round(r.lo) + '〜' + Math.round(r.hi) + '）</title></rect>';
      s += '<line x1="' + (cx + bw / 2) + '" x2="' + (cx + bw / 2) + '" y1="' + y(r.hi) + '" y2="' + y(r.lo) + '" stroke="#152238" stroke-width="1.5"/>';
      s += '<line x1="' + (cx + bw * 0.3) + '" x2="' + (cx + bw * 0.7) + '" y1="' + y(r.hi) + '" y2="' + y(r.hi) + '" stroke="#152238" stroke-width="1.5"/>';
      s += '<line x1="' + (cx + bw * 0.3) + '" x2="' + (cx + bw * 0.7) + '" y1="' + y(r.lo) + '" y2="' + y(r.lo) + '" stroke="#152238" stroke-width="1.5"/>';
    });
    s += '<text x="' + (L + bw * (off + 3)) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="#245fca">来週（予測）</text>';
    s += '</svg>';
    document.getElementById('fcChart').innerHTML = s;
  }

  draw();
  var lastNarrow = window.innerWidth <= 600, rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { var nw = window.innerWidth <= 600; if (nw !== lastNarrow) { lastNarrow = nw; draw(); } }, 150);
  });
})();
