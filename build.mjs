// OFFWORK: puts content/projects.json and content/products.json into the pages.
// Run: node build.mjs   (Vercel runs it by itself on every push)
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PAGES = ["index", "projects", "project", "apparel", "product", "contact"].map((p) => p + ".html");
const LANGS = ["en", "vi"];
const errors = [], warnings = [];

// ---------- read + check ----------
function load(name) {
  const file = `content/${name}.json`;
  try {
    const list = JSON.parse(readFileSync(join(ROOT, file), "utf8"))[name];
    if (!Array.isArray(list)) throw new Error(`"${name}" must be a list`);
    return list;
  } catch (e) { errors.push(`${file}: ${e.message}`); return []; }
}
// a text is either "same in both languages" or { "en": "...", "vi": "..." }
const text = (v, l) => (v == null ? "" : typeof v === "object" ? v[l] || v.en || v.vi || "" : String(v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const two = (n) => String(n).padStart(2, "0");

const hashes = {};
function img(path, where) {
  if (!path) return "";
  if (/^https:\/\//.test(path)) return path.replace(/["'()\\\s<>]/g, encodeURIComponent);
  const p = String(path).replace(/^\/+/, "").split("?")[0], full = join(ROOT, p);
  if (!/^img\/[\w./-]+$/.test(p) || p.includes("..")) { errors.push(`${where}: "${path}" must be a file inside img/, using only letters without accents, digits, "-", "_" and "."`); return ""; }
  if (!existsSync(full) || !statSync(full).isFile()) { errors.push(`${where}: image not found: ${p}`); return ""; }
  if (!hashes[p]) {
    const buf = readFileSync(full);
    hashes[p] = createHash("sha1").update(buf).digest("hex").slice(0, 8);
    if (buf.length > 1.5e6) warnings.push(`${p} is ${(buf.length / 1e6).toFixed(1)} MB, resize it to about 2100px`);
  }
  return `${p}?v=${hashes[p]}`;       // changes with the file, so visitors never see an old photo
}
function check(list, name, titleField) {
  const seen = new Set();
  list.forEach((x, i) => {
    const at = `${name} #${i + 1}${x.slug ? ` (${x.slug})` : ""}`;
    if (!/^(?=.*[a-z])[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug || "")) errors.push(`${at}: "slug" needs lowercase letters, digits and "-", e.g. "summer-run"`);
    if (seen.has(x.slug)) errors.push(`${at}: slug is used twice`);
    seen.add(x.slug);
    if (!["published", "soon", "hidden"].includes(x.status)) errors.push(`${at}: "status" must be published, soon or hidden`);
    if (!text(x[titleField], "en")) errors.push(`${at}: "${titleField}" is empty`);
  });
}

const projects = load("projects"), products = load("products");
check(projects, "projects", "title");
check(products, "products", "name");

const shownProjects = projects.filter((p) => p.status !== "hidden").map((p, i) => ({ ...p, no: i + 1, key: "project." + p.slug }));
const liveProjects = shownProjects.filter((p) => p.status === "published");
const liveProducts = products.filter((p) => p.status === "published").map((p) => ({ ...p, key: "product." + p.slug }));
for (const p of products) if (p.status === "soon") warnings.push(`products (${p.slug}): "soon" is not shown for products`);
if (!liveProjects.length) errors.push("projects: at least one must be published");
if (!liveProducts.length) errors.push("products: at least one must be published");
for (const p of liveProjects) if (!p.cover) errors.push(`projects (${p.slug}): "cover" is empty`);
for (const p of liveProducts) if (!p.images?.length) errors.push(`products (${p.slug}): "images" needs at least one photo`);

// ---------- text for the EN / VI switch ----------
const TEXT = { en: {}, vi: {} };
const put = (key, v) => LANGS.forEach((l) => { TEXT[l][key] = text(v, l); });
for (const p of shownProjects) {
  for (const f of ["title", "client", "location", "date", "summary", "agency", "placeholder"]) if (text(p[f], "en")) put(`${p.key}.${f}`, p[f]);
  LANGS.forEach((l) => {
    if (text(p.agency, l)) TEXT[l][`${p.key}.agencyLine`] = "Agency: " + text(p.agency, l);
    TEXT[l][`${p.key}.where`] = [text(p.location, l), text(p.date, l)].filter(Boolean).join(", ");
  });
}
for (const p of liveProducts) for (const f of ["name", "price", "description", "colours"]) if (text(p[f], "en")) put(`${p.key}.${f}`, p[f]);
const t = (key) => TEXT.en[key] || "";
const span = (key, cls) => (t(key) ? `<span${cls ? ` class="${cls}"` : ""} data-i18n="${key}">${esc(t(key))}</span>` : "");

// ---------- pieces of page ----------
const homeProject = (p) => {
  const no = two(p.no), k = p.key;
  if (p.status === "soon") return `    <li><a class="row soon" href="projects.html"><span class="no">${no}</span><h3 class="nm tbd" data-split data-i18n="${k}.title">${esc(t(k + ".title"))}</h3><div class="meta"><span class="muted">—</span></div><div class="thumb ph"><span class="tile">${no}</span></div></a></li>`;
  const at = `projects (${p.slug})`, logo = img(p.coverLogo, at);
  const meta = span(k + ".client") + span(k + ".agencyLine", "muted") + (span(k + ".where") || span(k + ".placeholder", "muted tbd"));
  return `    <li><a class="row" href="project.html?p=${p.slug}"><span class="no">${no}</span><h3 class="nm" data-split data-i18n="${k}.title">${esc(t(k + ".title"))}</h3><div class="meta">${meta}</div><div class="thumb ph${logo ? " sh" : ""}" style="background:url(${img(p.homeCover || p.cover, at)}) center/cover">${logo ? `<img class="lg" src="${logo}" alt="${esc(t(k + ".client"))}" loading="lazy" decoding="async">` : ""}</div></a></li>`;
};
const projectTile = (p) => {
  const no = two(p.no), k = p.key;
  if (p.status === "soon") return `    <div class="pjc soon"><div class="im"><span class="tile">${no}</span></div><div class="tt"><span class="no">${no}</span><h2 data-i18n="${k}.title">${esc(t(k + ".title"))}</h2></div></div>`;
  const at = `projects (${p.slug})`, logo = img(p.coverLogo, at);
  return `    <a class="pjc${logo ? " blue" : ""}" href="project.html?p=${p.slug}"><div class="im${logo ? " sh" : ""}" style="background-image:url(${img(p.cover, at)})">${logo ? `<img class="lg" src="${logo}" alt="${esc(t(k + ".client"))}">` : ""}</div><div class="tt"><span class="no">${no}</span><h2 data-i18n="${k}.title">${esc(t(k + ".title"))}</h2>${span(k + ".client", "mt")}</div></a>`;
};
const productCard = (p) => {
  const url = `product.html?p=${p.slug}`, k = p.key;
  return `<article class="card" data-slug="${p.slug}" data-href="${url}"><div class="img has"><div class="ph" style="background:url(${img(p.images?.[0], `products (${p.slug})`)}) center/cover"><span>Photo</span></div><a class="quick" href="${url}"><span data-i18n="view">View</span><span>→</span></a></div><div class="info"><a href="${url}" data-i18n="${k}.name">${esc(t(k + ".name"))}</a>${span(k + ".price", "muted")}</div></article>`;
};
const PARTS = {
  "home-projects": shownProjects.map(homeProject),
  "home-products": liveProducts.filter((p) => p.showOnHome !== false).map(productCard),
  projects: shownProjects.map(projectTile),
  products: liveProducts.map(productCard),
};

// data the two detail pages read
const DATA = {
  "project.html": {
    total: shownProjects.length,
    projects: liveProjects.map((p) => ({
      slug: p.slug, key: p.key, no: p.no,
      ...Object.fromEntries(["title", "client", "agency", "location", "date", "summary"].map((f) => [f, t(`${p.key}.${f}`)])),
      clientLogo: img(p.clientLogo, `projects (${p.slug})`),
      gallery: (p.gallery || []).map((u) => img(u, `projects (${p.slug})`)),
    })),
  },
  "product.html": {
    products: liveProducts.map((p) => ({
      slug: p.slug, key: p.key,
      ...Object.fromEntries(["name", "price", "description", "colours"].map((f) => [f, t(`${p.key}.${f}`)])),
      sizes: p.sizes || [], images: (p.images || []).map((u) => img(u, `products (${p.slug})`)),
    })),
  },
};

// ---------- write ----------
const js = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
const out = {};
for (const page of PAGES) {
  let h = readFileSync(join(ROOT, page), "utf8");
  h = h.replace(/<!--cms:([\w-]+)-->[\s\S]*?<!--\/cms-->/g, (all, name) => {
    if (!PARTS[name]) { errors.push(`${page}: unknown block ${name}`); return all; }
    return `<!--cms:${name}-->\n${PARTS[name].join("\n")}\n<!--/cms-->`;
  });
  const data = `window.OW_TEXT=${js(TEXT)};${DATA[page] ? `window.OW_DATA=${js(DATA[page])};` : ""}`;
  h = h.replace(/<script id="cms-data">[\s\S]*?<\/script>/, () => `<script id="cms-data">${data}</script>`);
  h = h.replace(/(?<![\w/.-])img\/[\w./-]+\.(?:jpe?g|png|webp|svg)(?:\?v=\w+)?(?=["')])/g, (u) => img(u, page) || u);
  out[page] = h;
}
warnings.forEach((w) => console.warn("  note: " + w));
if (errors.length) {
  console.error("\nNothing was changed. Please fix:\n" + [...new Set(errors)].map((e) => "  - " + e).join("\n") + "\n");
  process.exit(1);
}
for (const page of PAGES) writeFileSync(join(ROOT, page), out[page]);
console.log(`Done: ${liveProjects.length} projects, ${shownProjects.length - liveProjects.length} coming soon, ${liveProducts.length} products.`);
