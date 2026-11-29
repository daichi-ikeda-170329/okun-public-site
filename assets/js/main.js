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

  var form = document.getElementById('ctForm');
  if (!form) return;
  var params = new URLSearchParams(location.search);
  var pendingKey = 'okun.contact.pending';
  var sendButton = document.getElementById('sendBtn');
  var sendLabel = sendButton.querySelector('.lbl');
  var readyLabel = sendLabel.textContent;
  var receipt = params.get('receipt');

  /* FormSubmit から、送信操作を行ったタブに戻ったときだけ完了表示にする。 */
  if (params.get('contact') === 'sent' && receipt) {
    try {
      if (sessionStorage.getItem(pendingKey) === receipt) {
        sessionStorage.removeItem(pendingKey);
        form.hidden = true;
        var ok = document.getElementById('formOk');
        ok.hidden = false;
        ok.focus();
      }
    } catch (error) { /* ストレージが使えない場合は通常のフォームを表示する。 */ }
  }

  window.addEventListener('pageshow', function () {
    sendButton.disabled = false;
    sendLabel.textContent = readyLabel;
  });

  form.addEventListener('submit', function (event) {
    if (sendButton.disabled) {
      event.preventDefault();
      return;
    }
    sendButton.disabled = true;
    sendLabel.textContent = '送信しています…';
    form.elements._subject.value = '【O-kun】お問い合わせ:' + document.getElementById('f-kind').value;
    try {
      var receipt = crypto.randomUUID();
      var next = new URL(form.elements._next.value);
      next.searchParams.set('receipt', receipt);
      sessionStorage.setItem(pendingKey, receipt);
      form.elements._next.value = next.href;
      form.elements._next.disabled = false;
    } catch (error) {
      form.elements._next.disabled = true;
    }
  });

  /* 下層ページから「#contact」付きで来たときに相談の種類を選んでおく */
  var kindParam = params.get('kind');
  if (kindParam) {
    var sel = document.getElementById('f-kind');
    Array.prototype.forEach.call(sel.options, function (o) {
      if (o.value === kindParam) sel.value = kindParam;
    });
  }
})();
