/* the three of them, one above another, and how things stand between each pair */
const MOOD = [
    ["easy", 0],
    ["wary", 14],
    ["strained", 30],
    ["bitter", 50],
    ["at the edge", 66],
  ],
  state = (i) => {
    const [a, b] = PAIRS[i],
      g = Math.max(grudge(S, a, b), grudge(S, b, a));
    if (!S.lost[a] && !S.lost[b] && !way(S, a, b)) return { t: "path shut", g: 100 };
    return S.pact[i].on ? { t: MOOD.filter((m) => g >= m[1]).pop()[0], g } : { t: "no deal", g: 100 };
  };
function triad(c) {
  const N = [
      [62, 21],
      [62, 105],
      [62, 189],
    ],
    E = ["M62 48V86", "M62 132V170", "M112 26C166 48 166 162 112 186"],
    AT = [
      [62, 67],
      [62, 151],
      [160, 105],
    ];
  let s =
    '<svg viewBox="0 0 200 218" aria-hidden="true" font-family="\'Libre Caslon Text\',Georgia,serif" fill="var(--ink)">';
  E.forEach((d, i) => {
    const q = state(i),
      off = !S.pact[i].on || !way(S, ...PAIRS[i]),
      red = q.g >= 50;
    s += `<path d="${d}" fill="none" stroke="${red ? "var(--red)" : "var(--ink)"}" stroke-width="${off ? 2.4 : 1.4 + q.g / 13}" ${off ? 'stroke-dasharray="3 7"' : ""}/>`;
  });
  N.forEach(([x, y], z) => {
    const m = months(S, c, z);
    s += `<rect x="${x - 50}" y="${y - 19}" width="100" height="46" fill="var(--card)" stroke="var(--ink)" stroke-width="1.4"/><text x="${x}" y="${y - 2}" text-anchor="middle" font-size="16.5" font-family="'IM Fell English',Georgia,serif">${LEVELS[z]}</text><text x="${x}" y="${y + 13}" text-anchor="middle" font-size="12.5" ${m < 2 ? 'fill="var(--red)"' : ""}>${m < 0.6 ? "no food" : `food, ${Math.round(m)} mo`}</text><path d="M${x - 43} ${y + 20.5}h86" stroke="var(--ink)" stroke-opacity=".22" stroke-width="5"/><path d="M${x - 43} ${y + 20.5}h${(0.86 * S.stand[z]).toFixed(1)}" stroke="${S.stand[z] < 32 ? "var(--red)" : "var(--ink)"}" stroke-width="5"/>`;
  });
  s += "</svg>";
  return (
    s +
    AT.map(([x, y], i) => {
      const q = state(i);
      return `<button type="button" data-pair="${i}" class="tie${q.g >= 50 ? " bad" : ""}" style="left:${x / 2}%;top:${(y / 218) * 100}%" aria-label="${LEVELS[PAIRS[i][0]]} and ${LEVELS[PAIRS[i][1]]}: ${q.t}">${q.t}</button>`;
    }).join("")
  );
}
const MANY = {
  mine: "Mines",
  saw: "Sawmills",
  far: "Sanatoriums",
  bath: "Bathhouses",
  mkt: "Markets",
  hall: "Meeting halls",
  cist: "Cisterns",
  hearth: "Long hearths",
  levee: "River walls",
  smoke: "Smokehouses",
  yard: "Lumber yards",
  store: "Iron stores",
  barr: "Barracks",
  cabin: "Cabins",
  stilt: "Stilt houses",
  works: "Works",
  farm: "Farms",
  camp: "Timber camps",
  gran: "Granaries",
};
const lack = (k, c) => {
  const q = waiting(S, k),
    z0 = Math.max(0, c.w[0] - S.B.mine * 25);
  return {
    mine:
      (S.ob ?? 1) < 0.85
        ? `The works are getting ${Math.round((S.ob ?? 1) * 100)}% of the ore they want`
        : z0 > 12
          ? `${z0} up there with nothing to dig`
          : "",
    bath: S.filth > 0.45 && c.z[1] > 110 && S.bathd < 0.45 ? "You can smell the barracks from the bridge" : "",
    mkt: c.z[1] > 130 && S.mktd < 0.35 ? "There is nowhere to put the food down but the street" : "",
    ...Object.fromEntries(
      [0, 1, 2].flatMap((z) => {
        const L = KINDS.filter((q) => BUILD[q].z === z && q !== "smoke" && q !== "levee").map(
            (q) => locked(S, q) || "",
          ),
          t = L.some((q) => /lumber yard/.test(q)),
          i = L.some((q) => /iron store/.test(q));
        return [
          [
            KY[z],
            t && S.Tz[z] > capT(S, z) * 0.6
              ? "Nothing bigger can go up until there is somewhere to put the lumber"
              : "",
          ],
          [
            KS[z],
            S.B.works && i && S.Iz[z] > capI(S, z) * 0.5
              ? "Nothing bigger can go up until there is somewhere to put the iron"
              : z === 1 && S.B.works && S.Iz[1] > capI(S, 1) * 0.94
                ? "There is nowhere to put any more iron"
                : "",
          ],
        ];
      }),
    ),
    saw:
      S.Rw[1] > capR(S, 1) * 0.6 && S.Tz[1] < capT(S, 1) * 0.5 ? "Timber is piling up faster than they can saw it" : "",
    camp: (S.sawn ?? 1) < 0.35 && S.Rw[1] < 8 && S.Rw[2] < 8 ? "The saws have nothing to cut" : "",
    far:
      S.pol.sick === 2 && S.far < 1
        ? "The sick are in shacks"
        : S.un.far && c.n > 60 && S.far < c.n * 0.09
          ? `Beds for ${Math.round((100 * S.far) / c.n)} in every hundred`
          : "",
    ...Object.fromEntries(
      [0, 1, 2].map((z) => [
        HOME[z],
        S.empty[z] > 24
          ? `${fmt(S.empty[z])} beds nobody will walk to, and ${fmt(S.shk[z])} in ${OWN[z]}`
          : z === 1 && S.shk[z] > c.z[z] * 0.25 + 8
            ? `${fmt(Math.min(S.shk[z], c.z[z]))} are living in shacks`
            : z === 2 && S.t / TICKS - (S.wet0 ?? -99) < 4 && S.shsh[2] > 0.5
              ? `${fmt(S.shk[2])} in huts on the ground, and it has been over it lately`
              : z === 0 && S.t - (S.told.cold ?? -999) < TICKS * 4 && S.shsh[0] > 0.4
                ? `${fmt(S.shk[0])} in turf houses, and they are freezing`
                : "",
      ]),
    ),
    works:
      (S.strain ?? 1) < 0.9 ? `They make ${Math.round((S.strain ?? 1) * 100)}% of the tools that were promised` : "",
    farm: c.w[2] > S.B.farm * 36 ? `${fmt(c.w[2] - S.B.farm * 33)} hands with no ground` : "",
    gran: S.spoilt && S.t - S.spoilt < TICKS * 2 ? "Grain is going bad for want of a floor" : "",
  }[k];
};
const buildLine = () => {
  const o = S.q[0],
    c = count(S);
  if (!o) {
    const k = KINDS.filter((x) => lack(x, c)).length;
    return k ? `${k} ${k > 1 ? "things" : "thing"} they are short of` : "Nothing going up";
  }
  return `${BUILD[o.k].n}${o.paid ? ` ${Math.round(o.p * 100)}%` : o.wait ? `, waiting for ${o.wait}` : ", not started"}${S.q.length > 1 ? `, and ${S.q.length - 1} more` : ""}`;
};
const ACT = { farm: "Farm", camp: "Timber camp", clear: "Clear some woods" };
/* what each thing looks like, as the map would draw it */
const pic9 = (d) =>
  `<svg viewBox="0 0 52 46" aria-hidden="true" fill="#fbfbf7" stroke="#1b2432" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const SIGN9 = {
  saw: pic9(
    '<path d="M18 41V24l14-9 15 9v17z"/><circle cx="13" cy="29" r="10"/><path d="M13 19l2 5M23 29l-5 2M13 39l-2-5M3 29l5-2M20 22l-3 4M6 36l3-4M6 22l4 3M20 36l-4-3" fill="none"/><circle cx="13" cy="29" r="2" fill="#1b2432"/><path d="M24 41v-9h16v9M24 36h16" fill="#f2e2bd"/>',
  ),
  grave: pic9(
    '<path d="M4 41h44M10 41V26h8v15M10 26q4-6 8 0M23 41V20h8v21M27 12v16M23 17h8M37 41V28h7v13M37 28q3.500-5 7 0"/><path d="M13 32h2M26 33h2M40 34h2" fill="none"/>',
  ),
  barr: pic9(
    '<path d="M4 41V21h44v20zM4 21l5-8h34l5 8zM13 13V6h4v7M34 13V6h4v7"/><path d="M9 41V31h5v10M20 41V31h5v10M31 41V31h5v10M42 26h3M9 26h5M20 26h5M31 26h5" fill="none"/>',
  ),
  cabin: pic9(
    '<path d="M5 41V26h42v15zM2 27 10 14h32l8 13z"/><path d="M5 31h42M5 36h42" fill="none" stroke-width="1"/><path d="M12 41v-9h5v9M24 41v-9h5v9M36 41v-9h5v9" fill="#1b2432"/><path d="M15 14V7h4v7M33 14V7h4v7"/>',
  ),
  stilt: pic9(
    '<path d="M12 24V14h28v10zM8 15 26 3l18 12z"/><path d="M8 24h36M13 24v17M26 24v17M39 24v17" fill="none"/><path d="M3 36q4-3 8 0t8 0 8 0 8 0 8 0 6 0" fill="none" stroke="#286688"/>',
  ),
  well: pic9(
    '<path d="M9 28v9c0 6 22 6 22 0v-9"/><ellipse cx="20" cy="28" rx="11" ry="4.500" fill="#9cc6d8"/><path d="M8 28V8M8 9l19 4M24 12v13" fill="none"/><path d="M36 41V20l5-4 6 4v21z"/><path d="M39.500 41V28h4v13" fill="#1b2432"/>',
  ),
  works: pic9(
    '<path d="M20 41V23l9-6v6l9-6v6l9-6v24z"/><path d="M24 17V4h5v13"/><circle cx="12" cy="31" r="9.500"/><path d="M12 21.500v19M2.500 31h19M5.300 24.300l13.400 13.400M18.700 24.300 5.300 37.700" fill="none"/><path d="M2 43h20" stroke="#286688"/><path d="M29 41v-8h6v8" fill="#1b2432"/>',
  ),
  mine: pic9(
    '<path d="M2 41C6 18 18 6 27 6s20 14 23 35z"/><path d="M17 41V24h18v17z" fill="#1b2432"/><path d="M13 23h26" stroke-width="4"/>',
  ),
  far: pic9(
    '<path d="M4 41V24h14V13h16v11h14v17z"/><path d="M26 16v7M22.500 19.500h7" stroke="#a8261c" stroke-width="2.600"/><path d="M8 41V30h4v11M40 41V30h4v11M19 41V30h4v11M29 41V30h4v11" fill="none"/>',
  ),
  bath: pic9(
    '<path d="M5 41V24h42v17zM5 24q21-19 42 0"/><path d="M11 41v-9q3-4 6 0v9M23 41v-9q3-4 6 0v9M35 41v-9q3-4 6 0v9" fill="#9cc6d8"/><path d="M17 10q-3-3 0-6M26 8q-3-3 0-6M35 10q-3-3 0-6" fill="none"/>',
  ),
  cist: pic9(
    '<path d="M8 20v17c0 7 36 7 36 0V20"/><ellipse cx="26" cy="20" rx="18" ry="7" fill="#9cc6d8"/><path d="M14 11q3-4 0-7M26 10q3-4 0-7M38 11q3-4 0-7" fill="none" stroke="#286688"/>',
  ),
  hearth: pic9(
    '<path d="M4 41V26h44v15zM2 27 12 15h28l10 12z"/><path d="M21 15V4h10v11"/><path d="M20 41v-8q6-7 12 0v8z" fill="#1b2432"/><path d="M26 39q-4-3 0-7 4 4 0 7z" fill="#d9743a" stroke="none"/>',
  ),
  levee: pic9(
    '<path d="M3 34 12 18h28l9 16z"/><path d="M8 26h36M18 18v8M30 18v8M14 26v8M26 26v8M38 26v8" fill="none"/><path d="M2 41q6-4 12 0t12 0 12 0 12 0" fill="none" stroke="#286688"/>',
  ),
  smoke: pic9(
    '<path d="M12 41V22l14-10 14 10v19z"/><path d="M12 28h28M12 34h28" fill="none" stroke-width="1"/><path d="M22 41v-9h8v9" fill="#1b2432"/><path d="M20 12q-4-4 0-8M27 9q-4-4 0-7M34 13q-4-4 0-8" fill="none"/>',
  ),
  mkt: pic9(
    '<path d="M4 22 12 8h28l8 14zM7 22v19M45 22v19M20 22v19M32 22v19"/><path d="M4 22q5 7 11 0 5 7 11 0 5 7 11 0 5 7 11 0" fill="#f0e2b4"/><path d="M9 41v-7h9v7zM34 41v-7h9v7z" fill="#e2cda3"/>',
  ),
  hall: pic9(
    '<path d="M6 41V24h40v17zM3 24 26 11l23 13zM22 13V5h8v8"/><path d="M22 41V31h8v10" fill="#1b2432"/><path d="M12 30v5M17 30v5M35 30v5M40 30v5" fill="none"/>',
  ),
  gran: pic9(
    '<path d="M8 36V15h36v21z"/><path d="M4 17 26 5l22 12z"/><path d="M10 35v-8h10v8zM21 35v-8h10v8zM32 35v-8h10v8zM10 26v-7h10v7zM21 26v-7h10v7z" fill="#ecc558"/><path d="M12 36v5M40 36v5M26 36v5" fill="none"/>',
  ),
  yard: pic9(
    '<path d="M6 41V20M46 41V20" fill="none"/><circle cx="14" cy="35" r="5.500" fill="#f2e2bd"/><circle cx="26" cy="35" r="5.500" fill="#f2e2bd"/><circle cx="38" cy="35" r="5.500" fill="#f2e2bd"/><circle cx="20" cy="25" r="5.500" fill="#f2e2bd"/><circle cx="32" cy="25" r="5.500" fill="#f2e2bd"/><circle cx="26" cy="15" r="5.500" fill="#f2e2bd"/>',
  ),
  store: pic9(
    '<path d="M4 15 10 6h32l6 9z"/><path d="M8 41V15M44 41V15" fill="none"/><path d="M11 41l2-7h7l2 7zM21 41l2-7h7l2 7zM31 41l2-7h7l2 7zM16 33l2-7h7l2 7zM26 33l2-7h7l2 7z" fill="#93a1ab"/>',
  ),
  farm: pic9(
    '<path d="M4 34c2-13 12-20 24-20s20 8 20 17-10 11-22 11S3 41 4 34z" fill="#f0e2b4"/><path d="M9 38c8-9 22-15 34-14M17 41c8-7 18-11 29-11M6 31c7-7 16-12 27-13" fill="none"/><path d="M15 27v-9m-3 3 3 3 3-3M34 36v-9m-3 3 3 3 3-3" fill="none"/>',
  ),
  camp: pic9(
    '<path d="M15 26 7 26 13 17 9 17 17 4 25 17 21 17 27 26z"/><path d="M17 26v8" fill="none"/><path d="M28 41V30l8-7 8 7v11z"/><path d="M34 41v-7h4v7" fill="#1b2432"/><circle cx="8" cy="38" r="3.500"/><circle cx="15" cy="38" r="3.500"/><circle cx="22" cy="38" r="3.500"/>',
  ),
  clear: pic9(
    '<path d="M6 41v-7h9v7zM21 41v-6h8v6zM37 41v-8h9v8z"/><path d="M14 26 32 8" stroke-width="3.500"/><path d="M28 5c5-3 12 0 14 6l-7 6c-1-4-4-7-9-7z"/>',
  ),
};
const signOf = (k) =>
  SIGN9[k[0] === "w" && k.length === 2 ? "well" : KY.includes(k) ? "yard" : KS.includes(k) ? "store" : k];
Object.assign(SIGN9, {
  _court: pic9(
    '<path d="M26 44C6 30 6 12 16 9q7-1 10 7 3-8 10-7c10 3 10 21-10 35z" fill="#e2a3a0"/><path d="M15 22l4 4M19 20l3 4M31 24l4-4M33 28l3-3"/>',
  ),
  _vow: pic9(
    '<circle cx="19" cy="29" r="12" fill="none" stroke-width="3"/><circle cx="33" cy="29" r="12" fill="none" stroke-width="3"/><path d="M15 15l4-8 4 8z" fill="#e2a3a0"/>',
  ),
  _quick: pic9(
    '<path d="M14 42V24q-6-3-5-9 4 0 7 5V6q3-4 5 0v11V4q3-4 5 0v13V6q3-3 5 0v13l2-8q4-2 4 2l-3 16q-1 8-6 13z"/>',
  ),
  _rye: pic9(
    '<path d="M8 34q-2-14 12-18 4-10 14-7l9 4-8 2q0 13-12 17l-3 9M24 32l2 9" /><circle cx="34" cy="13" r="1.500" fill="#1b2432"/><path d="M8 34q8 2 14-6" fill="none"/>',
  ),
  _bell: pic9(
    '<path d="M10 34q5-4 5-14c0-14 22-14 22 0q0 10 5 14zM26 10V5"/><path d="M22 35q4 7 8 0" fill="#1b2432"/>',
  ),
  _dregs: pic9('<path d="M12 12h28l-4 22H16zM9 40h34"/><path d="M24 34q-4 4 0 6h6" fill="none" stroke="#286688"/>'),
  _gold: pic9(
    '<path d="M4 24q22-22 44 0-22 20-44 0z" fill="#ecd27a"/><circle cx="26" cy="23" r="8" fill="#fbfbf7"/><circle cx="26" cy="23" r="3.500" fill="#1b2432"/>',
  ),
  _third: pic9('<path d="M34 6a19 19 0 1 0 8 27A16 16 0 0 1 34 6z"/><path d="M41 10v6M46 14v6M41 22v6" fill="none"/>'),
  _moth: pic9(
    '<path d="M26 12q-14-10-21 1 0 12 13 13-7 8 1 13 7-3 7-13 0 10 7 13 8-5 1-13 13-1 13-13-7-11-21-1z"/><path d="M26 10v26M26 10l-5-7M26 10l5-7" fill="none"/>',
  ),
  _glass: pic9('<path d="M13 5h26l-4 36H17z"/><path d="M15 20h22l-2 20H17z" fill="#9cc6d8"/>'),
  _kneel: pic9(
    '<circle cx="23" cy="9" r="5.500" fill="#1b2432"/><path d="M23 15q-6 4-5 14l-6 12h26v-5H24l2-9 10 3 2-4-11-6q0-4-4-5z" fill="#1b2432"/>',
  ),
  _thorn: pic9(
    '<path d="M6 40Q22 34 24 22T44 6" fill="none" stroke-width="3"/><path d="M14 36l-3-9 8 5M23 26l-10-5 10-2M27 16l-3-10 8 6M20 31l11 1-7-7M31 12l11 5-5-9"/>',
  ),
  _lodger: pic9(
    '<path d="M8 42V12l18-8 18 8v30z"/><path d="M18 36V18h16v18z" fill="#1b2432"/><circle cx="26" cy="25" r="3.500" stroke="none"/><path d="M20 36q6-9 12 0z" stroke="none"/>',
  ),
  _ember: pic9('<path d="M26 4q14 14 10 26-3 11-10 11T16 30Q14 20 22 16q-1 6 3 7 4-8 1-19z" fill="#e8a06a"/>'),
  _flood: pic9(
    '<path d="M22 26V10l-8 6h24l-8-6v16"/><path d="M8 26h36l-6 9H14z"/><path d="M2 41q6-4 12 0t12 0 12 0 12 0" fill="none" stroke="#286688"/>',
  ),
  _drought: pic9(
    '<circle cx="26" cy="15" r="9" fill="#ecc558"/><path d="M3 41h46M10 41l5-7 8 3 6-6 7 5 6-3" fill="none"/>',
  ),
  _winter: pic9('<path d="M26 4v38M9 13l34 20M43 13 9 33M20 7l6 6 6-6M20 39l6-6 6 6" fill="none"/>'),
  _blight: pic9(
    '<path d="M26 42V8M26 14q-9-1-10-9M26 14q9-1 10-9M26 23q-10-1-11-9M26 23q10-1 11-9M26 32q-10-1-11-9M26 32q10-1 11-9" fill="#93a1ab"/>',
  ),
  _plague: pic9(
    '<path d="M18 40V20h16v20zM16 20l4-7h12l4 7zM26 13V6M14 42h24"/><path d="M21 25l10 10M31 25 21 35" fill="none"/>',
  ),
});
