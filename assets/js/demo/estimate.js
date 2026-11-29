/* AIのデモ: 見積書の下書き。単価表の言葉と数字をメモから拾う決まった手順で動く（AIにはつないでいない） */
(function () {
  'use strict';

  /* 架空の単価表（税抜）。keys はメモで拾う言葉、block はあれば別物として扱う言葉 */
  var PRICES = [
    { id: 'ac2', name: '壁掛けエアコン清掃（お掃除機能付き）', unit: '台', price: 18000, keys: ['お掃除機能'] },
    { id: 'ac', name: '壁掛けエアコン清掃（標準）', unit: '台', price: 9000, keys: ['エアコン'], block: ['業務用', '天井', '室外機'] },
    { id: 'hood', name: '換気扇（レンジフード）清掃', unit: '台', price: 15000, keys: ['換気扇', 'レンジフード'] },
    { id: 'bath', name: '浴室清掃', unit: '式', price: 16000, keys: ['浴室', '風呂'] },
    { id: 'mold', name: '浴室の防カビコート', unit: '式', price: 5000, keys: ['防カビ'] },
    { id: 'wc', name: 'トイレ清掃', unit: 'か所', price: 8000, keys: ['トイレ'] },
    { id: 'sink', name: '洗面所清掃', unit: 'か所', price: 7000, keys: ['洗面'] }
  ];

  var MEMOS = [
    '山田様（架空）　戸建て\nエアコン清掃 3台（うち1台お掃除機能付き）\n換気扇 1台\n浴室 1、防カビコートも希望\n駐車場なし、近くのコインパーキング',
    '川口様（架空）　マンション3階\nエアコン 2台\nトイレ 2か所、洗面所 1か所\nベランダの室外機も見てほしいとのこと',
    'カフェしおかぜ様（架空）　店舗\n業務用エアコン 天井埋込 2台\nトイレ\n営業前の朝7時から作業希望'
  ];

  var memo = document.getElementById('estMemo');
  var out = document.getElementById('estOut');

  function yen(n) { return n.toLocaleString('ja-JP'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) {
    return s.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      /* 漢数字は、台・か所などの数え方の直前にあるときだけ数字にする（「三好様」「一度」は変えない） */
      .replace(/([一二三四五六七八九十]+)(?=\s*(台|か所|箇所|ヶ所|カ所|個|式|部屋|枚))/g, function (k) {
        var D = '一二三四五六七八九';
        var i = k.indexOf('十');
        if (i < 0) return String(D.indexOf(k) + 1);
        var tens = i === 0 ? 1 : D.indexOf(k.charAt(0)) + 1;
        var ones = i === k.length - 1 ? 0 : D.indexOf(k.charAt(i + 1)) + 1;
        return String(tens * 10 + ones);
      });
  }
  function hasAny(s, list) { return (list || []).some(function (k) { return s.indexOf(k) >= 0; }); }

  /* 単価表を表に出す */
  var tb = document.querySelector('#estPrices tbody');
  tb.innerHTML = PRICES.map(function (p) {
    return '<tr><td>' + p.name + '</td><td class="u">' + p.unit + '</td><td class="num">' + yen(p.price) + '</td><td class="small muted">' + p.keys.join('・') + '</td></tr>';
  }).join('');

  function parse(text) {
    var lines = [], todo = [], customer = '';
    var parking = false;
    var rows = norm(text).split(/\n/);
    rows.forEach(function (row, ri) {
      row = row.trim();
      if (!row) return;
      if (ri === 0 && /様/.test(row)) { customer = row.split(/[ 　]/)[0]; return; }
      row.split(/[、，。]/).forEach(function (seg) {
        seg = seg.trim();
        if (!seg) return;
        if (/駐車|パーキング/.test(seg)) {
          if (!parking) {
            parking = true;
            todo.push({ tag: '要確認', text: '「' + seg + '」: 駐車料金は実費のため、見積書には「別途」と書きます。金額を入れるか決めてください。' });
          }
          return;
        }
        var item = null;
        PRICES.forEach(function (p) {
          if (!item && hasAny(seg, p.keys) && !hasAny(seg, p.block)) item = p;
        });
        /* 「エアコン 3台（うち1台お掃除機能付き）」のような書き方 */
        var uchi = seg.match(/うち\s*(\d+)\s*台?\s*お掃除機能/);
        if (uchi && /エアコン/.test(seg)) {
          var total = seg.replace(/うち.*$/, '').match(/(\d+)\s*台/);
          var n2 = +uchi[1];
          var n1 = total ? +total[1] - n2 : 0;
          if (n1 > 0) lines.push({ p: PRICES[1], qty: n1, src: seg });
          lines.push({ p: PRICES[0], qty: n2, src: seg });
          return;
        }
        if (!item) {
          if (/\d+\s*時/.test(seg)) {
            todo.push({ tag: '要確認', text: '「' + seg + '」: 作業の時間帯の希望です。時間外の料金がかかるか確かめてください。' });
          } else if (/業務用|天井/.test(seg)) {
            todo.push({ tag: '要確認', text: '「' + seg + '」: 単価表に無い品目です。型番を確かめて、個別に見積もってください（見積書には入れていません）。' });
          } else {
            todo.push({ tag: '要確認', text: '「' + seg + '」: 単価表に無い内容のため、見積書に入れていません。入れるかどうか判断してください。' });
          }
          return;
        }
        var m = seg.match(/(\d+)\s*(台|か所|箇所|ヶ所|カ所|個|式)?/);
        var qty = m ? +m[1] : 1;
        var line = { p: item, qty: qty, src: seg };
        if (!m && item.unit !== '式') {
          line.need = '数量が書かれていないため、1' + item.unit + 'としました。';
        }
        lines.push(line);
      });
    });
    /* 同じ品目はまとめる */
    var merged = [];
    lines.forEach(function (l) {
      var same = merged.filter(function (x) { return x.p.id === l.p.id; })[0];
      if (same) { same.qty += l.qty; if (l.need) same.need = l.need; } else merged.push(l);
    });
    merged.sort(function (a, b) { return PRICES.indexOf(a.p) - PRICES.indexOf(b.p); });
    return { customer: customer, lines: merged, todo: todo, parking: parking };
  }

  function run() {
    if (!memo.value.trim()) {
      out.innerHTML = '<div class="empty">メモが空です。現場のメモを書くか、上の見本を選んでください。</div>';
      return;
    }
    var r = parse(memo.value);
    var sub = 0;
    var body = r.lines.map(function (l) {
      var amt = l.qty * l.p.price;
      sub += amt;
      return '<tr' + (l.need ? ' class="need"' : '') + '><td>' + esc(l.p.name) + '<span class="only-sp small muted">単価' + yen(l.p.price) + '円</span>' + (l.need ? ' <span class="flag">要確認</span><br><span class="small muted">' + esc(l.need) + '</span>' : '') + '</td><td class="num">' + l.qty + l.p.unit + '</td><td class="num hide-sp">' + yen(l.p.price) + '</td><td class="num">' + yen(amt) + '</td></tr>';
    }).join('');
    if (r.parking) body += '<tr class="need"><td>駐車料金 <span class="flag">要確認</span></td><td class="num">1式</td><td class="num hide-sp">—</td><td class="num">別途（実費）</td></tr>';
    if (!r.lines.length) body = '<tr><td colspan="4" class="muted">単価表にある品目が、メモから見つかりませんでした。</td></tr>';
    var tax = Math.floor(sub * 0.1);
    var needN = r.todo.length + r.lines.filter(function (l) { return l.need; }).length;
    var html = '<div class="estdoc">' +
      '<h4>御見積書</h4><p class="small muted" style="margin:0;text-align:center">下書き・担当者の確認前</p>' +
      '<p class="to">' + esc(r.customer || 'お客様') + '</p>' +
      '<div class="meta"><span>件名　ハウスクリーニング</span><span>みどり住まいサービス（架空）</span></div>' +
      '<div class="total"><span class="small">お見積金額（税込）</span><b>' + yen(sub + tax) + '円</b></div>' +
      '<div class="scroll-x"><table class="dtbl"><thead><tr><th>品目</th><th class="num">数量</th><th class="num hide-sp">単価</th><th class="num">金額</th></tr></thead><tbody>' + body + '</tbody>' +
      '<tfoot><tr><td colspan="2">小計（税抜）</td><td class="hide-sp"></td><td class="num">' + yen(sub) + '</td></tr><tr><td colspan="2">消費税（10%）</td><td class="hide-sp"></td><td class="num">' + yen(tax) + '</td></tr><tr><td colspan="2">合計（税込）</td><td class="hide-sp"></td><td class="num">' + yen(sub + tax) + '</td></tr></tfoot></table></div>' +
      '</div>';
    html += '<p class="todo-h">担当の方に確かめていただくこと（' + needN + '件）</p>';
    if (needN) {
      html += '<ul class="todo">' + r.todo.map(function (t) { return '<li><span class="flag">' + t.tag + '</span><span>' + esc(t.text) + '</span></li>'; }).join('') +
        r.lines.filter(function (l) { return l.need; }).map(function (l) { return '<li><span class="flag">要確認</span><span>「' + esc(l.src) + '」: ' + esc(l.need) + '</span></li>'; }).join('') + '</ul>';
    } else {
      html += '<p class="small muted" style="margin:8px 0 0">要確認の点はありません。金額と品目は、送る前に担当の方が確かめます。</p>';
    }
    out.innerHTML = html;
  }

  document.querySelectorAll('[data-memo]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-memo]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      memo.value = MEMOS[+b.getAttribute('data-memo')];
      run();
    });
  });
  document.getElementById('estRun').addEventListener('click', function () {
    run();
    if (window.innerWidth <= 1020) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  memo.value = MEMOS[0];
  run();
})();
