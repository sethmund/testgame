const BIGS = {
  100: "They have stopped knowing all the names.",
  300: "Somebody has painted a number on every door. Nobody asked for it, and now they cannot do without it.",
  600: "You can smell it from the rim. You can hear it before that.",
  1000: "There are people down there who have never seen the mine, or the marsh, or you.",
  1500: "It does not go quiet at night any more.",
  2200: "There has never been anything like it on this river. There is not supposed to be.",
};
// what you decided, some years on
const later = (S, k, y) => S.lat.push({ k, t: S.t + Math.round(y * TICKS) });
const LATER = {
  kids: (S, c) => {
    if (!S.mod.kids) return;
    const n = Math.round(c.kid[1] * 0.3);
    note(
      S,
      2,
      "The ones who went to work",
      `They are taller than you remember, and there are fewer of them. ${n > 1 ? `${n} cannot close one hand.` : ""} The works have never run better.`,
      1,
      "bad",
      "",
    );
    tell(S, "The children who went into the works are grown. Not all of them.", "bad", 1);
    trust(S, 1, -10);
  },
  tall: (S) => {
    note(
      S,
      2,
      "It comes down somewhere",
      "The city can see the cliffs again. The Lowlands have a grey morning most days now, and the beans have spots.",
      2,
      "bad",
      "",
    );
    hurt(S, 2, 1, 2, 16);
    trust(S, 2, -6);
  },
  graves: (S) => {
    note(
      S,
      2,
      "What they put by the river",
      "The bank went in the night and took the end of the burying ground with it. People downstream are being very quiet about their soup.",
      2,
      "bad",
      "",
    );
    hurt(S, 2, 1, 4, 14);
  },
  hill: (S) => {
    note(
      S,
      1.5,
      "The long walk up",
      "They go up once a year with bread. The Highlands have started putting a kettle on for them.",
      0,
      "good",
      "",
    );
    ease(S, 0, 1, 0.5);
    ease(S, 1, 0, 0.6);
    trust(S, 0, 5);
  },
  bells: (S) => {
    const ok = !S.out;
    note(
      S,
      1.5,
      ok ? "It worked" : "They rang it louder",
      ok
        ? "Nobody has been ill who would not have been. Everybody agrees that it was the bell."
        : "It has made no difference that anybody can point to, and nobody will be the one to stop.",
      1,
      ok ? "good" : "bad",
      "",
    );
    [0, 1, 2].forEach((z) => trust(S, z, ok ? 5 : -5));
  },
  drown: (S) => {
    note(
      S,
      2,
      "They were right about him",
      "It has rained on the day he said, and nobody can think of anything else to talk about.",
      2,
      "bad",
      "",
    );
    trust(S, 2, -8);
    trust(S, 1, -4);
  },
  short: (S) => {
    note(
      S,
      1.5,
      "Home before dark",
      "There is a garden behind the third barracks. The works are behind on everything.",
      1,
      "good",
      "build1",
    );
    trust(S, 1, 6);
  },
};
// what it costs to keep them careful. More every time they are asked
const nagged = (S) => Math.round(S.ppl.length * Math.min(TUNE.nagm, TUNE.nag * (1 + (S.nag || 0))));
const ASKS = {
  dead1: {
    gap: 300,
    when: (S) => S.pol.dead == null && S.dsum >= 5,
    z: 1,
    h: "Somebody has to say where",
    p: (S) =>
      `${S.dsum} people have died here now, and they have been put wherever there was a spade. ${S.lead[1].n} thinks there ought to be a place for it.`,
    a: [
      [
        "Bury them, all in one place",
        "You say where. It is the ground they will be in for good",
        (S) => {
          S.pol.dead = 0;
          S.wantG = 1;
          [0, 1, 2].forEach((z) => trust(S, z, 4));
        },
      ],
      [
        "Burn them",
        "A little timber for each, for ever. Nobody likes it, and in time nobody remembers not liking it",
        (S) => {
          S.pol.dead = 1;
          S.burnY = year(S);
          [0, 1, 2].forEach((z) => trust(S, z, -5));
        },
      ],
    ],
  },
  dead2: {
    gap: 4,
    when: (S) => S.pol.dead === 0 && !S.wantG && !roomG(S).length && S.loose > 4,
    z: 1,
    h: "The burying ground is full",
    p: (S) => `There are ${Math.round(S.loose)} waiting, and people have started stepping round them.`,
    a: [
      [
        "Find them somewhere else",
        "You say where",
        (S) => {
          S.wantG = 1;
        },
      ],
      [
        "Burn them from now on",
        "Everybody has somebody in the old one, and will say so",
        (S) => {
          S.pol.dead = 1;
          S.burnY = year(S);
          S.loose = 0;
          [0, 1, 2].forEach((z) => trust(S, z, -8));
        },
      ],
    ],
  },
  habit: {
    gap: 5,
    when: (S, c) => {
      if (c.n < 90 || S.out || Object.keys(S.hab).length > 3) return false;
      let b = "",
        v = 0.16;
      for (const k in S.soft)
        if (S.soft[k])
          for (const z of [1, 2])
            if (S.L[k][z] > v) {
              v = S.L[k][z];
              b = k;
            }
      if (!b) return false;
      const l = Object.keys(HABITS).filter((k) => !S.hab[k]),
        pick = S.r() < 0.6 && !S.hab[b] ? b : l[(S.r() * l.length) | 0];
      S.habK = pick;
      return !!pick;
    },
    z: 1,
    h: (S) => HABITS[S.habK][0],
    p: (S, c) => {
      const h = HABITS[S.habK];
      return `Half the city was in bed, and then it was not, and somebody had been doing this. Now everybody wants to. ${h[1]}. It would take about ${Math.max(1, Math.round((h[3] * c.n) / 100))} ${h[2]} a year, from all three levels.`;
    },
    a: [
      [
        "Let them",
        "It comes out of the stores every year, for as long as they believe in it",
        (S) => {
          S.hab[S.habK] = { y: year(S), ok: 1 };
          [0, 1, 2].forEach((z) => trust(S, z, 3));
        },
      ],
      [
        "There is not enough to spare",
        "If they fall ill again, they will know why",
        (S) => {
          trust(S, 1, -6);
          trust(S, 2, -4);
          trust(S, 0, -2);
        },
      ],
    ],
  },
  ironw: {
    gap: 14,
    when: (S, c) => year(S) >= 50 && S.B.works > 1 && c.n > 150 && S.pj.every((p) => !p.on && p.v < 1),
    z: 1,
    h: "What to do with the iron",
    p: (S) =>
      `There is more of it now than there are pots to make. Each of the three levels has a drawing, and each drawing has the other two left out of it. Any of them would take about ${YEARSP} years.`,
    a: [0, 1, 2]
      .map((z) => [PROJ[z].n, `For the ${LEVELS[z]}. ${PROJ[z].s}`, (S) => startPj(S, z)])
      .concat([
        ["None of them, for now", "They will all ask again. They are under Build, one for each level", () => {}],
      ]),
  },
  broken: {
    gap: 0,
    when: (S) => S.broken,
    h: "They have stopped dealing",
    z: 1,
    p: (S) => {
      const { i, x, w, k } = S.broken;
      S.pairNow = i;
      return `${S.lead[x].n} of the ${LEVELS[x]} will not send another thing to the ${LEVELS[w]}. The worst of it is ${["the crowding", "the food", "the land", "the greed", "the sickness"][k]}.`;
    },
    a: [
      [
        "Sit them down now",
        "They are angry, so it will take more",
        (S) => {
          S.table = S.pairNow;
        },
      ],
      [
        "Make amends first",
        (S) => `A share of what the other side has goes with an apology`,
        (S) => amends(S, S.pairNow),
      ],
      ["Let them cool", "Nothing moves between them until it is settled", () => {}],
    ],
    once: (S) => {
      S.broken = null;
    },
  },
  // the longer it stays away, the sillier it all looks
  forget: {
    gap: 9,
    when: (S, c) =>
      // nobody asks what it costs while the barns are full
      S.t % TICKS > 8 &&
      S.t % TICKS < 14 &&
      !S.out &&
      !S.omen &&
      !S.slip &&
      S.since && c.n > TUNE.many && S.t - S.since > TUNE.quiet * TICKS,
    z: 1,
    h: (S) => (S.stay ? "Somebody always has it" : "It was a long time ago"),
    p: (S) =>
      S.stay
        ? "“It only takes the ones who were poorly anyway.”"
        : ["“Nobody has died of that since my gran.”", "“There’s children on half a loaf, and you’ve a man paid to sweep empty beds.”", "“My lad thinks we made it up.”"][
            Math.min(2, S.nag || 0)
          ],
    a: [
      [
        "Let them stop",
        (S) =>
          S.B.far ? `Sick beds −${Math.ceil(S.B.far / 2) * 40}\nLumber +${Math.ceil(S.B.far / 2) * 10}` : "Nothing to pay",
        (S) => {
          const F = S.P.filter((p) => p.k === "far"),
            n = Math.ceil(F.length / 2);
          for (const p of F.slice(0, n)) gone8(S, p);
          S.Tz[1] = Math.min(capT(S, 1), S.Tz[1] + n * 10);
          S.slip = 1;
          S.slipY = year(S);
          S.nag = 0;
          trust(S, 1, 6);
        },
      ],
      [
        "Keep them at it",
        (S) => `Food −${nagged(S)}${S.nag ? `\nLast time −${S.nagP}` : ""}`,
        (S) => {
          const n = nagged(S),
            v = Math.min(0.9, n / Math.max(1, total(S)));
          S.fd = S.fd.map((f) => f * (1 - v));
          S.nagP = n;
          S.nag = (S.nag || 0) + 1;
          S.since = S.t;
          [0, 1, 2].forEach((z) => trust(S, z, -5));
          sore(S, 2, 1, 1, 8 * S.nag);
        },
      ],
    ],
  },
  marks: {
    gap: 0,
    when: (S, c) => S.out && !S.out.told && S.out.sick > Math.max(5, c.n * 0.014),
    z: 1,
    h: (S) => HARD[S.out.k].l,
    p: (S) =>
      `${S.out.sick} have it, ${S.out.road ? "and it began with a family off the road" : `and it was in the ${LEVELS[S.out.z]} first`}. ${S.far < 1 ? "There is nowhere to put them." : `The city has beds for ${Math.round(S.far)}.`}`,
    a: [
      [
        (S) => (S.far > 0 ? "Send them to the sanatorium" : "Put them out of the house"),
        (S) =>
          S.far > 0
            ? `There are ${Math.round(S.far)} beds. Fewer of them die there`
            : "They go down to the shacks in the Midlands, with whoever is already there. Nobody will thank you",
        (S) => {
          if (S.far > 0) S.pol.sick = 1;
          else {
            S.pol.sick = 2;
            S.shun = S.shun || year(S);
            note(
              S,
              2,
              "Somewhere better than a shack",
              `${S.lead[1].n} went to look, and came back, and asked for lumber. You could build a sanatorium: beds, a long way from everybody.`,
              1,
              "",
              "build1",
            );
          }
        },
      ],
      [
        "Shut the paths between levels",
        "It may stay where it is. So does the food",
        (S) => {
          S.quar = 1;
          S.door.tr = [
            [1, 0, 0],
            [0, 1, 0],
          ];
        },
      ],
      [
        "Let it run",
        "It is over sooner, everywhere",
        (S) => {
          S.pol.sick = 0;
          [0, 1, 2].forEach((z) => trust(S, z, -5));
        },
      ],
    ],
    once: (S) => {
      S.out.told = 1;
    },
  },
  cure: {
    gap: 0,
    when: (S, c) => {
      if (
        !S.out ||
        !S.out.told ||
        S.out.cure ||
        (S.know[S.out.k] || 0) < 2 ||
        S.out.dead < (S.know[S.out.k] > 2 ? 4 : 10)
      )
        return false;
      S.cz = S.out.k === "moth" ? (S.r() * 3) | 0 : S.out.by.indexOf(Math.max(...S.out.by));
      return true;
    },
    z: 1,
    h: (S) => CURE[S.out.k].h,
    p: (S) =>
      `${S.out.dead} dead so far. ${CURE[S.out.k].p(S)} ${S.know[S.out.k] > 2 ? "They have watched it often enough to be sure." : "It is only what some of them think."}`,
    a: [
      [
        (S) => CURE[S.out.k].y[0],
        (S) => CURE[S.out.k].y[1],
        (S) => {
          const k = S.out.k,
            t = CURE[k].f(S);
          if (S.know[k] > 2 || S.r() < 0.6) {
            S.gone[k] = year(S);
            for (const p of S.ppl) p.i = 0;
            tell(S, t, "bad");
            note(S, 2, `They are rid of ${HARD[k].n}`, `${t} ${HARD[k].how}`, 1, "good", "");
          } else {
            S.know[k] = 3;
            tell(S, "They did it, and it did not stop.", "bad");
            note(
              S,
              2,
              "It did not stop",
              "They did all of it, and people are still falling ill. They think they can see now where they went wrong.",
              1,
              "bad",
              "",
            );
          }
        },
      ],
      [(S) => "No", "It will go when it goes", () => {}],
    ],
    once: (S) => {
      S.out.cure = 1;
    },
  },
  help: {
    gap: 0,
    when: (S, c) =>
      S.out &&
      S.out.told &&
      !S.out.help &&
      S.out.by[1] > c.z[1] * 0.12 &&
      c.z[1] > 60 &&
      S.out.by[1] > S.out.by[2] * 1.2,
    z: 1,
    h: "The city cannot nurse its own",
    p: (S) => `${S.lead[1].n} is asking the other two for anything at all. So far they have shut their doors.`,
    a: [
      [
        "The Lowlands send food and hands",
        "Fewer die in the city. Some of the hands come home ill",
        (S) => {
          S.out.nurse = 1;
          const v = S.fd[2] * 0.12;
          S.fd[2] -= v;
          S.fd[1] += v;
          for (const p of S.ppl)
            if (p.z === 2 && p.a > 14 && p.a < 50 && !p.i && !p.h && !(S.out.k === "moth" && p.im) && S.r() < 0.05)
              p.i = 1;
          ease(S, 1, 2, 0.45);
          trust(S, 1, 12);
          trust(S, 2, -7);
        },
      ],
      [
        "The Highlands take the children",
        "Out of reach of it, unless one of them is carrying it",
        (S) => {
          let n = 0;
          for (const p of S.ppl)
            if (p.z === 1 && p.a < 14 && !p.i && S.r() < 0.6) {
              p.z = 0;
              p.back = 1;
              n++;
            }
          S.guests = S.t + 20;
          ease(S, 1, 0, 0.45);
          sore(S, 0, 1, 0, 8);
          trust(S, 1, 10);
          trust(S, 0, -6);
          tell(S, `${n} children walked up to the Highlands with a rope to hold.`, "", 0);
        },
      ],
      [
        "Every level looks after its own",
        "The city will remember who shut their doors",
        (S) => {
          hurt(S, 1, 2, 4, 18);
          hurt(S, 1, 0, 4, 18);
          trust(S, 1, -10);
          trust(S, 0, 3);
          trust(S, 2, 3);
        },
      ],
    ],
    once: (S) => {
      S.out.help = 1;
    },
  },
  carts: {
    gap: 13,
    when: (S, c) => S.pact[0].on && grudge(S, 0, 1) > 42 && c.z[1] > 80,
    z: 0,
    h: "The ore carts have stopped",
    p: (S) =>
      `${S.lead[0].n} is sitting on the first one with a pipe lit. ${["They are tired of the city coming up the hill.", "They say they dig and the others eat.", "They say it is their hill.", "They say they were promised tools.", "They say the city sent them its sickness."][S.G[0][1].indexOf(Math.max(...S.G[0][1]))]}`,
    a: [
      [
        "Send up what they are owed",
        "The Lowlands go short of tools and grain for it",
        (S) => {
          S.tl[0] = Math.min(1, S.tl[0] + 0.35);
          S.tl[2] *= 0.8;
          const v = S.fd[2] * 0.08;
          S.fd[2] -= v;
          S.fd[0] += v;
          ease(S, 0, 1, 0.4);
          trust(S, 0, 10);
          trust(S, 1, -5);
          sore(S, 2, 0, 3, 6);
        },
      ],
      [
        "Send men to push the carts",
        "The ore comes down. Not all of the men do",
        (S) => {
          S.or += 25;
          let n = 0;
          S.ppl = S.ppl.filter((p) => {
            if (p.z === 0 && p.a > 14 && p.a < 50 && S.r() < 0.05) {
              n++;
              return false;
            }
            return true;
          });
          S.tally.fight = (S.tally.fight || 0) + n;
          hurt(S, 0, 1, 3, 22);
          trust(S, 0, -18);
          trust(S, 1, 5);
        },
      ],
      [
        "Melt the pots and wait",
        "The works slow to nearly nothing",
        (S) => {
          S.or = 0;
          S.made1 *= 0.6;
          ease(S, 0, 1, 0.8);
          trust(S, 1, -6);
        },
      ],
    ],
  },
  winter: {
    gap: 15,
    when: (S, c) => c.z[0] > 25 && year(S) > 12 && S.t % TICKS > 18 && S.r() < 0.05,
    z: 0,
    h: "Snow on the pass",
    p: (S, c) =>
      `It came early and it is up to the sills. There are ${c.z[0]} people up there, and ${S.lead[0].n} says they have started on the furniture.`,
    a: [
      [
        "Send up timber and food",
        "Everybody below goes a little colder",
        (S) => {
          const v = S.fd[2] * 0.07;
          S.fd[2] -= v;
          S.fd[0] += v;
          S.Rw[1] *= 0.6;
          S.Rw[2] *= 0.5;
          S.Rw[0] += 14;
          trust(S, 0, 12);
          ease(S, 0, 1, 0.6);
          ease(S, 0, 2, 0.6);
          sore(S, 2, 0, 1, 5);
        },
      ],
      [
        "Bring them down until it thaws",
        "Into the city. The mine stands empty",
        (S) => {
          for (const p of S.ppl)
            if (p.z === 0 && S.r() < 0.65) {
              p.z = 1;
              p.back = 1;
            }
          S.guests = S.t + 8;
          S.or *= 0.5;
          sore(S, 1, 0, 0, 12);
          trust(S, 0, 4);
          trust(S, 1, -5);
        },
      ],
      [
        "They have had winters before",
        "Not all of them will have another",
        (S) => {
          let n = 0;
          S.ppl = S.ppl.filter((p) => {
            if (p.z === 0 && S.r() < (p.a < 8 || p.a > 55 ? 0.17 : 0.03)) {
              n++;
              return false;
            }
            return true;
          });
          S.tally.cold = (S.tally.cold || 0) + n;
          hurt(S, 0, 1, 1, 13);
          hurt(S, 0, 2, 1, 13);
          trust(S, 0, -15);
          tell(S, `${n} froze in the Highlands.`, "bad", 0);
        },
      ],
    ],
  },
  seam: {
    gap: 24,
    when: (S, c) => S.dug > 400 && c.z[0] > 20 && S.ob < 0.85,
    z: 0,
    h: "The seam is running thin",
    p: (S) =>
      `${S.lead[0].n} brought down a cart that was mostly rock, and wants to know what you would like done about it.`,
    a: [
      [
        "Go deeper",
        "Plenty of ore. The roof is not good",
        (S) => {
          S.dug *= 0.4;
          let n = 0;
          S.ppl = S.ppl.filter((p) => {
            if (p.z === 0 && p.a > 14 && p.a < 50 && S.r() < 0.07) {
              n++;
              return false;
            }
            return true;
          });
          S.tally.mine = (S.tally.mine || 0) + n;
          trust(S, 0, -12);
          hurt(S, 0, 1, 3, 10);
          tell(S, `${n} are still down there.`, "bad", 0);
        },
      ],
      [
        "Cut a new face",
        "It goes through the high pines",
        (S) => {
          S.dug *= 0.6;
          S.high = Math.max(0.03, S.high - 0.3);
          sore(S, 0, 1, 2, 9);
        },
      ],
      [
        "Let them dig what there is",
        "The works will have to manage",
        (S) => {
          trust(S, 0, 5);
          sore(S, 1, 0, 2, 9);
        },
      ],
    ],
  },
  gate: {
    gap: 7,
    when: (S, c) => {
      const y = year(S);
      if (
        y >= 34 &&
        y <= 88 &&
        S.sky === "drought" &&
        !S.out &&
        S.world > 0 &&
        !S.rush9 &&
        S.t - (S.rush0 ?? -999) > TICKS * 7 &&
        S.t % TICKS > 2
      ) {
        S.path = (S.path || 0) + Math.round((22 + c.n * 0.075) * (0.8 + S.r() * 0.5));
        S.rush9 = 1;
        S.rush0 = S.t;
        sick9(S);
        left(S);
        return false;
      }
      if (y <= 88) return false;
      if (S.world <= 0 || y < 34 || S.out || S.t % TICKS < 3) return false;
      if (S.sky !== "drought" && !(y > 92) && S.r() > 0.004) return false;
      S.last9 = y > 88;
      S.crowd = Math.round((S.last9 ? 40 + c.n * 0.16 : 22 + c.n * 0.075) * (0.8 + S.r() * 0.5));
      return true;
    },
    z: 2,
    h: (S) => (S.last9 ? "All of them" : "There are people on the path"),
    p: (S) =>
      S.last9
        ? `${S.crowd} of them, sitting down all the way back to the rim. They are not from one place. They say there is nobody behind them.`
        : `${S.crowd}, and more shoes than that. ${["They have brought a door with them.", "It has not rained where they were for four years.", "The oldest says there was a town. The rest of them look at the ground.", "They were twice as many at the last river."][(S.crowd + year(S)) % 4]}`,
    a: [
      [
        "Take them into the city",
        "More hands, and nowhere to put them. The Midlands were not asked",
        (S) => {
          arrive(S, S.crowd, 0.42, 1);
          trust(S, 1, -6);
          trust(S, 2, 4);
          sore(S, 1, 2, 0, 10);
          S.name = Math.min(1, S.name + 0.2);
          sick9(S);
          left(S);
        },
      ],
      [
        "Send them up to the Highlands",
        "There is a hillside. There is not much to eat on it",
        (S) => {
          arrive(S, S.crowd, 0.42, 0);
          trust(S, 0, -11);
          trust(S, 2, 4);
          sore(S, 0, 2, 0, 14);
          S.name = Math.min(1, S.name + 0.1);
          sick9(S);
          left(S);
        },
      ],
      [
        "Leave them where they sat down",
        "Which is in the Lowlands",
        (S) => {
          arrive(S, S.crowd, 0.42);
          for (const p of S.ppl) if (p.road) p.road = 0;
          trust(S, 2, -11);
          hurt(S, 2, 1, 0, 14);
          hurt(S, 2, 0, 0, 9);
          sick9(S);
          left(S);
        },
      ],
    ],
  },
  raid: {
    gap: 10,
    when: (S) => {
      S.raid = null;
      for (const [a, b] of [
        [1, 2],
        [0, 2],
        [2, 1],
      ])
        if (grudge(S, a, b) > 82) S.raid = [a, b];
      return S.raid && S.ppl.length > 80;
    },
    z: 1,
    h: "They have come with sticks",
    p: (S) =>
      `The ${LEVELS[S.raid[0]]} are at the ${LEVELS[S.raid[1]]}’ doors, more of them than anybody has seen in one place, and they have not come to talk.`,
    a: [
      [
        "Open the stores to them",
        "Nobody is hurt. Everybody remembers",
        (S) => {
          const [a, b] = S.raid,
            v = S.fd[b] * 0.35;
          S.fd[b] -= v;
          S.fd[a] += v;
          ease(S, a, b, 0.35);
          hurt(S, b, a, 3, 32);
          trust(S, b, -18);
          trust(S, a, 6);
          S.name *= 0.85;
        },
      ],
      [
        "Stand in the way",
        "Some of them will not go home",
        (S) => {
          const [a, b] = S.raid;
          let n = 0;
          S.ppl = S.ppl.filter((p) => {
            if ((p.z === a || p.z === b) && p.a > 14 && p.a < 50 && S.r() < 0.035) {
              n++;
              return false;
            }
            return true;
          });
          S.tally.fight = (S.tally.fight || 0) + n;
          tell(S, `${n} died at the doors.`, "bad", b);
          hurt(S, a, b, 3, 8);
          hurt(S, b, a, 3, 14);
          trust(S, a, -12);
          trust(S, b, 3);
          S.name *= 0.7;
          ease(S, a, b, 0.75);
        },
      ],
      [
        "Give them what they came about",
        "The other side pays for it in full",
        (S) => {
          S.pairNow = pairOf(...S.raid);
          amends(S, S.pairNow, 1.6);
        },
      ],
    ],
  },
  hungry: {
    gap: 9,
    when: (S, c) => S.hunger[1] > 0.16 && c.n > 60,
    z: 1,
    h: "The city is hungry",
    p: (S, c) =>
      months(S, c, 2) > 4
        ? `${S.lead[2].n} has ${Math.round(months(S, c, 2))} months in the barns and says there is nothing to spare.`
        : `${S.lead[2].n} says there is no more to send, and this time it is nearly true.`,
    a: [
      [
        "Take it from the barns",
        "Food now, and they will not forget who took it",
        (S) => {
          const v = S.fd[2] * 0.4;
          S.fd[2] -= v;
          S.fd[1] += v;
          S.bonus = 0.12;
          hurt(S, 2, 1, 1, 26);
          trust(S, 2, -20);
          trust(S, 1, 6);
          ease(S, 1, 2, 0.7);
        },
      ],
      [
        "Send a third of the city away",
        "The young and strong go first",
        (S) => {
          let n = 0;
          S.ppl = S.ppl.filter((p) => {
            if (p.z === 1 && p.a > 14 && p.a < 45 && S.r() < 0.42) {
              n++;
              return false;
            }
            return true;
          });
          tell(S, `${n} walked back down the road.`, "bad", 1);
          sore(S, 1, 2, 1, 10);
          sore(S, 1, 0, 1, 6);
          trust(S, 1, -18);
          S.name *= 0.6;
        },
      ],
      [
        "Everybody eats less",
        "All three, the same. The smallest feel it most",
        (S) => {
          const v = S.fd[2] * 0.14;
          S.fd[2] -= v;
          S.fd[1] += v;
          sore(S, 2, 1, 1, 7);
          sore(S, 0, 1, 1, 4);
          [0, 1, 2].forEach((z) => trust(S, z, -5));
        },
      ],
    ],
  },
  woods: {
    gap: 30,
    when: (S, c) => S.wood < 0.4 && c.z[1] > 150,
    z: 2,
    h: "You can see through the woods",
    p: (S) =>
      `${S.lead[2].n} walked from the river to the cliffs without going round a tree, and would like it to stop.`,
    a: [
      [
        "Leave the rest standing",
        "Half the timber goes up the road from now on",
        (S) => {
          S.terms.lm_t = Math.min(S.terms.lm_t, 1);
          S.land = S.land.filter((p) => p.s !== "x");
          S.pv++;
          sore(S, 1, 2, 2, 14);
          ease(S, 2, 1, 0.75);
          trust(S, 2, 6);
        },
      ],
      [
        "It grows on trees",
        "The Lowlands do not find this funny",
        (S) => {
          sore(S, 2, 1, 2, 18);
          trust(S, 2, -9);
        },
      ],
    ],
  },
  sluice: {
    gap: 14,
    when: (S, c) => S.sky === "drought" && S.t % TICKS > 6 && c.n > 100 && S.lake > 0.2,
    z: 0,
    h: "The lake is going down",
    p: (S) =>
      `Two dry seasons, and ${S.lead[0].n} has put a man on the sluice. The Highlands were here before the fields were.`,
    a: [
      [
        "Open it",
        "The fields drink, and the Highlands watch it go",
        (S) => {
          S.fd[2] += (S.made || 40) * 0.12;
          S.lake = Math.max(0.05, S.lake - 0.3);
          trust(S, 0, -12);
          trust(S, 2, 6);
          sore(S, 0, 2, 2, 16);
          sore(S, 0, 1, 2, 9);
          ease(S, 2, 0, 0.6);
        },
      ],
      [
        "Leave it to them",
        "It is their wall",
        (S) => {
          trust(S, 2, -14);
          trust(S, 0, 4);
          sore(S, 2, 0, 2, 20);
          sore(S, 1, 0, 2, 12);
          ease(S, 0, 2, 0.8);
        },
      ],
    ],
  },
  elders: {
    gap: 26,
    when: (S, c) => c.st[3] > c.n * 0.045 && c.n > 200 && year(S) > 30,
    z: 2,
    h: "Too old to dig",
    p: (S, c) =>
      `There are ${c.st[3]} who no longer work, more than anybody here has seen before. Some say they should eat last.`,
    a: [
      [
        "They eat last",
        "Fewer mouths, before long",
        (S) => {
          S.ppl = S.ppl.filter((p) => !(p.a > 58 && S.r() < 0.35));
          [0, 1, 2].forEach((z) => trust(S, z, -9));
        },
      ],
      [
        "They eat with everyone",
        "The stores are smaller for it",
        (S) => {
          S.fd = S.fd.map((v) => v * 0.94);
          [0, 1, 2].forEach((z) => trust(S, z, 3));
        },
      ],
    ],
  },
  smoke: {
    gap: 22,
    when: (S, c) => S.smk > 0.3 && S.B.works > 3 && !S.mod.tall && !S.mod.short,
    z: 1,
    h: "Nobody can see the cliffs",
    p: (S) =>
      `${S.lead[1].n} wiped a hand down the wall of a barracks and held it up. ${S.B.works} works are burning, and the washing comes in darker than it went out.`,
    a: [
      [
        "Build the chimneys taller",
        "It clears the city. It has to come down somewhere",
        (S) => {
          S.mod.tall = 1;
          S.tm *= 0.7;
          S.ir *= 0.6;
          trust(S, 1, 9);
          later(S, "tall", 5);
        },
      ],
      [
        "Put the fires out at dusk",
        "A tenth less from the works, for good",
        (S) => {
          S.mod.short = 1;
          trust(S, 1, 12);
          sore(S, 0, 1, 3, 6);
          sore(S, 2, 1, 3, 6);
          later(S, "short", 6);
        },
      ],
      [
        "It means there is work",
        "They cough, and they go in",
        (S) => {
          trust(S, 1, -9);
        },
      ],
    ],
  },
  graves: {
    gap: 12,
    when: (S, c) => {
      const m = S.marks[S.marks.length - 1];
      return !S.out && m && m.dead > Math.max(8, c.n * 0.03) && S.buried !== m.y && S.pol.dead === 0;
    },
    z: 1,
    h: "Where to put them",
    p: (S) => {
      const m = S.marks[S.marks.length - 1];
      return `There are ${m.dead} of them under sheets. The burying ground was meant for one at a time.`;
    },
    a: [
      [
        "One long trench by the river",
        "It is quick, and it is easy digging",
        (S) => {
          S.mod.graves = S.t + 9 * TICKS;
          S.fg = Math.min(1.1, S.fg + 0.5);
          later(S, "graves", 4);
        },
      ],
      [
        "A place each, and a name on it",
        "A month of it, for every pair of hands",
        (S) => {
          S.mod.rest = S.t + 8;
          [0, 1, 2].forEach((z) => {
            trust(S, z, 7);
            S.grief[z] *= 0.5;
          });
        },
      ],
      [
        "Burn them, with their beds",
        "There will be nothing left to catch, or to bury",
        (S) => {
          S.tm *= 0.6;
          S.due += TICKS * 2;
          [0, 1, 2].forEach((z) => trust(S, z, -9));
        },
      ],
    ],
    once: (S) => {
      S.buried = S.marks[S.marks.length - 1].y;
    },
  },
  kids: {
    gap: 40,
    when: (S, c) => (S.strain ?? 1) < 0.85 && c.kid[1] > 40 && year(S) > 15 && !S.mod.kids,
    z: 1,
    h: "Small hands",
    p: (S, c) =>
      `The works are behind. There are ${c.kid[1]} children in the city, and ${S.lead[1].n} points out that they fit between the belts.`,
    a: [
      [
        "Let them work",
        "An eighth more from every works, from tomorrow",
        (S) => {
          S.mod.kids = 1;
          trust(S, 1, 3);
          later(S, "kids", 8);
        },
      ],
      [
        "Not until they are fourteen",
        "The levels wait longer for their tools",
        (S) => {
          trust(S, 1, 5);
          sore(S, 0, 1, 3, 9);
          sore(S, 2, 1, 3, 9);
        },
      ],
    ],
  },
  bell: {
    gap: 26,
    when: (S, c) => c.n > 140 && year(S) > 11 && !S.out && Math.max(...S.load) > 0.14 && S.r() < 0.06,
    z: 1,
    h: "He says it is the quiet",
    p: () =>
      "A man has worked out that people fall ill when it goes quiet. He wants the biggest bell anybody has ever made, and somebody to ring it all night.",
    a: [
      [
        "Make him his bell",
        "Every scrap of iron in the yard. They are very keen on it",
        (S) => {
          S.ir = 0;
          [0, 1, 2].forEach((z) => trust(S, z, 6));
          later(S, "bells", 3);
        },
      ],
      [
        "Tell him to go to bed",
        "He has a lot of friends",
        (S) => {
          trust(S, 1, -7);
          trust(S, 2, -4);
        },
      ],
    ],
  },
  prophet: {
    gap: 60,
    when: (S, c) => c.z[2] > 90 && year(S) > 24 && S.era > 0 && S.r() < 0.03,
    z: 2,
    h: "He has seen the water",
    p: (S) =>
      "He has been walking the bank with a stick, marking the doors. He says he has seen how high it comes. Half the Lowlands have started packing.",
    a: [
      [
        "Move them up to the city",
        "Out of its way, and into everybody else’s",
        (S) => {
          let n = 0;
          for (const p of S.ppl)
            if (p.z === 2 && S.r() < 0.22) {
              p.z = 1;
              n++;
            }
          trust(S, 2, 7);
          sore(S, 1, 2, 0, 14);
          tell(S, `${n} came up from the Lowlands with everything they own.`, "", 1);
        },
      ],
      [
        "Give them lumber to build higher",
        "It has to come out of the yard",
        (S) => {
          S.tm *= 0.5;
          S.bank = Math.min(1, S.bank + 0.3);
          trust(S, 2, 6);
        },
      ],
      [
        "Take away his stick",
        "The marks are still on the doors",
        (S) => {
          trust(S, 2, -8);
          if (S.r() < 0.5) later(S, "drown", 4);
        },
      ],
    ],
  },
  plenty: {
    gap: 16,
    when: (S, c) => S.t % TICKS === 15 && total(S) > c.n * 1.25 && c.n > 90 && !S.out,
    z: 2,
    h: "More than they can carry",
    p: (S) =>
      `The carts are still coming in. ${S.lead[2].n} says there is a year of it, near enough, and wants to know whose it is.`,
    a: [
      [
        "Share it out, all three levels",
        "Everybody eats, and nobody is owed anything",
        (S) => {
          S.fd[2] *= 0.7;
          for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) if (a !== b) ease(S, a, b, 0.5);
          [0, 1, 2].forEach((z) => trust(S, z, 5));
        },
      ],
      [
        "Send word down the road",
        "People will come. They will have come from somewhere",
        (S, c) => {
          arrive(S, Math.round(14 + c.n * 0.06), 0.4);
          S.name = 1;
          trust(S, 2, -4);
          sick9(S);
        },
      ],
      [
        "Lock it up",
        "It is worth more in a bad year",
        (S) => {
          S.fd[2] *= 1.04;
          sore(S, 1, 2, 3, 12);
          sore(S, 0, 2, 3, 9);
        },
      ],
    ],
  },
  down: {
    gap: 20,
    when: (S, c) => c.z[1] > 90 && S.stand[1] < 42 && !S.lost[1] && !S.out,
    z: 1,
    h: "They have put the hammers down",
    p: (S) =>
      `The wheels are turning and there is nobody at them. ${S.lead[1].n} says they will go back when somebody asks them properly.`,
    a: [
      [
        "A shorter day",
        "A tenth less from the works, for good",
        (S) => {
          S.mod.short = 1;
          trust(S, 1, 16);
          sore(S, 0, 1, 3, 7);
          sore(S, 2, 1, 3, 7);
          later(S, "short", 6);
        },
      ],
      [
        "Double bread until harvest",
        "The Lowlands pay for it",
        (S) => {
          const v = S.fd[2] * 0.2;
          S.fd[2] -= v;
          S.fd[1] += v;
          trust(S, 1, 12);
          trust(S, 2, -9);
          sore(S, 2, 1, 1, 14);
        },
      ],
      [
        "Lock the doors behind the ones who stay",
        "They will be back inside the week. They will not forget the week",
        (S) => {
          S.mod.rest = S.t + 3;
          trust(S, 1, -14);
          S.made1 *= 0.7;
        },
      ],
    ],
  },
  crowd: {
    gap: 17,
    when: (S, c) => c.z[1] / S.beds[1] > 1.22 && c.z[1] > 80,
    z: 1,
    h: "Nowhere to sleep",
    p: (S, c) =>
      `${c.z[1]} people and ${Math.round(S.beds[1])} beds. They sleep in turns, and the pits are full by noon.`,
    a: [
      [
        "Build upward",
        "Two barracks at once, if the yard will stretch to it. The harvest waits",
        (S, c) => {
          for (let k = 0; k < 2; k++) {
            const at = auto(S, "barr");
            if (!at || S.tm < 14 || S.ir < 3) break;
            S.tm -= 14;
            S.ir -= 3;
            book(S, "t", 2, 14);
            book(S, "i", 2, 3);
            S.P.push({ k: "barr", ...at, id: ++S.pid });
            S.B.barr++;
            S.pv++;
          }
          S.fd[2] *= 0.9;
          sore(S, 2, 1, 2, 9);
        },
      ],
      [
        "Settle them on the farms",
        "The Lowlands did not ask for them",
        (S) => {
          for (const p of S.ppl) if (p.z === 1 && S.r() < 0.2) p.z = 2;
          trust(S, 2, -13);
          trust(S, 1, 5);
          sore(S, 2, 1, 0, 22);
        },
      ],
      [
        "Leave them to it",
        "They keep finding room",
        (S) => {
          trust(S, 1, -11);
          sore(S, 1, 2, 0, 9);
          sore(S, 1, 0, 0, 9);
        },
      ],
    ],
  },
};
