// Dessine assets/activite.svg à partir du calendrier de contributions GitHub.
// Aucune dépendance. Lancé par .github/workflows/activite.yml.
import { writeFileSync, readFileSync } from 'node:fs';

const LOGIN = 'mathismartinez';

async function calendrier() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data.user.contributionsCollection.contributionCalendar;
}

const cal = await calendrier();
const jours = cal.weeks.flatMap((s) => s.contributionDays);
const nb = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/\s/g, ' ');

const mois = new Map();
for (const j of jours) mois.set(j.date.slice(0, 7), (mois.get(j.date.slice(0, 7)) ?? 0) + j.contributionCount);
const barres = [...mois].slice(-12);
const max = Math.max(1, ...barres.map(([, n]) => n));
const actifs = jours.filter((j) => j.contributionCount > 0).length;
const nom = (cle, style) => new Date(`${cle}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: style, timeZone: 'UTC' });
const [record] = [...barres].sort((a, b) => b[1] - a[1]);

const L = 840, BAS = 236, HAUT = 120, PAS = (L - 48) / 12;
const dessin = barres.map(([cle, n], i) => {
  const h = n ? Math.max(3, Math.round((n / max) * HAUT)) : 1;
  const x = 24 + i * PAS;
  return `<rect class="b" x="${(x + 6).toFixed(1)}" y="${BAS - h}" width="${(PAS - 12).toFixed(1)}" height="${h}" rx="3"/>
<text class="n" x="${(x + PAS / 2).toFixed(1)}" y="${BAS - h - 8}">${nb(n)}</text>
<text class="m" x="${(x + PAS / 2).toFixed(1)}" y="${BAS + 22}">${nom(cle, 'short')}</text>`;
}).join('\n');

writeFileSync(new URL('../assets/activite.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} 276" role="img" aria-label="${nb(cal.totalContributions)} contributions en un an, ${actifs} jours actifs">
<style>
text{font-family:-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
.t{font-size:24px;font-weight:700;fill:#17212b}.s{font-size:15px;fill:#52606d}
.b{fill:#0a6650}.n{font-size:13px;font-weight:600;fill:#17212b;text-anchor:middle}
.m{font-size:13px;fill:#52606d;text-anchor:middle}.l{stroke:#d5dce2}
@media (prefers-color-scheme:dark){.t,.n{fill:#e6edf3}.s,.m{fill:#9aa7b4}.b{fill:#3fae8d}.l{stroke:#30363d}}
</style>
<text class="t" x="24" y="34">${nb(cal.totalContributions)} contributions en un an</text>
<text class="s" x="24" y="60">${actifs} jours actifs. Mois le plus chargé : ${nom(record[0], 'long')}, avec ${nb(record[1])} contributions.</text>
<line class="l" x1="24" x2="${L - 24}" y1="${BAS + .5}" y2="${BAS + .5}"/>
${dessin}
</svg>
`);
console.log(cal.totalContributions, actifs, barres.map((b) => b.join('=')).join(' '));
