/* what you said you would do. Somebody always remembers the year */
function promise(S, p) {
  S.prom.push({
    id: ++S.pid,
    t0: S.t,
    due: (Math.floor(S.t / TICKS) + p.yrs + 1) * TICKS - 1,
    base: p.kind === "build" ? S.bk[p.k] || 0 : 0,
    ...p,
  });
  if (p.kind === "build") first5(S, p.k);
}
const dueY = (S, p) => Math.floor(p.due / TICKS) + 1,
  got5 = (S, p) => Math.min(p.n, (S.bk[p.k] || 0) - p.base),
  first5 = (S, k) => {
    const i = S.q.findIndex((o) => o.k === k && !o.paid),
      j = S.q.findIndex((o) => !o.paid && BUILD[o.k].z === BUILD[k].z && !S.prom.some((p) => p.k === o.k));
    if (i > j && j >= 0) {
      const [o] = S.q.splice(i, 1);
      S.q.splice(j, 0, o);
    }
  },
  met5 = (S, p) => (p.kind === "build" ? got5(S, p) >= p.n : p.kind === "turn" ? S.pj[p.z].was : 0);
function kept(S, p) {
  S.prom.splice(S.prom.indexOf(p), 1);
  trust(S, p.z, 9);
  for (const b of [0, 1, 2]) if (b !== p.z) ease(S, p.z, b, 0.8);
  S.word[p.z] = { ok: 1, y: year(S), t: p.t };
  S.deeds.push({ y: year(S), z: p.z, ok: 1, t: `You kept your word to the ${LEVELS[p.z]}: ${p.t}.` });
  S.quiet = 1;
  tell(S, `${S.lead[p.z].n} has crossed something off a list.`, "good", p.z);
  S.quiet = 0;
  note(
    S,
    1.5,
    "You kept your word",
    `The ${LEVELS[p.z]} were promised ${p.t}, and they have it. ${S.lead[p.z].n} has told everybody.`,
    p.z,
    "good",
  );
}
function broke5(S, p) {
  S.prom.splice(S.prom.indexOf(p), 1);
  trust(S, p.z, -13 * TUNE.word);
  if (p.kind === "pay") hurt(S, p.z, p.from, 3, 16);
  S.word[p.z] = { ok: 0, y: year(S), t: p.t };
  if (S.r() < 0.4) S.lead[p.z].temper = 2;
  S.deeds.push({ y: year(S), z: p.z, ok: -1, t: `You broke your word to the ${LEVELS[p.z]}: ${p.t}.` });
  S.quiet = 1;
  tell(S, `The ${LEVELS[p.z]} never got what they were promised.`, "bad", p.z);
  S.quiet = 0;
  note(
    S,
    2,
    "You gave your word",
    `The ${LEVELS[p.z]} were promised ${p.t}. It is year ${year(S)}, and ${S.lead[p.z].n} is not shouting, which is worse.`,
    p.z,
    "bad",
  );
}
function payUp(S, id) {
  const p = S.prom.find((q) => q.id === id);
  if (!p || p.kind !== "pay" || held9(S, p.g, p.from) < p.n) return false;
  put9(S, p.g, p.from, -p.n);
  put9(S, p.g, p.z, p.n);
  kept(S, p);
  return true;
}
