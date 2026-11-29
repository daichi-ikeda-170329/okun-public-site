/* AIのデモ: AI電話受付（架空の歯科医院）。用意した会話の台本を再現する（AIや電話回線にはつないでいない） */
(function () {
  'use strict';

  var CALLS = [
    {
      id: "new",
      title: "新規の予約",
      desc: "初めての方が、検診とクリーニングの予約を取る",
      caller: "40代・女性",
      result: { status: "done", label: "予約を登録しました" },
      lines: [
        { who: "ai", text: "お電話ありがとうございます。あおば歯科クリニックのAI受付です。通話は応対の確認のために録音しています。ご用件をお話しください。" },
        { who: "caller", text: "初めてなんですけど、検診とクリーニングをお願いしたくて。" },
        { who: "ai", text: "初めての方の、検診とクリーニングですね。ご希望の曜日や時間帯はありますか。", fill: { purpose: "新規予約（初診）", detail: "検診・クリーニング" } },
        { who: "caller", text: "来週の火曜日の、午前中がいいです。" },
        { who: "ai", text: "来週火曜日の午前は、9時と10時が空いています。どちらがよろしいですか。", fill: { wish: "来週火曜・午前" } },
        { who: "caller", text: "10時でお願いします。" },
        { who: "ai", text: "10時でお取りします。お名前をフルネームでお願いします。", fill: { slot: "来週火曜 10:00" } },
        { who: "caller", text: "やまもと はなこ です。" },
        { who: "ai", text: "山本花子さまですね。ご連絡先の電話番号は、いまおかけの番号でよろしいですか。", fill: { name: "山本 花子（ヤマモト ハナコ）" } },
        { who: "caller", text: "はい、この番号で大丈夫です。" },
        { who: "ai", text: "ありがとうございます。来週火曜日10時でご予約をお取りしました。確認のショートメッセージをお送りします。当日はマイナ保険証をお持ちください。ほかにご用件はありますか。", fill: { tel: "着信番号を利用", action: "予約台帳に登録・確認SMSを送信" } },
        { who: "caller", text: "いえ、大丈夫です。" },
        { who: "ai", text: "それでは、お待ちしております。お電話ありがとうございました。" },
      ],
    },
    {
      id: "change",
      title: "予約の変更",
      desc: "通院中の方が、明日の予約を別の日に移す",
      caller: "60代・男性",
      result: { status: "done", label: "予約を変更しました" },
      lines: [
        { who: "ai", text: "お電話ありがとうございます。あおば歯科クリニックのAI受付です。通話は応対の確認のために録音しています。ご用件をお話しください。" },
        { who: "caller", text: "明日の予約なんだけど、ちょっと行けなくなって。変えてもらえるかな。" },
        { who: "ai", text: "ご予約の変更ですね。確認のため、診察券の番号か、お名前と生年月日を教えてください。", fill: { purpose: "予約の変更" } },
        { who: "caller", text: "番号は 1 2 0 4 です。" },
        { who: "ai", text: "1204番、田中一郎さまですね。明日土曜日の15時のご予約を確認しました。いつに変更されますか。", fill: { name: "田中 一郎（診察券 1204）", detail: "変更前: 明日（土）15:00" } },
        { who: "caller", text: "来週の月曜の夕方は空いてる？" },
        { who: "ai", text: "来週月曜日は、16時半と17時半が空いています。", fill: { wish: "来週月曜・夕方" } },
        { who: "caller", text: "じゃあ 17時半で。" },
        { who: "ai", text: "来週月曜日の17時半に変更しました。明日のご予約は取り消しています。確認のショートメッセージをお送りします。", fill: { slot: "来週月曜 17:30", tel: "登録済みの番号", action: "予約を変更・確認SMSを送信" } },
        { who: "caller", text: "ありがとう。" },
        { who: "ai", text: "お電話ありがとうございました。お大事になさってください。" },
      ],
    },
    {
      id: "pain",
      title: "急な痛みの相談",
      desc: "当日に診てほしい方。AIは診断せず、スタッフにつなぐ",
      caller: "30代・男性",
      result: { status: "callback", label: "スタッフの折り返し待ち（優先）" },
      lines: [
        { who: "ai", text: "お電話ありがとうございます。あおば歯科クリニックのAI受付です。通話は応対の確認のために録音しています。ご用件をお話しください。" },
        { who: "caller", text: "昨日の夜から奥歯がずきずき痛くて。今日診てもらえませんか。" },
        { who: "ai", text: "痛みがあってお困りですね。当日の診療は、スタッフが空きを確認してご案内します。そのために、いくつか伺います。顔が大きく腫れている、息がしにくいといった症状はありますか。", fill: { purpose: "当日の診療の相談（痛み）", detail: "奥歯の痛み・昨夜から" } },
        { who: "caller", text: "腫れはないです。痛いだけです。" },
        { who: "ai", text: "分かりました。お名前と、当院に通われたことがあるかを教えてください。", fill: { wish: "本日中の受診を希望" } },
        { who: "caller", text: "すずき けんた です。去年一度行きました。" },
        { who: "ai", text: "鈴木健太さまですね。スタッフに優先でお伝えし、10分以内にこの番号へ折り返します。痛みの原因はこの電話では判断できないため、診察の際に歯科医師が確認します。", fill: { name: "鈴木 健太（再診）", tel: "着信番号を利用", action: "スタッフに優先通知・10分以内に折り返し" } },
        { who: "caller", text: "お願いします。" },
        { who: "ai", text: "お電話ありがとうございました。少しお待ちください。" },
      ],
    },
    {
      id: "faq",
      title: "診療時間と駐車場",
      desc: "問い合わせだけで終わる電話",
      caller: "50代・女性",
      result: { status: "done", label: "回答して終了" },
      lines: [
        { who: "ai", text: "お電話ありがとうございます。あおば歯科クリニックのAI受付です。通話は応対の確認のために録音しています。ご用件をお話しください。" },
        { who: "caller", text: "土曜日って何時までやってますか。" },
        { who: "ai", text: "土曜日は、午前が9時から13時、午後が14時から17時までです。受付は終了の30分前までです。", fill: { purpose: "問い合わせ（診療時間）" } },
        { who: "caller", text: "車で行っても大丈夫？" },
        { who: "ai", text: "医院の前に6台分の駐車場があります。満車のときは、向かいの提携駐車場が1時間無料でご利用いただけます。", fill: { detail: "駐車場の有無" } },
        { who: "caller", text: "分かりました、ありがとう。" },
        { who: "ai", text: "ご予約もこのお電話でお取りできます。またいつでもお電話ください。", fill: { action: "回答のみ（予約なし）" } },
      ],
    },
  ];

  var LOGS = [
    { time: "08:12", ch: "電話", who: "40代・女性", topic: "新規予約", summary: "検診とクリーニング。来週火曜10:00で登録", status: "完了" },
    { time: "08:40", ch: "Web", who: "—", topic: "問い合わせ", summary: "土曜の診療時間と駐車場", status: "完了" },
    { time: "09:05", ch: "電話", who: "60代・男性", topic: "予約変更", summary: "明日15:00から来週月曜17:30に変更", status: "完了" },
    { time: "10:22", ch: "電話", who: "30代・男性", topic: "当日の痛み", summary: "奥歯の痛み・腫れなし。当日枠の確認が必要", status: "折り返し待ち" },
    { time: "11:48", ch: "Web", who: "—", topic: "自費の相談", summary: "ホワイトニングの費用。カウンセリング予約へ案内", status: "完了" },
    { time: "12:31", ch: "電話", who: "70代・女性", topic: "入れ歯の調整", summary: "入れ歯が当たって痛い。予約希望、日時は相談", status: "折り返し待ち" },
    { time: "12:55", ch: "電話", who: "—", topic: "営業電話", summary: "広告の営業。院長宛ての用件を記録して終了", status: "完了" },
    { time: "13:10", ch: "Web", who: "—", topic: "新規予約", summary: "子どもの検診。土曜10:00で登録", status: "完了" },
    { time: "14:02", ch: "電話", who: "40代・男性", topic: "キャンセル", summary: "本日16:00をキャンセル。再予約は後日", status: "完了" },
    { time: "15:36", ch: "電話", who: "20代・女性", topic: "詰め物が取れた", summary: "痛みなし。今週中の予約希望", status: "折り返し待ち" },
  ];


  var FIELDS = [['purpose', '用件'], ['detail', '内容'], ['wish', '希望'], ['slot', '予約の枠'], ['name', 'お名前'], ['tel', '連絡先'], ['action', 'AIの対応']];
  var pick = document.getElementById('callPick');
  var logBox = document.getElementById('callLog');
  var fill = document.getElementById('callFill');
  var sum = document.getElementById('callSum');
  var head = document.getElementById('callHead');
  var who = document.getElementById('callWho');
  var time = document.getElementById('callTime');
  var play = document.getElementById('callPlay');
  var skip = document.getElementById('callSkip');
  var voice = document.getElementById('callVoice');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canSpeak = 'speechSynthesis' in window;
  var cur = CALLS[0];
  var timer = null, clock = null, idx = 0, sec = 0, run = 0;

  if (!canSpeak) { voice.disabled = true; voice.parentNode.title = 'このブラウザは読み上げに対応していません'; }

  CALLS.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.title;
    b.title = c.desc;
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.addEventListener('click', function () {
      cur = c;
      pick.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      reset();
    });
    pick.appendChild(b);
  });

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function stop() {
    run++;
    clearTimeout(timer); clearInterval(clock);
    if (canSpeak) window.speechSynthesis.cancel();
    head.classList.remove('live');
  }

  function reset() {
    stop();
    idx = 0; sec = 0;
    time.textContent = '0:00';
    who.textContent = '待ち受け中　' + cur.desc;
    logBox.innerHTML = '<div class="empty">「通話を再生」を押すと、<br>AIと電話をかけた方の会話が流れます。</div>';
    fill.innerHTML = FIELDS.map(function (f) { return '<dt>' + f[1] + '</dt><dd class="fill" data-f="' + f[0] + '"><span class="muted">—</span></dd>'; }).join('');
    sum.innerHTML = '';
    play.disabled = false; play.textContent = '通話を再生';
    skip.disabled = true;
  }

  function show(line) {
    if (idx === 0) logBox.innerHTML = '';
    var d = document.createElement('div');
    d.className = 'tline ' + (line.who === 'ai' ? 'ai' : 'caller');
    d.innerHTML = '<span class="who">' + (line.who === 'ai' ? 'AI' : '電話の方') + '</span><p>' + esc(line.text) + '</p>';
    logBox.appendChild(d);
    logBox.scrollTop = logBox.scrollHeight;
    if (line.fill) {
      Object.keys(line.fill).forEach(function (k) {
        var dd = fill.querySelector('[data-f="' + k + '"]');
        if (!dd) return;
        dd.textContent = line.fill[k];
        dd.classList.add('hit');
        setTimeout(function () { dd.classList.remove('hit'); }, 900);
      });
    }
  }

  function finish() {
    stop();
    play.disabled = false; play.textContent = 'もう一度再生';
    skip.disabled = true;
    who.textContent = '通話終了　' + cur.caller + '（架空）';
    var wait = cur.result.status === 'callback';
    sum.innerHTML = '<div class="summary"><h4>スタッフへの通知 ' + (wait ? '<span class="flag solid">優先・折り返し待ち</span>' : '<span class="flag mute">対応済み</span>') + '</h4>' +
      '<p>' + esc(cur.result.label) + '。' + (wait ? 'AIは予約を取らず、要件をまとめてスタッフに知らせました。' : '通話の要約と聞き取った内容を記録に残しました。') + '</p></div>';
  }

  function next(token) {
    if (token !== run) return;
    if (idx >= cur.lines.length) return finish();
    var line = cur.lines[idx];
    show(line);
    idx++;
    var wait = reduce ? 300 : Math.min(4200, 900 + line.text.length * 55);
    if (voice.checked && canSpeak) {
      var u = new SpeechSynthesisUtterance(line.text);
      u.lang = 'ja-JP';
      u.rate = 1.15;
      u.pitch = line.who === 'ai' ? 1.05 : 0.85;
      u.onend = function () { timer = setTimeout(function () { next(token); }, 250); };
      window.speechSynthesis.speak(u);
    } else {
      timer = setTimeout(function () { next(token); }, wait);
    }
  }

  play.addEventListener('click', function () {
    reset();
    var token = run;
    play.disabled = true;
    skip.disabled = false;
    head.classList.add('live');
    who.textContent = '通話中　' + cur.caller + '（架空）';
    clock = setInterval(function () { sec++; time.textContent = Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }, 1000);
    next(token);
  });
  skip.addEventListener('click', function () {
    stop();
    while (idx < cur.lines.length) { show(cur.lines[idx]); idx++; }
    /* 最後まで再生したときの通話時間の目安を出す */
    var est = cur.lines.reduce(function (a, l) { return a + Math.min(4200, 900 + l.text.length * 55); }, 0) / 1000;
    sec = Math.max(sec, Math.round(est));
    time.textContent = Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2);
    finish();
  });

  /* 受付の記録 */
  var body = document.getElementById('logBody');
  var waitN = LOGS.filter(function (l) { return l.status !== '完了'; }).length;
  document.getElementById('logSum').innerHTML = 'この日の受付は' + LOGS.length + '件（電話' + LOGS.filter(function (l) { return l.ch === '電話'; }).length + '件・チャット' + LOGS.filter(function (l) { return l.ch === 'Web'; }).length + '件）。うち<b>折り返し待ちが' + waitN + '件</b>。すべて架空のデータです。';
  function drawLogs(f) {
    body.innerHTML = LOGS.filter(function (l) { return f === 'all' || l.status !== '完了'; }).map(function (l) {
      return '<tr' + (l.status !== '完了' ? ' class="need"' : '') + '><td class="nowrap">' + l.time + '<span class="only-sp small muted">' + (l.ch === 'Web' ? 'チャット' : '電話') + '</span></td><td class="hide-sp">' + (l.ch === 'Web' ? 'チャット' : '電話') + '</td><td class="hide-sp">' + esc(l.topic) + '</td><td><b class="only-sp">' + esc(l.topic) + '</b>' + esc(l.summary) + '</td><td class="nowrap">' + (l.status === '完了' ? '<span class="flag mute">完了</span>' : '<span class="flag">折り返し待ち</span>') + '</td></tr>';
    }).join('');
  }
  document.querySelectorAll('[data-logf]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-logf]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      drawLogs(b.getAttribute('data-logf'));
    });
  });
  drawLogs('all');
  reset();
})();
