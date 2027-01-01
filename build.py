#!/usr/bin/env python3
"""Zero-dependency static site generator for Lunora Cab Indore.
Reads data/site.json (single source of truth), minifies CSS into css/bundle.min.css,
and emits all 9 public pages + 3 private owner dashboards + sitemap.xml + robots.txt + manifest + sw.js.
"""
import html
import json
import os
import re
from datetime import date

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(ROOT, "data", "site.json"), encoding="utf-8"))
BUILD_VERSION = "20270101r11"

B = DATA["brand"]
P = DATA["policies"]
R = DATA["rates"]

# Crisp monochrome 1.75px-stroke inline SVG icons (zero emojis)
ICONS = {
    "menu": '<path d="M4 6h16M4 12h16M4 18h16"/>',
    "x": '<path d="M18 6 6 18M6 6l12 12"/>',
    "phone": '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    "message": '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    "calendar": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    "arrow-right": '<path d="M5 12h14M12 5l7 7-7 7"/>',
    "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    "star": '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor" stroke="none"/>',
    "camera": '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    "car": '<path d="M5 17h14M5 17a2 2 0 0 1-2-2v-3l2-5h14l2 5v3a2 2 0 0 1-2 2M7 17v2M17 17v2"/>',
    "map-pin": '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    "download": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    "upload": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    "mic": '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/>',
    "volume": '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
}

def svg(name, cls="icon"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'

def stars_svg():
    return '<div class="stars" aria-label="5 out of 5 stars">' + "".join(svg("star", "icon icon-sm") for _ in range(5)) + "</div>"

def wa_url(text="Hi Lunora Cab, I want to book a cab in Indore."):
    from urllib.parse import quote
    return f"https://wa.me/{B['whatsappDigits']}?text={quote(text)}"

def quote_pkg(text):
    from urllib.parse import quote
    return quote(text, safe="")

def inr(val):
    return f"₹{int(val):,}"

def e(s):
    return html.escape(str(s), quote=True)

def build_css_bundle():
    parts = []
    for name in ("tokens.css", "base.css", "components.css", "pages.css"):
        raw = open(os.path.join(ROOT, "css", name), encoding="utf-8").read()
        raw = re.sub(r"/\*.*?\*/", "", raw, flags=re.S)
        raw = re.sub(r"\s+", " ", raw)
        raw = re.sub(r"\s*([{}:;,>])\s*", r"\1", raw)
        parts.append(raw.strip())
    out = os.path.join(ROOT, "css", "bundle.min.css")
    with open(out, "w", encoding="utf-8") as f:
        f.write("".join(parts))
    return os.path.getsize(out)

def render_head(title, description, extra_meta="", is_admin=False):
    robots = '<meta name="robots" content="noindex, nofollow" />' if is_admin else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}" />
  {robots}
  <meta name="theme-color" content="#143a28" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="{e(B['name'])}" />
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="icon" type="image/png" sizes="192x192" href="images/icon-192.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="images/apple-touch-icon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="css/bundle.min.css?v={BUILD_VERSION}" />
  {extra_meta}
</head>"""

def render_public_shell(active, title, description, body_html, scripts):
    nav_links = "\n        ".join(
        f'<a href="{e(item["href"])}"{" class=\"active\"" if item["href"] == active else ""}>{e(item["label"])}</a>'
        for item in DATA["nav"]
    )
    drawer_links = "\n      ".join(
        f'<a href="{e(item["href"])}"{" class=\"active\"" if item["href"] == active else ""}>{e(item["label"])} {svg("arrow-right", "icon icon-sm")}</a>'
        for item in DATA["nav"] + [{"href": "book.html", "label": "Book a Cab"}]
    )
    injected_data = json.dumps(DATA, ensure_ascii=False).replace("</", "<\\/")
    script_tags = "\n  ".join(f'<script src="{s}?v={BUILD_VERSION}"></script>' for s in scripts)

    return f"""{render_head(title, description)}
<body>
  <a href="#main" class="skip-link">Skip to main content</a>

  <header id="siteHeader" class="site-header">
    <div class="container header-inner">
      <a href="index.html" class="brand-mark" aria-label="{e(B['fullName'])} Home">
        <img src="images/brand-emblem.png" alt="Lunora Cab emblem" width="97" height="40" />
        <span class="brand-wording">
          <strong>LUNORA CAB</strong>
          <span>{e(B['tagline'])}</span>
        </span>
      </a>

      <nav class="desktop-nav" aria-label="Main navigation">
        {nav_links}
      </nav>

      <div class="header-actions">
        <a class="icon-btn header-call-mobile" href="tel:{e(B['callPhoneE164'])}" aria-label="Call {e(B['callPhone'])}">
          {svg("phone")}
        </a>
        <a class="btn btn-primary btn-sm header-book-desktop" href="book.html">
          Book Cab
        </a>
        <button id="menuToggleBtn" class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobileDrawer">
          {svg("menu")}
        </button>
      </div>
    </div>
  </header>

  <div id="drawerBackdrop" class="drawer-backdrop hidden"></div>
  <aside id="mobileDrawer" class="mobile-drawer hidden" aria-label="Mobile menu">
    <div class="drawer-head">
      <strong style="font-family:var(--font-display);color:var(--brand);">{e(B['fullName'])}</strong>
      <button id="drawerCloseBtn" class="icon-btn" type="button" aria-label="Close menu">{svg("x")}</button>
    </div>
    <nav class="drawer-links">
      {drawer_links}
    </nav>
    <div class="drawer-foot">
      <a class="btn btn-wa btn-block" href="{e(wa_url())}" target="_blank" rel="noopener noreferrer">{svg("message", "icon icon-sm")} WhatsApp {e(B['whatsappPhone'])}</a>
      <a class="btn btn-outline btn-block" href="tel:{e(B['callPhoneE164'])}">{svg("phone", "icon icon-sm")} Call {e(B['callPhone'])}</a>
    </div>
  </aside>

  <main id="main">
{body_html}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <a href="index.html" class="footer-brand">
            <img src="images/brand-emblem.png" alt="Lunora Cab logo" width="82" height="34" />
            <span>{e(B['fullName'])}</span>
          </a>
          <p class="small">{e(B['tagline'])}. Owner-driven EV, Sedan &amp; 7-Seater cabs for Indore Airport, Ujjain Mahakal, Omkareshwar, weddings &amp; outstation travel.</p>
        </div>
        <div class="footer-col">
          <h4>Services</h4>
          <ul>
            <li><a href="fare.html">Fare Calculator</a></li>
            <li><a href="fleet.html">Real Fleet</a></li>
            <li><a href="packages.html">Tour Packages</a></li>
            <li><a href="reviews.html">Google Reviews ({e(B['rating'])}★)</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Quick Actions</h4>
          <ul>
            <li><a href="book.html">Customer Booking Form</a></li>
            <li><a href="attach-car.html">Attach Your Car</a></li>
            <li><a href="payment.html">Pay Advance (UPI QR)</a></li>
            <li><a href="contact.html">Map &amp; Contact</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>24×7 Direct Desk</h4>
          <ul>
            <li><a href="tel:{e(B['callPhoneE164'])}">Call: {e(B['callPhone'])}</a></li>
            <li><a href="{e(wa_url())}" target="_blank" rel="noopener noreferrer">WhatsApp: {e(B['whatsappPhone'])}</a></li>
            <li><a href="mailto:{e(B['email'])}">{e(B['email'])}</a></li>
            <li class="small" style="margin-top:0.35rem;">{e(B['address'])}</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© {date.today().year} {e(B['fullName'])} · {e(B['tagline'])}</span>
        <span>
          <a href="{e(B['instagramUrl'])}" target="_blank" rel="noopener noreferrer">{e(B['instagramHandle'])}</a>
          &nbsp;·&nbsp;
          <a href="admin.html" rel="nofollow">Owner Portal</a>
        </span>
      </div>
    </div>
  </footer>

  <nav class="mobile-cta-bar" aria-label="Quick contact actions">
    <a class="mobile-cta-call" href="tel:{e(B['callPhoneE164'])}">{svg("phone", "icon icon-sm")} Call</a>
    <a class="mobile-cta-wa" href="{e(wa_url())}" target="_blank" rel="noopener noreferrer">{svg("message", "icon icon-sm")} WhatsApp</a>
    <a class="mobile-cta-book" href="book.html">{svg("calendar", "icon icon-sm")} Book Cab</a>
  </nav>

  <button id="aiChatToggle" class="ai-trigger" type="button" aria-expanded="false" aria-controls="aiChatPanel">
    {svg("message", "icon icon-sm")} Ask Lunora
  </button>

  <aside id="aiChatPanel" class="ai-panel hidden" aria-label="Lunora Cab Assistant">
    <div class="ai-head">
      <div>
        <strong>Lunora Cab Assistant</strong>
        <small>Type or tap mic to speak (Hindi / English)</small>
      </div>
      <div style="display:flex;align-items:center;gap:0.25rem;">
        <button id="aiVoiceToggle" type="button" class="ai-close" aria-pressed="false" aria-label="Toggle voice replies" title="Toggle voice reply">{svg("volume", "icon icon-sm")}</button>
        <button id="aiChatClose" type="button" class="ai-close" aria-label="Close assistant">{svg("x")}</button>
      </div>
    </div>
    <div id="aiMessages" class="ai-messages" aria-live="polite"></div>
    <div class="ai-chips">
      <button type="button" class="ai-chip" data-q="Ujjain rate kya hai?">Ujjain Rates</button>
      <button type="button" class="ai-chip" data-q="MG Windsor EV rate?">Windsor EV</button>
      <button type="button" class="ai-chip" data-q="Innova Crysta rate?">Innova Crysta</button>
      <button type="button" class="ai-chip" data-q="UPI advance and address?">UPI &amp; Address</button>
    </div>
    <form id="aiForm" class="ai-form">
      <button id="aiMicBtn" type="button" class="ai-mic hidden" aria-label="Speak your question" title="Speak (Hindi / English)">{svg("mic", "icon icon-sm")}</button>
      <input id="aiInput" type="text" placeholder="Ask or speak in Hindi / English…" autocomplete="off" />
      <button type="submit" class="btn btn-primary btn-sm">Send</button>
    </form>
  </aside>

  <div id="installModal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="installModalTitle">
    <div class="modal-card">
      <div class="modal-head">
        <img src="images/icon-192.png" alt="Lunora Cab App Icon" width="44" height="44" />
        <div>
          <strong id="installModalTitle">Install Lunora Cab App</strong>
          <small class="muted">Home screen icon · Fast &amp; offline ready</small>
        </div>
        <button id="installModalClose" type="button" class="icon-btn" aria-label="Close install guide">{svg("x")}</button>
      </div>
      <div class="modal-body">
        <p><strong>Android (Chrome):</strong> Tap the browser menu (<strong>⋮</strong>) → <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
        <p><strong>iPhone (Safari):</strong> Tap the <strong>Share</strong> icon → <strong>Add to Home Screen</strong> → <strong>Add</strong>.</p>
      </div>
      <button id="installModalOk" type="button" class="btn btn-primary btn-block btn-sm" style="margin-top:0.85rem;">Got it</button>
    </div>
  </div>

  <script>window.LUNORA_DATA = {injected_data};</script>
  {script_tags}
</body>
</html>
"""

def vehicle_card_html(v, compact=False):
    if v["image"]:
        pcls = " portrait-fit" if v["orientation"] == "portrait" else ""
        media = f'<div class="vehicle-media{pcls}"><img src="{e(v["image"])}" alt="{e(v["alt"])}" loading="lazy" /></div>'
    else:
        media = (
            '<div class="vehicle-media">'
            f'<div class="vehicle-placeholder">{svg("car", "icon icon-lg")}<strong>{e(v["name"])}</strong><span>Real photo coming soon</span></div>'
            '</div>'
        )
    rates_dl = "".join(
        f'<dt>{e(rl["label"])}</dt><dd>{e(rl["value"])}</dd>'
        for rl in (v["rateLines"][:2] if compact else v["rateLines"])
    )
    notes_html = "" if compact else (
        '<ul class="vehicle-notes">' + "".join(f"<li>{e(n)}</li>" for n in v["highlights"]) + "</ul>"
    )
    return f"""
        <article class="vehicle-card">
          {media}
          <div class="vehicle-body">
            <div class="vehicle-head">
              <span class="badge-label">{e(v['category'])}</span>
              <h3>{e(v['name'])}</h3>
            </div>
            <dl class="vehicle-rates">{rates_dl}</dl>
            {notes_html}
            <a class="btn btn-primary btn-sm btn-block" href="book.html?vehicle={e(v['id'])}">Book {e(v['name'])}</a>
          </div>
        </article>"""

def rate_table_html():
    return f"""
      <div class="table-scroll">
        <table class="rate-sheet tabular">
          <thead>
            <tr>
              <th>Vehicle</th>
              <th>Ujjain</th>
              <th>Omkareshwar</th>
              <th>Full Day ({P['fullDayKm']} km)</th>
              <th>Local Hourly ({P['hourlyKmPerHr']} km)</th>
              <th>Per KM / Outstation</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Swift Dzire</strong><br/><span class="muted small">Sedan · 4 Seats</span></td>
              <td>{inr(R['ujjain']['dzire'])}</td>
              <td>{inr(R['omkareshwar']['dzire'])}</td>
              <td><strong>{inr(R['fullday']['dzire'])}</strong></td>
              <td>{inr(R['hourly']['dzire'])}/hr</td>
              <td>{inr(R['outstation']['dzire'])}/km</td>
            </tr>
            <tr>
              <td><strong>Maruti Ertiga CNG</strong><br/><span class="muted small">7-Seater · Safety Cam</span></td>
              <td>{inr(R['ujjain']['ertiga'])}</td>
              <td>{inr(R['omkareshwar']['ertiga'])}</td>
              <td><strong>{inr(R['fullday']['ertiga'])}</strong></td>
              <td>{inr(R['hourly']['ertiga'])}/hr</td>
              <td>{inr(R['outstation']['ertiga'])}/km</td>
            </tr>
            <tr>
              <td><strong>MG Windsor EV</strong><br/><span class="muted small">Electric · Green Plate</span></td>
              <td>{inr(R['ujjain']['windsor'])}</td>
              <td>{inr(R['omkareshwar']['windsor'])}</td>
              <td><strong>{inr(R['fullday']['windsor'])}</strong></td>
              <td>{inr(R['hourly']['windsor'])}/hr</td>
              <td><strong>{inr(R['outstation']['windsor'])}/km</strong></td>
            </tr>
            <tr>
              <td><strong>Toyota Innova Crysta</strong><br/><span class="muted small">Premium 7-Seater</span></td>
              <td>Per km quote</td>
              <td>Per km quote</td>
              <td><strong>{inr(R['fullday']['innova'])} fixed</strong></td>
              <td>Custom</td>
              <td><strong>{inr(R['outstation']['innova'])}/km</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="muted small" style="margin-top:0.75rem;">
        Extra distance beyond package limit: <strong>₹{P['extraKmRate']}/km</strong> · Full Day booking advance: <strong>{inr(P['fullDayAdvance'])}</strong> · Standard trip advance: <strong>{inr(P['standardAdvance'])}</strong>. Toll &amp; parking as actual.
      </p>"""

def page_hero(eyebrow, heading, sub):
    return f"""    <section class="page-hero">
      <div class="container page-hero-inner">
        <span class="eyebrow">{e(eyebrow)}</span>
        <h1>{e(heading)}</h1>
        <p class="lead">{e(sub)}</p>
      </div>
    </section>"""

def build_public_pages():
    # 1. HOME
    fleet_compact = "".join(vehicle_card_html(v, compact=True) for v in DATA["fleet"])
    reviews_top = "".join(
        f"""
        <blockquote class="review-card">
          {stars_svg()}
          <p>“{e(rv['quote'])}”</p>
          <footer><strong>{e(rv['author'])}</strong><span>{e(rv['note'])}</span></footer>
        </blockquote>"""
        for rv in DATA["reviews"][:3]
    )
    home_body = f"""    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">Indore · 24×7 Owner-Driven Service</span>
          <h1>Every Ride Driven Personally by the Owner.</h1>
          <p class="lead">
            No rotating drivers or last-minute swaps. Clean MG Windsor EV, Toyota Innova Crysta, Ertiga CNG (with in-car safety camera), and Swift Dzire for Indore Airport, Ujjain Mahakal, Omkareshwar, weddings &amp; outstation trips.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="book.html">Book a Cab</a>
            <a class="btn btn-outline btn-lg" href="fare.html">Check Fare</a>
            <button id="installAppBtn" type="button" class="btn btn-outline btn-lg">{svg("download", "icon icon-sm")} Install App</button>
          </div>
        </div>
        <div class="hero-media">
          <div class="hero-photo-frame">
            <img src="images/02_mg_windsor_ev_angle.jpg" alt="White MG Windsor EV MP09 green plate from Lunora Cab Indore" width="1080" height="607" />
          </div>
          <div class="hero-caption">
            <strong>Real MP09 Green-Plate Fleet</strong>
            <span>Scheme No. 136, Vijay Nagar, Indore</span>
          </div>
        </div>
      </div>
    </section>

    <section class="proof-strip" aria-label="Service highlights">
      <div class="container proof-grid tabular">
        <div class="proof-item"><strong>{e(B['rating'])} ★</strong><span>{e(B['reviewCount'])} Google Reviews</span></div>
        <div class="proof-item"><strong>{inr(R['ujjain']['dzire'])}</strong><span>Indore → Ujjain from</span></div>
        <div class="proof-item"><strong>Owner-Driven</strong><span>No Driver · Only Owner</span></div>
        <div class="proof-item"><strong>24 × 7</strong><span>Airport &amp; Bhasma Aarti</span></div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head section-head-split">
          <div>
            <span class="eyebrow">Our Real Fleet</span>
            <h2>Clean, Well-Maintained Vehicles</h2>
          </div>
          <a href="fleet.html" class="text-link">View full fleet &amp; events {svg("arrow-right", "icon icon-sm")}</a>
        </div>
        <div class="fleet-grid fleet-grid-home">{fleet_compact}</div>
      </div>
    </section>

    <section class="section section-muted">
      <div class="container">
        <div class="section-head section-head-split">
          <div>
            <span class="eyebrow">Transparent Tariff</span>
            <h2>Current Indore Rate Sheet</h2>
          </div>
          <a href="fare.html" class="text-link">Open Fare Calculator {svg("arrow-right", "icon icon-sm")}</a>
        </div>
        {rate_table_html()}
      </div>
    </section>

    <section id="about" class="section">
      <div class="container about-split">
        <div class="about-photo">
          <img src="images/11_owner_lunora_polo.jpg" alt="Owner of Lunora Cab Indore standing beside white MG Windsor EV" loading="lazy" width="506" height="900" />
        </div>
        <div class="about-copy">
          <span class="eyebrow">About Us · हमारे बारे में</span>
          <h2>Indore’s Trusted Owner-Driven Cab Desk</h2>
          <p>
            Based at <strong>Scheme No. 136, A-1, Vijay Nagar, Indore</strong>, Lunora Cab was built on one clear promise: <strong>No Driver · Only Owner.</strong> Every ride is driven personally by the vehicle owner for safe, punctual, respectful travel.
          </p>
          <p>
            Whether it is an early-morning Mahakaleshwar Bhasma Aarti pickup, Indore Airport transfer, Omkareshwar family darshan, wedding dulha EV, or multi-day MP tour — you deal directly with the owner with transparent rates and zero hidden charges.
          </p>
          <div class="trust-points">
            <div class="trust-point"><strong>{e(B['rating'])}★ Rated Service</strong><span>{e(B['reviewCount'])} verified Google reviews</span></div>
            <div class="trust-point"><strong>In-Car Safety Camera</strong><span>Equipped in our Ertiga CNG 7-seater</span></div>
            <div class="trust-point"><strong>Direct Owner Support</strong><span>Call {e(B['callPhone'])} · WA {e(B['whatsappPhone'])}</span></div>
            <div class="trust-point"><strong>Official Brand Card</strong><span><a href="contact.html" class="text-link">Address &amp; Google Map</a></span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-muted">
      <div class="container">
        <div class="section-head section-head-split">
          <div>
            <span class="eyebrow">Verified Google Reviews</span>
            <h2>Rated {e(B['rating'])}★ by Indore Travellers</h2>
          </div>
          <a href="reviews.html" class="text-link">Read all reviews {svg("arrow-right", "icon icon-sm")}</a>
        </div>
        <div class="reviews-grid">{reviews_top}</div>
      </div>
    </section>

    <section class="section section-dark">
      <div class="container dual-band">
        <div class="dual-tile">
          <span class="eyebrow">For Car Owners</span>
          <h3>Attach Your Car With Lunora Cab</h3>
          <p>Own a clean EV, CNG Sedan, or 7-seater SUV in Indore? Share your vehicle details and photos privately — submissions go strictly to the owner’s Gmail &amp; WhatsApp.</p>
          <div><a class="btn btn-brass" href="attach-car.html">Open Partner Form {svg("arrow-right", "icon icon-sm")}</a></div>
        </div>
        <div class="dual-tile">
          <span class="eyebrow">Booking Advance</span>
          <h3>Pay Safely via Official UPI</h3>
          <p>Confirmed your trip on WhatsApp? Pay your {inr(P['standardAdvance'])} standard or {inr(P['fullDayAdvance'])} Full Day booking advance securely via Paytm, PhonePe, or Google Pay ({e(B['upiId'])}).</p>
          <div><a class="btn btn-on-dark" href="payment.html">Open Payment Page {svg("arrow-right", "icon icon-sm")}</a></div>
        </div>
      </div>
    </section>"""

    # 2. FARE
    trip_opts = "\n                ".join(f'<option value="{e(t["id"])}">{e(t["label"])}</option>' for t in DATA["trips"])
    veh_opts = "\n                ".join(f'<option value="{e(v["id"])}"{" selected" if v["id"] == "dzire" else ""}>{e(v["name"])} ({e(v["seats"])})</option>' for v in DATA["fleet"])
    fare_body = f"""{page_hero("Instant Estimate", "Fare Calculator", "Select your route, vehicle, and travel details to calculate a transparent base fare and lock it on WhatsApp.")}
    <section class="section">
      <div class="container calc-layout">
        <div class="card card-pad form-stack">
          <div class="field-row">
            <div class="field">
              <label for="tripType">Trip Type / Route</label>
              <select id="tripType">{trip_opts}</select>
            </div>
            <div class="field">
              <label for="vehicleType">Choose Vehicle</label>
              <select id="vehicleType">{veh_opts}</select>
            </div>
          </div>
          <div id="qtyWrap" class="field hidden">
            <label for="qtyInput" id="qtyLabel">Hours / Kilometres</label>
            <input id="qtyInput" type="number" min="1" value="4" />
          </div>
          <div class="field-row">
            <div class="field">
              <label for="travelDate">Travel Date</label>
              <input id="travelDate" type="date" />
            </div>
            <div class="field">
              <label for="pickupArea">Pickup Area (Indore)</label>
              <input id="pickupArea" type="text" placeholder="e.g. Indore Airport / Vijay Nagar" />
            </div>
          </div>
          <p class="muted small">Need a full custom itinerary or multi-day tour? Submit the <a href="book.html" class="text-link">Booking Form</a>.</p>
        </div>

        <aside class="calc-summary">
          <span>Estimated Base Fare</span>
          <div id="fareDisplay" class="fare-big tabular">{inr(R['ujjain']['dzire'])}</div>
          <p id="fareNote" class="calc-note">Confirm one-way / round-trip, toll, parking &amp; waiting time on WhatsApp before booking.</p>
          <a id="bookCalcBtn" class="btn btn-brass btn-block" href="book.html">{svg("calendar", "icon icon-sm")} Book This Ride</a>
          <a id="waCalcBtn" class="btn btn-wa btn-block" href="{e(wa_url())}" target="_blank" rel="noopener noreferrer">{svg("message", "icon icon-sm")} Confirm on WhatsApp</a>
          <a class="btn btn-on-dark btn-block" href="tel:{e(B['callPhoneE164'])}">{svg("phone", "icon icon-sm")} Call {e(B['callPhone'])}</a>
        </aside>
      </div>
    </section>

    <section class="section section-muted">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Complete Rate Card</span>
          <h2>All Vehicles at a Glance</h2>
        </div>
        {rate_table_html()}
      </div>
    </section>"""

    # 3. FLEET
    fleet_full = "".join(vehicle_card_html(v, compact=False) for v in DATA["fleet"])
    fleet_body = f"""{page_hero("100% Real Vehicles", "Our Indore Fleet & Special Events", "Real photographs of the clean vehicles we drive personally — no stock imagery.")}
    <section class="section">
      <div class="container">
        <div class="fleet-grid">{fleet_full}</div>

        <div class="gallery-strip">
          <figure><img src="images/14_swift_dzire_front.jpg" alt="White Swift Dzire MP09 BJ 1468 front view" loading="lazy" /><figcaption>Swift Dzire · Front View (MP09 BJ 1468)</figcaption></figure>
          <figure><img src="images/03_mg_windsor_ev_side.jpg" alt="MG Windsor EV side profile" loading="lazy" /><figcaption>MG Windsor EV · Side Profile</figcaption></figure>
          <figure><img src="images/07_ertiga_safety_camera.jpg" alt="In-car safety dashboard camera inside Ertiga CNG" loading="lazy" /><figcaption>Ertiga CNG · In-Car Safety Camera</figcaption></figure>
          <figure><img src="images/08_ertiga_seats.jpg" alt="Clean 3-row Ertiga seating" loading="lazy" /><figcaption>Ertiga CNG · Clean 3-Row Seating</figcaption></figure>
          <figure><img src="images/05_innova_crysta_interior.jpg" alt="Toyota Innova Crysta plush white interior" loading="lazy" /><figcaption>Innova Crysta · Plush White Interior</figcaption></figure>
          <figure><img src="images/01_mg_windsor_ev_front.jpg" alt="MG Windsor EV MP09 green plate front view" loading="lazy" /><figcaption>MG Windsor EV · Green Plate</figcaption></figure>
        </div>
      </div>
    </section>

    <section class="section section-muted">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Weddings &amp; Celebrations</span>
          <h2>Event &amp; Surprise EV Setups</h2>
          <p class="lead">Memorable, silent electric arrivals booked across Indore.</p>
        </div>
        <div class="occasions-grid">
          <article class="occasion-card">
            <div class="occ-media-land"><img src="images/09_wedding_mg_windsor_ev.jpg" alt="Flower decorated MG Windsor EV wedding car in Indore" loading="lazy" /></div>
            <div class="occasion-body">
              <span class="badge-label badge-brass">Wedding / Dulha Car</span>
              <h3>Flower-Decorated MG Windsor EV</h3>
              <p class="muted">Punctual arrival, clean fresh floral decor, and silent electric royal entry for Indore weddings.</p>
            </div>
          </article>
          <article class="occasion-card">
            <div class="occ-media-port"><img src="images/10_birthday_ev_setup.jpg" alt="MG Windsor EV night birthday surprise setup" loading="lazy" /></div>
            <div class="occasion-body">
              <span class="badge-label badge-brass">Birthday Surprise</span>
              <h3>Boot Surprise EV Setup</h3>
              <p class="muted">Safe late-night rides for couples &amp; families in our green-plate MP09 MG Windsor EV.</p>
            </div>
          </article>
        </div>
      </div>
    </section>"""

    # 4. PACKAGES
    pkg_cards = "".join(
        f"""
        <article class="pkg-card">
          <span class="eyebrow">{e(pk['eyebrow'])}</span>
          <h3>{e(pk['title'])}</h3>
          <p>{e(pk['description'])}</p>
          <div class="pkg-price tabular">{e(pk['price'])}</div>
          <a class="btn btn-primary btn-sm" href="book.html?drop={quote_pkg(pk['title'])}">Book This Package</a>
        </article>"""
        for pk in DATA["packages"]
    )
    packages_body = f"""{page_hero("Popular Indore Routes", "Spiritual & City Tour Packages", "Direct owner-driven trips across Ujjain, Omkareshwar, Maheshwar, and Indore city.")}
    <section class="section">
      <div class="container">
        <div class="pkg-grid">{pkg_cards}</div>
      </div>
    </section>
    <section class="section section-muted">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Fare Reference</span>
          <h2>Compare Vehicle Tariffs</h2>
        </div>
        {rate_table_html()}
      </div>
    </section>"""

    # 5. REVIEWS
    reviews_all = "".join(
        f"""
        <blockquote class="review-card">
          {stars_svg()}
          <p>“{e(rv['quote'])}”</p>
          <footer><strong>{e(rv['author'])}</strong><span>{e(rv['note'])}</span></footer>
        </blockquote>"""
        for rv in DATA["reviews"]
    )
    reviews_body = f"""{page_hero("Verified Google Business Profile", f"Rated {B['rating']} ★ by {B['reviewCount']} Riders", "Recent passenger reviews directly from Lunora Cab Indore on Google Maps.")}
    <section class="section">
      <div class="container">
        <div class="section-head section-head-split">
          <p class="lead">Every review reflects real, owner-driven rides across Indore, Ujjain, and Omkareshwar.</p>
          <a class="btn btn-primary" href="{e(B['googleProfileUrl'])}" target="_blank" rel="noopener noreferrer">View All on Google</a>
        </div>
        <div class="reviews-grid">{reviews_all}</div>
      </div>
    </section>"""

    # 6. BOOK
    book_veh_opts = "\n                ".join(f'<option value="{e(v["name"])}">{e(v["name"])} ({e(v["seats"])})</option>' for v in DATA["fleet"])
    book_body = f"""{page_hero("Online Cab Booking", "Customer Booking Form", f"Submit your trip details below — sent directly to owner Gmail ({B['email']}) and WhatsApp ({B['whatsappPhone']}).")}
    <section class="section">
      <div class="container container-narrow">
        <div class="card card-pad">
          <form id="customerForm" class="form-stack">
            <div class="field-row">
              <div class="field">
                <label for="custName">Full Name *</label>
                <input id="custName" type="text" required placeholder="e.g. Amit Sharma" />
              </div>
              <div class="field">
                <label for="custPhone">Mobile Number *</label>
                <input id="custPhone" type="tel" required pattern="[0-9+\\-\\s]{{10,15}}" placeholder="10-digit mobile number" />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="custPickup">Pickup Location *</label>
                <input id="custPickup" type="text" required placeholder="e.g. Vijay Nagar / Indore Airport" />
              </div>
              <div class="field">
                <label for="custDrop">Drop / Destination *</label>
                <input id="custDrop" type="text" required placeholder="e.g. Ujjain / Omkareshwar" />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="custVehicle">Preferred Vehicle</label>
                <select id="custVehicle">
                  {book_veh_opts}
                  <option value="Any Available Cab">Any Available Cab</option>
                </select>
              </div>
              <div class="field">
                <label for="custDateTime">Travel Date &amp; Time</label>
                <input id="custDateTime" type="datetime-local" />
              </div>
            </div>
            <div class="field">
              <label for="custNotes">Notes (Passengers / Luggage / Return)</label>
              <textarea id="custNotes" rows="3" placeholder="Optional: Bhasma Aarti pickup, round trip, wedding flower decor…"></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-lg btn-block">Submit Booking Enquiry</button>
            <p id="custFormMsg" class="form-status hidden" role="status"></p>
          </form>
        </div>
        <p class="muted small" style="margin-top:1rem;text-align:center;">
          Check fare first? <a href="fare.html" class="text-link">Fare Calculator</a>
          &nbsp;·&nbsp;
          Need to pay advance? <a href="payment.html" class="text-link">Pay Online (UPI)</a>
        </p>
      </div>
    </section>"""

    # 7. ATTACH CAR
    attach_body = f"""{page_hero("Partner Fleet Registration", "Attach Your Car With Lunora Cab", "Own a clean commercial cab (EV / CNG / SUV) in Indore? Upload your details and photos privately — only the owner sees submissions.")}
    <section class="section">
      <div class="container container-narrow">
        <div class="form-status" style="margin-bottom:1.25rem;display:flex;gap:0.6rem;align-items:flex-start;">
          {svg("shield", "icon")}
          <span><strong>Private Submission:</strong> Your name, mobile number, vehicle details, and photos go strictly to the owner’s private Gmail ({e(B['email'])}) and WhatsApp ({e(B['whatsappPhone'])}). Nothing is shown publicly.</span>
        </div>

        <div class="card card-pad">
          <form id="driverRegForm" class="form-stack">
            <div class="field-row">
              <div class="field">
                <label for="dName">Owner / Driver Name *</label>
                <input id="dName" type="text" required placeholder="e.g. Rajesh Verma" />
              </div>
              <div class="field">
                <label for="dPhone">Mobile Number *</label>
                <input id="dPhone" type="tel" required pattern="[0-9+\\-\\s]{{10,15}}" placeholder="10-digit mobile number" />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="dModel">Car Model &amp; Year *</label>
                <input id="dModel" type="text" required placeholder="e.g. Ertiga CNG 2024" />
              </div>
              <div class="field">
                <label for="dNumber">Vehicle Number *</label>
                <input id="dNumber" type="text" required placeholder="e.g. MP09 AB 1234" />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="dFuel">Fuel Type</label>
                <select id="dFuel">
                  <option value="EV / Electric">EV / Electric</option>
                  <option value="CNG">CNG</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Petrol">Petrol</option>
                </select>
              </div>
              <div class="field">
                <label for="dAvail">Availability</label>
                <select id="dAvail">
                  <option value="Full Time">Full Time</option>
                  <option value="Part Time / Weekends">Part Time / Weekends</option>
                  <option value="Wedding & Events Only">Wedding &amp; Events Only</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="dCity">City / Area</label>
                <input id="dCity" type="text" value="Indore" />
              </div>
              <div class="field">
                <label for="dNotes">Notes (Optional)</label>
                <input id="dNotes" type="text" placeholder="AC, commercial plate, seat covers…" />
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <span>Owner / Driver Photo</span>
                <label class="upload-box" for="ownerPhotoInput">
                  <input id="ownerPhotoInput" type="file" accept="image/*" capture="user" />
                  <span class="upload-label">{svg("camera", "icon icon-sm")} Choose Owner Photo</span>
                  <div id="ownerPhotoPreview" class="upload-preview"></div>
                </label>
              </div>
              <div class="field">
                <span>Car Photo</span>
                <label class="upload-box" for="carPhotoInput">
                  <input id="carPhotoInput" type="file" accept="image/*" />
                  <span class="upload-label">{svg("upload", "icon icon-sm")} Choose Car Photo</span>
                  <div id="carPhotoPreview" class="upload-preview"></div>
                </label>
              </div>
            </div>
            <button id="dSubmitBtn" type="submit" class="btn btn-primary btn-lg btn-block">Submit Car Registration</button>
            <p id="dStatus" class="form-status hidden" role="status"></p>
          </form>
        </div>
      </div>
    </section>"""

    # 8. PAYMENT
    pay_body = f"""{page_hero("Safe & Direct Owner Payment", "Pay Booking Advance Online", "Confirm cab availability on WhatsApp first, then pay using the official Lunora Cab UPI QR or buttons below.")}
    <section class="section">
      <div class="container">
        <div class="pay-card">
          <span class="badge-label badge-brass">Verified UPI · {e(B['upiName'])}</span>
          <h2 style="font-size:1.45rem;margin-top:0.65rem;">Scan &amp; Pay via Any UPI App</h2>
          <div class="qr-frame">
            <img src="images/qr_upi.png?v=2" alt="UPI QR code for {e(B['upiId'])}" width="240" height="240" />
          </div>
          <div class="upi-pill">
            <code id="upiIdText">{e(B['upiId'])}</code>
            <button type="button" id="copyUpiBtn" class="btn-mini">Copy</button>
          </div>
          <div class="pay-btn-grid">
            <a class="btn btn-primary btn-sm tabular" href="upi://pay?pa={e(B['upiId'])}&amp;pn=Lunora%20Cab&amp;am={P['standardAdvance']}&amp;cu=INR">Pay {inr(P['standardAdvance'])} (Standard)</a>
            <a class="btn btn-brass btn-sm tabular" href="upi://pay?pa={e(B['upiId'])}&amp;pn=Lunora%20Cab&amp;am={P['fullDayAdvance']}&amp;cu=INR">Pay {inr(P['fullDayAdvance'])} (Full Day)</a>
          </div>
          <a class="btn btn-outline btn-sm btn-block" href="upi://pay?pa={e(B['upiId'])}&amp;pn=Lunora%20Cab&amp;cu=INR">Open UPI App (Custom Amount)</a>
          <p class="muted small" style="margin-top:0.85rem;">Paytm · PhonePe · Google Pay · BHIM · All UPI Apps</p>
        </div>

        <div class="steps-3">
          <div class="step-box"><strong>1. Confirm Availability</strong>Verify cab &amp; fare on WhatsApp ({e(B['whatsappPhone'])}) or Call ({e(B['callPhone'])}).</div>
          <div class="step-box"><strong>2. Pay Advance</strong>Standard trip: {inr(P['standardAdvance'])} · Full Day ({P['fullDayKm']} km): {inr(P['fullDayAdvance'])}.</div>
          <div class="step-box"><strong>3. Share Screenshot</strong>Send your payment screenshot on WhatsApp for instant owner confirmation.</div>
        </div>

        <div style="text-align:center;margin-top:1.75rem;">
          <a class="btn btn-wa btn-lg" href="{e(wa_url('Hi Lunora Cab, I have paid the booking advance. Sharing screenshot now.'))}" target="_blank" rel="noopener noreferrer">{svg("message", "icon icon-sm")} Send Screenshot on WhatsApp</a>
        </div>
      </div>
    </section>"""

    # 9. CONTACT
    contact_body = f"""{page_hero("24×7 Booking Desk", "Contact & Location", "Direct booking with the car owner — zero middlemen, zero hidden charges.")}
    <section class="section">
      <div class="container contact-layout">
        <div class="card card-pad">
          <span class="eyebrow">Reach Us Directly</span>
          <h2 style="margin-top:0.35rem;">Scheme No. 136, Vijay Nagar</h2>
          <div class="contact-list">
            <a class="contact-row" href="tel:{e(B['callPhoneE164'])}"><strong>Call Now</strong><span class="tabular">+91 {e(B['callPhone'])}</span></a>
            <a class="contact-row" href="{e(wa_url())}" target="_blank" rel="noopener noreferrer"><strong>WhatsApp Booking</strong><span class="tabular">+91 {e(B['whatsappPhone'])}</span></a>
            <a class="contact-row" href="mailto:{e(B['email'])}"><strong>Email</strong><span>{e(B['email'])}</span></a>
            <a class="contact-row" href="{e(B['instagramUrl'])}" target="_blank" rel="noopener noreferrer"><strong>Instagram</strong><span>{e(B['instagramHandle'])}</span></a>
            <div class="contact-row"><strong>Office Address</strong><span>{e(B['address'])}</span></div>
          </div>
          <a class="btn btn-outline btn-sm" href="{e(B['mapsQueryUrl'])}" target="_blank" rel="noopener noreferrer">{svg("map-pin", "icon icon-sm")} Open in Google Maps</a>
        </div>
        <div class="map-frame">
          <iframe title="Lunora Cab Indore location on Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="{e(B['mapsEmbedUrl'])}"></iframe>
        </div>
      </div>
    </section>

    <section class="section section-muted">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Quick Scan Hub</span>
          <h2>Connect in One Scan</h2>
        </div>
        <div class="qr-hub-grid">
          <div class="qr-tile">
            <span class="badge-label badge-brass">Advance</span>
            <h3>Pay via UPI</h3>
            <p class="muted small">{inr(P['standardAdvance'])} std / {inr(P['fullDayAdvance'])} Full Day</p>
            <a class="btn btn-brass btn-sm btn-block" href="payment.html" style="margin-top:auto;">Open Payment Page</a>
          </div>
          <div class="qr-tile">
            <span class="badge-label">Direct Chat</span>
            <h3>WhatsApp</h3>
            <div class="qr-frame"><img src="images/qr_whatsapp.png?v=2" alt="WhatsApp QR for {e(B['whatsappPhone'])}" loading="lazy" /></div>
            <a class="btn btn-wa btn-sm btn-block" href="{e(wa_url())}" target="_blank" rel="noopener noreferrer">{e(B['whatsappPhone'])}</a>
          </div>
          <div class="qr-tile">
            <span class="badge-label">{e(B['rating'])}★ ({e(B['reviewCount'])})</span>
            <h3>Google Reviews</h3>
            <div class="qr-frame"><img src="images/qr_google_reviews.png" alt="Google Reviews QR" loading="lazy" /></div>
            <a class="btn btn-outline btn-sm btn-block" href="{e(B['googleProfileUrl'])}" target="_blank" rel="noopener noreferrer">Open Profile</a>
          </div>
          <div class="qr-tile">
            <span class="badge-label">Fleet &amp; Offers</span>
            <h3>Instagram</h3>
            <div class="qr-frame"><img src="images/qr_instagram.png" alt="Instagram QR for {e(B['instagramHandle'])}" loading="lazy" /></div>
            <a class="btn btn-outline btn-sm btn-block" href="{e(B['instagramUrl'])}" target="_blank" rel="noopener noreferrer">Follow {e(B['instagramHandle'])}</a>
          </div>
        </div>
        <div class="brand-card-frame" style="margin-top:2rem;">
          <img src="images/12_lunora_logo_card.jpg?v=2" alt="Lunora Cab Indore official visiting card" loading="lazy" />
        </div>
      </div>
    </section>"""

    pages = [
        ("index.html", f"{B['fullName']} — Owner-Driven EV, Innova Crysta & Taxi Service", "24x7 owner-driven cab service in Indore (No Driver · Only Owner). MG Windsor EV, Innova Crysta, Ertiga CNG & Swift Dzire.", home_body, ["js/core.js", "js/assistant.js"]),
        ("fare.html", f"Fare Calculator — {B['fullName']}", "Calculate Indore cab fares: Ujjain, Omkareshwar, Full Day 250 km, Hourly 12 km/hr, Outstation per km.", fare_body, ["js/core.js", "js/fare.js", "js/assistant.js"]),
        ("fleet.html", f"Real Fleet & Wedding EV — {B['fullName']}", "Real fleet photos: MG Windsor EV, Toyota Innova Crysta, Ertiga CNG with safety camera, Swift Dzire & Event EVs.", fleet_body, ["js/core.js", "js/assistant.js"]),
        ("packages.html", f"Tour Packages — {B['fullName']}", "Mahakaleshwar Bhasma Aarti, Omkareshwar-Maheshwar Day Trip, 2-Day Spiritual Circuit & Full Day Indore.", packages_body, ["js/core.js", "js/assistant.js"]),
        ("reviews.html", f"Google Reviews ({B['rating']}★ · {B['reviewCount']}) — {B['fullName']}", f"Verified {B['rating']} star Google reviews from {B['reviewCount']} Lunora Cab Indore riders.", reviews_body, ["js/core.js", "js/assistant.js"]),
        ("book.html", f"Book a Cab — {B['fullName']}", f"Submit booking enquiries directly to {B['email']} and WhatsApp {B['whatsappPhone']}.", book_body, ["js/core.js", "js/forms.js", "js/assistant.js"]),
        ("attach-car.html", f"Attach Your Car — {B['fullName']}", "Register your commercial cab privately with owner & car photos.", attach_body, ["js/core.js", "js/forms.js", "js/assistant.js"]),
        ("payment.html", f"Pay Online (UPI QR) — {B['fullName']}", f"Pay booking advance safely via UPI ({B['upiId']}).", pay_body, ["js/core.js", "js/assistant.js"]),
        ("contact.html", f"Contact & Map — {B['fullName']}", f"Scheme No. 136 Vijay Nagar Indore address, Call {B['callPhone']}, WhatsApp {B['whatsappPhone']}, Google Map & QRs.", contact_body, ["js/core.js", "js/assistant.js"]),
    ]
    for fn, title, desc, body, scripts in pages:
        with open(os.path.join(ROOT, fn), "w", encoding="utf-8") as f:
            f.write(render_public_shell(fn, title, desc, body, scripts))
    return [p[0] for p in pages]

def render_admin_shell(active, title, body_html, inline_js):
    tabs = [
        ("admin.html", "Overview"),
        ("admin-bookings.html", "Bookings"),
        ("admin-cars.html", "Attached Cars"),
        ("index.html", "Public Site"),
    ]
    tabs_html = "\n        ".join(
        f'<a href="{h}"{" class=\"active\"" if h == active else ""}>{lbl}</a>' for h, lbl in tabs
    )
    return f"""{render_head(title, "Private owner portal for Lunora Cab Indore", is_admin=True)}
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="admin.html" class="brand-mark">
        <img src="images/brand-emblem.png" alt="Lunora Cab" width="90" height="36" />
        <span class="brand-wording"><strong>OWNER PORTAL</strong><span>Private · Admin Only</span></span>
      </a>
      <nav class="admin-tabs" aria-label="Owner dashboards">
        {tabs_html}
      </nav>
    </div>
  </header>
  <main id="main" class="section">
    <div class="container">
{body_html}
    </div>
  </main>
  <script src="js/admin.js?v={BUILD_VERSION}"></script>
  <script>{inline_js}</script>
</body>
</html>
"""

def build_admin_pages():
    admin_overview = f"""      <div class="section-head">
        <span class="eyebrow">Dashboard 1 of 3 · Private</span>
        <h1>Owner Control Hub</h1>
        <p class="lead">Private operations view. Public visitors can only submit forms and never see saved data or driver photos.</p>
      </div>
      <div id="lockBanner" class="lock-panel"></div>
      <div class="kpi-row">
        <div class="kpi-box"><span>Total Bookings</span><strong id="kpiBookings">—</strong></div>
        <div class="kpi-box"><span>New Bookings</span><strong id="kpiNewBookings">—</strong></div>
        <div class="kpi-box"><span>Attached Cars</span><strong id="kpiCars">—</strong></div>
        <div class="kpi-box"><span>Pending Approvals</span><strong id="kpiPendingCars">—</strong></div>
      </div>
      <div class="dash-tiles">
        <div class="dash-tile"><h3>Customer Bookings</h3><p>View customer enquiries, filter by status, Call/WhatsApp in one tap, and export CSV.</p><a class="btn btn-primary btn-sm" href="admin-bookings.html">Open Bookings</a></div>
        <div class="dash-tile"><h3>Attached Cars &amp; Drivers</h3><p>Review partner vehicles, open private Drive photo links, approve or reject, and export CSV.</p><a class="btn btn-brass btn-sm" href="admin-cars.html">Open Attached Cars</a></div>
        <div class="dash-tile"><h3>Quick Links</h3><p>Open customer forms, partner upload page, Google Profile, or Instagram.</p><div class="row-actions"><a href="book.html">Booking Form</a><a href="attach-car.html">Attach Car</a><a href="{e(B['instagramUrl'])}" target="_blank" rel="noopener noreferrer">{e(B['instagramHandle'])}</a></div></div>
      </div>
      <section class="card card-pad">
        <span class="eyebrow">Active Live Tariff</span>
        <h3 style="margin:0.35rem 0 0.9rem;">Synced From data/site.json</h3>
        {rate_table_html()}
      </section>"""
    admin_overview_js = """
    async function loadOverview() {
      try {
        const [bRes, cRes] = await Promise.all([fetchOwnerRecords("bookings"), fetchOwnerRecords("cars")]);
        if (bRes.ok) {
          document.getElementById("kpiBookings").textContent = bRes.records.length;
          document.getElementById("kpiNewBookings").textContent = bRes.records.filter(r => String(r.status || "New").toLowerCase() === "new").length;
        }
        if (cRes.ok) {
          document.getElementById("kpiCars").textContent = cRes.records.length;
          document.getElementById("kpiPendingCars").textContent = cRes.records.filter(r => String(r.status || "Pending").toLowerCase() === "pending").length;
        }
      } catch (err) {
        const p = document.createElement("p");
        p.className = "form-status status-err";
        p.style.marginTop = "0.75rem";
        p.textContent = "Error: " + err.message;
        document.getElementById("lockBanner").appendChild(p);
      }
    }
    renderLockBanner("lockBanner", loadOverview);
    loadOverview();"""

    admin_bookings = """      <div class="section-head">
        <span class="eyebrow">Dashboard 2 of 3 · Private</span>
        <h1>Customer Bookings</h1>
        <p class="lead">Filter enquiries, update status, contact riders, or export CSV.</p>
      </div>
      <div id="lockBanner" class="lock-panel"></div>
      <div class="toolbar">
        <div class="toolbar-left">
          <input id="searchInput" type="search" placeholder="Search name, phone, route…" />
          <select id="statusFilter">
            <option value="">All Status</option><option value="New">New</option><option value="Confirmed">Confirmed</option><option value="Completed">Completed</option><option value="Cancelled">Cancelled</option>
          </select>
        </div>
        <button type="button" id="exportCsvBtn" class="btn btn-outline btn-sm">Export CSV</button>
      </div>
      <div id="bookingsContainer"><div class="empty-state">Unlock with your private Owner credentials above, or click <strong>Preview Demo Data</strong>.</div></div>"""
    admin_bookings_js = """
    let allBookings = [], isDemo = false;
    function badge(s){const k=String(s||"New").toLowerCase();return k==="confirmed"?"status-confirmed":k==="completed"?"status-completed":k==="cancelled"?"status-cancelled":"status-new";}
    function filt(){const q=document.getElementById("searchInput").value.trim().toLowerCase(),st=document.getElementById("statusFilter").value.toLowerCase();return allBookings.filter(r=>(!st||String(r.status||"New").toLowerCase()===st)&&(!q||[r.name,r.phone,r.pickup,r.drop,r.vehicle,r.notes].join(" ").toLowerCase().includes(q)));}
    function render(){const rows=filt(),w=document.getElementById("bookingsContainer");if(!rows.length){w.innerHTML=`<div class="empty-state">${allBookings.length?"No matching bookings.":"No bookings loaded yet."}</div>`;return;}
      w.innerHTML=`<div class="table-scroll"><table class="rate-sheet"><thead><tr><th>Time</th><th>Customer</th><th>Route &amp; Date</th><th>Vehicle</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map((r,i)=>{const st=r.status||"New";return`<tr><td>${formatDate(r.timestamp)}</td><td><strong>${esc(r.name)}</strong><br/><span class="muted small">${esc(r.phone)}</span></td><td>${esc(r.pickup)} → <strong>${esc(r.drop)}</strong><br/><span class="muted small">${esc(r.travelDateTime||"Flexible")}</span></td><td>${esc(r.vehicle)}<br/><span class="muted small">${esc(r.notes||"—")}</span></td><td><span class="status-pill ${badge(st)}">${esc(st)}</span></td><td><div class="row-actions"><select data-row="${esc(r.rowIndex||"")}" data-idx="${i}">${["New","Confirmed","Completed","Cancelled"].map(o=>`<option value="${o}" ${o===st?"selected":""}>${o}</option>`).join("")}</select><a href="tel:${safeTel(r.phone)}">Call</a><a href="${safeWa(r.phone,`Namaste ${r.name}, regarding your Lunora Cab booking.`)}" target="_blank" rel="noopener noreferrer">WA</a></div></td></tr>`;}).join("")}</tbody></table></div>`;
      w.querySelectorAll("select").forEach(sel=>sel.addEventListener("change",async()=>{const ri=Number(sel.dataset.row),item=rows[Number(sel.dataset.idx)];try{if(!isDemo&&ri>=2)await updateOwnerStatus("bookings",ri,sel.value);item.status=sel.value;render();}catch(e){alert("Update failed: "+e.message);}}));}
    async function load(){try{const res=await fetchOwnerRecords("bookings");if(res.unconfigured)return;allBookings=res.records;isDemo=res.demo;render();}catch(e){document.getElementById("bookingsContainer").innerHTML=`<div class="empty-state">${esc(e.message)}</div>`;}}
    document.getElementById("searchInput").addEventListener("input",render);document.getElementById("statusFilter").addEventListener("change",render);
    document.getElementById("exportCsvBtn").addEventListener("click",()=>{const rows=filt();if(!rows.length)return alert("Nothing to export.");exportCsv("lunora-bookings.csv",["Timestamp","Name","Phone","Pickup","Drop","Vehicle","Travel DateTime","Notes","Status"],rows.map(r=>[r.timestamp,r.name,r.phone,r.pickup,r.drop,r.vehicle,r.travelDateTime,r.notes,r.status]));});
    renderLockBanner("lockBanner",load);load();"""

    admin_cars = """      <div class="section-head">
        <span class="eyebrow">Dashboard 3 of 3 · Private</span>
        <h1>Attached Cars &amp; Drivers</h1>
        <p class="lead">Manage partner registrations and review private owner &amp; car photos.</p>
      </div>
      <div id="lockBanner" class="lock-panel"></div>
      <div class="toolbar">
        <div class="toolbar-left">
          <input id="searchInput" type="search" placeholder="Search owner, phone, MP09…" />
          <select id="statusFilter"><option value="">All Status</option><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option></select>
        </div>
        <button type="button" id="exportCsvBtn" class="btn btn-outline btn-sm">Export CSV</button>
      </div>
      <div id="carsContainer"><div class="empty-state">Unlock with your private Owner credentials above, or click <strong>Preview Demo Data</strong>.</div></div>"""
    admin_cars_js = """
    let allCars=[],isDemo=false;
    function badge(s){const k=String(s||"Pending").toLowerCase();return k==="approved"?"status-approved":k==="rejected"?"status-rejected":"status-pending";}
    function filt(){const q=document.getElementById("searchInput").value.trim().toLowerCase(),st=document.getElementById("statusFilter").value.toLowerCase();return allCars.filter(r=>(!st||String(r.status||"Pending").toLowerCase()===st)&&(!q||[r.name,r.phone,r.model,r.carNumber,r.fuel,r.city,r.notes].join(" ").toLowerCase().includes(q)));}
    function ph(u,l){if(!u)return"";return isDemo&&u.startsWith("images/")?`<img src="${esc(u)}" alt="${esc(l)}"/>`:`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open ${esc(l)}</a>`;}
    function render(){const rows=filt(),w=document.getElementById("carsContainer");if(!rows.length){w.innerHTML=`<div class="empty-state">${allCars.length?"No matching cars.":"No attached cars loaded yet."}</div>`;return;}
      w.innerHTML=`<div class="cars-admin-grid">${rows.map((r,i)=>{const st=r.status||"Pending";return`<article class="partner-card"><div class="partner-head"><div><h3>${esc(r.model)} · ${esc(r.carNumber)}</h3><span class="muted small">${esc(r.name)} · ${esc(r.phone)}</span></div><span class="status-pill ${badge(st)}">${esc(st)}</span></div><div class="partner-meta"><div>Fuel: <strong>${esc(r.fuel)}</strong></div><div>City: <strong>${esc(r.city||"Indore")}</strong></div><div>Availability: <strong>${esc(r.availability)}</strong></div><div>Added: <strong>${formatDate(r.timestamp)}</strong></div></div><p class="muted small">${esc(r.notes||"No notes.")}</p><div class="partner-photos">${ph(r.ownerPhotoUrl,"Owner Photo")}${ph(r.carPhotoUrl,"Car Photo")}</div><div class="row-actions"><select data-row="${esc(r.rowIndex||"")}" data-idx="${i}">${["Pending","Approved","Rejected"].map(o=>`<option value="${o}" ${o===st?"selected":""}>${o}</option>`).join("")}</select><a href="tel:${safeTel(r.phone)}">Call</a><a href="${safeWa(r.phone,`Namaste ${r.name}, regarding your Lunora Cab partner registration (${r.carNumber}).`)}" target="_blank" rel="noopener noreferrer">WA</a></div></article>`;}).join("")}</div>`;
      w.querySelectorAll("select").forEach(sel=>sel.addEventListener("change",async()=>{const ri=Number(sel.dataset.row),item=rows[Number(sel.dataset.idx)];try{if(!isDemo&&ri>=2)await updateOwnerStatus("cars",ri,sel.value);item.status=sel.value;render();}catch(e){alert("Update failed: "+e.message);}}));}
    async function load(){try{const res=await fetchOwnerRecords("cars");if(res.unconfigured)return;allCars=res.records;isDemo=res.demo;render();}catch(e){document.getElementById("carsContainer").innerHTML=`<div class="empty-state">${esc(e.message)}</div>`;}}
    document.getElementById("searchInput").addEventListener("input",render);document.getElementById("statusFilter").addEventListener("change",render);
    document.getElementById("exportCsvBtn").addEventListener("click",()=>{const rows=filt();if(!rows.length)return alert("Nothing to export.");exportCsv("lunora-attached-cars.csv",["Timestamp","Name","Phone","Car Model","Vehicle No","Fuel","Availability","City","Notes","Owner Photo URL","Car Photo URL","Status"],rows.map(r=>[r.timestamp,r.name,r.phone,r.model,r.carNumber,r.fuel,r.availability,r.city,r.notes,r.ownerPhotoUrl,r.carPhotoUrl,r.status]));});
    renderLockBanner("lockBanner",load);load();"""

    for fn, title, body, js in [
        ("admin.html", "Owner Overview — Lunora Cab", admin_overview, admin_overview_js),
        ("admin-bookings.html", "Bookings — Lunora Cab Owner Portal", admin_bookings, admin_bookings_js),
        ("admin-cars.html", "Attached Cars — Lunora Cab Owner Portal", admin_cars, admin_cars_js),
    ]:
        with open(os.path.join(ROOT, fn), "w", encoding="utf-8") as f:
            f.write(render_admin_shell(fn, title, body, js))

def build_meta_files(public_pages):
    today = date.today().isoformat()
    pri = {"index.html": "1.0", "fare.html": "0.9", "fleet.html": "0.9", "packages.html": "0.85", "book.html": "0.85", "payment.html": "0.8", "reviews.html": "0.8", "contact.html": "0.8", "attach-car.html": "0.7"}
    urls = "\n".join(
        f"  <url>\n    <loc>{B['siteUrl']}/{' ' if fn == 'index.html' else fn}</loc>\n    <lastmod>{today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>{pri.get(fn, '0.7')}</priority>\n  </url>".replace("/ ", "/")
        for fn in public_pages
    )
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n')
    with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /admin-bookings.html\nDisallow: /admin-cars.html\n\nSitemap: {B['siteUrl']}/sitemap.xml\n")

    manifest = {
        "name": f"{B['fullName']} — Owner-Driven Cab",
        "short_name": B["name"],
        "description": f"24x7 owner-driven cab service in Indore ({B['tagline']}). Call {B['callPhone']} / WhatsApp {B['whatsappPhone']}.",
        "start_url": "/?source=pwa",
        "scope": "/",
        "display": "standalone",
        "orientation": "portrait",
        "background_color": "#faf8f3",
        "theme_color": "#143a28",
        "lang": "en-IN",
        "icons": [
            {"src": "images/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
            {"src": "images/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
        ],
        "shortcuts": [
            {"name": "Fare Calculator", "short_name": "Fare", "url": "/fare.html", "icons": [{"src": "images/icon-192.png", "sizes": "192x192"}]},
            {"name": "Book Cab", "short_name": "Book", "url": "/book.html", "icons": [{"src": "images/icon-192.png", "sizes": "192x192"}]},
            {"name": "Pay Advance", "short_name": "Pay", "url": "/payment.html", "icons": [{"src": "images/icon-192.png", "sizes": "192x192"}]},
        ],
    }
    with open(os.path.join(ROOT, "manifest.webmanifest"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    precache = [
        "/",
        *[f"/{fn}" for fn in public_pages],
        f"/css/bundle.min.css?v={BUILD_VERSION}",
        f"/js/core.js?v={BUILD_VERSION}",
        f"/js/fare.js?v={BUILD_VERSION}",
        f"/js/forms.js?v={BUILD_VERSION}",
        f"/js/assistant.js?v={BUILD_VERSION}",
        "/manifest.webmanifest",
        "/images/brand-emblem.png",
        "/images/icon-192.png",
        "/images/icon-512.png",
        "/images/qr_upi.png?v=2",
        "/images/qr_whatsapp.png?v=2",
        "/images/qr_google_reviews.png",
        "/images/qr_instagram.png",
    ]
    sw = f"""const CACHE_NAME = "lunora-cab-{BUILD_VERSION}";
const PRECACHE_URLS = {json.dumps(precache, indent=2)};
self.addEventListener("install", e => {{ e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener("fetch", e => {{
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (r.mode === "navigate" || (r.headers.get("accept") || "").includes("text/html")) {{
    e.respondWith(fetch(r).then(res => {{ caches.open(CACHE_NAME).then(c => c.put(r, res.clone())); return res; }}).catch(() => caches.match(r).then(h => h || caches.match("/index.html"))));
    return;
  }}
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {{ if (res && res.status === 200) caches.open(CACHE_NAME).then(c => c.put(r, res.clone())); return res; }})));
}});
"""
    with open(os.path.join(ROOT, "sw.js"), "w", encoding="utf-8") as f:
        f.write(sw)

def main():
    css_size = build_css_bundle()
    public_pages = build_public_pages()
    build_admin_pages()
    build_meta_files(public_pages)
    print(f"BUILT {len(public_pages)} public pages + 3 admin dashboards | bundle.min.css = {css_size}B | version = {BUILD_VERSION}")

if __name__ == "__main__":
    main()
