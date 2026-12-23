import { readFile, writeFile, mkdir, rm, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const require = createRequire(import.meta.url);
const config = JSON.parse(await readFile(here('./config.json')));
const user = config.username || process.env.GITHUB_REPOSITORY_OWNER || '';
const data = await readFile(here('./data/github.json')).then(JSON.parse).catch(() => null);
const fonts = await Promise.all([400, 700].map((w) =>
  readFile(require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`))));

const THEMES = {
  light: { card: '#F0FBFB', border: '#CBEAEA', text: '#061D1F', sub: '#4F7375', accent: '#00908F',
    l: ['#DDF1F1', '#ADE5E5', '#58CFCF', '#00A3A3', '#006B6B'] },
  dark: { card: '#08151A', border: '#12303A', text: '#EFFCFC', sub: '#8FB0B2', accent: '#00BFBF',
    l: ['#0E242A', '#0A4A4E', '#00808A', '#00BFBF', '#5FF2EA'] },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rect = (x, y, s, fill, delay, extra = '') =>
  `<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${s}" height="${s}" rx="${+(s * 0.2).toFixed(2)}" fill="${fill}"${delay == null ? '' : ` class="p" style="animation-delay:${delay.toFixed(2)}s"`}${extra}/>`;
const txt = (x, y, s, size, fill, { bold, anchor, delay } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${bold ? ' font-weight="700"' : ''}${anchor ? ` text-anchor="${anchor}"` : ''}${delay == null ? '' : ` class="f" style="animation-delay:${delay.toFixed(2)}s"`}>${esc(s)}</text>`;
const icon = (name, x, y, size, t) => {
  const key = { TypeScript: 'siTypescript', JavaScript: 'siJavascript', 'Node.js': 'siNodedotjs', React: 'siReact', Java: 'siOpenjdk', 'Spring Boot': 'siSpringboot', Python: 'siPython', PostgreSQL: 'siPostgresql', Docker: 'siDocker', Git: 'siGit', Postman: 'siPostman', Instagram: 'siInstagram', GitHub: 'siGithub', 'E-mail': 'siGmail' }[name];
  if (name === 'LinkedIn') return `<g transform="translate(${x} ${y}) scale(${size / 24})"><rect x="1" y="1" width="22" height="22" rx="4" fill="none" stroke="${t.accent}" stroke-width="2"/><path d="M7 10v7M11 17v-7M11 13q3-5 6 0v4" fill="none" stroke="${t.accent}" stroke-width="2"/><circle cx="7" cy="7" r="1.4" fill="${t.accent}"/></g>`;
  if (!icons[key]) return rect(x, y, size, t.accent);
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${t.accent}" d="${icons[key].path}"/>`;
};

async function svg(w, h, t, body, label) {
  const used = [...new Set(body.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '&<>"') + ' ')].join('');
  const faces = await Promise.all(fonts.map(async (f, i) =>
    `@font-face{font-family:J;font-weight:${[400, 700][i]};src:url(data:font/woff2;base64,${(await subsetFont(f, used, { targetFormat: 'woff2' })).toString('base64')}) format('woff2')}`));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><style>${faces.join('')}text{font-family:J,monospace}
.p{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-out infinite backwards}
.f{animation:fade 12s ease-out infinite backwards}
@keyframes pop{0%{opacity:0;transform:scale(.2)}5%{opacity:1;transform:scale(1)}90%{opacity:1;transform:scale(1)}95%,100%{opacity:0;transform:scale(.2)}}
@keyframes fade{0%{opacity:0}5%,90%{opacity:1}95%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.p,.f{animation:none}}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>${body}</svg>`;
}
const title = (t, name, cmd) => rect(28, 28, 10, t.accent) + txt(48, 38, name, 18, t.text, { bold: true }) + txt(60 + name.length * 11, 38, cmd, 14, t.sub);

const FONT = { A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01111100001000010000100001000001111',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',G:'01111100001000010111100011000101111',H:'10001100011000111111100011000110001',I:'11111001000010000100001000010011111',J:'00111000100001000010000101001001100',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',O:'01110100011000110001100011000101110',P:'11110100011000111110100001000010000',Q:'01110100011000110001101011001001101',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',V:'10001100011000110001100010101000100',W:'10001100011000110101101011010101010',X:'10001100010101000100010101000110001',Y:'10001100010101000100001000010000100',Z:'11111000010001000100010001000011111' };
const rand = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

const exists = (p) => access(p).then(() => true, () => false);
let photo = null;
for (const p of [here('./avatar.jpg'), here('./data/avatar.png')]) if (await exists(p)) { photo = p; break; }
const pixels = photo ? await sharp(photo).flatten({ background: '#fff' }).resize(40, 40, { fit: 'cover', position: 'attention' }).grayscale().raw().toBuffer({ resolveWithObject: true }) : null;

async function header(t, dark) {
  let b = '';
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    let fill = t.l[0];
    if (pixels) {
      const v = pixels.data[(y * 40 + x) * pixels.info.channels] / 255;
      if (v < 0.93) { const k = dark ? v : 1 - v; fill = t.l[1 + Math.min(3, Math.floor(k * 4))]; }
    } else {
      const prompt = (x >= 8 && x <= 20 && y >= 11 && y <= 27 && Math.abs(x - (8 + 9 - Math.abs(y - 19))) <= 2) || (x >= 22 && x <= 32 && y >= 26 && y <= 28);
      if (prompt) fill = t.l[3];
    }
    b += rect(40 + x * 8.5, 40 + y * 8.5, 7.2, fill, (x + y) * 0.015);
  }
  const name = config.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8);
  const cols = name.length * 6 + 1, cell = Math.min(26, 820 / cols), s = +(cell - 4).toFixed(2);
  for (let y = 0; y < 9; y++) for (let x = 0; x < cols; x++) {
    const gx = x - 1, gy = y - 1, ch = FONT[name[Math.floor(gx / 6)]];
    const on = gx >= 0 && gy >= 0 && gy < 7 && gx % 6 < 5 && ch?.[gy * 5 + (gx % 6)] === '1';
    const px = 420 + x * cell, py = 45 + y * cell;
    b += rect(px, py, s, on ? t.l[0] : t.l[rand(y * cols + x) > 0.75 ? 1 : 0], rand(x * 31 + y) * 0.8);
    if (on) b += rect(px, py, s, t.l[3], 1 + x * 0.07);
  }
  b += txt(422, 336, config.role, 24, t.text, { bold: true, delay: 2 });
  b += rect(422, 357, 10, t.accent) + txt(440, 367, config.study, 17, t.sub, { delay: 2.3 });
  return svg(1280, 420, t, b, `${config.fullName}. ${config.role}. ${config.study}`);
}

async function about(t) {
  const n = config.about.length, h = 90 + n * 38;
  let b = title(t, 'sobre', 'git log --graph') + `<line x1="46" y1="78" x2="46" y2="${78 + (n - 1) * 38}" stroke="${t.accent}" stroke-width="3" class="f"/>`;
  config.about.forEach(([msg, when], i) => {
    const y = 78 + i * 38, d = 0.3 + i * 0.35;
    let hsh = 2166136261;
    for (const c of msg) hsh = Math.imul(hsh ^ c.charCodeAt(0), 16777619) >>> 0;
    b += rect(40, y - 6, 12, t.accent, d) + txt(72, y + 5, hsh.toString(16).padStart(8, '0').slice(0, 7), 17, t.sub, { delay: d });
    b += `<text x="160" y="${y + 5}" font-size="17" fill="${t.text}" class="f" style="animation-delay:${d}s">${i ? '' : `<tspan fill="${t.accent}" font-weight="700">(HEAD -&gt; main) </tspan>`}${esc(msg)}</text>`;
    b += txt(1248, y + 5, when, 14, t.sub, { anchor: 'end', delay: d });
  });
  return svg(1280, h, t, b, 'Sobre mim: ' + config.about.map((a) => a[0]).join('; '));
}

async function stack(t) {
  const per = 6, rows = Math.ceil(config.stack.length / per);
  let b = title(t, 'stack', `ls ~/stack | wc -l  ${config.stack.length}`);
  config.stack.forEach((name, i) => {
    const r = Math.floor(i / per), count = Math.min(per, config.stack.length - r * per);
    const x = 640 - (count * 164 - 14) / 2 + (i % per) * 164, y = 64 + r * 134;
    b += `<g class="p" style="animation-delay:${(i * 0.15).toFixed(2)}s"><rect x="${x}" y="${y}" width="150" height="120" rx="14" fill="${t.l[0]}"/>${icon(name, x + 53, y + 22, 44, t)}${txt(x + 75, y + 98, name, 15, t.text, { bold: true, anchor: 'middle' })}</g>`;
  });
  return svg(1280, 68 + rows * 134, t, b, 'Stack: ' + config.stack.join(', '));
}

const sampleDays = Array.from({ length: 371 }, (_, i) => ({ date: new Date(Date.now() - (370 - i) * 864e5).toISOString().slice(0, 10), contributionCount: rand(i) > 0.55 ? Math.floor(rand(i + 7) * 9) : 0 }));
const days = data ? data.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays) : sampleDays;
const repos = data?.repositories.nodes ?? [];
const sample = (t, x) => (data ? '' : txt(x, 38, 'Dados de exemplo', 13, t.sub, { anchor: 'end' }));

async function stats(t) {
  const list = data ? [data.contributionsCollection.totalCommitContributions, data.pullRequests.totalCount, data.issues.totalCount, repos.reduce((a, r) => a + r.stargazerCount, 0), data.repositories.totalCount] : [240, 18, 7, 12, 14];
  const max = Math.log(Math.max(...list, 1) + 1);
  let b = title(t, 'stats', 'git shortlog') + sample(t, 602);
  ['commits/ano', 'PRs', 'issues', 'stars', 'repos'].forEach((label, i) => {
    const n = list[i] ? Math.max(1, Math.round((Math.log(list[i] + 1) / max) * 8)) : 0, x = 75 + i * 120;
    for (let k = 0; k < Math.max(n, 1); k++) b += rect(x - 12, 296 - k * 26, 22, n ? t.l[Math.min(4, 1 + Math.floor(k / 2))] : t.l[0], i * 0.2 + k * 0.1);
    b += txt(x, 286 - Math.max(n, 1) * 26 + 26, list[i], 20, t.text, { bold: true, anchor: 'middle', delay: 1.5 }) + txt(x, 345, label, 14, t.sub, { anchor: 'middle' });
  });
  return svg(630, 370, t, b, `Stats: ${list[0]} commits no ano, ${list[1]} PRs, ${list[2]} issues, ${list[3]} stars, ${list[4]} repos`);
}

async function languages(t) {
  const size = {};
  for (const r of repos) for (const e of r.languages.edges) size[e.node.name] = (size[e.node.name] ?? 0) + e.size;
  if (!data) Object.assign(size, { Java: 40, TypeScript: 30, JavaScript: 18, Python: 12 });
  let top = Object.entries(size).sort((a, b) => b[1] - a[1]);
  if (top.length > 5) top = [...top.slice(0, 4), ['Outras', top.slice(4).reduce((a, e) => a + e[1], 0)]];
  const total = top.reduce((a, e) => a + e[1], 0);
  const raw = top.map(([name, v]) => ({ name, q: (v / total) * 100 }));
  raw.forEach((r) => (r.n = Math.floor(r.q)));
  let left = total ? 100 - raw.reduce((a, r) => a + r.n, 0) : 0;
  [...raw].sort((a, b) => (b.q % 1) - (a.q % 1)).forEach((r) => { if (left-- > 0) r.n++; });
  const colors = [t.l[3], t.l[4], t.l[2], t.sub, t.l[1]];
  const cells = raw.flatMap((r, i) => Array(r.n).fill(colors[i]));
  let b = title(t, 'linguagens', 'por código') + sample(t, 602);
  for (let i = 0; i < 100; i++) b += rect(32 + (i % 10) * 29, 64 + Math.floor(i / 10) * 29, 24, cells[i] ?? t.l[0], i * 0.025);
  raw.forEach((r, i) => { b += rect(350, 100 + i * 44, 16, colors[i], 1 + i * 0.2) + txt(378, 113 + i * 44, r.name, 16, t.text) + txt(600, 113 + i * 44, r.n + '%', 16, t.sub, { anchor: 'end' }); });
  return svg(630, 370, t, b, 'Linguagens: ' + raw.map((r) => `${r.name} ${r.n}%`).join(', '));
}

async function streak(t) {
  let best = [0, 0], run = 0;
  days.forEach((d, i) => { run = d.contributionCount ? run + 1 : 0; if (run > best[0]) best = [run, i - run + 1]; });
  let cur = 0, i = days.length - 1;
  if (!days[i].contributionCount) i--;
  while (i >= 0 && days[i].contributionCount) { cur++; i--; }
  const br = (s) => s.split('-').reverse().join('/');
  const range = (a, n) => (n ? `${br(days[a].date)} a ${br(days[a + n - 1].date)}` : '-');
  const total = data ? data.contributionsCollection.contributionCalendar.totalContributions : days.reduce((a, d) => a + d.contributionCount, 0);
  const max = Math.max(...days.map((d) => d.contributionCount), 1), off = new Date(days[0].date + 'T00:00Z').getUTCDay();
  let b = title(t, 'streak', 'último ano') + sample(t, 1248), glow = '';
  days.forEach((d, k) => {
    const c = Math.floor((k + off) / 7), r = (k + off) % 7, x = 32 + c * 17, y = 68 + r * 17;
    b += rect(x, y, 13, t.l[d.contributionCount ? Math.ceil((d.contributionCount / max) * 4) : 0], c * 0.03);
    if (k >= best[1] && k < best[1] + best[0]) glow += rect(x, y, 13, t.l[4], 2.2 + (k - best[1]) * Math.min(0.15, 3 / best[0]), ` stroke="${t.text}" stroke-width="1.5"`);
  });
  b += glow;
  [[total, 'contribuições', ''], [cur, 'streak atual (dias)', range(i + 1, cur)], [best[0], 'maior streak (dias)', range(best[1], best[0])]].forEach(([v, label, dates], k) => {
    const y = 76 + k * 48;
    b += txt(1010, y + 8, v, 28, t.accent, { bold: true, anchor: 'end', delay: 0.5 + k * 0.3 }) + txt(1025, y - 3, label, 13, t.text) + txt(1025, y + 14, dates, 11, t.sub);
  });
  return svg(1280, 220, t, b, `${total} contribuições, streak atual ${cur} dias, maior ${best[0]} dias`);
}

function wrap(s, n) {
  const lines = [''];
  for (const w of s.split(' ')) { if ((lines.at(-1) + w).length > n) lines.push(''); lines[lines.length - 1] += w + ' '; }
  if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].trim().slice(0, n - 1) + '…'; }
  return lines;
}
const projects = config.projects.length ? config.projects : repos.filter((r) => r.name.toLowerCase() !== user.toLowerCase()).slice(0, 4).map((r) => ({
  name: r.name, url: r.url, description: r.description ?? '', language: r.primaryLanguage?.name ?? '', tags: r.repositoryTopics.nodes.map((n) => n.topic.name) }));
const project = (p) => async (t) => {
  let b = rect(28, 30, 12, t.accent, 0) + txt(52, 42, p.name.slice(0, 40), 22, t.text, { bold: true, delay: 0.2 });
  wrap(p.description, 56).forEach((l, i) => (b += txt(28, 82 + i * 24, l, 16, t.sub, { delay: 0.4 + i * 0.2 })));
  if (p.language) b += rect(28, 165, 12, t.l[4], 1) + txt(48, 176, p.language, 14, t.text);
  b += txt(602, 176, p.tags.join(' · ').slice(0, 45), 13, t.accent, { anchor: 'end', delay: 1.2 });
  return svg(630, 200, t, b, `${p.name}: ${p.description}`);
};

const links = [['Instagram', config.links.instagram], ['GitHub', user && `https://github.com/${user}`], ['LinkedIn', config.links.linkedin], ['E-mail', config.links.email && `mailto:${config.links.email}`]].filter((l) => l[1]);
const link = (name) => async (t) => svg(300, 80, t, `<g class="p">${icon(name, 70, 26, 28, t)}${txt(114, 47, name, 20, t.text, { bold: true })}</g>`, name);
async function footer(t) {
  let b = txt(32, 46, '$ git push origin main', 18, t.text, { bold: true });
  for (let i = 0; i < 61; i++) b += rect(32 + i * 20, 66, 15, t.l[0]) + rect(32 + i * 20, 66, 15, t.l[3], 0.5 + i * 0.05);
  b += txt(32, 114, 'Everything up-to-date', 16, t.accent, { delay: 3.8 });
  return svg(1280, 136, t, b, 'git push origin main: Everything up-to-date');
}

await rm(here('./cards/'), { recursive: true, force: true });
await mkdir(here('./cards/'), { recursive: true });
async function card(id, fn, alt, width, url) {
  for (const [mode, t] of Object.entries(THEMES)) await writeFile(here(`./cards/${id}-${mode}.svg`), await fn(t, mode === 'dark'));
  const pic = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img src="profile/cards/${id}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
  return url ? `<a href="${esc(url)}">${pic}</a>` : pic;
}
const out = [
  await card('header', header, `${config.fullName}, ${config.role}`, '100%'),
  await card('about', about, 'Sobre mim: ' + config.about.map((a) => a[0]).join('; '), '100%'),
  await card('stack', stack, 'Stack: ' + config.stack.join(', '), '100%'),
  [await card('stats', stats, 'Estatísticas do GitHub', '49%'), await card('languages', languages, 'Linguagens mais usadas', '49%')].join('\n'),
  await card('streak', streak, 'Contribuições e streak', '100%'),
];
if (projects.length) {
  const list = [];
  for (const [i, p] of projects.entries()) list.push(await card(`project-${i + 1}`, project(p), `${p.name}: ${p.description}`, '49%', p.url));
  out.push(await card('projects', async (t) => svg(1280, 66, t, title(t, 'projetos', 'ls ~/projetos'), 'Projetos'), 'Projetos', '100%'), list.join('\n'));
}
const buttons = [];
for (const [name, url] of links) buttons.push(await card(`link-${name.toLowerCase()}`, link(name), name, '23%', url));
out.push(buttons.join('\n'), await card('footer', footer, 'Everything up-to-date', '100%'));
await writeFile(here('../README.md'), `<p align="center">\n${out.join('\n</p>\n<p align="center">\n')}\n</p>\n`);
console.log('Cards gerados.');
