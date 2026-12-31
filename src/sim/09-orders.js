// what has to be standing before anybody will hear of it
const NEED = {
  store: [["works", 1]],
  st0: [["works", 1]],
  st2: [["works", 1]],
  stilt: [["camp", 2]],
  works: [["mine", 1]],
  far: [
    ["works", 2],
    ["w1", 1],
  ],
  bath: [
    ["w1", 2],
    ["barr", 3],
  ],
  mkt: [
    ["gran", 2],
    ["barr", 4],
  ],
  hall: [["mkt", 1]],
  cist: [
    ["mine", 2],
    ["cabin", 1],
  ],
  hearth: [["cabin", 2]],
  levee: [["farm", 3]],
  smoke: [
    ["camp", 2],
    ["gran", 2],
  ],
};
const NTH = ["", "a", "a second", "a third", "a fourth"],
  locked = (S, k) => {
    const C = cost(S, k),
      z9 = BUILD[k].z,
      Y = [capT(S, z9), capI(S, z9)];
    if (C.t + 2 > Y[0]) return `It takes ${C.t} lumber. First, room for it in a lumber yard`;
    if (C.i > Y[1]) return `It takes ${C.i} iron. First, room for it in an iron store`;
    const m = (NEED[k] || []).filter(([b, n]) => S.B[b] < n);
    return m.length
      ? `First, ${m.map(([b, n]) => `${NTH[n]} ${BUILD[b].well ? `${LEVELS[BUILD[b].z].slice(0, -1)} well` : { cabin: "row of cabins", stilt: "yard of stilt houses" }[b] || BUILD[b].n.toLowerCase()}`).join(" and ")}`
      : "";
  };
const waiting = (S, k) => S.q.filter((o) => o.k === k).length;
function noBuild(S, k, at) {
  const z = BUILD[k].z;
  if (!S.un[k]) return "Nobody has thought of that yet";
  if (k === "hall" && (S.B.hall || S.q.some((o) => o.k === "hall"))) return "They have one";
  {
    const l = locked(S, k);
    if (l) return l;
  }
  if (S.lost[z]) return `The ${LEVELS[z]} are not listening`;
  if (S.q.filter((o) => BUILD[o.k].z === z).length >= 12) return "That is enough to be going on with";
  return at ? fit(S, k, at) : "";
}
function order(S, k, at) {
  at = at || auto(S, k);
  if (!at || noBuild(S, k, at)) return false;
  if (k === "farm") {
    const p = patchAt(S, at.x, at.y);
    if (p && p.s === "o") at = { ...at, x: p.x, y: p.y };
  }
  const C9 = cost(S, k);
  S.q.push({
    k,
    C: C9,
    at: { x: Math.round(at.x * 10) / 10, y: Math.round(at.y * 10) / 10, a: at.a || 0 },
    p: 0,
    paid: 0,
  });
  if (S.prom.some((p) => p.k === k)) first5(S, k);
  return true;
}
function pull(S, p) {
  gone8(S, p);
  S.Tz[BUILD[p.k].z] += BUILD[p.k].t * 0.3;
}
function cancel(S, i) {
  const o = S.q[i];
  if (!o) return;
  if (o.paid) {
    S.Tz[BUILD[o.k].z] += (o.ct || 0) * 0.7;
    S.Iz[BUILD[o.k].z] += (o.ci || 0) * 0.7;
  }
  S.q.splice(i, 1);
}
