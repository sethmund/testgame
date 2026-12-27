// Choices that come once, and what each road does.
import { die } from "../sim/people.js";
import { admit, come } from "../sim/road.js";
import { reg, see } from "../sim/trust.js";
import { pick } from "../sim/util.js";

export const REQ = {
  night: {
    z: 1,
    y: 2,
    big: "Nobody will sit next to them",
    q: "We empty your pits. We eat by ourselves and our children play by themselves. Tonight nobody is emptying anything.",
    w: (S) => S.jobs.night === 1 && S.ppl.filter((p) => p.from === 3).length > 2,
    o: [
      [
        "Then everyone takes a turn",
        "Highlands too. They will bring it up at every table from now on.",
        {
          t: [-8, -3, -1],
          x: (S) => {
            S.jobs.night = 2;
          },
        },
      ],
      [
        "Give them the best house in the Midlands",
        "They go back to work. The people who had the house do not forget it.",
        {
          t: [0, -8, 1],
          x: (S) => {
            S.fame = (S.fame || 0) + 0.6;
          },
        },
      ],
      [
        "Let the pits fill",
        "It is only a smell.",
        {
          t: [2, 1, -2],
          x: (S) => {
            S.jobs.night = 0;
          },
        },
      ],
    ],
  },
  rows: {
    z: 2,
    y: 2,
    big: "Half an hour there and back",
    q: "The pit is by the houses. The field is not. So we go where we are standing, same as our mothers did. Somebody in the Midlands has found out and is making a face about it.",
    o: [
      [
        "Dig pits at the ends of the fields",
        "It costs ground and 12 timber, and a week of the season. The Lowlands think it is a strange thing to spend it on.",
        {
          r: [2, "t", -12],
          t: [0, 3, -4],
          m: {
            f: 0.95,
            soil: 0.3,
          },
        },
      ],
      [
        "The harvest will not wait",
        "Nobody loses the half hour.",
        {
          t: [1, -2, 5],
          m: {
            f: 1.05,
          },
        },
      ],
      [
        "Tell the Midlands to wash their food",
        "Some of them will.",
        {
          t: [0, -4, 2],
          m: {
            soil: 0.8,
          },
        },
      ],
    ],
  },
  spring: {
    z: 2,
    y: 3,
    big: "Sweet water under the marsh",
    q: "We hit it digging a post hole. It comes up cold and it tastes of nothing. Nobody up the hill knows yet.",
    o: [
      [
        "Dig it out, and keep it",
        "The Lowlands never have to ask for water again. The Highlands find out what that is worth.",
        {
          t: [-9, -2, 10],
          x: (S) => {
            S.spring = 1;
            reg(S, 0, 2, -1.5);
          },
          at: ["pump", 18.6, 67],
        },
      ],
      [
        "Tell the Highlands",
        "They come down, look at it, and cap it for later. They remember who told them.",
        {
          t: [6, 1, -10],
          x: (S) => {
            see(S, 25);
            reg(S, 0, 2, 2.5);
            S.R = Math.min(S.cap, S.R + 25);
          },
        },
      ],
    ],
  },
  tunnel: {
    z: 0,
    y: 4,
    big: "The mine broke through",
    q: "We were following the seam and the floor went. There is an old tunnel under us. It runs all the way down to the Midlands.",
    o: [
      [
        "Run ore down it",
        "Half as much iron again, for good.",
        {
          t: [5, 3, 0],
          m: {
            i: 1.5,
          },
        },
      ],
      [
        "Run the Midlands' waste out through it",
        "It comes out past the marsh. The Highlands cannot believe you would ask.",
        {
          t: [-11, 6, 9],
          x: (S) => {
            S.m.muck *= 0.55;
            see(S, 10);
          },
        },
      ],
      [
        "Brick it up",
        "The Highlands like a hill with one way in.",
        {
          t: [7, -4, -4],
        },
      ],
    ],
  },
  trucks: {
    z: 2,
    y: 5,
    big: "Eleven trucks across the road",
    q: "They are parked across the road and in no hurry. They say the road is theirs, and so is some of what we grow.",
    o: [
      [
        "Pay them after every harvest",
        "18 food a year, out of the Lowlands.",
        {
          t: [2, 0, -9],
          x: (S) => {
            S.tribute = 1;
            S.fame = (S.fame || 0) + 0.6;
          },
          at: ["lord", 31, 80],
        },
      ],
      [
        "Fight them for it",
        "Not everyone comes back down the road. Nobody asks again.",
        {
          t: [1, 3, 4],
          x: (S) => {
            for (let i = 0; i < 3; i++) {
              const l = S.ppl.filter((p) => p.z && p.age > 15 && p.age < 46 && !p.held);
              if (l.length > 8) die(S, pick(S, l), null, "sand");
            }
          },
          at: ["wall", 30.4, 74.6],
        },
      ],
      [
        "Offer them ground",
        "Eight of them stay. They bring tools, and whatever else they are carrying.",
        {
          t: [-6, -3, -5],
          x: (S) => {
            S.waiting = null;
            for (let i = 0; i < 2; i++) {
              come(S, 4, i === 0);
              admit(S, 1 + i);
            }
            S.st[2].i += 8;
            S.st[1].i += 6;
          },
        },
      ],
    ],
  },
  engine: {
    z: 1,
    y: 3,
    big: "One engine that still turns",
    q: "We got it running. It is one engine, so it can only sit in one place, and all three levels have already told me where.",
    o: [
      [
        "In the Highlands, on the mine",
        "Twice the iron.",
        {
          t: [9, -4, -5],
          m: {
            i: 2,
          },
          at: ["engine", 24, 19],
        },
      ],
      [
        "In the Midlands, on the hammers",
        "They can mend for half as many people again.",
        {
          t: [-4, 9, -4],
          m: {
            k: 1.5,
          },
          at: ["engine", 27, 36],
        },
      ],
      [
        "In the Lowlands, on the plows",
        "A quarter more from every field.",
        {
          t: [-5, -4, 9],
          m: {
            f: 1.25,
          },
          at: ["engine", 24, 66],
        },
      ],
    ],
  },
  smoke: {
    z: 2,
    y: 6,
    big: "Smoke from the next canyon",
    q: "Smoke for three days, then a girl on foot. Their reservoir went bad. There are eleven left, and most can walk.",
    o: [
      [
        "Go and get them",
        "Ten make it here. They are sick, and they are grateful, and they are ten.",
        {
          t: [-7, -3, -2],
          x: (S) => {
            S.waiting = null;
            come(S, 5, true);
            admit(S, 1);
            come(S, 5, false);
            admit(S, 2);
            const d = pick(S, S.sk),
              p = pick(
                S,
                S.ppl.filter((p) => p.from === 3),
              );
            if (p && !p.ill)
              p.ill = {
                k: d.k,
                t: -2,
                up: 0,
              };
            S.fame = (S.fame || 0) + 0.7;
          },
        },
      ],
      [
        "Bar the road",
        "The smoke stops after a while. The girl stays, and tells everyone.",
        {
          t: [3, -6, -7],
          x: (S) => {
            S.fame = (S.fame || 0) - 0.8;
          },
        },
      ],
    ],
  },
  cook: {
    z: 1,
    y: 3,
    big: "The cook",
    q: "She has cooked for half the Midlands for years. Everybody she cooks for goes down with it sooner or later. She has never had a sick day in her life.",
    w: (S) => S.ppl.some((p) => p.carry),
    o: [
      [
        "Send her to live alone, up top",
        "It stops. She did nothing wrong, and she asks you what she did.",
        {
          t: [-3, -9, 0],
          x: (S) => {
            for (const p of S.ppl) p.carry = 0;
          },
        },
      ],
      [
        "Give her other work",
        "She hates it. It slows down.",
        {
          t: [0, -4, 0],
          x: (S) => {
            let k = 0;
            for (const p of S.ppl) if (p.carry && k++ % 3) p.carry = 0;
          },
        },
      ],
      [
        "Leave her be",
        "She is a very good cook.",
        {
          t: [0, 5, 0],
        },
      ],
    ],
  },
  crack: {
    z: 2,
    y: 5,
    big: "A sound in the dam",
    q: "You can hear it at night, from down here. A tick, like a cooling pan. The Highlands say it is the frost.",
    o: [
      [
        "Drain it and mend it",
        "Two thirds of the reservoir goes down the river, and the Highlands watch it go.",
        {
          t: [-10, 2, 8],
          x: (S) => {
            S.R *= 0.34;
          },
        },
      ],
      [
        "Shore it up with timber",
        "26 timber, out of the Lowlands' yard.",
        {
          r: [2, "t", -26],
          t: [-1, 1, -2],
        },
      ],
      [
        "Take their word for it",
        "They have lived beside it all their lives.",
        {
          t: [6, -2, -7],
          x: (S) => {
            S.crack = 1;
          },
        },
      ],
    ],
  },
  stair: {
    z: 0,
    y: 6,
    big: "A gate on the ramp",
    q: "Every sickness we ever had walked up that ramp. We want a gate on it, and we want to be the ones who open it.",
    o: [
      [
        "Let them have it",
        "Less climbs the hill. Neither do the Lowlands, when it floods.",
        {
          t: [10, -5, -9],
          x: (S) => {
            S.stair = 1;
            delete S.custom.hl_r;
          },
        },
      ],
      [
        "The ramp stays open",
        "They will remember you said no. So will everyone below.",
        {
          t: [-9, 4, 6],
          x: (S) => {
            see(S, 8);
          },
        },
      ],
    ],
  },
  marshburn: {
    z: 2,
    y: 4,
    big: "Drain the marsh",
    q: "If we cut a channel, the marsh runs out into the sand and the gnats go with it. So do the reeds, and the birds, and whatever it does for the river.",
    o: [
      [
        "Cut the channel",
        "No more pools, and new ground for fields. The river has nowhere to leave its filth.",
        {
          t: [2, 0, 5],
          m: {
            f: 1.12,
          },
          x: (S) => {
            S.nomarsh = 1;
            S.pools = 0;
            S.foulup = 1;
          },
        },
      ],
      [
        "Leave it wet",
        "The old ones are glad. Everyone else is bitten.",
        {
          t: [0, 0, -4],
          x: (S) => {
            S.foul[2] *= 0.7;
          },
        },
      ],
    ],
  },
};
