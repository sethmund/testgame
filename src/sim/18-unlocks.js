/* nothing is on the list until there is a reason for it to be */
const THINGS = { saw: 1, cabin: 1, barr: 1, farm: 1, camp: 1, gran: 1, mine: 1, works: 1 },
  UN = {
    stilt: (S, c) => S.B.camp > 1 && c.z[2] > 16,
    w0: (S) => S.B.cabin > 0,
    w1: (S) => S.B.barr > 0,
    w2: (S) => S.B.stilt > 0,
    far: (S) => !!S.shun || seen9(S, "far"),
    bath: (S, c) => S.filth > 0.3 && c.z[1] > 70,
    mkt: (S, c) => c.z[1] > 100,
    hall: (S, c) => c.n > 160 && S.B.mkt > 0,
    cist: (S) => S.dry0 > 0 || seen9(S, "cist"),
    hearth: (S) => S.told.cold != null || seen9(S, "hearth"),
    levee: (S) => S.wet0 > 0 || seen9(S, "levee"),
    smoke: (S, c) => (c.n > 60 && (S.told.rot != null || Math.max(...S.hunger) > 0.06)) || seen9(S, "smoke"),
    grave: (S) => S.pol.dead === 0,
    ...Object.fromEntries(
      [0, 1, 2].flatMap((z) => [
        [
          KY[z],
          (S) => S.Tz[z] > capT(S, z) * 0.75 || THINGSIN[z].some((k) => S.un[k] && /lumber yard/.test(locked(S, k))),
        ],
        [
          KS[z],
          (S) =>
            S.B.works > 0 &&
            (S.Iz[z] > capI(S, z) * 0.8 || THINGSIN[z].some((k) => S.un[k] && /iron store/.test(locked(S, k)))),
        ],
      ]),
    ),
    _court: (S) =>
      Math.max(...S.L.court) > 0.07 ||
      !!(S.out && S.out.told && S.out.k === "vow") ||
      S.marks.some((q) => q.k === "vow"),
    _hands: (S, c) => year(S) > 3,
    _pits: (S, c, L) => c.n > 50 && (S.filth > 0.18 || L > 0.12),
    _sick: (S, c, L) => !!(S.out && S.out.told) || S.marks.length > 0 || (L > 0.2 && c.n > 70 && year(S) > 2),
    _grain: (S) => S.made > 0 && year(S) > 1,
    _forge: (S) => year(S) > 2 && S.B.works > 0,
    _dead: (S) => S.pol.dead != null,
  },
  THINGSIN = [0, 1, 2].map((z) =>
    Object.keys(BUILD).filter((k) => BUILD[k].z === z && !/^(yard|store|yd|st\d)/.test(k)),
  ),
  // what each of the three signs puts in people's heads once it has gone far enough, whether or not it means anything
  MINDS = { plague: ["far", "bath"], flood: ["levee", "hearth"], drought: ["cist", "smoke"] },
  seen9 = (S, k) => Object.keys(MINDS).some((f) => MINDS[f].includes(k) && lev9(S, f) > 1),
  // they start carrying without being asked
  cued = (S, k) => S.fate.said > 1 && !S.fate.done && MINDS[S.fate.k].includes(k);
/* what happened that made somebody think of it */
const because = (S, k) => {
  const L = `The ${LEVELS[BUILD[k].z]}`,
    n = BUILD[k].n.toLowerCase();
  // nobody was frozen, flooded or ill yet. Somebody just thought of it
  if (!(k === "levee" ? S.wet0 : k === "cist" ? S.dry0 : k === "hearth" ? S.told.cold != null : k === "far" ? S.shun : 1))
    return `${L} have been talking, and they can build ${/^[aeiou]/.test(n) ? "an " : /s$/.test(n) ? "" : "a "}${n} now.`;
  if (KY.includes(k)) return `${L} are running out of room for lumber. They can build a yard for it now.`;
  if (KS.includes(k)) return `${L} have nowhere left to put iron. They can build a store for it now.`;
  return (
    {
      stilt: "Everybody at the timber camps woke up with wet feet. The Lowlands can build stilt houses now.",
      far: "After what was done with the sick, they want somewhere better to put them. The Midlands can build a sanatorium now.",
      bath: "You can smell the city from the Lowlands. The Midlands can build bathhouses now.",
      mkt: "There are a hundred people in the city and nowhere to buy an onion. The Midlands can build a market now.",
      hall: "The last argument was had in the market, and it took all the stalls with it. The Midlands can build a meeting hall now.",
      cist: "After the dry year, nobody up there will pour water out. The Highlands can build cisterns now.",
      hearth: "People froze in their own beds this winter. The Highlands can build a long hearth now.",
      levee: "After the river came in, they started piling up stones. The Lowlands can build river walls now.",
      smoke:
        S.told.rot != null
          ? "After the grain went black, somebody remembered that fish does not. The Lowlands can build smokehouses now."
          : "They have been hungry, and there are fish in the streams. The Lowlands can build smokehouses now.",
    }[k] || `${L} can build ${/s$/.test(n) ? "" : /^[aeiou]/.test(n) ? "an " : "a "}${n} now.`
  );
};
function unlock(S, c, quiet) {
  const L = Math.max(...Object.values(S.L).flat());
  for (const k in UN)
    if (!S.un[k] && UN[k](S, c, L)) {
      S.un[k] = S.t || 1;
      if (!quiet) {
        (S.new9 = S.new9 || {})[k] = 1;
        if (k[0] !== "_" && !/^w\d|grave/.test(k)) tell(S, because(S, k), "", BUILD[k].z);
      }
    }
}
function openAll(S) {
  for (const k in UN) S.un[k] = S.un[k] || 1;
}
