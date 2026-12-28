// Storms, floods and the dam.
import { CAL } from "./calendar.js";
import { die, ppl } from "./people.js";
import { live } from "./stores.js";
import { chose } from "./troubles.js";
import { T, reg, say, see } from "./trust.js";
import { clamp, rnd } from "./util.js";

export function storms(S) {
  const c = CAL[S.ci],
    y = c.y,
    n = y === 1 ? 0 : 1 + (y > 2 ? 1 : 0) + (y > 7 && rnd(S) < 0.5 ? 1 : 0);
  S.storms = Array.from(
    {
      length: n,
    },
    (_, i) => ({
      d: c.s + Math.round(c.n * (0.35 + (0.5 * (i + rnd(S) * 0.8)) / n)),
      v: 12 + y * 5 + rnd(S) * 14,
    }),
  );
  S.rain = S.m.rain * (0.85 + rnd(S) * 0.35) * (1 - 0.022 * y);
}

export function flood(S, v) {
  const free = Math.max(0, S.cap - S.R),
    left = Math.max(0, v - free * 0.75);
  S.R = Math.min(S.cap, S.R + v * 0.75);
  if (S.crack && rnd(S) < 0.45) {
    S.crack = 0;
    S.R *= 0.25;
    S.cap = Math.max(60, S.cap - 40);
    say(S, "The dam has gone. You could hear it on every level.", "bad");
    return drown(S, 1.7);
  }
  if (left < 4) {
    say(S, "A storm. The reservoir swallowed it.", "good");
    return;
  }
  drown(S, clamp(left / 36, 0.15, 1.5));
}

function drown(S, e) {
  if (chose(S, "bank")) e *= 0.42;
  S.lastFlood = e;
  S.flood = S.day + 8 + e * 4;
  const z2 = ppl(S, 2),
    safe = live(S, "stilt").length * 6,
    open = S.terms.hl_r && live(S, "hall").length;
  S.crop *= 1 - Math.min(0.8, e * (0.12 + 0.42 * (S.lowCrop || 0)));
  const lost = S.st[2].f * Math.min(0.5, e * 0.25) * (live(S, "gran", 2).length ? 0.4 : 1);
  S.st[2].f -= lost;
  S.lost.flood += lost;
  S.foul[2] = clamp(S.foul[2] + 0.2 * e + S.muck[2] * 0.3, 0, 1);
  T(S, 2, -5 * e);
  let dead = 0;
  if (open) {
    S.ref = S.day + 10;
    see(S, 16);
    reg(S, 2, 0, 1.2);
    say(S, `The river is in the Lowlands. They have gone up to the high hall, all ${z2.length} of them.`, "bad");
  } else {
    const ex = z2.slice(Math.min(z2.length, safe));
    for (const p of ex)
      if (rnd(S) < 0.045 * e * (p.age < 7 || p.age > 55 ? 2 : 1)) {
        die(S, p, null, "flood");
        dead++;
        S.lost.drowned++;
      }
    say(
      S,
      `The river is in the Lowlands.${dead ? ` ${dead === 1 ? "One person is" : dead + " people are"} gone.` : ""}${lost > 3 ? ` So is ${Math.round(lost)} food.` : ""}`,
      "bad",
    );
    if (live(S, "hall").length) {
      reg(S, 2, 0, -1.6);
      T(S, 2, -4);
    }
  }
}
