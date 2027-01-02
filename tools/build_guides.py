#!/usr/bin/env python3
"""Build guide pages (huong-dan/, guides/) and sitemap.xml from tools/guides/*.html.

Run from anywhere: python3 tools/build_guides.py
Each source starts with a comment holding lang, product (pcc or pdf), date, title and desc.
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://digibox.io.vn/"
PAGES = ["", "pdf/", "vigo/", "contact.html", "terms.html", "privacy.html", "refund.html", "pdf/legal.html"]
LOGO = '<svg viewBox="0 0 34 34" aria-hidden="true"><path fill="#ffd02e" d="M17 2 31 9.5 17 17 3 9.5z"/><path fill="#0d53e0" d="M3 9.5 17 17v15L3 24.5z"/><path fill="#5b93ff" d="M31 9.5 17 17v15l14-7.5z"/></svg>DigiBox'
T = {
    "vi": {"dir": "huong-dan", "guides": "Hướng dẫn", "pricing": "Bảng giá", "contact": "Liên hệ", "updated": "Cập nhật", "more": "Bài khác",
           "title": "Hướng dẫn dọn máy tính và xử lý PDF", "desc": "Hướng dẫn ngắn, dễ làm theo về dọn máy tính, tăng tốc máy và nén file PDF trên Windows và Mac.",
           "pcc": ("Tải PC Cleaner miễn phí", "Dọn rác, xem trước từng mục, hoàn tác trong 7 ngày. Windows và Mac.", "Tải miễn phí"),
           "pdf": ("Tải PDF Compressor Pro miễn phí", "Nén, gộp, tách PDF ngay trên máy. Windows và Mac.", "Tải miễn phí")},
    "en": {"dir": "guides", "guides": "Guides", "pricing": "Pricing", "contact": "Contact", "updated": "Updated", "more": "More guides",
           "title": "Guides: cleaning up your computer and working with PDFs", "desc": "Short, practical guides to cleaning up your computer and compressing PDF files on Windows and Mac.",
           "pcc": ("Get PC Cleaner free", "Review every item before cleaning, undo for 7 days. Windows and Mac.", "Download free"),
           "pdf": ("Get PDF Compressor Pro free", "Compress, merge and split PDFs on your own computer. Windows and Mac.", "Download free")},
}


def load():
    out = []
    for f in sorted((ROOT / "tools/guides").glob("*.html")):
        head, body = f.read_text(encoding="utf-8").split("-->", 1)
        g = dict(re.findall(r"(\w+): ([^|\n]+?)\s*(?=[|\n]|$)", head.replace("<!--", "").strip().split("\n", 1)[0]))
        g["title"] = re.search(r"^title: (.+)$", head, re.M).group(1).strip()
        g["desc"] = re.search(r"^desc: (.+)$", head, re.M).group(1).strip()
        out.append({**g, "slug": f.name, "body": body.strip()})
    return sorted(out, key=lambda g: (g["date"], g["slug"]), reverse=True)


def page(lang, url, title, desc, main, cta="", image="pc-cleaner", ld=None, body_class="", kind="website"):
    t, e = T[lang], html.escape
    q = f"?lang={lang}"
    schema = f'\n  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>' if ld else ""
    return f"""<!DOCTYPE html>
<html lang="{lang}" data-fixed-lang="{lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)} – DigiBox</title>
  <meta name="description" content="{e(desc)}">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="{kind}">
  <meta property="og:site_name" content="DigiBox">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{BASE}assets/og/{image}.png">
  <meta name="twitter:card" content="summary_large_image">{schema}
  <link rel="icon" href="../assets/img/icon.png">
  <link rel="stylesheet" href="../assets/style.css">
  <script src="../assets/config.js"></script>
  <script src="../assets/site.js"></script>
</head>
<body{body_class}>
<header class="top">
  <div class="wrap">
    <a class="brand" href="../{q}">{LOGO}</a>
    <nav class="links" aria-label="Main">
      <a href="../{q}#pc-cleaner">PC Cleaner</a>
      <a href="../pdf/{q}">PDF Compressor Pro</a>
      <a href="../vigo/{q}">ViGo</a>
      <a href="./" aria-current="page">{t["guides"]}</a>
      <a href="../contact.html{q}">{t["contact"]}</a>
    </nav>
  </div>
</header>
<main>
{main}
{cta}</main>
<footer class="foot"><div class="wrap"><div class="end"><span>© <span id="year"></span> DigiBox · PC Cleaner · PDF Compressor Pro · ViGo</span><a href="mailto:contact@digibox.io.vn">contact@digibox.io.vn</a></div></div></footer>
</body>
</html>
"""


def main():
    guides = load()
    for lang, t in T.items():
        mine = [g for g in guides if g["lang"] == lang]
        (ROOT / t["dir"]).mkdir(exist_ok=True)
        for g in mine:
            url = f'{BASE}{t["dir"]}/{g["slug"]}'
            image = "pdf-compressor" if g["product"] == "pdf" else "pc-cleaner"
            day = "/".join(reversed(g["date"].split("-"))) if lang == "vi" else g["date"]
            links = "".join(f'<a href="{o["slug"]}"{" aria-current=page" if o is g else ""}>{html.escape(o["title"])}</a>' for o in mine)
            body = (f'<div class="wrap docs"><aside class="more"><b>{t["guides"]}</b>{links}</aside><article class="doc guide">\n'
                    f'<h1>{html.escape(g["title"])}</h1><div class="date">{t["updated"]}: {day}</div>\n{g["body"]}\n</article></div>')
            head, text, button = t[g["product"]]
            link = f'href="../pdf/?lang={lang}#download"' if g["product"] == "pdf" else 'data-download href="#"'
            cta = f'<section class="close"><div class="wrap"><div><h2>{head}</h2><p>{text}</p></div><a class="btn sun" {link}>{button}</a></div></section>\n'
            ld = {"@context": "https://schema.org", "@type": "Article", "headline": g["title"], "description": g["desc"], "inLanguage": lang,
                  "datePublished": g["date"], "image": f"{BASE}assets/og/{image}.png", "mainEntityOfPage": url,
                  "author": {"@type": "Organization", "name": "DigiBox", "url": BASE}, "publisher": {"@type": "Organization", "name": "DigiBox", "url": BASE}}
            cls = ' class="pdf"' if g["product"] == "pdf" else ""
            (ROOT / t["dir"] / g["slug"]).write_text(page(lang, url, g["title"], g["desc"], body, cta, image, ld, cls, "article"), encoding="utf-8")
        cards = "".join(f'<li><h2><a href="{g["slug"]}">{html.escape(g["title"])}</a></h2><p>{html.escape(g["desc"])}</p></li>' for g in mine)
        body = f'<div class="wrap doc guides"><h1>{t["title"]}</h1><ul>{cards}</ul></div>'
        (ROOT / t["dir"] / "index.html").write_text(page(lang, f'{BASE}{t["dir"]}/', t["title"], t["desc"], body), encoding="utf-8")
    urls = [(BASE + p, None) for p in PAGES] + [(f'{BASE}{t["dir"]}/', None) for t in T.values()]
    urls += [(f'{BASE}{T[g["lang"]]["dir"]}/{g["slug"]}', g["date"]) for g in guides]
    rows = "".join(f"  <url><loc>{u}</loc>{f'<lastmod>{d}</lastmod>' if d else ''}</url>\n" for u, d in urls)
    (ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}</urlset>\n', encoding="utf-8")
    print(f"{len(guides)} guides, {len(urls)} sitemap URLs")


if __name__ == "__main__":
    main()
