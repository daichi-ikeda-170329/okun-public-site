/* AIのデモ: 注文書の読み取り。結果はデモ用に用意したもの（本物のAIにはつないでいない） */
(function () {
  'use strict';

  var IMG = document.getElementById('ordImg').getAttribute('src').replace(/order-[a-z]+\.png$/, '');

  /* 見本ごとの「読み取り結果」。need は人の確認が要る項目と、その理由 */
  var SAMPLES = {
    clean: {
      img: 'order-clean.png',
      alt: '架空の注文書（見本A）。なぎさホテル（架空）から、食用油と米の注文',
      cap: '見本A　株式会社なぎさホテル（架空）からの注文書',
      head: { '発注日': '2026-12-19', '発注元': '株式会社なぎさホテル（架空）', '納品希望日': '2026-12-26', '納品先': '徳島市〇〇町1-2（架空）', '備考': '（なし）' },
      needHead: {},
      lines: [
        { name: '食用油 16.5kg', qty: 30, unit: '缶', price: 6800 },
        { name: '米 10kg', qty: 10, unit: '袋', price: 4300 }
      ]
    },
    note: {
      img: 'order-note.png',
      alt: '架空の注文書（見本B）。ひのき工房（架空）から、合板・角材など4品目の注文。備考に「前回と同じ品番です」',
      cap: '見本B　合同会社ひのき工房（架空）からの注文書',
      head: { '発注日': '2026-12-13', '発注元': '合同会社ひのき工房（架空）', '納品希望日': '2026-12-17', '納品先': '徳島市〇〇町1-2（架空）', '備考': '前回と同じ品番です' },
      needHead: { '備考': '品番が注文書に書かれていません。前回の注文と照らし合わせてください。' },
      lines: [
        { name: '合板 12mm', qty: 10, unit: '枚', price: 2400 },
        { name: '角材 90角', qty: 3, unit: '本', price: 1850 },
        { name: '段ボール箱 60サイズ', qty: 30, unit: '枚', price: 85 },
        { name: 'コピー用紙 A4', qty: 30, unit: '箱', price: 3200 }
      ]
    },
    hand: {
      img: 'order-handwritten.png',
      alt: '架空の注文書（見本C）。あおば建材（架空）から3品目の注文。段ボールの数量が手書きで20から40に訂正され、備考に手書きの書き込みがある',
      cap: '見本C　あおば建材株式会社（架空）からの注文書。手書きの訂正あり',
      head: { '発注日': '2026-12-13', '発注元': 'あおば建材株式会社（架空）', '納品希望日': '2026-12-19', '納品先': '阿南市〇〇町5-6（架空）', '備考': '12/18 午前着に変更可？（手書き）' },
      needHead: { '備考': '手書きの問い合わせです。納品日を変えられるか、先方への返事が要ります。', '納品希望日': '備考の手書きで、12/18への変更を相談されています。' },
      lines: [
        { name: '段ボール箱 60サイズ', qty: 40, unit: '枚', price: 85, need: '印字の「20」を線で消し、手書きで「40」と書いてあります。原本で確かめてください。' },
        { name: '食用油 16.5kg', qty: 10, unit: '缶', price: 6800 },
        { name: 'コピー用紙 A4', qty: 50, unit: '箱', price: 3200 }
      ]
    }
  };

  var current = 'clean';
  var img = document.getElementById('ordImg');
  var cap = document.getElementById('ordCap');
  var scan = document.getElementById('ordScan');
  var runBtn = document.getElementById('ordRun');
  var status = document.getElementById('ordStatus');
  var out = document.getElementById('ordOut');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function yen(n) { return n.toLocaleString('ja-JP'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function empty() {
    out.innerHTML = '<div class="empty">左の「読み取る」を押すと、<br>ここに表の下書きが出ます。</div>';
    status.textContent = '';
  }

  document.querySelectorAll('[data-sample]').forEach(function (b) {
    b.addEventListener('click', function () {
      current = b.getAttribute('data-sample');
      document.querySelectorAll('[data-sample]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var s = SAMPLES[current];
      img.src = IMG + s.img;
      img.alt = s.alt;
      cap.textContent = s.cap;
      clearTimeout(timer);
      scan.hidden = true;
      runBtn.disabled = false;
      empty();
    });
  });
  var timer = null;

  runBtn.addEventListener('click', function () {
    runBtn.disabled = true;
    status.textContent = '読み取り中…';
    out.innerHTML = '<div class="empty">読み取り中…</div>';
    var dur = reduce ? 0 : 1100;
    if (!reduce) {
      scan.hidden = false;
      var h = img.getBoundingClientRect().height;
      var t0 = null;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        scan.style.transform = 'translateY(' + (p * (h - 3)) + 'px)';
        if (p < 1) requestAnimationFrame(step); else scan.hidden = true;
      };
      requestAnimationFrame(step);
    }
    clearTimeout(timer);
    timer = setTimeout(function () {
      render(SAMPLES[current]);
      runBtn.disabled = false;
      if (window.innerWidth <= 1020) out.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }, dur + 80);
  });

  function render(s) {
    var needCount = Object.keys(s.needHead).length + s.lines.filter(function (l) { return l.need; }).length;
    var html = '';
    html += '<p class="small" style="margin:0 0 12px">' + (needCount
      ? '<span class="flag solid">要確認' + needCount + '件</span>　印の付いた項目を先に確かめてください。'
      : '<span class="flag mute">要確認0件</span>　印はありませんが、数量・金額と明細の件数は原本と照合します。') + '</p>';
    html += '<dl class="dl">';
    Object.keys(s.head).forEach(function (k) {
      var n = s.needHead[k];
      html += '<dt>' + k + '</dt><dd>' + esc(s.head[k]) + (n ? ' <span class="flag">要確認</span><br><span class="small muted">' + esc(n) + '</span>' : '') + '</dd>';
    });
    html += '</dl>';
    html += '<div class="scroll-x"><table class="dtbl"><caption>明細（照合した行に印を付けてください）</caption><thead><tr><th>品名</th><th class="num">数量</th><th class="num hide-sp">単価</th><th class="num">金額</th><th>照合</th></tr></thead><tbody>';
    s.lines.forEach(function (l, i) {
      var q = l.need
        ? '<input class="dinput" style="width:4.6em;margin:0;padding:4px 6px;text-align:right" type="number" min="0" inputmode="numeric" value="' + l.qty + '" data-qty="' + i + '" aria-label="' + esc(l.name) + 'の数量">'
        : l.qty;
      html += '<tr' + (l.need ? ' class="need"' : '') + '><td>' + esc(l.name) + '<span class="only-sp small muted">単価' + yen(l.price) + '円</span>' + (l.need ? ' <span class="flag">要確認</span>' : '') + '</td>' +
        '<td class="num">' + q + ' ' + l.unit + '</td><td class="num hide-sp">' + yen(l.price) + '</td>' +
        '<td class="num" data-amt="' + i + '">' + yen(l.qty * l.price) + '</td>' +
        '<td><label class="check-line"><input type="checkbox" data-ok="' + i + '" aria-label="' + esc(l.name) + 'を原本と照合した"><span class="small hide-sp">済</span></label></td></tr>' +
        (l.need ? '<tr class="need need-note"><td colspan="5"><span class="small muted">' + esc(l.need) + '</span></td></tr>' : '');
    });
    html += '</tbody><tfoot><tr><td colspan="2">合計（税抜・注文書の単価から計算）</td><td class="hide-sp"></td><td class="num" id="ordTotal"></td><td></td></tr></tfoot></table></div>';
    html += '<p class="pane-h" style="margin-top:22px"><span><span class="step">3</span>　照合が済んだら書き出す</span></p>';
    html += '<div class="drow" style="margin-top:0"><button class="dbtn" type="button" id="ordCsv" disabled>CSVを書き出す</button><span class="small muted" id="ordLeft"></span></div>';
    out.innerHTML = html;
    status.textContent = '読み取りました（デモ用に用意した結果）';

    var lines = s.lines.map(function (l) { return { name: l.name, qty: l.qty, unit: l.unit, price: l.price }; });
    var csvBtn = document.getElementById('ordCsv');
    var left = document.getElementById('ordLeft');

    function refresh() {
      var total = 0;
      lines.forEach(function (l, i) {
        total += l.qty * l.price;
        out.querySelector('[data-amt="' + i + '"]').textContent = yen(l.qty * l.price);
      });
      document.getElementById('ordTotal').textContent = yen(total) + '円';
      var boxes = out.querySelectorAll('[data-ok]');
      var done = Array.prototype.filter.call(boxes, function (b) { return b.checked; }).length;
      csvBtn.disabled = done < boxes.length;
      left.textContent = done < boxes.length ? 'あと' + (boxes.length - done) + '行の照合が残っています' : 'すべての行を照合しました';
    }
    out.querySelectorAll('[data-qty]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var v = parseInt(inp.value, 10);
        if (v < 0) { v = 0; inp.value = 0; }
        lines[+inp.getAttribute('data-qty')].qty = isNaN(v) ? 0 : v;
        refresh();
      });
    });
    out.querySelectorAll('[data-ok]').forEach(function (b) { b.addEventListener('change', refresh); });
    csvBtn.addEventListener('click', function () {
      var rows = [['発注日', '発注元', '納品希望日', '納品先', '品名', '数量', '単位', '単価', '金額', '備考']];
      lines.forEach(function (l) {
        rows.push([s.head['発注日'], s.head['発注元'], s.head['納品希望日'], s.head['納品先'], l.name, l.qty, l.unit, l.price, l.qty * l.price, s.head['備考'] === '（なし）' ? '' : s.head['備考']]);
      });
      var csv = '﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'demo-order-' + current + '.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      left.textContent = 'CSVを書き出しました（架空のデータです）';
    });
    refresh();
  }
})();
