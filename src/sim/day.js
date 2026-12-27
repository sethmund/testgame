// One day in the canyon, in order. Also a new game.
import { B } from "../data/buildings.js";
import { FL } from "../data/deals.js";
import { REQ } from "../data/forks.js";
import { G } from "../data/levels.js";
import { bad, build } from "./building.js";
import { CAL, END, now, wet, year } from "./calendar.js";
import { cards, chapter } from "./choices.js";
import { flood, storms } from "./flood.js";
import { deal, illness } from "./illness.js";
import { folk, grown, pop, ppl, settleHomes, soul } from "./people.js";
import { road } from "./road.js";
import { beds, capF, capW, heldBack, live, needF, needW, step } from "./stores.js";
import { broke, endSeason, openSit, rise } from "./table.js";
import { belief, moods, say } from "./trust.js";
import { at3, clamp, rnd } from "./util.js";

function start(seed) {
  const S = {
    v: 2,
    r: seed | 0,
    id: 1,
    day: 0,
    ci: 0,
    ppl: [],
    dead: [],
    b: [],
    cut: [],
    st: [
      {
        f: 14,
        w: 0,
        t: 14,
        i: 8,
      },
      {
        f: 24,
        w: 8,
        t: 34,
        i: 4,
      },
      {
        f: 88,
        w: 8,
        t: 12,
        i: 3,
      },
    ],
    R: 26,
    cap: 90,
    dams: 0,
    tr: [58, 56, 54],
    reg: [
      [0, -0.3, -1.2],
      [0, 0, 0.5],
      [-1, 0.5, 0],
    ],
    aware: 22,
    bel: [
      [0.3, 0.45, 0.25],
      [0.3, 0.25, 0.45],
      [0.35, 0.4, 0.25],
    ],
    muck: [0.05, 0.1, 0.1],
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
        lh_f: 1,
        lm_f: 2,
        mh_t: 1,
        hm_i: 1,
        hl_i: 1,
        ml_t: 1,
      },
      d: {
        lh_f: 2,
        lm_f: 2,
        mh_t: 1,
        hm_w: 2,
        hl_w: 1,
        hm_i: 1,
        hl_i: 1,
        ml_t: 1,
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
    },
    jobs: {
      care: 1,
      clean: 1,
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
  P("graves", 24, 53.6);
  P("home", 25, 17);
  P("mine", 21.6, 22);
  P("terr", 41, 26);
  P("home", 17, 39);
  P("home", 29, 40);
  P("privy", 21.6, 40);
  P("saw", 29, 34);
  P("home", 9, 58);
  P("home", 24.4, 60.4);
  P("well", 11.6, 60);
  P("well", 22, 62.2);
  P("privy", 27.6, 61);
  P("gran", 16, 58);
  P("field", 26, 67.4);
  P("field", 29, 57);
  P("field", 22.6, 71.4);
  P("field", 6, 63);
  for (const [z, n] of [
    [0, 7],
    [1, 13],
    [2, 11],
  ]) {
    const ages = [31, 28, 34, 30, 24, 22, 58, 40, 36, 19, 26, 45, 33],
      cpl = z ? 2 : 1;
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
      for (let j = 0; j < (z ? 1 : 2); j++)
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
    if (grown(p)) hd[p.z] += p.age > 55 ? 0.6 : 1;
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
    }
  // the reservoir
  const inW = w ? 4.3 * S.rain : 0,
    own = needW(S, 0);
  S.R += inW - own - (w ? 0 : 0.1 * S.m.evap);
  const roof = S.cap * (w && S.terms.hl_k ? 0.6 : 1);
  if (S.R > roof) S.R = roof;
  if (S.R < 0) {
    S.R = 0;
    S.th[0] = Math.min(1, S.th[0] + 0.08);
  } else S.th[0] = Math.max(0, S.th[0] - 0.15);
  // what was agreed goes up and down the ramps
  S.moved = {};
  const wn = at3((z) => needW(S, z)),
    fn = at3((z) => needF(S, z));
  for (const k in S.terms) {
    const [a, b, g] = FL[k],
      u = S.terms[k];
    if (!G[g]) continue;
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
      const keep = g === "f" ? needF(S, a) * 4 : 0,
        full = g === "f" ? capF(S, b) * 1.1 : 60,
        h = Math.min(m, Math.max(0, st[a][g] - keep));
      if (h < m * 0.4) broke(S, k);
      if (st[b][g] < full) {
        st[a][g] -= h;
        st[b][g] += h;
        S.moved[k] = h;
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
  const turn = w || ((S.terms.hm_w || 0) >= 2 && S.R > 1);
  S.turn = turn;
  const cut = hd[1] * 0.21 * S.m.t * (live(S, "saw").length && turn ? 1.5 : 1),
    dug = Math.min(hd[0], live(S, "mine").length * 6) * 0.062 * S.m.i;
  st[1].t += cut;
  st[0].i += dug;
  const tc = 70 + P[1];
  if (st[1].t > tc) st[1].t -= (st[1].t - tc) * 0.05;
  if (st[0].i > 40) st[0].i -= (st[0].i - 40) * 0.03;
  const forge = live(S, "forge").length ? 0.5 : 1;
  for (let z = 0; z < 3; z++) {
    const u = hd[z] * 0.0045 * forge;
    if (st[z].i >= u) {
      st[z].i -= u;
      S.tool[z] = Math.min(1, S.tool[z] + 0.02);
    } else S.tool[z] = Math.max(0, S.tool[z] - 0.009);
  }
  // food
  const fl = live(S, "field").length,
    fw = Math.min(hd[2], fl * 4),
    rot = live(S, "cart").length ? 1.18 : 1;
  let grew = 0;
  if (w) {
    S.crop += fw * 0.3 * S.m.f * rot * clamp(S.rain + 0.15, 0.5, 1.1);
    if (hd[2] > fw) grew += (hd[2] - fw) * 0.05;
    if (n.left <= 1.01) {
      say(S, `Harvest: ${Math.round(S.crop)} food into the Lowlands.`, "good");
      st[2].f += S.crop;
      S.crop = 0;
    }
  } else {
    const spare = Math.max(0, st[2].w - wn[2] * 9),
      use = Math.min(spare, fl * 0.09);
    st[2].w -= use;
    const f = use / Math.max(0.01, fl * 0.09);
    grew += fw * (0.03 + 0.19 * f) * S.m.f * rot;
    S.irr = f;
  }
  st[2].f += grew;
  const tr = live(S, "terr").length;
  st[0].f += tr * (w ? 0.11 : S.R > 20 ? 0.07 : 0);
  if (tr && !w) S.R = Math.max(0, S.R - tr * 0.04);
  for (let z = 0; z < 3; z++) {
    st[z].f -= fn[z];
    const c = capF(S, z);
    if (st[z].f > c) st[z].f -= (st[z].f - c) * 0.06;
    if (w && !live(S, "gran", z).length) st[z].f *= 0.9965;
    if (st[z].f <= 0) {
      st[z].f = 0;
      S.hz[z] = Math.min(1, S.hz[z] + 0.06);
    } else S.hz[z] = Math.max(0, S.hz[z] - 0.1);
  }
  S.rate = {
    cut,
    dug,
    grew,
  };
  // filth. In the dry it piles up. The first rain moves it
  for (let z = 0; z < 3; z++) {
    const pv = Math.min(P[z], live(S, "privy", z).length * 12),
      loose = P[z] - pv + pv * 0.22;
    S.muck[z] = clamp(
      S.muck[z] +
        loose * 0.00125 * [0.6, 1.25, 0.8][z] * S.m.muck * (beds(S, z) < P[z] ? 1.25 : 1) -
        clean[z] * 0.009 -
        (belief(S, z) === 2 ? 0.002 : 0) -
        (z === 2 && live(S, "cart").length ? 0.004 : 0) -
        (z === 1 && live(S, "drain").length ? 0.012 : 0) -
        (z === 0 ? 0.002 : 0),
      0,
      1,
    );
  }
  const hold = S.terms.ml_c && !S.fail.ml_c,
    away = live(S, "out").length ? 0.3 : 1;
  let inL = 0;
  if (w && d < 6) {
    const wash = S.muck[1] * 0.3;
    if (!hold) {
      S.muck[1] -= wash;
      inL += wash * 1.15;
    }
    S.muck[2] *= 0.93;
    inL += S.muck[2] * 0.05;
  }
  if (w && live(S, "drain").length) inL += (hold ? 0.004 : 0.016) * Math.min(1, P[1] / 20);
  if (w && !hold) inL += P[1] * 0.00035;
  S.foul[2] = clamp(
    S.foul[2] +
      inL * away +
      (S.flood > S.day ? 0.035 * (0.4 + S.muck[2]) : 0) -
      (w ? 0.022 : 0.012) -
      live(S, "pond").length * 0.02 -
      (S.spring ? 0.04 : 0),
    0,
    1,
  );
  S.foul[1] = clamp(S.foul[1] + S.muck[1] * 0.022 - (w ? 0.025 : 0.012), 0, 1);
  S.foul[0] = clamp(S.muck[0] * 0.15, 0, 1);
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
  illness(S, care, sickn, P);
  folk(S);
  moods(S, P, sickn);
  road(S);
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
        say(S, "The convoy came for its share.", "bad");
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
