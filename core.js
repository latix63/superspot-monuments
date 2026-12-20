// =====================================================================
//  SUPERSPOT MONUMENTS — logique pure (géométrie, indices, manches)
//  Sans DOM : chargé par monuments.html et par tests/monuments.test.js.
// =====================================================================
(function (root) {
  const R = 6371008.8; // rayon moyen de la Terre (m)
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Distance à vol d'oiseau entre deux points { lat, lng } (m)
  function distance(a, b) {
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // Cap de a vers b (0 = nord, 90 = est)
  function bearing(a, b) {
    const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  // Point à `dist` mètres de p, dans la direction `brg`
  function destination(p, brg, dist) {
    const d = dist / R, t = rad(brg), la = rad(p.lat), lo = rad(p.lng);
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(t));
    const lo2 = lo + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    return { lat: deg(la2), lng: ((deg(lo2) + 540) % 360) - 180 };
  }
  // Écart entre deux caps (0 à 180°)
  function angleGap(a, b) { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; }

  // Zoom Street View → champ horizontal (même formule que SuperSpot)
  const zoomToFov = (z) => clamp((2 * Math.atan(Math.pow(2, 1 - z)) * 180) / Math.PI, 10, 120);

  // La photo est-elle réussie ? view = { lat, lng, heading, pitch, fov }
  // Le monument doit être assez proche (m.r), dans le cadre (horizontalement) et la photo pas tournée vers le sol ou le ciel.
  function checkPhoto(view, m) {
    const dist = distance(view, m);
    const fov = clamp(Number(view.fov) || 90, 10, 120);
    const vfov = fov * 0.625; // photo 16:10
    const res = { ok: false, dist: Math.round(dist), reason: '' };
    if (dist > m.r) { res.reason = 'far'; return res; }
    // + 25 m : marge pour l'imprécision des coordonnées (compte surtout pour les petits monuments vus de près)
    const half = deg(Math.atan2((m.w || 40) / 2 + 25, Math.max(dist, 1)));
    const gap = angleGap(view.heading, bearing(view, m));
    res.gap = Math.round(gap);
    if (gap > fov / 2 + half + 3) { res.reason = 'aim'; return res; }
    // Hauteur visible : du pied (≈ 0°) au sommet du monument
    const top = deg(Math.atan2(m.h || 30, Math.max(dist, 1)));
    const pitch = Number(view.pitch) || 0;
    if (pitch - vfov / 2 > top || pitch + vfov / 2 < -3) { res.reason = 'pitch'; return res; }
    res.ok = true;
    return res;
  }

  // Indices : débloqués en même temps pour les deux joueurs (horloge de la manche),
  // ou plus tôt si l'un des joueurs en demande un (il arrive alors chez les deux).
  const HINTS = [
    { at: 0, type: 'text', i: 0 },
    { at: 120, type: 'text', i: 1 },
    { at: 240, type: 'text', i: 2 },
    { at: 420, type: 'compass' },
    { at: 540, type: 'zone' },
    { at: 660, type: 'distance' },
  ];
  const ROUND_MS = 15 * 60 * 1000; // indices toutes les 2 min, fin de manche à 15 min
  function hintsUnlocked(elapsedMs, asked = 0) {
    const byTime = HINTS.filter((h) => h.at * 1000 <= elapsedMs).length;
    return clamp(Math.max(byTime, 1 + (asked | 0)), 1, elapsedMs<420000?3:elapsedMs<540000?4:elapsedMs<660000?5:HINTS.length);
  }
  function canAdvanceHint(elapsedMs, asked = 0) {
    const n=hintsUnlocked(elapsedMs,asked);
    return n<HINTS.length&&(n<3||elapsedMs>=HINTS[n].at*1000);
  }
  function nextHintIn(elapsedMs, asked = 0) {
    const n = hintsUnlocked(elapsedMs, asked);
    if (n >= HINTS.length) return null;
    return Math.max(0, HINTS[n].at * 1000 - elapsedMs);
  }

  // 5 000 au départ, 2 500 à 10 min, 2 000 à 15 min. La courbe continue en illimité.
  // Seule une manche sans photo rapporte zéro. Les achats sont personnels.
  const HINT_COST = 250;
  function soloPoints(ms, bought = 0) {
    const base = 5000 / (1 + Math.max(0, ms) / 600000);
    return Math.max(1, Math.round(base) - HINT_COST * Math.max(0, bought | 0));
  }
  function roundPoints(found) {
    return found ? soloPoints(found.ms + (found.penaltyMs || 0), found.bought) : 0;
  }
  const missionLevel = j => j < 2 ? 1 : j < 4 ? 2 : 3;

  // Point de départ : assez loin pour que le monument ne soit pas dans la première image
  const DIFF = { easy: [0.5, 1.1], normal: [1, 2.2], hard: [2, 4] }; // km au-delà de la distance de photo
  function spawnCandidate(m, diff = 'normal', rnd = Math.random) {
    const [a, b] = DIFF[diff] || DIFF.normal;
    const extra = (a + (b - a) * rnd()) * 1000;
    return destination(m, rnd() * 360, m.r + 150 + extra);
  }
  const spawnOk = (p, m) => distance(p, m) > m.r + 100;

  function roundWinner(host, guest) {
    const diff = roundPoints(host) - roundPoints(guest);
    return diff === 0 ? null : diff > 0 ? 'host' : 'guest';
  }
  function scores(rounds) {
    const s = { host: 0, guest: 0 };
    for (const r of rounds) {
      s.host += roundPoints(r.host);
      s.guest += roundPoints(r.guest);
    }
    return s;
  }

  // Tirage des monuments d'une partie (sans répétition, en évitant les derniers joués)
  function drawMonuments(list, n, recent = [], rnd = Math.random) {
    const pool = list.filter((m) => !recent.includes(m.id));
    const src = pool.length >= n ? pool : list.slice();
    const out = [];
    while (out.length < n && src.length) out.push(src.splice(Math.floor(rnd() * src.length), 1)[0].id);
    return out;
  }

  // Zone de l'indice final : cercle de 400 m qui contient le monument, centre décalé
  function zoneCircle(m, rnd = Math.random) {
    const radius = 400;
    return { center: destination(m, rnd() * 360, rnd() * radius * 0.6), radius };
  }

  // Trajet du joueur : au plus `max` points (le premier et le dernier toujours gardés), pour l'envoyer à l'adversaire
  function simplifyPath(pts, max = 120) {
    if (!Array.isArray(pts) || pts.length <= max) return (pts || []).slice();
    const out = [];
    const step = (pts.length - 1) / (max - 1);
    for (let i = 0; i < max; i++) out.push(pts[Math.round(i * step)]);
    return out;
  }
  // Longueur d'un trajet [[lat, lng], …] en mètres
  function pathLength(pts) {
    let d = 0;
    for (let i = 1; i < (pts || []).length; i++) d += distance({ lat: pts[i - 1][0], lng: pts[i - 1][1] }, { lat: pts[i][0], lng: pts[i][1] });
    return d;
  }

  const fmtDist = (mtr) => (mtr >= 1000 ? `${(Math.round(mtr / 100) / 10).toString().replace('.', ',')} km` : `${Math.round(mtr / 10) * 10} m`);
  const fmtClock = (ms) => { const s = Math.floor(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  // Texte localisé d'un monument : langue demandée, sinon anglais, sinon français
  function txt(obj, lang) { if (!obj) return ''; return obj[lang] != null ? obj[lang] : obj.en != null ? obj.en : obj.fr; }

  const MON = {
    distance, bearing, destination, angleGap, zoomToFov, checkPhoto, HINTS, ROUND_MS, hintsUnlocked, nextHintIn, canAdvanceHint,
    HINT_COST, soloPoints, roundPoints, missionLevel, simplifyPath, pathLength, spawnCandidate, spawnOk, roundWinner, scores, drawMonuments, zoneCircle, fmtDist, fmtClock, txt,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = MON;
  else root.MON = MON;
})(typeof window !== 'undefined' ? window : globalThis);
