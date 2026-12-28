// One day in the canyon, in order. Also a new game.
import { B } from "../data/buildings.js";
import { FL } from "../data/deals.js";
import { REQ } from "../data/forks.js";
import { G } from "../data/levels.js";
import { bad, build } from "./building.js";
import { CAL, END, now, wet, year } from "./calendar.js";
import { cards, chapter } from "./choices.js";
import { diary } from "./epi.js";
import { filth } from "./filth.js";
import { flood, storms } from "./flood.js";
import { gnats } from "./gnats.js";
import { deal, illness } from "./illness.js";
import { barred, oldWays, traffic } from "./paths.js";
import { folk, grown, pop, ppl, settleHomes, soul } from "./people.js";
import { road } from "./road.js";
import { SEEP, capF, capW, heldBack, live, needF, needW, step } from "./stores.js";
import { broke, endSeason, openSit, rise } from "./table.js";
import { traders } from "./trade.js";
import { chose, thinking, upkeep } from "./troubles.js";
import { T, belief, moods, say } from "./trust.js";
import { at3, clamp, rnd } from "./util.js";
import { driven, farm, work } from "./work.js";

function start(seed) {
  const S = {
    v: 2,
    seed: seed | 0,
    r: seed | 0,
    id: 1,
    day: 0,
    ci: 0,
    ppl: [],
    dead: [],
    b: [],
    cut: [],
    st: [
      { f: 16, w: 0, t: 20, i: 3, o: 12, c: 0, m: 7 },
      { f: 14, w: 4, t: 38, i: 5, o: 8, c: 3, m: 6 },
      { f: 92, w: 5, t: 24, i: 2, o: 0, c: 0, m: 9 },
    ],
    R: 18,
    cap: 60,
    dams: 0,
    tr: [58, 56, 54],
    reg: [
      [0, 0.2, -1.2],
      [0, 0, 0.5],
      [-0.4, 0.8, 0],
    ],
    aware: 22,
    bel: [
      [0.3, 0.45, 0.25],
      [0.3, 0.25, 0.45],
      [0.35, 0.4, 0.25],
    ],
    muck: [0.05, 0.1, 0.1],
    soil: 0.05,
    slag: 0,
    ash: {},
    rotZ: [0, 0, 0],
    grewZ: [0, 0, 0],
    trader: null,
    nextTrade: 0,
    foul: [0, 0.05, 0.08],
    hz: [0, 0, 0],
    th: [0, 0, 0],
    tool: [1, 1, 1],
    hands: [0, 0, 0],
    eff: [1, 1, 1],
    crop: 0,
    terms: {},
    last: {
      w: {
        lh_f: 2,
        lm_f: 2,
        lh_t: 1,
        lm_t: 1,
        hm_o: 2,
        mh_m: 2,
        ml_m: 2,
        hl_w: 1,
        hm_w: 1,
      },
      d: {
        lh_f: 2,
        lm_f: 2,
        lh_t: 1,
        lm_t: 1,
        hm_w: 2,
        hl_w: 1,
        hm_o: 2,
        mh_m: 2,
        ml_m: 2,
      },
    },
    kept: {},
    custom: {},
    fail: {},
    sit: null,
    away: [0, 0, 0],
    req: null,
    seen: {},
    m: {
      f: 1,
      t: 1,
      i: 1,
      evap: 1,
      rain: 1,
      muck: 1,
      soil: 1,
      k: 1,
    },
    jobs: {
      care: 1,
      clean: 1,
      night: 0,
      wood: 1,
    },
    flood: 0,
    pools: 0,
    storms: [],
    ref: 0,
    carr: 0,
    log: [],
    news: [],
    over: null,
    ch: 0,
    ahead: 0,
    draw: 0,
    waiting: null,
    came: 0,
    born: 0,
    party: null,
    lastCard: 0,
    said: [],
    hist: [],
    dry: 0,
    moved: {},
    haul: { "01": 0.7, "02": 0.7, 12: 0.7 },
    shutR: [0, 0],
    lost: { grain: 0, flood: 0, drowned: 0, thirst: 0 },
    ideas: { done: [], on: null, who: {}, open: {}, fresh: [], pitch: null, next: 0 },
  };
  S.sk = deal(S);
  S.deck = Object.keys(REQ).sort(() => rnd(S) - 0.5);
  const P = (k, x, y) => {
    for (let r = 0; r < 9; r += 0.5)
      for (let a = 0; a < 14; a++) {
        const X = x + Math.cos(a * 0.45) * r,
          Y = y + Math.sin(a * 0.45) * r;
        if (!bad(S, k, X, Y)) return build(S, k, X, Y, 1);
      }
  };
  P("gate", 33.9, 74.4);
  P("home", 28, 17);
  P("home", 24, 37);
  P("home", 22, 49);
  P("home", 17, 54);
  P("field", 13, 50);
  P("field", 10, 56);
  for (const [z, n] of [
    [0, 4],
    [1, 7],
    [2, 8],
  ]) {
    const ages = [31, 28, 34, 30, 24, 22, 58, 40, 36, 19, 26, 45, 33, 27, 21],
      cpl = 1;
    for (let i = 0; i < n; i++)
      soul(S, z, ages[i], {
        sex: i < cpl * 2 ? (i % 2 ? "f" : "m") : null,
      });
    const l = ppl(S, z);
    for (let i = 0; i < cpl; i++) {
      const a = l[i * 2],
        b = l[i * 2 + 1];
      a.sp = b.id;
      b.sp = a.id;
      for (let j = 0; j < 1; j++)
        soul(S, z, (3 + rnd(S) * 6) | 0, {
          ma: b.id,
          pa: a.id,
        });
    }
  }
  settleHomes(S);
  for (const p of S.ppl) {
    const h = S.b.find((b) => b.id === p.home);
    p.x = h.x;
    p.y = h.y + 1;
  }
  storms(S);
  oldWays(S);
  return S;
}

function daily(S) {
  const w = wet(S),
    n = now(S),
    y = year(S),
    d = n.d | 0,
    st = S.st,
    P = at3((z) => pop(S, z)),
    sickn = [0, 0, 0],
    hd = [0, 0, 0];
  for (const p of S.ppl) {
    if (p.held) continue;
    if (p.ill && p.ill.up) {
      sickn[p.z]++;
      continue;
    }
    // anybody over seven carries something
    if (p.age > 6) hd[p.z] += p.age > 55 ? 0.6 : grown(p) ? 1 : 0.4;
  }
  const care = [0, 0, 0],
    clean = [0, 0, 0];
  for (let z = 0; z < 3; z++) {
    const c = Math.min(hd[z] * 0.5, sickn[z] * 0.3 * S.jobs.care),
      m = hd[z] * 0.06 * S.jobs.clean + (z === 1 && S.terms.ml_c ? hd[1] * 0.1 : 0);
    care[z] = c;
    clean[z] = m;
    hd[z] -= c + m;
    S.eff[z] =
      clamp(0.6 + S.tr[z] * 0.0085, 0.65, 1.1) *
      (0.55 + 0.45 * S.tool[z]) *
      (1 - 0.4 * S.hz[z]) *
      (1 - 0.5 * S.th[z]) *
      (S.holiday > S.day ? 0.1 : 1);
    hd[z] = Math.max(0, hd[z]) * S.eff[z];
  }
  S.hands = hd;
  S.careN = care;
  S.sickn = sickn;
  for (const b of S.b)
    if (b.work > 0) {
      b.work -= 0.5 + hd[b.z] / 9;
      if (b.work <= 0 && B[b.k].beds) settleHomes(S);
      if (b.work <= 0 && b.k === "stilt") T(S, 2, 3);
    }
  // the reservoir
  const inW = w ? 5.4 * S.rain : SEEP + 0.1,
    own = needW(S, 0);
  S.R += inW - own - (w ? 0 : 0.1 * S.m.evap);
  const roof = S.cap * (w && S.terms.hl_k ? 0.75 : 1);
  if (S.R > roof) S.R = roof;
  if (S.R < 0) {
    S.R = 0;
    S.th[0] = Math.min(1, S.th[0] + 0.08);
  } else S.th[0] = Math.max(0, S.th[0] - 0.15);
  // what was agreed goes up and down the ramps
  S.moved = {};
  // closed steps: nothing is broken, it is only not coming, and everybody knows whose doing that is
  S.shutR.forEach((v, n) => {
    if (v === 1) for (const z of n ? [1, 2] : [0, 1]) T(S, z, belief(S, z) === 1 ? 0.02 : -0.09);
  });
  const wn = at3((z) => needW(S, z)),
    fn = at3((z) => needF(S, z));
  for (const k in S.terms) {
    const [a, b, g] = FL[k],
      u = S.terms[k];
    if (!G[g] || (g === "w" && w) || (g !== "w" && barred(S, a, b))) continue;
    const m = step(S, k, u);
    if (g === "w") {
      const av = Math.max(0, S.R - heldBack(S)),
        m2 = Math.min(m, av, capW(S, b) - st[b].w + needW(S, b));
      if (av < m * 0.5) broke(S, k);
      else {
        S.R -= Math.max(0, m2);
        st[b].w += Math.max(0, m2);
        S.moved[k] = m2;
      }
    } else {
      const keep = g === "f" ? needF(S, a) * (n.wet ? 10 : 14) : 0,
        full = g === "f" ? capF(S, b) * 1.1 : g === "t" ? 90 : g === "o" ? 60 : 40,
        h = Math.min(m, Math.max(0, st[a][g] - keep));
      if (h < m * 0.4) broke(S, k);
      if (st[b][g] < full) {
        st[a][g] -= h;
        st[b][g] += h;
        S.moved[k] = h;
        // the wheels get more boards out of the same tree
        if (g === "t" && b === 1 && live(S, "saw").some((b) => driven(S, b))) st[1].t += h * 0.5;
      }
    }
  }
  // water at each level
  for (const z of [1, 2]) {
    const c = capW(S, z);
    if (w) st[z].w = Math.min(c, st[z].w + wn[z] + 3 + live(S, "cist", z).length * 2);
    else if (z === 2)
      st[2].w = Math.min(c, st[2].w + Math.min(live(S, "well").length * 0.11 + (S.spring ? 0.9 : 0), 2.4));
    st[z].w -= wn[z];
    if (st[z].w < 0) {
      st[z].w = 0;
      S.th[z] = Math.min(1, S.th[z] + 0.06);
    } else S.th[z] = Math.max(0, S.th[z] - 0.12);
  }
  // work
  S.turn = w || ((S.terms.hm_w || 0) >= 2 && S.R > 1) ? 1 : 0;
  S.needW2 = wn[2];
  const { cut, dug, made, used } = work(S),
    grew = farm(S, w);
  if (w && n.left <= 1.01) {
    say(S, `Harvest: ${Math.round(S.crop)} food into the Lowlands.`, "good");
    st[2].f += S.crop;
    S.crop = 0;
  }
  const tr = live(S, "terr").length;
  st[0].f += tr * (w ? 0.14 : S.R > 20 ? 0.09 : 0);
  if (tr && !w) S.R = Math.max(0, S.R - tr * 0.04);
  S.rotZ = [0, 0, 0];
  S.grewZ = [tr * (w ? 0.14 : S.R > 20 ? 0.09 : 0), 0, grew];
  for (let z = 0; z < 3; z++) {
    st[z].f -= fn[z];
    const c = capF(S, z);
    if (st[z].f > c) st[z].f -= (st[z].f - c) * 0.035;
    if (w && !live(S, "gran", z).length) {
      const gone = st[z].f * (live(S, "shed", z).length ? 0.0042 : 0.0065) * (chose(S, "smoke") ? 0.3 : 1);
      st[z].f -= gone;
      S.lost.grain += gone;
      S.rotZ[z] = gone;
    }
    if (st[z].f <= 0) {
      st[z].f = 0;
      S.hz[z] = Math.min(1, S.hz[z] + 0.06);
    } else S.hz[z] = Math.max(0, S.hz[z] - 0.1);
  }
  S.rate = {
    cut,
    dug,
    grew,
    made,
    used,
  };
  // filth. In the dry it piles up. The first rain moves it
  filth(S, clean, w, d);
  // storms
  for (const s of S.storms) if (s.d === (S.day | 0)) flood(S, s.v);
  if (S.flood && S.flood <= S.day) {
    S.flood = 0;
    S.pools = Math.min(1.4, S.pools + 0.5 + (S.lastFlood || 0) * 0.5);
    if (S.ref) {
      S.ref = 0;
      say(S, "The Lowlands have gone home.");
    }
  }
  S.pools = Math.max(0, S.pools - (w ? 0.004 : 0.011));
  gnats(S, w);
  illness(S, care, sickn, P);
  diary(S);
  folk(S);
  moods(S, P, sickn);
  road(S);
  traders(S);
  traffic(S);
  upkeep(S);
  if (S.th.some((v) => v > 0.2)) S.lost.thirst++;
  thinking(S);
  chapter(S);
  if (!S.over) cards(S);
}

export function tick(S, dt) {
  if (S.over) return;
  const a = S.day | 0;
  S.day += dt;
  for (let d = a + 1; d <= (S.day | 0); d++) {
    const k = S.day;
    S.day = d;
    const c = CAL[S.ci];
    if (d >= c.s + c.n) {
      if (S.sit) rise(S);
      endSeason(S);
      const wasWet = c.wet;
      if (!wasWet)
        S.yr = {
          y: c.y,
          p: S.ppl.length,
        };
      S.ci++;
      if (wasWet && S.tribute) {
        S.st[2].f = Math.max(0, S.st[2].f - 18);
        say(S, "The riders came for their share.", "bad");
      }
      if (d >= END && !S.free) {
        S.over = "stood";
        S.day = d;
        break;
      }
      if (CAL[S.ci].wet) {
        storms(S);
        say(
          S,
          S.muck[1] > 0.35 ? "Rain. By evening the river is the color of the Midlands' streets." : "Rain, at last.",
          S.muck[1] > 0.35 ? "bad" : "good",
        );
      } else
        say(
          S,
          year(S) === 11
            ? "The rain has stopped. The old ones are looking at the marks on the rock."
            : "The rain has stopped.",
        );
      openSit(S);
      if (S.over) break;
    }
    daily(S);
    S.day = k;
    if (S.over) break;
    if (S.ppl.length < 9) {
      S.over = "empty";
      break;
    }
  }
}

export const newGame = (seed) => {
  const S = start(seed);
  openSit(S);
  return S;
};
