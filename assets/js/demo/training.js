/* AIのデモ: AI研修の教材。答えは説明のために用意した例文。点検は決まった言葉を調べる簡単な仕組み */
(function () {
  'use strict';

  var CASES = [
    {
      title: 'お詫びのメール',
      bad: 'お詫びのメールを書いて',
      badOut: 'このたびはご迷惑をおかけし、誠に申し訳ございません。\n今後このようなことがないよう、再発防止に努めてまいります。\n引き続きよろしくお願いいたします。',
      badWhy: '何についてのお詫びか分からないため、どの相手にも送れる一般的な文になります。結局、ほとんど書き直しが必要です。',
      good: 'あなたは印刷会社の営業担当です。取引先の担当者に送る、お詫びのメールの下書きを書いてください。\n・起きたこと: チラシ500部の納品が、約束の12月3日から12月5日に遅れる\n・理由: 12月1日に印刷機が故障した（修理は済んでいる）\n・こちらの対応: 12月5日の午前中に直接お届けする。送料はこちらで持つ\n・長さ: 300字以内。言い訳に聞こえないよう、事実とお詫びを先に書く\n・相手の名前は「〇〇様」としておく（あとで自分で書き入れる）',
      goodOut: '〇〇様\n\nいつもお世話になっております。\nご注文いただいたチラシ500部の納品が、お約束の12月3日に間に合わず、12月5日になる見込みです。ご迷惑をおかけし、誠に申し訳ございません。\n12月1日に印刷機が故障したことによるもので、修理はすでに済んでおります。\n12月5日の午前中に、私が直接お届けいたします。送料は弊社で負担いたします。\nご予定に差し支えがございましたら、お知らせください。',
      points: ['役割と相手を書く（誰が・誰に）', '起きたこと・理由・対応を、事実として渡す', '長さと書き方の注意を決める', '個人名はAIに入れず、あとで自分で書き入れる']
    },
    {
      title: '会議メモの要約',
      bad: 'これを要約して\n（会議メモを貼り付け）',
      badOut: '会議では、年末のイベントについて話し合いました。日程や担当について意見が出され、準備を進めることになりました。',
      badWhy: '誰が読むのか、何を残したいのかが無いため、「話し合いました」で終わる要約になります。決まったことも、次にやることも分かりません。',
      good: '次の会議メモを、会議に出られなかった社員向けに要約してください。\n・最初に、決まったことを箇条書きで\n・次に、誰が・何を・いつまでにやるかを表で\n・決まっていないことは「未定」と書き、推測で埋めない\n（会議メモを貼り付け。お客様の名前や連絡先は消してから貼る）',
      goodOut: '決まったこと\n・年末イベントは12月20日（土）に行う\n・会場は本社の1階\n\nやること\n| 誰が | 何を | いつまでに |\n| 山下 | 案内のチラシ | 12月6日 |\n| 森 | 会場の机と椅子の手配 | 12月13日 |\n\n未定\n・当日の受付の担当\n・予算の上限',
      points: ['読む人を決める（出席しなかった人向け）', '並べ方を指定する（決定事項、やること、未定の順）', '分からないことは推測で埋めさせない', '貼る前に、個人情報を消す']
    },
    {
      title: 'チラシの文案',
      bad: 'パン屋のチラシの文を考えて',
      badOut: '焼きたてのおいしいパンをお届けします！\nこだわりの素材で、毎日心を込めて焼いています。\nぜひお立ち寄りください！',
      badWhy: '何を知らせたいのかが無いため、どのパン屋にも当てはまる文になります。読んだ人が「いつ行けばいいか」も分かりません。',
      good: '小さなパン屋の、朝の営業時間が変わることを知らせるチラシの文案を3つ出してください。\n・伝えたいこと: 12月から朝7時に開店する（これまでは9時）\n・読む人: 通勤・通学の前に立ち寄る人\n・必ず入れること: 開店時間と、朝だけのセット（コーヒーとパン2個で500円・税込）\n・見出しは15字以内。「日本一」「最高」のような大げさな言葉は使わない',
      goodOut: '案1　見出し: 12月から、朝7時に開店\n通勤・通学の前に、焼きたてをどうぞ。朝だけのセット（コーヒーとパン2個）500円（税込）。\n\n案2　見出し: 出かける前に、パンとコーヒー\n12月から開店を朝7時に早めます。朝のセットは500円（税込）。\n\n案3　見出し: 朝7時、焼きたてが並びます\n12月から開店時間が変わります（これまでは9時）。朝だけのセット500円（税込）。',
      points: ['伝えたいことを1つに絞る', '読む人を書く', '必ず入れる事実（時間・値段）を渡す', '使ってほしくない言葉を決め、案を複数出させる']
    }
  ];

  var pick = document.getElementById('trPick');
  var pair = document.getElementById('trPair');
  var pts = document.getElementById('trPoints');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* 答えの例の中の「| 誰が | 何を |」の行は、小さな表にして見せる */
  function fmt(text) {
    var out = [], rows = [];
    function flush() {
      if (!rows.length) return;
      var cells = rows.map(function (r) { return r.replace(/^\s*\||\|\s*$/g, '').split('|').map(function (c) { return esc(c.trim()); }); });
      out.push('<table class="dtbl out-tbl"><thead><tr>' + cells[0].map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
        cells.slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>');
      rows = [];
    }
    text.split('\n').forEach(function (line) {
      if (/^\s*\|/.test(line)) { rows.push(line); return; }
      flush();
      out.push(esc(line) + '\n');
    });
    flush();
    return out.join('');
  }

  function show(i) {
    var c = CASES[i];
    pair.innerHTML =
      '<div><h4><span class="flag mute">よくある頼み方</span></h4><p class="out-label">頼み方</p><p class="prompt">' + esc(c.bad) + '</p>' +
      '<p class="out-label">AIの答えの例（説明のための例文）</p><div class="out">' + fmt(c.badOut) + '</div>' +
      '<p class="small" style="margin:12px 0 0;color:var(--sub)">' + esc(c.badWhy) + '</p></div>' +
      '<div><h4><span class="flag solid">研修で練習する頼み方</span></h4><p class="out-label">頼み方</p><p class="prompt">' + esc(c.good) + '</p>' +
      '<p class="out-label">AIの答えの例（説明のための例文）</p><div class="out">' + fmt(c.goodOut) + '</div></div>';
    pts.innerHTML = '<p class="pane-h" style="margin:24px 0 10px">この題材で練習すること</p><ol class="meter steps">' +
      c.points.map(function (p, k) { return '<li><b class="ok">' + (k + 1) + '</b><span>' + esc(p) + '</span></li>'; }).join('') + '</ol>';
  }
  CASES.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.title;
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.addEventListener('click', function () {
      pick.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      show(i);
    });
    pick.appendChild(b);
  });
  show(0);

  /* 頼み方の点検 */
  var CHECKS = [
    { name: '目的', re: /(書いて|作って|まとめて|要約|考えて|出して|直して|訳して|整理して|比べて|下書き|作成)/, ok: '何を作ってほしいかが書かれています。', ng: '何を作ってほしいか（メール・要約・表など）を書きましょう。' },
    { name: '相手', re: /(向け|相手|読む人|お客|取引先|社員|上司|部下|担当|様|あなたは|立場)/, ok: '誰に向けたものか、または役割が書かれています。', ng: '読む人や、AIの立場（「あなたは〇〇の担当です」）を書きましょう。' },
    { name: '材料', test: function (t) { return t.length >= 60 || /[・:：]/.test(t) || /\n/.test(t); }, ok: '答えの元になる事実や材料が渡されています。', ng: '日付・数量・経緯など、AIが知らない事実を箇条書きで渡しましょう。' },
    { name: '形式', re: /(\d+\s*(字|行|文|つ|個|案|件)|箇条書き|表で|表に|見出し|段落|以内|程度)/, ok: '長さや形式が決められています。', ng: '長さ（〇字以内）や形式（箇条書き・表）を決めましょう。' },
    { name: '調子', re: /(丁寧|やわらか|敬語|くだけ|かたく|使わない|避け|しない|ないよう|聞こえ|大げさ|調子|トーン)/, ok: '書き方の調子や、避けることが書かれています。', ng: '書き方の調子や、使ってほしくない言葉を書きましょう。' },
    { name: '確認', re: /(推測|未定|分からない|確認|確かめ|根拠|出典|あとで)/, ok: '分からないことの扱いや、確かめ方が書かれています。', ng: '分からないことは推測で埋めない、など確かめ方を書きましょう。' }
  ];
  var RISK = [
    { re: /0\d{1,4}[-ー]\d{1,4}[-ー]\d{3,4}/, msg: '電話番号らしき文字列があります。' },
    { re: /[\w.+-]+@[\w-]+\.[\w.]+/, msg: 'メールアドレスらしき文字列があります。' },
    { re: /(口座|マイナンバー|暗証|パスワード)/, msg: '口座・番号・パスワードなどに関わる言葉があります。' }
  ];
  var input = document.getElementById('trInput');
  var out = document.getElementById('trOut');
  document.getElementById('trSample').addEventListener('click', function () { input.value = CASES[0].good; run(); });
  document.getElementById('trRun').addEventListener('click', run);
  function run() {
    var t = input.value.trim();
    if (!t) { out.innerHTML = '<div class="empty">頼み方を書いてから押してください。</div>'; return; }
    var n = 0;
    var rows = CHECKS.map(function (c) {
      var hit = c.test ? c.test(t) : c.re.test(t);
      if (hit) n++;
      return '<li><b class="' + (hit ? 'ok' : 'ng') + '">' + (hit ? '○ ' : '— ') + c.name + '</b><span>' + (hit ? c.ok : c.ng) + '</span></li>';
    }).join('');
    var risks = RISK.filter(function (r) { return r.re.test(t); });
    var html = '<p style="margin:0"><span class="big-num">' + n + '<small>／6観点</small></span></p><ul class="meter">' + rows + '</ul>';
    if (risks.length) {
      html += '<div class="summary" style="margin-top:16px"><h4><span class="flag solid">入れる前に確認</span></h4><p>' + risks.map(function (r) { return esc(r.msg); }).join('<br>') + '<br>個人情報や社外秘は、AIに入れる前に消すか伏せましょう。</p></div>';
    }
    out.innerHTML = html;
  }
})();
