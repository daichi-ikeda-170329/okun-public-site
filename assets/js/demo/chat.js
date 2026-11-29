/* AIのデモ: ホームページのAIチャット（架空の歯科医院）。決まった言葉に反応して、用意した文を返す（AIにはつないでいない） */
(function () {
  'use strict';

  var FAQ = [
    { keys: ['診療時間', '何時', '開いて', '休み', '休診', '土曜', '日曜', '祝日', '木曜', '営業'],
      a: '診療時間は次のとおりです。\n月・火・水・金　9:00–13:00／14:30–19:00\n土　9:00–13:00／14:00–17:00\n木・日・祝日は休診です。受付は終了の30分前までです。',
      why: '医院の情報（診療時間）から答えています。', chips: ['予約したい', '駐車場はありますか'] },
    { keys: ['場所', 'アクセス', '駐車', '車', 'バス', '駅', '住所', '行き方'],
      a: '医院の前に6台分の駐車場があります。満車のときは、向かいの提携駐車場（1時間無料）をご利用ください。駅からはバスで約15分です。',
      why: '医院の情報（アクセス）から答えています。', chips: ['診療時間を知りたい', '予約したい'] },
    { keys: ['保険証', 'マイナ', '資格確認', '持ち物', '持って', 'お薬手帳', '必要なもの'],
      a: 'マイナ保険証をご利用いただけます。お持ちでない方は、資格確認書をお持ちください。初めての方は、お薬手帳があればあわせてお持ちください。',
      why: '医院の情報（持ち物）から答えています。', chips: ['予約したい'] },
    { keys: ['子ども', '子供', '小児', 'キッズ', '赤ちゃん', '幼児'],
      a: 'お子さまの診療も行っています。初めての方は、まず歯みがきの練習と検診から始めます。保護者の方も診療室に入れます。',
      why: '医院の情報（小児の診療）から答えています。', chips: ['予約したい'] },
    { keys: ['支払', 'カード', 'クレジット', '現金', '電子マネ', 'QR'],
      a: 'お支払いは現金・クレジットカード・QRコード決済に対応しています。自費診療の分割払いは、カウンセリングの際にご相談ください。',
      why: '医院の情報（お支払い）から答えています。', chips: [] },
    { keys: ['インプラント', 'ホワイトニング', '矯正', '自費', 'セラミック', '料金', '費用', 'いくら', '値段'],
      a: '自費診療（インプラント・矯正・ホワイトニングなど）の費用は、お口の状態によって変わります。治療の内容・標準的な費用・期間・リスクは、院内の説明とカウンセリングでご案内しています。カウンセリングのご予約をお取りしましょうか。',
      why: '医療の広告の決まりに合わせ、金額を言い切らずにカウンセリングへ案内する設定です。', chips: ['カウンセリングを予約したい', '保険の治療について'] },
    { keys: ['保険の治療', '保険診療', '保険がきく', '保険が使え'],
      a: '虫歯・歯周病の治療、定期検診とクリーニングは保険が使えます。窓口でのお支払いは、内容と負担割合によって変わります。',
      why: '医院の情報（保険診療）から答えています。', chips: ['予約したい'] }
  ];
  var EMERGENCY = ['息苦しい', '息がしにくい', '呼吸', '顔が大きく腫れ', '意識', '高熱', '血が止まらない'];
  var DIAGNOSIS = ['虫歯ですか', '虫歯かな', '抜いた方が', '抜いたほうが', '治りますか', '大丈夫ですか', '薬を飲', 'どの薬', '薬は効', '痛み止め', '病気', '原因', 'なぜ痛'];
  var URGENT = ['痛い', '痛み', '腫れ', 'はれ', '血が', '出血', '取れた', 'とれた', '欠けた', '折れた', '急患', '今日診て', '今日みて'];
  var HUMAN = ['人と話', 'スタッフ', '電話で話', '折り返し', '担当', '人に'];
  var CHANGE = ['変更', 'キャンセル', '取り消', 'ずらし'];
  var BOOK = ['予約', '取りたい', '空き', '診てほしい', 'みてほしい', 'カウンセリング', '検診', 'クリーニング'];
  /* 曜日ごとの受付枠（0=日 … 6=土）。null は休診 */
  var SLOTS = { 0: null, 1: ['9:30', '10:30', '15:00', '17:30'], 2: ['9:00', '10:00', '14:30', '18:00'], 3: ['9:30', '11:00', '16:00'], 4: null, 5: ['9:00', '10:30', '16:30', '18:00'], 6: ['9:00', '10:00', '14:00'] };
  var WD = ['日', '月', '火', '水', '木', '金', '土'];

  var log = document.getElementById('chatLog');
  var form = document.getElementById('chatForm');
  var input = document.getElementById('chatInput');
  var whyBox = document.getElementById('chatWhy');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var flow = null; // 予約の途中の状態

  function has(t, list) { return list.some(function (k) { return t.indexOf(k) >= 0; }); }
  function scroll() { log.scrollTop = log.scrollHeight; }

  function user(text) {
    var d = document.createElement('p');
    d.className = 'msg user';
    d.textContent = text;
    log.appendChild(d);
    scroll();
  }

  function bot(text, why, chips) {
    var wait = document.createElement('p');
    wait.className = 'msg bot';
    wait.innerHTML = '<span class="typing">入力中…</span>';
    log.appendChild(wait);
    scroll();
    setTimeout(function () {
      wait.textContent = text;
      if (why) {
        var w = document.createElement('span');
        w.className = 'why';
        w.textContent = '理由: ' + why;
        w.hidden = !whyBox.checked;
        wait.appendChild(w);
      }
      if (chips && chips.length) {
        var c = document.createElement('div');
        c.className = 'chips';
        chips.forEach(function (label) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = label;
          b.addEventListener('click', function () { c.remove(); send(label); });
          c.appendChild(b);
        });
        log.appendChild(c);
      }
      scroll();
    }, reduce ? 0 : 450);
  }

  function days() {
    var out = [], d = new Date();
    d.setHours(0, 0, 0, 0);
    while (out.length < 5) {
      d.setDate(d.getDate() + 1);
      if (SLOTS[d.getDay()]) out.push(new Date(d));
    }
    return out;
  }
  function label(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD[d.getDay()] + '）'; }

  function reply(t) {
    /* 予約の途中 */
    if (flow) {
      if (/^(やめる|やめます|キャンセル|中止)$/.test(t)) { flow = null; return bot('予約をやめました。ほかにご用件はありますか。', '', ['予約したい', '診療時間を知りたい']); }
      if (t === 'やり直す') {
        flow.step = 'day';
        return bot('はじめからやり直します。ご希望の日を選んでください（デモの空き枠です）。', '', flow.days.map(label).concat(['やめる']));
      }
      if (flow.step === 'day') {
        var day = flow.days.filter(function (d) { return label(d) === t; })[0];
        if (day) {
          flow.day = day; flow.step = 'time';
          return bot(label(day) + 'は、次の時間が空いています（デモの空き枠です）。', '予約の仕組みの空き枠を見て答える想定です。', SLOTS[day.getDay()]);
        }
      } else if (flow.step === 'time' && SLOTS[flow.day.getDay()].indexOf(t) >= 0) {
        flow.time = t; flow.step = 'name';
        return bot(label(flow.day) + ' ' + t + 'ですね。お名前をカタカナで入力してください（デモなので仮の名前で大丈夫です）。');
      } else if (flow.step === 'name' && t.length <= 30) {
        flow.name = t; flow.step = 'confirm';
        return bot('次の内容でよろしいですか。\n' + flow.kind + '\n' + label(flow.day) + ' ' + flow.time + '\n' + t + 'さま', '', ['この内容で予約する', 'やり直す']);
      } else if (flow.step === 'confirm') {
        if (t === 'この内容で予約する') {
          var f = flow; flow = null;
          return bot('ご予約を受け付けました。\n' + label(f.day) + ' ' + f.time + '　' + f.name + 'さま\n当日はマイナ保険証をお持ちください。\n（デモのため、実際の予約は入っていません）', '本番では、医院の予約の仕組みに登録し、確認の連絡を送ります。', ['駐車場はありますか']);
        }
        return bot('「この内容で予約する」か「やり直す」を選んでください。予約をやめるときは「やめる」と入力してください。', '', ['この内容で予約する', 'やり直す', 'やめる']);
      }
    }

    if (has(t, EMERGENCY)) {
      flow = null;
      return bot('顔が大きく腫れて息苦しいなど、急を要する症状のときは、チャットではなく救急（119番）や医療機関にすぐご連絡ください。', '命に関わるおそれのある言葉には、受け付けをせず救急を案内する設定です。');
    }
    if (has(t, DIAGNOSIS)) {
      return bot('申し訳ありません。歯やお体の状態についての判断は、チャットではお答えできません。診察の際に歯科医師が確かめます。', '診断にあたる質問には答えない設定です。', ['予約したい', 'スタッフと話したい']);
    }
    if (has(t, URGENT)) {
      return bot('痛みがあってお困りですね。当日の診療は、空きをスタッフが確かめてご案内します。診療時間内は医院へのお電話が確実です（デモのため番号は表示していません）。チャットで受け付けて、スタッフから折り返すこともできます。', '当日の痛みは予約を自動で取らず、スタッフに回す設定です。', ['折り返しを頼みたい', '診療時間を知りたい']);
    }
    if (has(t, HUMAN)) {
      return bot('スタッフにお伝えします。診療時間内に、ご入力いただいた連絡先へ折り返します。\n（デモのため、連絡先の入力は省いています）', '人が対応すべき依頼は、要件を添えてスタッフに回します。', ['診療時間を知りたい']);
    }
    if (has(t, CHANGE)) {
      return bot('予約の変更・キャンセルは、ご本人の確認のため、予約時にお送りした確認の連絡から、またはお電話で承っています。', '本人の確認が要る操作は、チャットで受けない設定です。');
    }
    for (var i = 0; i < FAQ.length; i++) {
      if (has(t, FAQ[i].keys) && !(FAQ[i].keys[0] === 'インプラント' && has(t, ['予約']))) return bot(FAQ[i].a, FAQ[i].why, FAQ[i].chips);
    }
    if (has(t, BOOK)) {
      flow = { step: 'day', days: days(), kind: has(t, ['カウンセリング']) ? 'カウンセリング（自費診療のご相談）' : '診療のご予約' };
      return bot('ご予約ですね。ご希望の日を選んでください（デモの空き枠です）。', '', flow.days.map(label).concat(['やめる']));
    }
    return bot('すみません、その質問には医院の情報からお答えできませんでした。スタッフに確かめて、折り返すこともできます。', '用意した情報に無い質問は、推測で答えずスタッフに回します。', ['スタッフと話したい', '診療時間を知りたい', '予約したい']);
  }

  function send(text) {
    text = text.trim();
    if (!text) return;
    user(text);
    reply(text);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = '';
    send(v);
  });
  whyBox.addEventListener('change', function () {
    log.querySelectorAll('.why').forEach(function (w) { w.hidden = !whyBox.checked; });
  });

  bot('こんにちは。あおば歯科クリニック（架空）のAIチャットです。診療時間・アクセス・ご予約などにお答えします。', '最初のあいさつです。', ['診療時間を知りたい', '駐車場はありますか', '予約したい', '歯が痛い']);
})();
