# ヘッダーのメニューを、サブメニューつきの形に全ページそろえる
# 使い方: python3 scripts/nav.py（メニューの項目と説明は GROUPS・SINGLE で直す）
import re, glob, os
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

GROUPS = [
    ('web/', 'ホームページ制作', [
        ('web/', '制作・運用と料金', '初期5万円・月額1万円。デモを先にお見せします'),
        ('web/samples/', '制作見本', '飲食店・美容室・リフォーム会社の3つ'),
        ('column/website-checklist/', '作る前に決めておくこと', 'コラム'),
    ]),
    ('ai/', 'AI活用支援', [
        ('ai/', 'AI導入支援・コンサルティング', 'どの作業にAIを使うかから一緒に'),
        ('ai/training/', 'AI研修', '頼み方・任せ方・守り方を練習'),
        ('ai/demo/', 'AIのデモ', 'ブラウザで操作できる7つの見本'),
        ('ai/subsidy/', '補助金を使ったAI導入', '徳島県の補助金（費用の3分の2以内）'),
    ]),
]
SINGLE = [('column/', 'コラム'), ('company/', '会社概要'), ('faq/', 'よくある質問')]


def section(rel):
    for top, *_ in GROUPS + [(s, None) for s, _ in SINGLE]:
        if rel.startswith(top):
            return top
    return None


def build(prefix, rel):
    cur = section(rel)
    page = rel[:-len('index.html')] if rel.endswith('index.html') else rel
    ac = lambda href: ' aria-current="page"' if href == page else ''
    out = ['<nav class="gnav" id="gnav" aria-label="メインメニュー">']
    for top, label, items in GROUPS:
        out.append('      <div class="gnav-item">')
        out.append(f'        <a class="gnav-top" href="{prefix}{top}"{" aria-current=\"page\"" if cur == top else ""}>{label}</a>')
        out.append('        <div class="gnav-sub">')
        for href, t, d in items:
            out.append(f'          <a href="{prefix}{href}"{ac(href)}><b>{t}</b><span>{d}</span></a>')
        out.append('        </div>')
        out.append('      </div>')
    for href, label in SINGLE:
        out.append(f'      <a class="gnav-top" href="{prefix}{href}"{" aria-current=\"page\"" if cur == href else ""}>{label}</a>')
    out.append(f'      <a class="gnav-contact" href="{prefix}#contact">お問い合わせ</a>')
    out.append('    </nav>')
    return '\n'.join(out)


n = 0
for f in glob.glob(f'{SITE}/**/*.html', recursive=True):
    rel = os.path.relpath(f, SITE)
    s = open(f, encoding='utf-8').read()
    m = re.search(r'<nav class="gnav" id="gnav" aria-label="メインメニュー">.*?</nav>', s, re.S)
    if not m:
        continue
    first = re.search(r'href="([^"]*?)(web/|ai/|company/|faq/|column/)', m.group(0))
    prefix = first.group(1)
    s = s[:m.start()] + build(prefix, rel) + s[m.end():]
    open(f, 'w', encoding='utf-8').write(s)
    n += 1
print('nav updated', n)
