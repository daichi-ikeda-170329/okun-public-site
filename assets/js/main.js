/* 株式会社O-kun 公式サイト 共通スクリプト */
(function () {
  'use strict';

  /* スマホのメニュー */
  var menuBtn = document.querySelector('.menu-btn');
  var gnav = document.getElementById('gnav');
  if (menuBtn && gnav) {
    menuBtn.addEventListener('click', function () {
      var open = gnav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    });
    gnav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        gnav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.setAttribute('aria-label', 'メニューを開く');
      });
    });
  }

  /* お問い合わせ: FormSubmit で送信し、送信者へ自動返信メールを送る */
  var form = document.getElementById('ctForm');
  if (!form) return;
  var MAIL = 'ohkun1121@gmail.com';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = document.getElementById('sendBtn');
    var label = btn.querySelector('.lbl');
    var err = document.getElementById('formErr');
    var ok = document.getElementById('formOk');
    var honey = form.querySelector('input[name="_honey"]');

    if (honey && honey.value) { /* ボットはここで止める */
      form.hidden = true;
      ok.hidden = false;
      return;
    }

    err.hidden = true;
    btn.disabled = true;
    label.textContent = '送信しています…';

    var name = document.getElementById('f-name').value.trim();
    var mail = document.getElementById('f-mail').value.trim();
    var kind = document.getElementById('f-kind').value;
    var msg = document.getElementById('f-msg').value.trim() || '(未記入)';
    var payload = {
      'お名前・会社名': name,
      'email': mail,
      'ご相談の種類': kind,
      'ご相談内容': msg,
      '_subject': '【O-kun】お問い合わせ:' + kind,
      '_template': 'table',
      '_autoresponse': '株式会社O-kunです。お問い合わせを受け付けました。内容を確認のうえ、担当より2営業日以内にご連絡いたします。このメールは自動送信です。',
      '_captcha': 'false',
      '_honey': ''
    };

    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 15000);

    fetch('https://formsubmit.co/ajax/' + MAIL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    }).then(function (res) {
      if (!res.ok) throw new Error('send failed');
      form.hidden = true;
      ok.hidden = false;
      ok.focus();
    }).catch(function () {
      var sub = encodeURIComponent('【お問い合わせ】' + kind);
      var body = encodeURIComponent('お名前・会社名: ' + name + '\nメールアドレス: ' + mail + '\nご相談の種類: ' + kind + '\nご相談内容:\n' + msg);
      err.innerHTML = '送信できませんでした。お手数ですが、<a href="mailto:' + MAIL + '?subject=' + sub + '&body=' + body + '">こちらから直接メールで送信</a>いただくか、時間をおいてもう一度お試しください。';
      err.hidden = false;
      btn.disabled = false;
      label.textContent = 'この内容で相談する';
    }).finally(function () {
      clearTimeout(timer);
    });
  });

  /* 下層ページから「#contact」付きで来たときに相談の種類を選んでおく */
  var params = new URLSearchParams(location.search);
  var kindParam = params.get('kind');
  if (kindParam) {
    var sel = document.getElementById('f-kind');
    Array.prototype.forEach.call(sel.options, function (o) {
      if (o.value === kindParam) sel.value = kindParam;
    });
  }
})();
