# -*- coding: utf-8 -*-
"""Генерирует карточки товаров product/<slug>/index.html из шаблона «Каркассона»,
подставляя индивидуальные SEO-метатеги title/description для каждого товара."""
import re, os, io

BASE = os.path.dirname(os.path.abspath(__file__))
SITE_URL = "https://helloworld141516.github.io/hobbybox"
TEMPLATE = os.path.join(BASE, "product", "karkasson-bolshaya-korobka", "index.html")

with io.open(TEMPLATE, encoding="utf-8") as f:
    tpl = f.read()

with io.open(os.path.join(BASE, "js", "data.js"), encoding="utf-8") as f:
    data = f.read()

blocks = re.split(r"\{\s*\n\s*slug:", data)[1:]
products = []
for b in blocks:
    m_slug = re.match(r'\s*"([^"]+)"', " " + b.split("\n", 1)[0].strip())
    if not m_slug:
        continue

    def grab(key):
        m = re.search(r"\b" + key + r':\s*("?)([^",\n]+?)\1\s*[,}\n]', b)
        return m.group(2) if m else None

    products.append(dict(
        slug=m_slug.group(1),
        title=grab("title"),
        players=grab("playersLabel"),
        age=grab("age"),
        time=grab("time"),
        price=grab("price"),
        publisher=grab("publisher"),
    ))

count = 0
for p in products:
    if p["slug"] == "karkasson-bolshaya-korobka":
        continue
    price_fmt = "{:,}".format(int(p["price"])).replace(",", " ")
    title_tag = "{t} — купить за {pr} ₽ в СПб | ХоббиБокс".format(t=p["title"], pr=price_fmt)
    desc = ("«{t}» ({pub}) — {pr} ₽. {pl} игроков, {age}+, партия {tm}. "
            "Купить настольные игры в СПб с доставкой 1–3 дня в интернет-магазине «ХоббиБокс»."
            ).format(t=p["title"], pub=p["publisher"], pr=price_fmt, pl=p["players"],
                     age=p["age"], tm=p["time"])
    canonical = SITE_URL + "/product/" + p["slug"] + "/"

    html = tpl
    html = re.sub(r"<title>.*?</title>", "<title>" + title_tag + "</title>", html, flags=re.DOTALL)
    html = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="' + desc + '">', html)
    html = re.sub(r'<link rel="canonical" href="[^"]*">',
                  '<link rel="canonical" href="' + canonical + '">', html)

    d = os.path.join(BASE, "product", p["slug"])
    os.makedirs(d, exist_ok=True)
    with io.open(os.path.join(d, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    count += 1

print("Generated", count, "product pages")
