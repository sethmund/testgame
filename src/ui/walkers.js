// Where people walk. Only for show: the rules never look at this.
import { B } from "../data/buildings.js";
import { FL } from "../data/deals.js";
import { wet } from "../sim/calendar.js";
import { H, L, W, WATER, at, lake, lakeV, zone } from "../sim/land.js";
import { live } from "../sim/stores.js";
import { far } from "../sim/util.js";
import { tread, way } from "./paths.js";
import { ui } from "./state.js";

function goal(p) {
  const r = Math.random(),
    h = ui.S.b.find((b) => b.id === p.home) ||
      ui.S.b.find((b) => b.z === p.z && B[b.k].beds) || {
        x: 20,
        y: 60,
      },
    near = (l) => l.sort((a, b) => far(a, h) + Math.random() * 9 - far(b, h) - Math.random() * 9)[0],
    out = (b) =>
      b && {
        x: b.x + (Math.random() - 0.5) * 2,
        y: b.y + 0.9 + Math.random() * 0.6,
        busy: 1,
      };
  if ((p.ill && p.ill.up) || p.age < 2)
    return {
      in: 1,
      x: h.x,
      y: h.y + 1,
    };
  if (p.z === 2 && ui.S.ref > ui.S.day) {
    const b = live(ui.S, "hall")[0];
    if (b)
      return r < 0.5
        ? {
            in: 1,
            x: b.x,
            y: b.y + 1,
          }
        : out(b);
  }
  // the carts: whatever was agreed really does go up and down the ramps
  if (p.age > 13 && r < 0.1) {
    const l = Object.keys(ui.S.moved || {}).filter((k) => FL[k][0] === p.z);
    if (l.length) {
      const t = FL[l[(Math.random() * l.length) | 0]][1],
        b = near(ui.S.b.filter((b) => b.z === t && !(b.work > 0)));
      if (b) return out(b);
    }
  }
  if (p.age >= 12) {
    const sites = ui.S.b.filter((b) => b.work > 0 && b.z === p.z);
    if (r < 0.3 && sites.length) return out(near(sites));
    if (r < 0.7) {
      if (p.z === 2 && r > 0.3 + [0.34, 0.26, 0.18][ui.S.jobs.wood]) {
        const t = near(L.trees.filter((t) => !ui.S.cut.includes(t.id) && zone(t.x, t.y) === 2));
        if (t) return { x: t.x + 0.7, y: t.y + 0.1, busy: 1 };
      }
      if (p.z === 1) {
        return (
          out(near(ui.S.b.filter((b) => ["saw", "kiln", "forge", "engine"].includes(b.k) && !(b.work > 0)))) || {
            x: h.x,
            y: h.y + 1.2,
          }
        );
      }
      const b = near(
        ui.S.b.filter(
          (b) => !(b.work > 0) && (p.z ? b.k === "field" || b.k === "clay" : b.k === "mine" || b.k === "terr"),
        ),
      );
      if (b)
        return b.k === "field"
          ? {
              x: b.x + (Math.random() - 0.5) * 3,
              y: b.y - 1 + Math.random() * 2.2,
              busy: 1,
            }
          : out(b);
    }
    if (r < 0.8) {
      const b = near(
        ui.S.b.filter(
          (b) => ["well", "pit", "hall", "sick", "wash", "cist", "gran"].includes(b.k) && !(b.work > 0) && b.z === p.z,
        ),
      );
      if (b) return out(b);
    }
  }
  if (r > (wet(ui.S) ? 0.84 : 0.94))
    return {
      in: 1,
      x: h.x,
      y: h.y + 1,
    };
  return {
    x: h.x + (Math.random() - 0.5) * 5,
    y: h.y + 1 + Math.random() * 2.4,
  };
}

const dryAt = (x, y) => at(x, y) !== WATER && !lake(x, y, lakeV(ui.S.cap));

const inB = (q) => q && q.x > 0 && q.x < W && q.y > 0 && q.y < H;

export function walkers(dt) {
  for (const p of ui.S.ppl) {
    const a =
      ui.act[p.id] ||
      (ui.act[p.id] = {
        x: p.x || 20,
        y: p.y || 60,
        w: Math.random() * 2,
        dir: 1,
      });
    a.go = 0;
    if (a.w > 0) {
      a.w -= dt;
      if (a.w <= 0) a.to = null;
      continue;
    }
    if (!a.to) {
      const q = goal(p);
      if (!inB(q) || !dryAt(q.x, q.y)) continue;
      a.in = 0;
      a.end = q;
      a.path = way(a, q);
      if (!a.path) {
        // stranded: start again from the door
        const h = ui.S.b.find((b) => b.id === p.home);
        if (h) {
          a.x = h.x;
          a.y = h.y + 1.1;
        }
        a.w = 1;
        a.to = null;
        continue;
      }
      a.to = a.path.shift();
      a.busy = 0;
    }
    const dx = a.to.x - a.x,
      dy = a.to.y - a.y,
      d = Math.hypot(dx, dy),
      v = dt * (p.ill && p.ill.up ? 0.8 : 2.1);
    if (d < v + 0.05) {
      a.x = a.to.x;
      a.y = a.to.y;
      if (a.path.length) a.to = a.path.shift();
      else {
        a.busy = a.end.busy;
        a.in = a.end.in;
        a.w = 2 + Math.random() * 6;
      }
    } else {
      const was = ((a.y | 0) << 8) | (a.x | 0);
      a.x += (dx / d) * v;
      a.y += (dy / d) * v;
      if ((((a.y | 0) << 8) | (a.x | 0)) !== was) tread(a.x, a.y, p.age < 12 ? 1 : 2.4);
      a.go = 1;
      if (Math.abs(dx) > 0.1) a.dir = dx;
    }
  }
  for (const id in ui.act) if (!ui.S.ppl.some((p) => p.id == id)) delete ui.act[id];
}
