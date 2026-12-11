import { mkdirSync, writeFileSync, copyFileSync, cpSync, rmSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { site, pillars, services, cases as allCases, steps, clients, reels, social } from "./src/data.mjs";
import { createHash } from "node:crypto";
import { readFileSync as _rf } from "node:fs";
const _h = (f) => createHash("md5").update(_rf(new URL(f, import.meta.url))).digest("hex").slice(0, 8);
const ASSET_V = { css: _h("./assets/css/site.css"), js: _h("./assets/js/site.js") };
// Only real cases go live; example cases stay in data.mjs (real: false) until replaced.
const cases = allCases.filter((c) => c.real);

const ROOT = dirname(fileURLToPath(import.meta.url));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (s) => s.replace(/\*/g, "").replace(/\|/g, " ");
const pillarOf = (key) => pillars.find((p) => p.key === key);
const serviceBy = (slug) => services.find((s) => s.slug === slug);

function rich(text) {
  return esc(text)
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\|/g, "<br>");
}

function split(text) {
  let italic = false;
  return text
    .split("|")
    .map((line) =>
      line
        .split(" ")
        .filter(Boolean)
        .map((word) => {
          let out = "";
          for (const part of word.split(/(\*)/)) {
            if (part === "*") italic = !italic;
            else if (part) out += italic ? `<em>${esc(part)}</em>` : esc(part);
          }
          return `<span class="w"><span class="wi">${out}</span></span>`;
        })
        .join(" ")
    )
    .join("<br>");
}

// Local media (own photos/stills) live in /assets/media; anything else is an Unsplash photo id.
const isLocal = (id) => typeof id === "string" && id.startsWith("/");
function src(id, w, h) {
  if (isLocal(id)) return id;
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ""}&q=75`;
}

function img(id, alt, { w = 1600, ratio, sizes = "100vw", eager = false, cls = "" } = {}) {
  const h = ratio ? Math.round(w / ratio) : undefined;
  if (isLocal(id)) {
    const style = ratio ? ` style="aspect-ratio:${ratio};object-fit:cover"` : "";
    return `<img class="${cls}" src="${id}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${h ? ` width="${w}" height="${h}"` : ""}${style}>`;
  }
  const widths = [480, 800, 1200, 1600, 2200].filter((x) => x <= w * 1.4);
  const set = widths.map((x) => `${src(id, x, ratio ? Math.round(x / ratio) : undefined)} ${x}w`).join(", ");
  return `<img class="${cls}" src="${src(id, w, h)}" srcset="${set}" sizes="${sizes}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${h ? ` width="${w}" height="${h}"` : ""}>`;
}

const arrow = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const arrowRight = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const chevron = `<svg class="ico chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const play = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>`;
const waIcon = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z"/></svg>`;

function header(r, current) {
  const nav = (href, label, key) => `<a class="nav-link${current === key ? " is-active" : ""}" href="${r}${href}"${current === key ? ' aria-current="page"' : ""}>${label}</a>`;
  return `
  <a class="skip" href="#main">Naar de inhoud</a>
  <header class="site-header" data-header>
    <div class="header-inner">
      <a class="logo" href="${r}index.html" aria-label="Captain Media, naar de homepage">
        <img src="${r}assets/img/captain-media-logo.png" alt="Captain Media" width="623" height="168">
      </a>
      <nav class="main-nav" aria-label="Hoofdmenu">
        ${nav("cases.html", "Cases", "cases")}
        <div class="has-mega" data-mega>
          <button class="nav-link${current === "diensten" ? " is-active" : ""}" type="button" aria-expanded="false" aria-controls="mega" data-mega-toggle>Diensten ${chevron}</button>
          <div class="mega" id="mega" data-mega-panel>
            <div class="mega2">
              <div class="mega2-cards">
                ${["short-form-content", "aftermovies", "website-laten-maken", "webshop-laten-maken"].map(serviceBy).map((s) => `<a class="mega2-card mega-col" href="${r}diensten/${s.slug}.html"><span class="mega2-img">${img(s.img, "", { w: 600, ratio: 1, sizes: "240px" })}</span><span class="mega2-txt"><strong>${esc(s.title)}</strong><small>${esc(s.menu)}</small></span></a>`).join("")}
              </div>
              <div class="mega2-more">
                ${pillars.map((p) => {
                  const rest = services.filter((s) => s.pillar === p.key && !["short-form-content", "aftermovies", "website-laten-maken", "webshop-laten-maken"].includes(s.slug));
                  return rest.length ? `<div class="mega-col"><span class="mega2-label mono">${p.title}</span><ul>${rest.map((s) => `<li><a href="${r}diensten/${s.slug}.html">${esc(s.title)}</a></li>`).join("")}</ul></div>` : "";
                }).join("")}
              </div>
            </div>
            <div class="mega-foot">
              <span><span class="rec-dot"></span> Video, websites en design onder één dak</span>
              <a href="${r}diensten.html">Alle diensten ${arrowRight}</a>
            </div>
          </div>
        </div>
        ${nav("over-ons.html", "Over ons", "over")}
        ${nav("contact.html", "Contact", "contact")}
      </nav>
      <a class="btn btn-sm btn-light header-cta" href="${r}contact.html">Plan een gesprek ${arrow}</a>
      <button class="burger" type="button" aria-label="Menu openen" aria-expanded="false" aria-controls="mobile-menu" data-burger><span></span><span></span></button>
    </div>
  </header>
  <div class="mobile-menu" id="mobile-menu" data-mobile-menu hidden>
    <nav aria-label="Mobiel menu">
      <a class="m-link" href="${r}cases.html">Cases</a>
      <details class="m-group">
        <summary class="m-link">Diensten ${chevron}</summary>
        ${pillars
          .map(
            (p) => `<div class="m-pillar"><span class="mono">${p.no} ${p.title}</span>${services
              .filter((s) => s.pillar === p.key)
              .map((s) => `<a href="${r}diensten/${s.slug}.html">${esc(s.title)}</a>`)
              .join("")}</div>`
          )
          .join("")}
      </details>
      <a class="m-link" href="${r}over-ons.html">Over ons</a>
      <a class="m-link" href="${r}contact.html">Contact</a>
    </nav>
    <div class="m-foot">
      <a class="btn btn-accent" href="${site.whatsapp}" target="_blank" rel="noopener">${waIcon} Stuur een WhatsApp</a>
      <a href="mailto:${site.email}">${site.email}</a>
    </div>
  </div>`;
}

function callsheet(r) {
  return `
      <div class="callsheet" data-reveal>
        <div class="cs-top"><span class="mono">Callsheet</span><span class="mono"><span class="rec-dot"></span> Nu beschikbaar</span></div>
        <dl>
          <div><dt>Productie</dt><dd>Jouw volgende project</dd></div>
          <div><dt>Disciplines</dt><dd>Video · Fotografie · Design · AI</dd></div>
          <div><dt>Locatie</dt><dd>Op locatie, door heel Nederland</dd></div>
          <div><dt>Bellen</dt><dd><a href="tel:${site.phoneHref}">${site.phone}</a></dd></div>
          <div><dt>Mail</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div>
        </dl>
        <div class="cs-actions">
          <a class="btn btn-accent" href="${site.whatsapp}" target="_blank" rel="noopener">${waIcon} WhatsApp</a>
          <a class="btn btn-ghost" href="${r}contact.html">Plan een gesprek ${arrow}</a>
        </div>
      </div>`;
}

function ctaBlock(r, title = "Klaar voor de *opname?*") {
  return `
  <section class="cta">
    <div class="wrap cta-grid">
      <div>
        <p class="eyebrow" data-reveal>Laten we iets moois maken</p>
        <h2 class="display-l cta-title" data-split>${split(title)}</h2>
        <p class="lead" data-reveal>Vertel ons wat je wilt maken. Binnen één werkdag hoor je van ons, met een eerlijk advies en een heldere planning.</p>
      </div>
      ${callsheet(r)}
    </div>
  </section>`;
}

function ctaFounder(r, title = "Klaar om je verhaal *in beeld* te zetten?", dienst = "") {
  return `
  <section class="section cta-founder">
    <div class="wrap cta-founder-grid">
      <div>
        <p class="eyebrow" data-reveal>Plan een kennismaking</p>
        <h2 class="display-l" data-split>${split(title)}</h2>
        <p class="lead" data-reveal>Vertel wat je wilt maken. Binnen één werkdag hoor je van ons, met een eerlijk advies en een heldere planning.</p>
        <div class="hero-actions" data-reveal>
          <a class="btn btn-accent" href="${r}contact.html${dienst ? `?dienst=${dienst}` : ""}">Plan een kennismaking ${arrow}</a>
          <a class="btn btn-ghost" href="${site.whatsapp}" target="_blank" rel="noopener">${waIcon} WhatsApp</a>
        </div>
        <p class="cta-phone mono" data-reveal>Of bel direct: <a href="tel:${site.phoneHref}">${site.phone}</a></p>
      </div>
      <figure class="cta-founder-photo" data-reveal>
        ${img("/assets/img/jacob-filmt.webp", `${site.owner} aan het filmen`, { w: 900, ratio: 4 / 5, sizes: "(min-width: 900px) 34vw, 90vw" })}
        <figcaption><strong>${esc(site.owner)}</strong><span>Oprichter Captain Media</span></figcaption>
      </figure>
    </div>
  </section>`;
}

function footer(r) {
  const ico = {
    pin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
    phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3 7 9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
    ig: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>`,
    fb: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.6A22 22 0 0 0 14.6 2.5c-2.4 0-4 1.5-4 4.2v1.8H8v3.2h2.6V21H14v-9.3h2.6l.4-3.2Z"/></svg>`,
    yt: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.3.4-2.5.4-3.8s-.1-2.5-.4-3.8ZM10 15.2V8.8l5.2 3.2Z"/></svg>`,
  };
  return `
  <footer class="site-footer footer-v3">
    <div class="wrap">
      <div class="footer-grid">
        <div class="footer-brand">
          <img class="footer-logo" src="${r}assets/img/captain-media-logo.png" alt="Captain Media" width="623" height="168" loading="lazy">
          <p><strong>Short form content, aftermovies en websites.</strong> <span class="muted">Voor bedrijven in Urk, Emmeloord en omgeving, en op locatie door heel Nederland.</span></p>
        </div>
        <div>
          <p class="mono">Diensten</p>
          <ul>
            <li><a href="${r}diensten/short-form-content.html">Short form content</a></li>
            <li><a href="${r}diensten/aftermovies.html">Aftermovies</a></li>
            <li><a href="${r}diensten/website-laten-maken.html">Websites</a></li>
            <li><a href="${r}diensten/webshop-laten-maken.html">Webshops</a></li>
            <li><a href="${r}diensten.html">Alle diensten</a></li>
          </ul>
        </div>
        <div>
          <p class="mono">Captain Media</p>
          <ul>
            <li><a href="${r}cases.html">Cases</a></li>
            <li><a href="${r}over-ons.html">Over ons</a></li>
            <li><a href="${r}contact.html">Contact</a></li>
          </ul>
        </div>
        <div>
          <p class="mono">Contact</p>
          <ul class="footer-contact">
            <li><span class="fc-ico">${ico.pin}</span><span>Tollebeek<br><span class="muted">Actief in Urk, Emmeloord en omgeving</span></span></li>
            <li><span class="fc-ico">${ico.phone}</span><a href="tel:${site.phoneHref}">${site.phone}</a></li>
            <li><span class="fc-ico">${ico.mail}</span><a href="mailto:${site.email}">${site.email}</a></li>
          </ul>
        </div>
      </div>
      <div class="trustbar">
        <div><strong>Sinds 2016</strong><span>Vanuit Tollebeek, actief in de regio</span></div>
        <div class="trust-logos"><img src="${r}assets/img/logos/gemeente-urk.webp" alt="Gemeente Urk" loading="lazy"><img src="${r}assets/img/logos/linda-foundation.webp" alt="LINDA.foundation" loading="lazy"><span>Vertrouwd door ${clients.length} merken</span></div>
        <div><strong>Alles onder één dak</strong><span>Video, websites en design</span></div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} Captain Media</span>
        <a href="${r}privacybeleid.html">Privacybeleid</a>
        <a href="${r}algemene-voorwaarden.html">Algemene voorwaarden</a>
        <span class="footer-social">
          <a href="${social.instagram}" target="_blank" rel="noopener" aria-label="Captain Media op Instagram">${ico.ig}</a>
          <a href="${social.facebook}" target="_blank" rel="noopener" aria-label="Captain Media op Facebook">${ico.fb}</a>
          <a href="${social.youtube}" target="_blank" rel="noopener" aria-label="Captain Media op YouTube">${ico.yt}</a>
        </span>
      </div>
    </div>
  </footer>
  <a class="wa-float" href="${site.whatsapp}" target="_blank" rel="noopener" aria-label="Stuur Captain Media een WhatsApp">${waIcon}</a>
  <div class="cursor" data-cursor aria-hidden="true"><span>Bekijk</span></div>
  <div class="curtain" data-curtain aria-hidden="true"></div>`;
}

function legalPage({ slug, title, eyebrow, intro, sections, draft = false }) {
  const r = "";
  const body = `
  <section class="page-hero legal-hero">
    <div class="wrap">
      <p class="eyebrow" data-reveal>${eyebrow}</p>
      <h1 class="display-l" data-split>${split(title)}</h1>
      <p class="lead" data-reveal>${intro}</p>
      ${draft ? `<p class="legal-draft" data-reveal>Concept: deze voorwaarden worden nog gecontroleerd en zijn nog niet definitief.</p>` : ""}
    </div>
  </section>
  <section class="section legal">
    <div class="wrap legal-body">
      ${sections.map(([h, html]) => `<h2>${h}</h2>${html}`).join("\n      ")}
      <p class="muted legal-date">Laatst bijgewerkt: december 2026</p>
    </div>
  </section>`;
  return layout({ title: `${plain(title)} | Captain Media`, desc: intro.replace(/<[^>]+>/g, ""), body, bodyClass: "page-legal" });
}

const company = `<p>Captain Media<br>Tollebeek<br>KvK 71521224 · btw NL002417407B25<br><a href="mailto:info@captain-media.nl">info@captain-media.nl</a> · <a href="tel:+31634018819">+31 6 34 01 88 19</a></p>`;

function privacyPage() {
  return legalPage({
    slug: "privacybeleid",
    title: "Privacy*beleid*",
    eyebrow: "Privacy",
    intro: "Hoe Captain Media omgaat met de gegevens die je met ons deelt via deze website.",
    sections: [
      ["Wie wij zijn", company],
      ["Welke gegevens we verwerken", `<ul>
        <li><strong>Contactformulier:</strong> je naam, e-mailadres, telefoonnummer (als je dat invult) en je bericht. We gebruiken dit alleen om je vraag te beantwoorden en een eventuele offerte te maken.</li>
        <li><strong>WhatsApp, e-mail en telefoon:</strong> als je ons zo benadert, verwerken we je nummer of e-mailadres en wat je ons stuurt, om je te helpen.</li>
        <li><strong>Chatassistent:</strong> als je de chat op de website gebruikt, worden je berichten verwerkt om je vraag te beantwoorden. Deel in de chat geen gevoelige gegevens.</li>
        <li><strong>Technische gegevens:</strong> onze hostingprovider registreert standaard gegevens zoals je IP-adres in serverlogboeken, voor de veiligheid en werking van de website.</li>
      </ul>`],
      ["Video's en externe diensten", `<p>Sommige video's worden afgespeeld via YouTube, in de privacyvriendelijke modus (youtube-nocookie.com). YouTube laadt pas als je zelf op afspelen klikt. Lettertypes worden geladen via Google Fonts, waarbij je IP-adres naar Google wordt gestuurd.</p>`],
      ["Hoe lang we gegevens bewaren", `<p>Berichten en aanvragen bewaren we zolang dat nodig is om je te helpen, en daarna niet langer dan twee jaar. Gegevens die we wettelijk moeten bewaren, zoals facturen, bewaren we zeven jaar.</p>`],
      ["Delen met anderen", `<p>We verkopen je gegevens nooit. We delen ze alleen met partijen die ons helpen de website en onze dienstverlening te laten werken (zoals hosting en e-mail), en alleen als dat nodig is.</p>`],
      ["Je rechten", `<p>Je mag altijd vragen welke gegevens we van je hebben, en vragen om ze aan te passen of te verwijderen. Stuur daarvoor een e-mail naar <a href="mailto:info@captain-media.nl">info@captain-media.nl</a>. Ben je het niet eens met hoe we met je gegevens omgaan, dan kun je een klacht indienen bij de Autoriteit Persoonsgegevens.</p>`],
    ],
  });
}

function voorwaardenPage() {
  return legalPage({
    slug: "algemene-voorwaarden",
    title: "Algemene *voorwaarden*",
    eyebrow: "Voorwaarden",
    intro: "De afspraken die gelden voor alle offertes en opdrachten van Captain Media.",
    draft: true,
    sections: [
      ["1. Wie wij zijn", company],
      ["2. Offertes", `<p>Een offerte is 30 dagen geldig, tenzij anders vermeld. Prijzen zijn exclusief btw, tenzij anders vermeld. Een opdracht komt tot stand zodra je de offerte schriftelijk of per e-mail accepteert.</p>`],
      ["3. Uitvoering", `<p>We voeren de opdracht zo goed mogelijk uit, volgens de afspraken in de offerte. Planning en draaidagen spreken we samen af. Als we voor de opdracht informatie, materiaal of toegang van je nodig hebben, zorg je dat we die op tijd krijgen.</p>`],
      ["4. Correctierondes en meerwerk", `<p>Bij video en ontwerp is in de prijs een correctieronde inbegrepen, tenzij in de offerte anders staat. Extra correctierondes of wijzigingen buiten de afgesproken opdracht rekenen we als meerwerk, na overleg vooraf.</p>`],
      ["5. Betaling", `<p>Facturen betaal je binnen 14 dagen na de factuurdatum. Bij grotere opdrachten kunnen we vooraf een deel van het bedrag factureren.</p>`],
      ["6. Annuleren of verplaatsen", `<p>Wil je een draaidag verplaatsen of een opdracht annuleren, laat het dan zo snel mogelijk weten. Kosten die we al hebben gemaakt, en werk dat al is uitgevoerd, kunnen we in rekening brengen.</p>`],
      ["7. Gebruiksrecht en auteursrecht", `<p>Na betaling mag je de opgeleverde video's, foto's en ontwerpen gebruiken voor het doel dat in de offerte staat. Het auteursrecht blijft bij Captain Media, tenzij we schriftelijk iets anders afspreken. We mogen het werk laten zien in ons portfolio en op social media, tenzij je aangeeft dat je dat niet wilt.</p>`],
      ["8. Aansprakelijkheid", `<p>Onze aansprakelijkheid is beperkt tot het bedrag dat je voor de betreffende opdracht hebt betaald. We zijn niet aansprakelijk voor indirecte schade, zoals gemiste omzet.</p>`],
      ["9. Toepasselijk recht", `<p>Op alle afspraken met Captain Media is Nederlands recht van toepassing.</p>`],
    ],
  });
}

const SITE_URL = "https://captain-media.nl";
const BUSINESS = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE_URL}/#business`,
  name: "Captain Media",
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/assets/img/captain-media-logo.png`,
  image: `${SITE_URL}/assets/media/home/poster.jpg`,
  description: "Captain Media maakt short form content (reels), aftermovies en websites voor bedrijven in Urk, Emmeloord en omgeving. Video, fotografie, design en websites onder één dak.",
  slogan: "Sterk in beeld. Scherp in ontwerp.",
  telephone: "+31634018819",
  email: "info@captain-media.nl",
  foundingDate: "2016",
  address: { "@type": "PostalAddress", addressLocality: "Tollebeek", addressRegion: "Flevoland", addressCountry: "NL" },
  areaServed: ["Urk", "Emmeloord", "Tollebeek", "Noordoostpolder", "Dronten", "Kampen", "Flevoland", "Nederland"].map((n) => ({ "@type": "Place", name: n })),
  founder: { "@type": "Person", name: "Jacob-Wouter Kaptijn" },
  knowsAbout: ["Short form content", "Reels laten maken", "Aftermovie", "Bedrijfsfilm", "Dronebeelden", "Website laten maken", "Webshop laten maken", "Grafisch ontwerp", "Bedrijfsfotografie"],
  sameAs: [social.instagram, social.facebook, social.youtube],
};
const ldjson = (items) => items.map((x) => `  <script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n");

function layout({ title, desc, r = "", current = "", body, bodyClass = "", schema = [] }) {
  return `<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta name="theme-color" content="#0b0b0b">
  <meta name="google-site-verification" content="tN8yqPNnenbOsUv5k-Riav-dw4cax0uhnYNWKEdGEqs">
  <link rel="icon" type="image/png" href="${r}assets/img/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://images.unsplash.com">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@1,500;1,600&family=JetBrains+Mono:wght@400;500&display=swap">
  <link rel="stylesheet" href="${r}assets/css/site.css?v=${ASSET_V.css}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Captain Media">
  <meta property="og:locale" content="nl_NL">
  <meta property="og:image" content="${SITE_URL}/assets/media/home/poster.jpg">
  <script>document.documentElement.classList.add("js")</script>
${ldjson([BUSINESS, ...schema])}
</head>
<body class="${bodyClass}">
${header(r, current)}
  <main id="main">
${body}
  </main>
${footer(r)}
  <div class="modal" data-modal hidden>
    <button class="modal-close" type="button" data-modal-close aria-label="Video sluiten">✕</button>
    <video data-modal-video controls playsinline preload="none"></video>
    <iframe data-modal-embed title="Video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen hidden></iframe>
  </div>
  <script src="${r}assets/vendor/motion.js"></script>
  <script src="${r}assets/js/site.js?v=${ASSET_V.js}"></script>
  <script>window.CM_CHAT = { webhookUrl: ${JSON.stringify(site.chatWebhook || "")}, whatsapp: ${JSON.stringify(site.whatsapp)} };</script>
  <script src="${r}assets/js/chat.js" defer></script>
</body>
</html>
`;
}

const CASE_FILTERS = [
  ["short-form-content", "Short form content"],
  ["aftermovies", "Aftermovies"],
  ["website-laten-maken", "Websites"],
  ["webshop-laten-maken", "Webshops"],
  ["seo", "SEO"],
  ["grafisch-ontwerp", "Grafisch ontwerp"],
];
const filterKeys = (c) => [...c.services, ...((c.tags || []).includes("SEO") ? ["seo"] : [])];

function caseTile(c, r) {
  const tags = c.tags || c.services.map((x) => serviceBy(x).title);
  return `
        <article class="case-card case-tile" data-category="${c.category}" data-filters="${filterKeys(c).join(" ")}" data-reveal>
          <a href="${r}cases/${c.slug}.html" data-cursor-label="Bekijk">
            <div class="tile-media">
              ${img(c.thumb || c.img, `${c.client}: ${plain(c.title)}`, { w: 1400, ratio: 3 / 2, sizes: "(min-width: 900px) 46vw, 94vw" })}
              <ul class="tile-tags">${tags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
            </div>
            <h3 class="tile-title">${rich(c.title)}</h3>
            <span class="tile-client">${esc(c.client)} · ${c.year}</span>
          </a>
        </article>`;
}

function caseCard(c, r, { cls = "", sizes = "(min-width: 900px) 33vw, 90vw" } = {}) {
  const p = pillarOf(c.category);
  return `
        <article class="case-card ${cls}" data-category="${c.category}" data-tilt>
          <a href="${r}cases/${c.slug}.html" data-cursor-label="Bekijk">
            <div class="case-media${!c.thumb && c.cardImg ? " is-shot" : ""}">${img(c.thumb || c.cardImg || c.img, `${c.client}: ${plain(c.title)}`, { w: 1200, ratio: 4 / 5, sizes })}</div>
            <div class="case-meta">
              <span class="mono">${p.title} · ${c.year}</span>
              <h3>${rich(c.title)}</h3>
              <span class="case-client">${esc(c.client)}</span>
            </div>
          </a>
        </article>`;
}

function pageHero({ eyebrow, title, text, image, r }) {
  return `
  <section class="page-hero${image ? " has-image" : ""}">
    ${image ? `<div class="page-hero-media" data-parallax>${img(image, "", { w: 2200, eager: true })}</div>` : ""}
    <div class="wrap">
      <p class="eyebrow" data-reveal>${eyebrow}</p>
      <h1 class="display-xl" data-split>${split(title)}</h1>
      ${text ? `<p class="lead" data-reveal>${text}</p>` : ""}
    </div>
  </section>`;
}

function stepsBlock() {
  return `
  <section class="section steps">
    <div class="wrap">
      <div class="section-head">
        <p class="eyebrow" data-reveal>Werkwijze</p>
        <h2 class="display-l" data-split>${split("Van eerste idee|tot *laatste frame*")}</h2>
      </div>
      <ol class="steps-grid">
        ${steps
          .map(
            ([t, d], i) => `
        <li class="step" data-reveal>
          <span class="mono step-no">Scène 0${i + 1}</span>
          <h3>${t}</h3>
          <p>${d}</p>
        </li>`
          )
          .join("")}
      </ol>
    </div>
  </section>`;
}

function logoRow(r, { cls = "" } = {}) {
  const items = clients
    .map(([slug, name]) => `<li><img src="${r}assets/img/logos/${slug}.webp" alt="${esc(name)}" loading="lazy" decoding="async"></li>`)
    .join("");
  return `
  <section class="logos ${cls}" aria-label="Klanten van Captain Media">
    <div class="wrap logos-head">
      <p class="mono">Vertrouwd door bedrijven en organisaties in Urk en daarbuiten</p>
    </div>
    <div class="logos-track"><ul>${items}</ul><ul aria-hidden="true">${items}</ul></div>
  </section>`;
}

function reelsWall(r, { list = reels, eyebrow = "Short form content", title = "Reels die je laten|*stoppen met scrollen*", text = "Een vaste reeks korte video's voor Hartman Seatrade: van de bemanning aan boord tot het moment dat het schip weer te water gaat. Klik op een reel om hem met geluid te bekijken.", cls = "", id = "werk" } = {}) {
  return `
  <section class="section reels ${cls}" id="${id}">
    <div class="wrap reels-head">
      <div>
        <p class="eyebrow" data-reveal>${eyebrow}</p>
        <h2 class="display-l" data-split>${split(title)}</h2>
      </div>
      <p class="lead" data-reveal>${text}</p>
    </div>
    <div class="reels-track" data-reels>
      ${list
        .map(
          ([slug, client, title]) => `
      <button class="reel" type="button" data-play="${r}assets/media/reels/${slug}.mp4" aria-label="Bekijk de reel ${esc(title)} voor ${esc(client)}">
        <video muted loop playsinline preload="none" poster="${r}assets/media/reels/${slug}.jpg" data-reel-video>
          <source data-src="${r}assets/media/reels/${slug}-preview.mp4" type="video/mp4">
        </video>
        <span class="reel-play">${play}</span>
        <span class="reel-meta"><span class="mono">${esc(client)}</span><strong>${esc(title)}</strong></span>
      </button>`
        )
        .join("")}
    </div>
  </section>`;
}

function homePage() {
  const r = "";
  const fpr = cases.find((c) => c.slug === "fish-potato-run-2026");
  const dv = cases.find((c) => c.slug === "hartman-seatrade-deo-volente");
  const quote =
    "Je spreekt rechtstreeks met mij, van het eerste idee tot de oplevering. Korte lijnen, eerlijk advies en werk dat bij jouw bedrijf past.";
  const services3 = [
    {
      title: "Short form content",
      text: "Reels, TikToks en Shorts met een sterke hook, ondertiteling en een ritme dat werkt op mobiel. Het liefst in series, zodat je maandenlang content hebt.",
      href: "diensten/short-form-content.html",
      media: `<video muted loop playsinline autoplay preload="none" poster="${r}assets/media/reels/polar-rock-meet-the-crew.jpg" data-autoplay><source src="${r}assets/media/reels/polar-rock-meet-the-crew-preview.mp4" type="video/mp4"></video>`,
      tags: "Reels · TikTok · Shorts · LinkedIn",
    },
    {
      title: "Aftermovies & events",
      text: "De sfeer van je evenement in een paar minuten. Met camera's langs de route, een drone boven de haven en een montage op het ritme van de muziek.",
      href: "diensten/aftermovies.html",
      media: img(fpr.img, "Fish Potato Run in Urk", { w: 900, ratio: 4 / 5, sizes: "(min-width: 900px) 32vw, 92vw" }),
      tags: "Aftermovies · Events · Drone",
    },
    {
      title: "Websites & webshops",
      text: "Websites die snel laden, sterk in beeld zijn en bezoekers stap voor stap naar contact leiden. Met je eigen foto en video, en een structuur die Google begrijpt.",
      href: "diensten/website-laten-maken.html",
      media: img("/assets/img/webdesign.jpg", "Website ontwerp", { w: 900, ratio: 4 / 5, sizes: "(min-width: 900px) 32vw, 92vw" }),
      tags: "Websites · Webshops · SEO",
    },
  ];
  const body = `
  <section class="hero hero-v3" data-hero>
    <div class="hero-media">
      <video class="hero-video" autoplay muted loop playsinline preload="metadata" poster="${src(site.heroPoster, 1920)}" data-hero-video>
        <source src="${site.heroVideo}" type="video/mp4">
      </video>
    </div>
    <div class="hero-shade"></div>
    <div class="wrap hero-content">
      <p class="eyebrow hero-eyebrow">Short form content · Websites · Urk e.o.</p>
      <h1 class="display-hero" data-split data-split-now>${split("Content die *opvalt.*|Websites die *werken.*")}</h1>
      <div class="hero-bottom">
        <p class="lead hero-lead" data-hero-fade>Reels, aftermovies en websites voor bedrijven in Urk, Emmeloord en omgeving. Gemaakt om gezien te worden.</p>
        <div class="hero-actions" data-hero-fade>
          <a class="btn btn-accent" href="contact.html">Plan een kennismaking ${arrow}</a>
          <a class="btn btn-ghost" href="#werk">Bekijk ons werk</a>
        </div>
      </div>
      <div class="hero-trust" data-hero-fade>
        <span class="mono">Vertrouwd door</span>
        <img src="${r}assets/img/logos/gemeente-urk.webp" alt="Gemeente Urk">
        <img src="${r}assets/img/logos/linda-foundation.webp" alt="LINDA.foundation">
        <img src="${r}assets/img/logos/hartman-seatrade.webp" alt="Hartman Seatrade">
      </div>
    </div>
  </section>

  ${logoRow(r)}

  <section class="section svc3 light">
    <div class="wrap">
      <div class="section-head svc3-head">
        <div>
          <p class="eyebrow" data-reveal>Wat we doen</p>
          <h2 class="display-l" data-split>${split("Video en web,|*onder één dak*")}</h2>
        </div>
        <p class="lead" data-reveal>Eén team voor je content en je website. Zo ziet alles er hetzelfde uit, van Reel tot homepage.</p>
      </div>
      <div class="svc3-grid">
        ${services3
          .map(
            (s, i) => `
        <a class="svc3-card" href="${r}${s.href}" data-reveal>
          <div class="svc3-media">${s.media}</div>
          <div class="svc3-body">
            <span class="mono">0${i + 1}</span>
            <h3>${s.title}</h3>
            <p>${s.text}</p>
            <span class="svc3-tags">${s.tags}</span>
            <span class="svc3-link">Meer over ${s.title.toLowerCase()} ${arrowRight}</span>
          </div>
        </a>`
          )
          .join("")}
      </div>
      <p class="svc3-more" data-reveal>Ook: <a href="${r}diensten.html#fotografie">fotografie</a>, <a href="${r}diensten/grafisch-ontwerp.html">grafisch ontwerp</a>, <a href="${r}diensten/drukwerk.html">drukwerk</a> en <a href="${r}diensten.html#ai">AI-assistenten</a>. <a class="link-arrow" href="${r}diensten.html">Alle diensten ${arrowRight}</a></p>
    </div>
  </section>

  ${reelsWall(r)}

  <section class="section featured light">
    <div class="wrap">
      <div class="section-head">
        <p class="eyebrow" data-reveal>Uitgelicht werk</p>
        <h2 class="display-l" data-split>${split("Projecten waar we|*trots op zijn*")}</h2>
      </div>
      <div class="featured-grid">
        <button class="feat-main" type="button" data-play="https://www.youtube.com/watch?v=Lz-UX2MBkes" data-reveal aria-label="Bekijk de aftermovie LINDA.foundation Inpakdag 2025">
          <span class="feat-media">${img("/assets/media/cases/linda-foundation/thumb.jpg", "LINDA.foundation Inpakdag 2025", { w: 1280, ratio: 16 / 9, sizes: "(min-width: 900px) 62vw, 92vw" })}<span class="play-big">${play}</span></span>
          <span class="feat-meta"><span class="mono">Aftermovie · LINDA.foundation</span><strong>Inpakdag 2025</strong><span class="muted">Een aftermovie van de inpakdag van LINDA.foundation, gepubliceerd op hun eigen kanaal.</span></span>
        </button>
        <div class="feat-side">
          ${caseCard(dv, r, { cls: "case-compact", sizes: "(min-width: 900px) 30vw, 92vw" })}
          ${caseCard(fpr, r, { cls: "case-compact", sizes: "(min-width: 900px) 30vw, 92vw" })}
        </div>
      </div>
      <div class="disc-more" data-reveal><a class="link-arrow" href="${r}cases.html">Alle cases ${arrowRight}</a></div>
    </div>
  </section>

  ${stepsBlock()}

  <section class="section founder light">
    <div class="wrap founder-grid">
      <figure class="founder-photo" data-reveal>
        ${img(site.ownerPhoto, site.owner, { w: 900, ratio: 4 / 5, sizes: "(min-width: 900px) 36vw, 90vw" })}
      </figure>
      <div>
        <p class="eyebrow" data-reveal>Over Captain Media</p>
        <blockquote class="founder-quote" data-reveal>“${esc(quote)}”</blockquote>
        <p class="founder-name" data-reveal><strong>${esc(site.owner)}</strong><span class="muted">Oprichter Captain Media</span></p>
        <dl class="founder-facts" data-reveal>
          <div><dt>Sinds 2016</dt><dd>eigen bedrijf in beeld en ontwerp</dd></div>
          <div><dt>${clients.length} merken</dt><dd>gingen je al voor, van Urk tot landelijk</dd></div>
          <div><dt>1 aanspreekpunt</dt><dd>van idee tot oplevering</dd></div>
        </dl>
        <a class="link-arrow" href="${r}over-ons.html" data-reveal>Meer over Captain Media ${arrowRight}</a>
      </div>
    </div>
  </section>

  ${ctaBlock(r, "Klaar om *gezien* te worden?")}`;
  return layout({
    title: "Captain Media | Short form content, aftermovies en websites in Urk",
    desc: "Captain Media maakt reels, aftermovies en websites voor bedrijven in Urk, Emmeloord en omgeving. Vertrouwd door Gemeente Urk, LINDA.foundation en Hartman Seatrade.",
    body,
    bodyClass: "page-home",
  });
}

function casesPage() {
  const r = "../";
  const count = (k) => cases.filter((c) => c.category === k).length;
  const body = `
  ${pageHero({ eyebrow: "Cases", image: "/assets/media/cases/fish-potato-run/still-102.jpg", title: "Werk waar we *trots* op zijn", text: "Een selectie van onze producties in video, fotografie en design. Elk project begint met een verhaal en eindigt met beelden die werken.", r })}
  <section class="section light cases-index">
    <div class="wrap">
      <div class="filters filters2" role="group" aria-label="Filter op dienst" data-filters>
        <span class="filters-label mono">Filter op dienst</span>
        <div class="filters-row">
          <button type="button" class="filter is-active" data-filter="all" aria-pressed="true">Alles <span class="filter-n">${cases.length}</span></button>
          ${CASE_FILTERS.map(([k, label]) => [k, label, cases.filter((c) => filterKeys(c).includes(k)).length]).filter(([, , n]) => n).map(([k, label, n]) => `<button type="button" class="filter" data-filter="${k}" aria-pressed="false">${label} <span class="filter-n">${n}</span></button>`).join("")}
        </div>
      </div>
      <div class="case-tiles" data-cases-grid>
        ${cases.map((c) => caseTile(c, r)).join("")}
      </div>
    </div>
  </section>
  ${ctaBlock(r, "Jouw project *hier?*")}`;
  return layout({ title: "Cases | Captain Media", desc: "Bekijk de video-, fotografie- en designprojecten van Captain Media.", r, current: "cases", body });
}

function casePage(c, i) {
  const r = "../";
  const others = cases.filter((o) => o.slug !== c.slug);
  const svc = c.services.map(serviceBy);
  const steps = c.steps || [];
  const media = c.preview
    ? `<video muted loop playsinline autoplay preload="none" poster="${c.previewPoster || c.img}" data-autoplay><source src="${c.preview}" type="video/mp4"></video>`
    : img(c.img, "", { w: 1600, eager: true });
  const film = c.reels
    ? reelsWall(r, { list: reels.filter(([slug]) => c.reels.includes(slug)), eyebrow: "Het werk", title: "Bekijk de *reels*", text: "Klik op een reel om hem met geluid te bekijken.", id: "film" })
    : c.video
    ? `
  <section class="section case2-film" id="film">
    <div class="wrap">
      <div class="case2-head"><p class="eyebrow" data-reveal>Het werk</p><h2 class="display-l" data-split>${split("Bekijk de *film*")}</h2></div>
      <button class="film-frame" type="button" data-play="${esc(c.video)}" data-cursor-label="Afspelen" aria-label="Video van ${esc(c.client)} afspelen">
        ${img(c.img, "", { w: 2000, ratio: 16 / 9, sizes: "(min-width: 1400px) 1320px, 94vw" })}
        <span class="film-play">${play}</span>
        <span class="film-hud mono"><span class="rec-dot"></span> ${esc(c.client.toUpperCase())} · ${c.year}</span>
      </button>
    </div>
  </section>`
    : "";
  const body = `
  <section class="case2-hero">
    <div class="wrap case2-hero-grid">
      <div class="case2-hero-txt">
        <nav class="case2-crumb mono" aria-label="Kruimelpad"><a href="${r}cases.html">Cases</a> <span>/</span> ${esc(c.client)}</nav>
        <p class="eyebrow" data-reveal>${esc(c.eyebrow || c.client)}</p>
        <h1 class="display-xl" data-split data-split-now>${split(c.title)}</h1>
        <p class="lead" data-reveal>${esc(c.summary)}</p>
        <div class="hero-actions" data-reveal>
          ${film ? `<a class="btn btn-accent" href="#film">Bekijk het werk ${arrow}</a>` : ""}
          ${c.url ? `<a class="btn btn-accent" href="${c.url}" target="_blank" rel="noopener">Bekijk de website ${arrow}</a>` : ""}
          <a class="btn btn-ghost" href="${r}contact.html">Plan een kennismaking</a>
        </div>
      </div>
      <div class="case2-hero-side" data-reveal>
        <div class="case2-media${c.vertical ? " is-vertical" : ""}">${media}</div>
        <dl class="case2-meta">
          <div><dt>Klant</dt><dd>${esc(c.client)}</dd></div>
          ${c.branche ? `<div><dt>Branche</dt><dd>${esc(c.branche)}</dd></div>` : ""}
          <div><dt>Diensten</dt><dd>${svc.map((x) => `<a href="${r}diensten/${x.slug}.html">${esc(x.title)}</a>`).join(", ")}</dd></div>
          <div><dt>Jaar</dt><dd>${c.year}</dd></div>
        </dl>
      </div>
    </div>
  </section>
  ${c.highlights ? `
  <section class="light case2-stats">
    <div class="wrap case2-stats-grid">
      ${c.highlights.map((h) => `<div class="case2-stat" data-reveal><strong>${esc(h.big)}</strong><span>${esc(h.label)}</span><p>${esc(h.note)}</p></div>`).join("")}
    </div>
  </section>` : ""}
  <section class="section light case2-q">
    <div class="wrap case2-q-grid">
      <div>
        <p class="eyebrow" data-reveal>De vraag</p>
        <h2 class="display-m" data-split>${split(c.vraagTitle || "Wat wilde de klant *bereiken?*")}</h2>
        <p class="lead" data-reveal>${esc(c.vraag)}</p>
      </div>
      <figure class="case2-q-img${c.vertical || c.vraagTall ? " is-vertical" : ""}" data-reveal>${img(c.vraagImg || c.gallery[0], `${c.client} in beeld`, { w: 1400, ratio: c.vertical || c.vraagTall ? 9 / 16 : 4 / 3, sizes: "(min-width: 900px) 45vw, 94vw" })}</figure>
    </div>
  </section>
  ${steps.length ? `
  <section class="section case2-steps">
    <div class="wrap">
      <div class="case2-head"><p class="eyebrow" data-reveal>De aanpak</p><h2 class="display-l" data-split>${split("Zo hebben we *het aangepakt*")}</h2></div>
      <ol class="case2-step-list${c.vertical ? " is-cols" : ""}">
        ${steps.map((st, n) => `
        <li class="case2-step${n % 2 ? " flip" : ""}${c.vertical ? " is-vertical" : ""}">
          <div class="case2-step-txt" data-reveal><span class="mono">0${n + 1}</span><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p></div>
          <figure data-reveal>${img(st.img, `${c.client}: ${st.title}`, { w: 1400, ratio: c.vertical ? 9 / 16 : 16 / 10, sizes: "(min-width: 900px) 50vw, 94vw" })}</figure>
        </li>`).join("")}
      </ol>
    </div>
  </section>` : ""}
  ${film}
  <section class="section light case2-result">
    <div class="wrap">
      <div class="case2-result-grid">
        <div><p class="eyebrow" data-reveal>Het resultaat</p><h2 class="display-m" data-split>${split("Wat het *opleverde*")}</h2></div>
        <p class="lead" data-reveal>${esc(c.resultaat)}</p>
      </div>
      ${c.photos ? `<div class="case2-photos">${c.photos.map((ph, n) => `<figure data-reveal>${img(ph, `${c.client}, beeld ${n + 1}`, { w: 1200, ratio: 4 / 3, sizes: "(min-width: 900px) 31vw, 94vw" })}</figure>`).join("")}</div>` : ""}
    </div>
  </section>
  ${others.length ? `
  <section class="section light case2-more">
    <div class="wrap">
      <div class="case2-head case2-head-row"><div><p class="eyebrow" data-reveal>Meer werk</p><h2 class="display-l" data-split>${split("Meer *cases*")}</h2></div><a class="link-arrow" href="${r}cases.html">Bekijk alle cases ${arrow}</a></div>
      <div class="case-tiles">${others.slice(0, 2).map((o) => caseTile(o, r)).join("")}</div>
    </div>
  </section>` : ""}
  ${ctaFounder(r, "Ook zo'n project *voor jouw bedrijf?*", c.services[0])}`;
  return layout({ title: `${plain(c.title)} | ${c.client} | Captain Media`, desc: c.summary, r, current: "cases", body });
}

function dienstenPage() {
  const r = "../";
  const body = `
  ${pageHero({ eyebrow: "Diensten", title: "Video, foto, design|*en AI*", text: "Veertien diensten, één team. Kies wat je nodig hebt, of combineer disciplines: van een campagne die overal hetzelfde voelt tot AI die je klanten 24/7 helpt.", r })}
  ${pillars
    .map(
      (p, i) => `
  <section class="section pillar${i % 2 ? " flip" : ""}" id="${p.key}">
    <div class="wrap pillar-grid">
      <div class="pillar-media" data-parallax data-tilt>${img(p.img, p.title, { w: 1400, ratio: 4 / 5, sizes: "(min-width: 900px) 45vw, 94vw" })}</div>
      <div>
        <p class="eyebrow" data-reveal>${p.no} · ${p.lead}</p>
        <h2 class="display-l" data-split>${split(p.title)}</h2>
        <p class="lead" data-reveal>${p.text}</p>
        <ul class="svc-list">
          ${services
            .filter((s) => s.pillar === p.key)
            .map((s) => `<li data-reveal><a href="${r}diensten/${s.slug}.html"><span><strong>${esc(s.title)}</strong><small>${esc(s.short)}</small></span>${arrow}</a></li>`)
            .join("")}
        </ul>
      </div>
    </div>
  </section>`
    )
    .join("")}
  ${ctaBlock(r)}`;
  return layout({ title: "Diensten | Captain Media", desc: "Bedrijfsfilms, short form content, wervingsvideo's, aftermovies, fotografie, grafisch ontwerp en AI-oplossingen zoals chatbots en automatiseringen door Captain Media.", r, current: "diensten", body });
}

function servicePage(s) {
  const r = "../";
  const p = pillarOf(s.pillar);
  const siblings = services.filter((x) => x.pillar === s.pillar && x.slug !== s.slug);
  const related = cases.filter((c) => c.services.includes(s.slug)).concat(cases.filter((c) => c.category === s.pillar && !c.services.includes(s.slug))).slice(0, 3);
  const body = `
  <section class="page-hero has-image svc-hero">
    <div class="page-hero-media" data-parallax>${img(s.img, "", { w: 2200, eager: true })}</div>
    <div class="wrap">
      <nav class="crumbs mono" aria-label="Kruimelpad"><a href="${r}diensten.html">Diensten</a> / <a href="${r}diensten.html#${p.key}">${p.title}</a> / <span aria-current="page">${esc(s.title)}</span></nav>
      <h1 class="display-xl" data-split data-split-now>${split(s.heading)}</h1>
      <p class="lead" data-reveal>${esc(s.short)}</p>
      <div class="hero-actions" data-reveal>
        <a class="btn btn-light" href="${r}contact.html?dienst=${s.slug}">Vraag een offerte aan ${arrow}</a>
        <a class="btn btn-ghost" href="${site.whatsapp}" target="_blank" rel="noopener">${waIcon} WhatsApp</a>
      </div>
    </div>
  </section>
  ${s.showcaseFilms ? `<section class="section svc-showcase films">
    <div class="wrap">
      <div class="section-head"><p class="eyebrow" data-reveal>Recent werk</p><h2 class="display-l" data-split>${split("Aftermovies die we *maakten*")}</h2></div>
      <div class="films-grid">
        ${s.showcaseFilms.map((f) => `<div class="film-item" data-reveal><button class="film-frame" type="button" data-play="${esc(f.play)}" data-cursor-label="Afspelen" aria-label="Bekijk ${esc(f.title)} van ${esc(f.client)}">${img(f.img, "", { w: 1400, ratio: 16 / 9, sizes: "(min-width: 900px) 46vw, 94vw" })}<span class="film-play">${play}</span></button><p class="film-cap"><span class="mono">${esc(f.client)}</span><strong>${esc(f.title)}</strong>${f.href ? ` <a class="link-arrow" href="${r}${f.href}">Lees de case ${arrowRight}</a>` : ""}</p></div>`).join("")}
      </div>
    </div>
  </section>` : ""}
  ${s.showcaseReels ? reelsWall(r, { list: s.showcaseReels.map((slug) => reels.find((x) => x[0] === slug)).filter(Boolean), eyebrow: "Recent werk", title: s.showcaseTitle || "Recent *werk*", text: s.showcaseText || "", id: "werk", cls: "svc-showcase" }) : ""}
  ${
    s.projects
      ? `<section class="section projects">
    <div class="wrap">
      <div class="section-head"><p class="eyebrow" data-reveal>Recente projecten</p><h2 class="display-l" data-split>${split(s.projects.length > 1 ? "Websites die we *bouwden*" : "Een webshop die we *bouwden*")}</h2></div>
      <div class="proj-grid${s.projects.length === 1 ? " proj-grid--one" : ""}">
        ${s.projects.map((x) => `<a class="proj-card" href="${x.url}" target="_blank" rel="noopener" data-reveal><span class="proj-media">${img(x.img, `Website ${x.name}`, { w: 1400, ratio: 16 / 10, sizes: "(min-width: 900px) 46vw, 94vw" })}</span><span class="proj-info"><span><strong>${esc(x.name)}</strong><small>${esc(x.text)}</small></span><span class="proj-url mono">${esc(x.url.replace(/^https?:\/\//, ""))} ${arrowRight}</span></span></a>`).join("")}
      </div>
    </div>
  </section>`
      : ""
  }
  ${
    s.gallery
      ? `<section class="section work">
    <div class="wrap">
      <div class="section-head"><p class="eyebrow" data-reveal>Voorbeelden</p><h2 class="display-l" data-split>${split("Uit eigen *werk*")}</h2></div>
      <div class="work-grid">
        ${s.gallery.map((g) => `<figure class="work-item" data-reveal><span class="work-media">${img(g.img, `${g.label} voor ${g.client}`, { w: 1000, sizes: "(min-width: 900px) 31vw, 94vw" })}</span><figcaption><strong>${esc(g.label)}</strong><span>${esc(g.client)}</span></figcaption></figure>`).join("")}
      </div>
    </div>
  </section>`
      : ""
  }
  <section class="section svc-intro">
    <div class="wrap svc-intro-grid">
      <p class="eyebrow" data-reveal>${p.no} · ${p.title}</p>
      <p class="intro-text" data-reveal>${esc(s.intro)}</p>
    </div>
  </section>
  ${
    s.formats
      ? `<section class="section light formats">
    <div class="wrap">
      <div class="section-head svc3-head"><div><p class="eyebrow" data-reveal>Formats</p><h2 class="display-l" data-split>${split("Formats die passen bij|*wat je nu nodig hebt*")}</h2></div><p class="lead" data-reveal>Kies wat bij je bedrijf past, of combineer. We denken mee over wat het meeste oplevert.</p></div>
      <div class="formats-grid">
        ${s.formats.map(([t, d], i) => `<article class="format-card" data-reveal><span class="mono">${String(i + 1).padStart(2, "0")}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join("")}
      </div>
    </div>
  </section>`
      : ""
  }
  <section class="section deliver">
    <div class="wrap">
      <div class="section-head"><p class="eyebrow" data-reveal>Wat je krijgt</p><h2 class="display-l" data-split>${split("Alles voor een *scherp* resultaat")}</h2></div>
      <ul class="deliver-grid">
        ${s.deliverables.map((d, i) => `<li data-reveal><span class="mono">${String(i + 1).padStart(2, "0")}</span>${esc(d)}</li>`).join("")}
      </ul>
    </div>
  </section>
  ${stepsBlock()}
  ${
    related.length
      ? `<section class="section related">
    <div class="wrap">
      <div class="section-head split-head"><div><p class="eyebrow" data-reveal>Gerelateerd werk</p><h2 class="display-l" data-split>${split("Bekijk het *in actie*")}</h2></div><a class="link-arrow" href="${r}cases.html" data-reveal>Alle cases ${arrowRight}</a></div>
      <div class="cases-grid">${related.map((c) => caseCard(c, r)).join("")}</div>
    </div>
  </section>`
      : ""
  }
  <section class="section faq light">
    <div class="wrap faq-grid">
      <div><p class="eyebrow" data-reveal>Veelgestelde vragen</p><h2 class="display-l" data-split>${split("Goed om te *weten*")}</h2></div>
      <div class="faq-list">
        ${s.faqs.map(([q, a]) => `<details class="faq-item" data-reveal><summary>${esc(q)}<span class="plus" aria-hidden="true"></span></summary><div class="faq-a"><p>${esc(a)}</p></div></details>`).join("")}
      </div>
    </div>
  </section>
  <section class="section siblings">
    <div class="wrap">
      <p class="eyebrow" data-reveal>Meer ${p.title.toLowerCase()}</p>
      <ul class="svc-list svc-list-row">
        ${siblings.map((x) => `<li data-reveal><a href="${r}diensten/${x.slug}.html"><span><strong>${esc(x.title)}</strong><small>${esc(x.short)}</small></span>${arrow}</a></li>`).join("")}
      </ul>
    </div>
  </section>
  ${ctaFounder(r, "Klaar om je verhaal *in beeld* te zetten?", s.slug)}`;
  const svcSchema = [{
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.pageTitle || s.title,
    serviceType: s.title,
    description: s.intro,
    url: `${SITE_URL}/diensten/${s.slug}`,
    provider: { "@id": `${SITE_URL}/#business` },
    areaServed: ["Urk", "Emmeloord", "Noordoostpolder", "Flevoland", "Nederland"].map((n) => ({ "@type": "Place", name: n })),
  }];
  if (s.faqs && s.faqs.length) svcSchema.push({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: s.faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  });
  return layout({ title: `${s.pageTitle || s.title} | Captain Media`, desc: `${s.short} ${s.pageTitle || s.title} door Captain Media.`, r, current: "diensten", body, schema: svcSchema });
}

function overPage() {
  const r = "";
  const body = `
  ${pageHero({ eyebrow: "Over ons", title: "Goed werk begint|met *begrijpen*", text: "Ik ben Jacob-Wouter Kaptijn, het gezicht achter Captain Media. Goed werk begint met begrijpen wat jouw bedrijf nodig heeft.", r, image: "/assets/img/about-hero.jpg" })}
  <section class="section story">
    <div class="wrap story-grid">
      <div class="story-media" data-parallax>${img("/assets/img/about-on-set.jpg", "Jacob-Wouter Kaptijn met camera op een opnamelocatie", { w: 1200, ratio: 4 / 5, sizes: "(min-width: 900px) 40vw, 94vw" })}</div>
      <div>
        <p class="eyebrow" data-reveal>Wie ik ben</p>
        <h2 class="display-l" data-split>${split("Het gezicht achter *Captain Media*")}</h2>
        <p class="intro-text" data-reveal>Sinds 2016 ben ik bezig met beeld en vormgeving. Wat mij daarin het meeste aanspreekt? Iets maken dat een bedrijf verder helpt.</p>
        <p data-reveal> Een website die meer aanvragen oplevert, video’s die de juiste mensen bereiken of een slimmer proces dat iedere week tijd bespaart.</p>
        <p data-reveal>Daarom kijk ik graag verder dan de opdracht alleen. Hoe komen klanten bij je terecht? Wat overtuigt hen om voor jou te kiezen? En waar blijven kansen liggen? Ik leer jouw bedrijf graag kennen, denk persoonlijk mee en maak de vertaalslag naar concrete verbeteringen.</p>
      </div>
    </div>
  </section>
  <section class="section values">
    <div class="wrap">
      <div class="section-head"><p class="eyebrow" data-reveal>Wat ik doe</p><h2 class="display-l" data-split>${split("Van een sterkere uitstraling|naar *meer resultaat*")}</h2></div>
      <div class="values-grid">
        <div class="value" data-reveal data-tilt><span class="mono">01</span><h3>Zichtbaar worden</h3><p>Met video, fotografie, design en websites help ik bedrijven om zichtbaar te worden en hun verhaal duidelijk over te brengen. Van korte video’s voor social media en bedrijfsfotografie tot verpakkingen en een website waarop bezoekers makkelijk vinden wat ze zoeken én contact opnemen.</p></div>
        <div class="value" data-reveal data-tilt><span class="mono">02</span><h3>Het doel voor ogen</h3><p>Meer passende aanvragen, nieuwe klanten en ruimte om te groeien. Mooi werk trekt aandacht; de inhoud en de uitwerking moeten vervolgens helpen om die aandacht om te zetten in actie.</p></div>
        <div class="value" data-reveal data-tilt><span class="mono">03</span><h3>Slim achter de schermen</h3><p>Met praktische AI-oplossingen en automatiseringen kunnen we terugkerende taken vereenvoudigen, klantvragen sneller afhandelen en processen beter laten aansluiten. Zo blijft er meer tijd over voor jouw klanten en het ondernemen zelf.</p></div>
      </div>
    </div>
  </section>
  <section class="section story story-alt">
    <div class="wrap story-grid">
      <div>
        <p class="eyebrow" data-reveal>Samenwerken</p>
        <h2 class="display-l" data-split>${split("Persoonlijk betrokken, *met korte lijnen*")}</h2>
        <p class="intro-text" data-reveal>Ik houd van laagdrempelig contact.</p>
        <p data-reveal>Even bellen, een appje sturen of samen aan tafel om ideeën door te nemen. Je spreekt rechtstreeks met mij en hoeft geen uitgewerkt plan klaar te hebben. Vertel waar je naartoe wilt of waar je tegenaan loopt, dan kijken we samen wat er nodig is.</p>
        <p data-reveal>Ik stel vragen, geef eerlijk advies en denk ook mee over kansen die buiten de oorspronkelijke opdracht liggen. Het liefst bouw ik aan een langdurige samenwerking waarin ik jouw bedrijf steeds beter leer kennen en gericht kan bijdragen aan de volgende stap.</p>
      </div>
      <div class="story-media" data-parallax>${img("/assets/img/jacob-wouter.jpg", "Jacob-Wouter Kaptijn, oprichter van Captain Media", { w: 1200, ratio: 4 / 5, sizes: "(min-width: 900px) 40vw, 94vw" })}</div>
    </div>
  </section>
  ${stepsBlock()}
  ${ctaBlock(r, "Zullen we *kennismaken?*")}`;
  return layout({ title: "Over ons | Captain Media", desc: "Ik ben Jacob-Wouter Kaptijn, het gezicht achter Captain Media. Video, fotografie, design, websites en slimme automatiseringen die je bedrijf verder helpen.", current: "over", body });
}

function contactPage() {
  const r = "";
  const options = services.map((s) => `<label class="chip"><input type="checkbox" name="dienst" value="${s.slug}"><span>${esc(s.title)}</span></label>`).join("");
  const body = `
  ${pageHero({ eyebrow: "Contact", title: "Vertel ons je *verhaal*", text: "Vul het draaiboek hieronder in, of stuur direct een WhatsApp. Binnen één werkdag hoor je van ons.", r })}
  <section class="section contact">
    <div class="wrap contact-grid">
      <form class="brief" data-form novalidate action="contact-verzenden.php" method="post">
        <div class="brief-top"><span class="mono">Draaiboek · nieuw project</span><span class="mono" data-timecode-static>SCÈNE 01</span></div>
        <div class="field-row">
          <div class="field"><label for="f-naam">Naam</label><input id="f-naam" name="naam" autocomplete="name" required><p class="err" id="e-naam">Vul je naam in.</p></div>
          <div class="field"><label for="f-bedrijf">Bedrijf <span class="opt">(optioneel)</span></label><input id="f-bedrijf" name="bedrijf" autocomplete="organization"></div>
        </div>
        <div class="field-row">
          <div class="field"><label for="f-mail">E-mail</label><input id="f-mail" name="email" type="email" autocomplete="email" required><p class="err" id="e-mail">Vul een geldig e-mailadres in.</p></div>
          <div class="field"><label for="f-tel">Telefoon <span class="opt">(optioneel)</span></label><input id="f-tel" name="telefoon" type="tel" autocomplete="tel"></div>
        </div>
        <fieldset class="field">
          <legend>Waar kunnen we je mee helpen?</legend>
          <div class="chips">${options}</div>
        </fieldset>
        <div class="field">
          <label for="f-bericht">Vertel kort over je project</label>
          <textarea id="f-bericht" name="bericht" rows="5" required></textarea>
          <p class="err" id="e-bericht">Vertel ons kort wat je wilt maken.</p>
        </div>
        <div class="hp" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
        <button class="btn btn-accent btn-block" type="submit">Verstuur draaiboek ${arrow}</button>
        <p class="form-error" role="alert" hidden>Versturen lukte niet. Stuur je bericht via <a href="https://wa.me/31634018819">WhatsApp</a> of mail naar <a href="mailto:info@captain-media.nl">info@captain-media.nl</a>.</p>
        <div class="form-success" role="status" hidden>
          <h3>Bedankt, <em>we gaan aan de slag.</em></h3>
          <p>Je bericht is ontvangen. Binnen één werkdag nemen we contact met je op.</p>
        </div>
      </form>
      <aside class="contact-aside">
        ${callsheet(r)}
      </aside>
    </div>
  </section>`;
  return layout({ title: "Contact | Captain Media", desc: "Neem contact op met Captain Media voor video, fotografie of design.", current: "contact", body });
}

function cmsCsv() {
  const cols = ["Name", "Slug", "Client", "Category", "Services", "Year", "Main image", "Gallery", "Summary", "Vraag", "Aanpak", "Resultaat"];
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = cases.map((c) =>
    [plain(c.title), c.slug, c.client, pillarOf(c.category).title, c.services.map((s) => serviceBy(s).title).join("; "), c.year, src(c.img, 2000), c.gallery.map((g) => src(g, 2000)).join("; "), c.summary, c.vraag, c.aanpak, c.resultaat].map(q).join(",")
  );
  return [cols.map(q).join(","), ...rows].join("\n") + "\n";
}

// Clean URLs: internal links without ".html" (the server maps /cases to cases.html) plus a canonical tag per page.
const cleanPath = (rel) => rel.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
function cleanLinks(html, rel) {
  html = html.replace(/href="(?!https?:|mailto:|tel:|#|\/\/)([^"]*?)\.html([?#][^"]*)?"/g, (m, path, rest = "") => {
    let p = path.replace(/(^|\/)index$/, "$1");
    p = p.replace(/(^|\/)(cases|diensten)$/, "$1$2/");
    if (p === "") p = "./";
    return `href="${p}${rest}"`;
  });
  if (rel.endsWith(".html") && !html.includes('rel="canonical"')) {
    html = html.replace("</title>", `</title>\n  <link rel="canonical" href="https://captain-media.nl/${cleanPath(rel)}">`);
  }
  return html;
}
function write(rel, content) {
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, rel.endsWith(".html") ? cleanLinks(content, rel) : content);
}

if (existsSync(join(ROOT, "cases"))) rmSync(join(ROOT, "cases"), { recursive: true });
if (existsSync(join(ROOT, "diensten"))) rmSync(join(ROOT, "diensten"), { recursive: true });

write("index.html", homePage());
write("cases/index.html", casesPage());
cases.forEach((c, i) => write(`cases/${c.slug}.html`, casePage(c, i)));
write("diensten/index.html", dienstenPage());
services.forEach((s) => write(`diensten/${s.slug}.html`, servicePage(s)));
write("over-ons.html", overPage());
write("contact.html", contactPage());
write("privacybeleid.html", privacyPage());
write("algemene-voorwaarden.html", voorwaardenPage());
write("webflow-cms-cases.csv", cmsCsv());
mkdirSync(join(ROOT, "assets/vendor"), { recursive: true });
copyFileSync(join(ROOT, "node_modules/motion/dist/motion.js"), join(ROOT, "assets/vendor/motion.js"));

console.log(`Built ${4 + cases.length + services.length + 1} pages.`);

if (process.argv.includes("--public")) {
  const out = join(ROOT, "public");
  rmSync(out, { recursive: true, force: true });
  const entries = ["index.html", "over-ons.html", "contact.html", "privacybeleid.html", "algemene-voorwaarden.html", "contact-verzenden.php", "cases", "diensten", "assets"];
  for (const e of entries) cpSync(join(ROOT, e), join(out, e), { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const urls = ["", "cases/", "diensten/", "over-ons", "contact", ...cases.map((c) => `cases/${c.slug}`), ...services.map((s) => `diensten/${s.slug}`), "privacybeleid"];
  const llms = [
    "# Captain Media",
    "",
    "> Captain Media maakt short form content (reels), aftermovies en websites voor bedrijven in Urk, Emmeloord en omgeving, en op locatie door heel Nederland. Video, fotografie, design en websites onder één dak. Opgericht in 2016 door Jacob-Wouter Kaptijn, gevestigd in Tollebeek (Noordoostpolder, Flevoland).",
    "",
    "## Diensten",
    ...pillars.flatMap((p) => services.filter((x) => x.pillar === p.key).map((x) => `- [${x.title}](${SITE_URL}/diensten/${x.slug}): ${x.short}`)),
    "",
    "## Cases",
    ...cases.map((c) => `- [${plain(c.title)}](${SITE_URL}/cases/${c.slug}): ${c.summary}`),
    "",
    "## Werkgebied",
    "- Urk, Emmeloord, Tollebeek, Noordoostpolder, Dronten, Kampen en de rest van Flevoland; op locatie door heel Nederland.",
    "",
    "## Contact",
    `- Telefoon en WhatsApp: ${site.phone}`,
    `- E-mail: ${site.email}`,
    `- Contactpagina: ${SITE_URL}/contact`,
    `- Over ons: ${SITE_URL}/over-ons`,
    `- Instagram: ${social.instagram}`,
    `- Facebook: ${social.facebook}`,
    `- YouTube: ${social.youtube}`,
    "",
  ].join("\n");
  writeFileSync(join(out, "llms.txt"), llms);
  // IndexNow key file (Bing): <32 hex>.txt in the repo root
  for (const f of readdirSync(ROOT)) if (/^[0-9a-f]{32}\.txt$/.test(f)) copyFileSync(join(ROOT, f), join(out, f));
  writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>https://captain-media.nl/${u}</loc><lastmod>${day}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  console.log("Copied site to public/ for deployment.");
}
