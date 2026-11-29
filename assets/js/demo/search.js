/* AIのデモ: 社内マニュアルの検索。ブラウザの中で実際に検索する（文字の並びが似ている箇所を探す簡単な方法。AIにはつないでいない） */
(function () {
  'use strict';

  /* 架空の食品工場「しらさぎ食品」の社内文書（抜粋） */
  var DOCS = [
    { doc: '就業規則', sec: '第18条 年次有給休暇', text: '年次有給休暇は、取得する日の3日前までに勤怠システムで申請する。急な病気などで当日休むときは、朝8時までに班長へ電話で連絡し、出勤した日に勤怠システムで申請する。有給休暇は半日単位でも取得できる。' },
    { doc: '就業規則', sec: '第20条 慶弔休暇', text: '本人が結婚するときは5日、配偶者が出産するときは2日、父母・配偶者・子が亡くなったときは5日の慶弔休暇を取得できる。申請は総務課に申請書を出す。' },
    { doc: '就業規則', sec: '第25条 給与の支払い', text: '給与は毎月末日に締め、翌月25日に指定の口座へ振り込む。25日が休日のときは、その前の営業日に振り込む。' },
    { doc: '経費精算の手順', sec: '1. 交通費', text: '業務での移動にかかった交通費は、月末で締め、翌月5日までに精算アプリで申請する。自家用車で移動したときは、走行距離1kmにつき20円を支給する。' },
    { doc: '経費精算の手順', sec: '2. 立替えた購入品', text: '立替えて購入したものは、領収書の写真を精算アプリに添付して申請し、領収書の原本は総務課の提出箱に入れる。3万円を超える購入は、事前に課長の承認を受ける。' },
    { doc: '設備トラブルの対応', sec: '第2冷凍庫の温度異常', text: '第2冷凍庫の温度表示がマイナス15度より上がったときは、まず扉が閉まっているかを確かめ、10分後にもう一度温度を見る。戻らないときは製造課長に連絡し、中の製品を第1冷凍庫に移す。温度記録表に時刻と温度を書く。' },
    { doc: '設備トラブルの対応', sec: '出荷ラベルのプリンター', text: '出荷ラベルのプリンターが印字しないときは、ラベルのロールの向きを確かめ、印字ヘッドをアルコール綿で拭き、電源を入れ直す。直らないときは、事務所の棚にある予備のプリンターを使い、総務課に修理を頼む。' },
    { doc: '設備トラブルの対応', sec: '包装機の停止', text: '包装機が止まったときは、非常停止ボタンが押されていないかを確かめる。フィルムの詰まりは、電源を切ってから取り除く。動いている機械に手を入れない。' },
    { doc: '衛生管理のきまり', sec: '作業場に入る前', text: '作業場に入る前に、手を30秒以上洗い、粘着ローラーで衣服のほこりを取り、爪が短いかを確かめる。下痢・発熱・手の傷があるときは作業に入らず、班長に申し出る。' },
    { doc: '衛生管理のきまり', sec: 'アレルゲンの切り替え', text: 'えび・かにを使う製品をつくる日は、使うラインを分ける。製品を切り替えるときは、ラインを洗浄し、洗浄記録表に担当者と時刻を書く。' },
    { doc: '新人の受け入れ', sec: '初日に渡すもの', text: '入社の初日には、作業着2着・長靴・ロッカーの鍵・衛生チェック表を渡す。作業着のサイズは、入社前に総務課が聞いておく。' },
    { doc: '社用車の使い方', sec: '予約と給油', text: '社用車を使うときは、事務所の予約表に名前と行き先を書く。給油は車に積んである給油カードを使い、戻ったら走行距離を記録する。' },
    { doc: '社用車の使い方', sec: '事故が起きたとき', text: '社用車で事故が起きたときは、けが人の救護を最優先にし、警察に連絡する。そのあと総務課に連絡し、総務課が保険会社に連絡する。その場で相手と示談の約束をしない。' },
    { doc: '来客と納品業者の対応', sec: '納品業者の受付', text: '納品業者は裏口で受け付け、入館記録に会社名と時刻を書いてもらう。作業場に入るときは、衛生着と帽子を着けてもらう。' }
  ];
  /* 言い換え（本番ではAIが意味でくみ取る部分を、デモでは少しだけ辞書で補う） */
  var SYN = [
    ['有休', '有給休暇'], ['給料日', '給与 支払い 振り込'], ['締め切り', '締め'], ['締切', '締め'], ['休み', '休暇'], ['ボーナス', '賞与'], ['給料', '給与'], ['お給料', '給与'],
    ['プリンタ', 'プリンター'], ['冷凍室', '冷凍庫'], ['精算', '精算'], ['電車代', '交通費'], ['ガソリン', '給油'],
    ['車', '社用車'], ['新入社員', '新人'], ['エビ', 'えび'], ['カニ', 'かに'], ['業者', '納品業者']
  ];
  var STOP = ['です', 'ます', 'すか', 'たら', 'ばい', 'いい', 'まで', 'ので', 'とき', 'こと', 'する', 'には', 'ては', 'どう', 'なに', '何を', 'いつ', 'どこ', 'はい', '日は', 'のは', 'るは'];

  function norm(s) {
    return s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[？?！!。、，,．.\s「」（）()・]/g, ' ');
  }
  function expand(q) {
    SYN.forEach(function (p) { if (q.indexOf(p[0]) >= 0 && q.indexOf(p[1]) < 0) q += ' ' + p[1]; });
    return q;
  }
  function grams(s) {
    var out = {};
    s.split(' ').forEach(function (w) {
      for (var i = 0; i < w.length - 1; i++) {
        var g = w.substr(i, 2);
        if (STOP.indexOf(g) < 0) out[g] = 1;
      }
    });
    return Object.keys(out);
  }
  var DG = DOCS.map(function (d) { return grams(norm(d.sec + ' ' + d.text)); });
  var DF = {};
  DG.forEach(function (gs) { gs.forEach(function (g) { DF[g] = (DF[g] || 0) + 1; }); });
  function idf(g) { return Math.log((DOCS.length + 1) / ((DF[g] || 0) + 0.5)); }

  function search(q) {
    var qg = grams(norm(expand(q)));
    if (!qg.length) return { qg: qg, hits: [] };
    var maxScore = qg.reduce(function (s, g) { return s + idf(g); }, 0);
    var hits = DOCS.map(function (d, i) {
      var set = {};
      DG[i].forEach(function (g) { set[g] = 1; });
      var s = 0, n = 0;
      qg.forEach(function (g) { if (set[g]) { s += idf(g); n++; } });
      return { d: d, score: s / maxScore, n: n };
    }).filter(function (h) { return h.n > 0; });
    hits.sort(function (a, b) { return b.score - a.score; });
    return { qg: qg, hits: hits };
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function highlight(text, q) {
    var qs = norm(expand(q)).split(' ').filter(Boolean);
    var on = new Array(text.length).fill(false);
    qs.forEach(function (w) {
      for (var i = 0; i < w.length; i++) {
        for (var len = w.length - i; len >= 2; len--) {
          var sub = w.substr(i, len);
          if (len === 2 && (STOP.indexOf(sub) >= 0 || /^[ぁ-ん]+$/.test(sub))) continue;
          var at = text.indexOf(sub);
          if (at < 0) continue;
          while (at >= 0) { for (var k = at; k < at + len; k++) on[k] = true; at = text.indexOf(sub, at + 1); }
          break;
        }
      }
    });
    var out = '', open = false;
    for (var i = 0; i < text.length; i++) {
      if (on[i] && !open) { out += '<mark>'; open = true; }
      if (!on[i] && open) { out += '</mark>'; open = false; }
      out += esc(text[i]);
    }
    return out + (open ? '</mark>' : '');
  }

  /* 答えに使うのは、一致の度合いが十分で、2番目の候補とはっきり差があるときだけ */
  function confident(r) {
    var a = r.hits[0], b = r.hits[1];
    if (!a) return false;
    if (a.score >= 0.45) return true;
    return a.score >= 0.2 && (!b || a.score >= b.score * 1.4);
  }
  var form = document.getElementById('qaForm');
  var input = document.getElementById('qaInput');
  var out = document.getElementById('qaOut');

  function ask(q) {
    q = q.trim();
    if (!q) return;
    var r = search(q);
    var top = r.hits[0];
    var html = '';
    if (!confident(r)) {
      html += '<div class="qa-ans"><h4>マニュアルの中に、答えが見つかりませんでした</h4><p>推測では答えません。担当の部署（総務課）に確かめてください。</p>' +
        '<p class="src">本番では、答えられなかった質問を記録し、マニュアルに足すかどうかを担当の方が判断できるようにします。</p></div>';
    } else {
      html += '<div class="qa-ans"><h4>見つかった答え</h4><p>' + highlight(top.d.text, q) + '</p>' +
        '<p class="src">出典：' + esc(top.d.doc) + ' ＞ ' + esc(top.d.sec) + '　<span class="score">一致' + Math.round(top.score * 100) + '%</span></p></div>';
    }
    /* 一致の度合いが低すぎる箇所は、関係が薄いので出さない */
    var rest = (!confident(r) ? r.hits.slice(0, 2) : r.hits.slice(1, 3)).filter(function (h) { return h.score >= (confident(r) ? 0.15 : 0.25); });
    if (rest.length) {
      html += '<p class="small muted" style="margin:14px 0 0">' + (confident(r) ? 'ほかに関係しそうな箇所' : '近いかもしれない箇所（一致の度合いが低いため、答えには使っていません）') + '</p>';
      html += '<ul class="hit-list">' + rest.map(function (h) {
        return '<li><span class="doc">' + esc(h.d.doc) + ' ＞ ' + esc(h.d.sec) + ' <span class="score">一致' + Math.round(h.score * 100) + '%</span></span>' + highlight(h.d.text, q) + '</li>';
      }).join('') + '</ul>';
    }
    out.innerHTML = html;
    if (window.innerWidth <= 1020) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
  document.querySelectorAll('[data-q]').forEach(function (b) {
    b.addEventListener('click', function () { input.value = b.textContent; ask(b.textContent); });
  });
  var list = document.getElementById('qaDocs');
  if (list) {
    list.innerHTML = DOCS.map(function (d) { return '<li><span class="doc">' + esc(d.doc) + ' ＞ ' + esc(d.sec) + '</span>' + esc(d.text) + '</li>'; }).join('');
  }
  if (typeof module !== 'undefined') module.exports = { search: search, confident: confident };
})();
