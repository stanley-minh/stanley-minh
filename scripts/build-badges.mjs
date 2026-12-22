/**
 * Génère les badges « lanternes » du README de profil, aux couleurs du portfolio (thème « Grâce à… »).
 *
 * Deux familles, comme dans la scène 3D du site, où une flamme allume les lanternes une à une :
 *  - stack    : lanterne allumée (rouge, halo qui vacille), bordure or : ce que je maîtrise
 *  - learning : lanterne encore éteinte, bordure bleu nuit : ce que la flamme n'a pas encore atteint
 *
 * Lancer : node scripts/build-badges.mjs
 * Sortie : .github/lantern-badges/<statut>/<slug>.svg
 *
 * Contraintes GitHub : un SVG de README est affiché comme une <img>, donc pas de JavaScript
 * ni de police web. L'animation (la bougie qui vacille, la lanterne qui se balance) est en CSS
 * et s'arrête si le visiteur a demandé moins d'animations.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Les technos, dans l'ordre d'affichage. Ajouter une ligne ici, puis relancer le script.
 * Règle : dans « stack », seulement ce qui a déjà servi dans un projet ; le reste dans « learning ».
 */
const BADGES = {
  stack: [
    'JavaScript', 'TypeScript', 'React', 'Tailwind', 'HTML5', 'CSS3', // portfolio, Expense-Tracker (front)
    'PHP', 'Symfony', 'MySQL', 'PostgreSQL', 'SQL', 'Docker', 'Node.js', // Expense-Tracker (back, v1 et v2)
  ],
  learning: ['NestJS', 'GitHub Actions', 'Python', 'MongoDB', 'GraphQL', 'Prisma', 'Redis'],
};

/** Couleurs du portfolio (src/accueil/ du dépôt portfolio) : nuit, soie rouge, or, lotus. */
const C = {
  night: '#08122c', nightSoft: '#16295a', gold: '#ffcf73', goldDark: '#a86f1f', cream: '#fff4e0', mist: '#b9c8ea',
  wood: '#2a0f0a', lotus: '#ff9fb8',
};

/**
 * Thème de chaque famille. Soie : dégradé radial du cœur (la bougie) vers le bord.
 * Contrastes du texte sur le fond : crème ≥ 13:1, brume ≥ 10:1.
 */
const THEMES = {
  stack: { top: C.nightSoft, bottom: C.night, border: C.gold, text: C.cream, silk: ['#ffe9a8', '#ff7a2c', '#cf1b18', '#7d0c10'], paint: C.lotus, tassel: '#e8352c', lit: true },
  learning: { top: '#101c40', bottom: C.night, border: '#6f87c4', text: C.mist, silk: ['#5a2630', '#4d1f2a', '#3a1622', '#260d16'], paint: '#8a5563', tassel: '#5a2630', lit: false },
};

const HEIGHT = 34;
const FONT_SIZE = 13;
const TEXT_X = 36; // après la lanterne
const PADDING_RIGHT = 14;

/**
 * Largeur approximative d'un texte en Helvetica Bold (unités d'em).
 * On ne peut pas mesurer le texte sans navigateur : on estime, puis `textLength`
 * force le texte à cette largeur exacte, quelle que soit la police réellement utilisée.
 */
const WIDTHS = {
  A: 0.72, B: 0.72, C: 0.72, D: 0.72, E: 0.67, F: 0.61, G: 0.78, H: 0.72, I: 0.28, J: 0.56, K: 0.72, L: 0.61, M: 0.83,
  N: 0.72, O: 0.78, P: 0.67, Q: 0.78, R: 0.72, S: 0.67, T: 0.61, U: 0.72, V: 0.67, W: 0.94, X: 0.67, Y: 0.67, Z: 0.61,
  a: 0.56, b: 0.61, c: 0.56, d: 0.61, e: 0.56, f: 0.33, g: 0.61, h: 0.61, i: 0.28, j: 0.28, k: 0.56, l: 0.28, m: 0.89,
  n: 0.61, o: 0.61, p: 0.61, q: 0.61, r: 0.39, s: 0.56, t: 0.33, u: 0.61, v: 0.56, w: 0.78, x: 0.56, y: 0.56, z: 0.5,
  '.': 0.28, ' ': 0.28,
};
const textWidth = (text) => Math.round([...text].reduce((sum, ch) => sum + (WIDTHS[ch] ?? 0.56), 0) * FONT_SIZE);

/** « Node.js » → « node-js », « GitHub Actions » → « github-actions ». */
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Le lotus peint sur la soie : cinq pétales qui partent du même pied. */
const PETAL = 'M0,0 C2,-1.6 1.7,-4.2 0,-5.6 C-1.7,-4.2 -2,-1.6 0,0 Z';
const painted = [[-68, 0.7], [68, 0.7], [-36, 0.88], [36, 0.88], [0, 1]]
  .map(([angle, scale]) => `<path d="${PETAL}" transform="rotate(${angle}) scale(${scale})"/>`)
  .join('');

/** Une lanterne de soie : anse, couvercles laqués, soie, armature de bambou, lotus peint, pompon. */
const lantern = (t) => `<g transform="translate(19 15.6)">
    ${t.lit ? '<circle class="glow" r="15" fill="url(#halo)"/>' : ''}
    <g class="swing">
      <path d="M0,-13.5 V-9.6" stroke="${t.border}" stroke-width="0.8"/>
      <ellipse rx="9.6" ry="8.2" fill="url(#silk)"/>
      <g fill="none" stroke="${C.wood}" stroke-opacity="${t.lit ? 0.35 : 0.6}" stroke-width="0.5"><ellipse rx="3.4" ry="8.2"/><ellipse rx="7" ry="8.2"/></g>
      <g transform="translate(0 3.4)" fill="${t.paint}" fill-opacity="${t.lit ? 0.92 : 0.7}">${painted}</g>
      <rect x="-4.6" y="-9.7" width="9.2" height="2.2" rx="0.9" fill="${C.wood}" stroke="${t.lit ? C.gold : t.border}" stroke-width="0.5"/>
      <rect x="-4.6" y="7.5" width="9.2" height="2.2" rx="0.9" fill="${C.wood}" stroke="${t.lit ? C.gold : t.border}" stroke-width="0.5"/>
      <path d="M0,9.7 V11.4 M-1.3,11.4 V15.4 M0,11.4 V16 M1.3,11.4 V15.4" stroke="${t.tassel}" stroke-width="0.9" stroke-linecap="round"/>
    </g>
  </g>`;

function badge(name, status, index) {
  const t = THEMES[status];
  const tw = textWidth(name);
  const width = TEXT_X + tw + PADDING_RIGHT;
  const r = HEIGHT / 2;
  const [core, warm, silk, edge] = t.silk;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${name}">
  <title>${name}</title>
  <!-- Généré par scripts/build-badges.mjs : modifier le script, pas ce fichier. -->
  <style>
    /* Décalage négatif propre à chaque badge : les lanternes ne bougent pas en chœur. */
    .swing { transform-origin: 0 -13.5px; animation: swing 5s ease-in-out -${(index * 1.3).toFixed(1)}s infinite alternate; }
    @keyframes swing { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
    .glow { animation: glow 2.6s ease-in-out -${(index * 0.7).toFixed(1)}s infinite; }
    @keyframes glow { 0%, 100% { opacity: 0.75; } 30% { opacity: 1; } 55% { opacity: 0.82; } 70% { opacity: 0.96; } }
    @media (prefers-reduced-motion: reduce) { .swing, .glow { animation: none; } }
  </style>
  <defs>
    <clipPath id="pill"><rect width="${width}" height="${HEIGHT}" rx="${r}"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.top}"/><stop offset="1" stop-color="${t.bottom}"/></linearGradient>
    <!-- La bougie est dans le bas de la lanterne : le cœur du dégradé aussi. -->
    <radialGradient id="silk" cx="0.5" cy="0.62" r="0.62">
      <stop offset="0" stop-color="${core}"/><stop offset="0.26" stop-color="${warm}"/><stop offset="0.72" stop-color="${silk}"/><stop offset="1" stop-color="${edge}"/>
    </radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ff9a3c" stop-opacity="0.75"/><stop offset="1" stop-color="#ff6a2c" stop-opacity="0"/></radialGradient>
  </defs>
  <g clip-path="url(#pill)">
    <rect width="${width}" height="${HEIGHT}" fill="url(#bg)"/>
    ${lantern(t)}
  </g>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${HEIGHT - 1}" rx="${r - 0.5}" fill="none" stroke="${t.border}" stroke-opacity="${t.lit ? 0.75 : 0.55}"/>
  <text x="${TEXT_X}" y="21.5" textLength="${tw}" lengthAdjust="spacing" font-family="'Be Vietnam Pro', 'Helvetica Neue', Arial, sans-serif" font-size="${FONT_SIZE}" font-weight="700" fill="${t.text}">${name}</text>
</svg>
`;
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '.github', 'lantern-badges');
rmSync(root, { recursive: true, force: true }); // repart de zéro : une techno retirée de la liste disparaît aussi
for (const [status, names] of Object.entries(BADGES)) {
  mkdirSync(join(root, status), { recursive: true });
  names.forEach((name, i) => writeFileSync(join(root, status, `${slug(name)}.svg`), badge(name, status, i)));
  console.log(`${status}: ${names.map(slug).join(', ')}`);
}
