#!/usr/bin/env python3
"""公式サイトの公開前点検。

使い方: python3 scripts/check.py
誤りがあれば一覧を出して終了コード 1 で止まる。標準ライブラリだけで動く。

調べること
- 各ページ: lang="ja"、<title>・説明文の有無と長さ、h1 が 1 つ、canonical が正しい URL か、OGP、JSON-LD が JSON として読めるか
- サイト内のリンク・画像・CSS・JS の参照先が存在するか（#付きのリンクは、移動先のページにその id があるか）
- sitemap.xml に、公開ページがすべて載っていて、余計な URL が無いか
- 電話番号・パスワードらしき文字列、DESIGN.md で禁じている言葉が無いか
- サイトの完成度: ファビコンの指定、title と説明文がページごとに違うか、画像の alt と大きさの指定、
  新しいタブで開くリンクの rel="noopener"、og:image の画像があるか、トップの会社情報（Organization・WebSite）、ファイルの重さ
"""
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://ohkun1121-del.github.io/ohkun/"
BASE_PATH = "/ohkun/"
NOINDEX = {"404.html"}
# 制作見本（架空のお店のサイト）は検索に出さない。一覧ページ web/samples/index.html は出す
NOINDEX_PREFIX = ("web/samples/",)
NOINDEX_EXCEPT = {"web/samples/index.html"}


def is_noindex(rel):
    return rel in NOINDEX or (rel.startswith(NOINDEX_PREFIX) and rel not in NOINDEX_EXCEPT)
BANNED_WORDS = ["革新的", "シームレス", "次世代", "圧倒的", "画期的", "最先端", "を実現します", "ワンストップ"]
SENSITIVE = [
    (re.compile(r"0\d{1,4}-\d{1,4}-\d{3,4}"), "電話番号らしき文字列"),
    (re.compile(r"(?i)password|パスワード[:：]"), "パスワードらしき文字列"),
    (re.compile(r"口座番号"), "口座番号"),
]

errors = []
warnings = []


def err(page, msg):
    errors.append(f"{page}: {msg}")


def warn(page, msg):
    warnings.append(f"{page}: {msg}")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.links = []  # (tag, attr, value)
        self.imgs = []  # 属性の dict
        self.blank_links = []  # target="_blank" の a の属性
        self.icons = set()
        self.meta = {}
        self.canonical = None
        self.h1 = 0
        self.title = ""
        self.lang = None
        self._in_title = False
        self._in_ld = False
        self.ld_blocks = []
        self._buf = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self._in_title = True
        if tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.meta[key] = a.get("content", "")
        if tag == "img":
            self.imgs.append(a)
        if tag == "a" and a.get("target") == "_blank":
            self.blank_links.append(a)
        if tag == "link" and a.get("rel") in ("icon", "apple-touch-icon"):
            self.icons.add(a.get("rel"))
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in_ld = True
            self._buf = []
        for attr in ("href", "src"):
            if attr in a and a[attr] is not None:
                self.links.append((tag, attr, a[attr]))

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "script" and self._in_ld:
            self._in_ld = False
            self.ld_blocks.append("".join(self._buf))

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._in_ld:
            self._buf.append(data)


def html_files():
    out = []
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if not x.startswith(".") and x not in ("scripts", "node_modules")]
        for f in files:
            if f.endswith(".html"):
                out.append(os.path.relpath(os.path.join(d, f), ROOT))
    return sorted(out)


def page_url(rel):
    if rel == "index.html":
        return BASE
    if rel.endswith("/index.html"):
        return BASE + rel[: -len("index.html")]
    return BASE + rel


def resolve(src_rel, href):
    """サイト内の参照を、リポジトリ内のファイルパスに直す。外部 URL なら None。"""
    parts = urlsplit(href)
    if parts.scheme in ("http", "https"):
        if not href.startswith(BASE):
            return None, None
        path = BASE_PATH + href[len(BASE):]
        path = urlsplit(path).path
    elif parts.scheme or href.startswith("//"):
        return None, None  # mailto: など
    else:
        path = parts.path
    frag = parts.fragment or None
    if path == "":
        target = src_rel
    elif path.startswith("/"):
        if not path.startswith(BASE_PATH):
            return "OUTSIDE", None
        target = path[len(BASE_PATH):]
    else:
        target = os.path.normpath(os.path.join(os.path.dirname(src_rel), unquote(path)))
        if path.endswith("/"):
            target += "/"
    if target in ("", ".", "./"):
        target = "index.html"
    elif target.endswith("/"):
        target += "index.html"
    elif os.path.isdir(os.path.join(ROOT, target)):
        target += "/index.html"
    return os.path.normpath(target), frag


def main():
    pages = {}
    for rel in html_files():
        p = Page()
        with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
            text = f.read()
        p.feed(text)
        p.text = text
        pages[rel] = p

    for rel, p in pages.items():
        if p.lang != "ja":
            err(rel, '<html lang="ja"> がない')
        if p.h1 != 1:
            err(rel, f"h1 が {p.h1} 個ある（1 個にする）")
        title_len = len(p.title.strip())
        if not title_len:
            err(rel, "<title> がない")
        elif title_len > 60:
            warn(rel, f"<title> が {title_len} 字。検索結果で途中まで表示になる可能性がある")
        for word in BANNED_WORDS:
            if word in p.text:
                err(rel, f"DESIGN.md で禁じている言葉「{word}」がある")
        for pat, label in SENSITIVE:
            if pat.search(p.text):
                err(rel, f"{label}がある")

        if is_noindex(rel):
            if "noindex" not in p.meta.get("robots", ""):
                err(rel, "noindex がない")
        else:
            desc = p.meta.get("description", "")
            if not desc:
                err(rel, "meta description がない")
            elif not 50 <= len(desc) <= 160:
                warn(rel, f"meta description が {len(desc)} 字（目安 50〜160 字）")
            if p.canonical != page_url(rel):
                err(rel, f"canonical が {p.canonical}（正しくは {page_url(rel)}）")
            if p.meta.get("og:url") != page_url(rel):
                err(rel, "og:url が canonical と違う")
            for key in ("og:title", "og:description", "og:image", "twitter:card"):
                if not p.meta.get(key):
                    err(rel, f"{key} がない")
            if not p.ld_blocks:
                err(rel, "構造化データ（JSON-LD）がない")
        for block in p.ld_blocks:
            try:
                json.loads(block)
            except json.JSONDecodeError as e:
                err(rel, f"JSON-LD が JSON として読めない: {e}")

        for tag, attr, href in p.links:
            target, frag = resolve(rel, href)
            if target is None:
                continue
            if target == "OUTSIDE":
                err(rel, f"サイトの外を指すルート相対パス: {href}")
                continue
            if not os.path.exists(os.path.join(ROOT, target)):
                err(rel, f"参照先がない: {href}（{target}）")
                continue
            if frag and target in pages and frag not in pages[target].ids:
                err(rel, f"移動先に id「{frag}」がない: {href}")

    # サイトの完成度
    seen_titles, seen_descs = {}, {}
    for rel, p in pages.items():
        for need in ("icon", "apple-touch-icon"):
            if need not in p.icons:
                err(rel, f'<link rel="{need}"> がない（検索結果やホーム画面のアイコンになる）')
        for img in p.imgs:
            if not img.get("alt"):
                err(rel, f"画像に alt がない: {img.get('src', '')[:60]}")
            if not (img.get("width") and img.get("height")):
                err(rel, f"画像に width・height がない（表示がずれる）: {img.get('src', '')[:60]}")
        for a in p.blank_links:
            if "noopener" not in (a.get("rel") or ""):
                err(rel, f'新しいタブで開くリンクに rel="noopener" がない: {a.get("href")}')
        size = len(p.text.encode("utf-8"))
        if size > 100_000:
            warn(rel, f"HTML が {size // 1000}KB ある（100KB 以下が目安。画像を埋め込んでいないか）")
        if is_noindex(rel):
            continue
        t, d = p.title.strip(), p.meta.get("description", "")
        if t in seen_titles:
            err(rel, f"<title> が {seen_titles[t]} と同じ")
        seen_titles.setdefault(t, rel)
        if d in seen_descs:
            err(rel, f"meta description が {seen_descs[d]} と同じ")
        seen_descs.setdefault(d, rel)
        og = p.meta.get("og:image", "")
        if og.startswith(BASE) and not os.path.exists(os.path.join(ROOT, og[len(BASE):])):
            err(rel, f"og:image の画像がない: {og}")
    top_types = set()
    for block in pages.get("index.html", Page()).ld_blocks:
        for node in json.loads(block).get("@graph", []):
            top_types.add(node.get("@type"))
    for need in ("Organization", "WebSite"):
        if need not in top_types:
            err("index.html", f"構造化データに {need} がない")
    for d, _, files in os.walk(os.path.join(ROOT, "assets")):
        for f in files:
            size = os.path.getsize(os.path.join(d, f))
            if size > 300_000:
                warn(os.path.relpath(os.path.join(d, f), ROOT), f"{size // 1000}KB ある（300KB 以下が目安）")

    # 制作見本の写真（web/samples/images.json）。仮の画像が残っていたら公開しない
    manifest = os.path.join(ROOT, "web", "samples", "images.json")
    if os.path.exists(manifest):
        with open(manifest, encoding="utf-8") as f:
            imgs = json.load(f).get("images", [])
        for im in imgs:
            p = os.path.join(ROOT, "web", "samples", im["file"])
            if not os.path.exists(p):
                err("web/samples/images.json", f"写真がない: {im['file']}")
            elif im.get("status") != "done":
                err("web/samples/images.json", f"制作見本の写真がまだ仮の画像: {im['file']}（作って差し替え、status を done にする）")

    # サイトマップ
    with open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8") as f:
        sm = set(re.findall(r"<loc>(.*?)</loc>", f.read()))
    expected = {page_url(r) for r in pages if not is_noindex(r)}
    for u in sorted(expected - sm):
        err("sitemap.xml", f"載っていないページ: {u}")
    for u in sorted(sm - expected):
        err("sitemap.xml", f"存在しないページ: {u}")

    # llms.txt のリンク
    with open(os.path.join(ROOT, "llms.txt"), encoding="utf-8") as f:
        for u in re.findall(r"\((https://ohkun1121-del\.github\.io/ohkun/[^)#]*)", f.read()):
            if u not in expected:
                err("llms.txt", f"公開ページではない URL: {u}")

    for w in warnings:
        print("注意:", w)
    for e in errors:
        print("誤り:", e)
    print(f"{len(pages)} ページを点検した。誤り {len(errors)} 件・注意 {len(warnings)} 件")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
