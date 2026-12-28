// What a building does, in numbers. The numbers come from the rules, so change them there.
import { B } from "./buildings.js";
import { pop } from "../sim/people.js";
import { chose } from "../sim/schemes.js";
import { needF } from "../sim/stores.js";

/* [1, text] is a gain, [-1, text] is what it costs you. The first one is the short version */
export function factsOf(S, k, z) {
  const d = B[k],
    eat = pop(S, 2) ? needF(S, 2) / pop(S, 2) : 0.043,
    fed = (perDay) => Math.max(1, Math.round(perDay / eat));
  switch (k) {
    case "home":
      return [
        [1, "6 beds"],
        [-1, z === 2 ? "A flood that reaches it can bring the roof down" : "One roof, one room"],
      ];
    case "stilt":
      return [
        [1, "12 beds"],
        [1, "Floods go under it. Nobody in it drowns"],
        [1, "60% fewer gnat bites for everyone who sleeps there"],
        [1, "Dry floors: coughs spread a third less inside"],
        [-1, "The legs rot: a little timber, for good"],
      ];
    case "row":
      return [
        [1, "10 beds"],
        [1, "Half as many of the very young die as in a home"],
        [1, "Coughs hardly spread more than in a home"],
        [-1, "The brick wants a little clay, for good"],
      ];
    case "tall":
      return [
        [1, "18 beds"],
        [1, "Three homes, on the ground of one"],
        [-1, "Coughs spread much faster on the whole level"],
      ];
    case "pit":
      return [
        [1, "Serves 12 people"],
        [-1, "Full in about 55 days if nobody empties it"],
        [-1, "Near the river, it leaks when the rain starts"],
      ];
    case "cist":
      return [
        [1, "Stores 22 water"],
        [1, "Catches 2 more a day while it rains"],
        [-1, "Covers part of a dry season, not all of one"],
        [-1, "Gnats breed in it in the dry"],
      ];
    case "shed":
      return [
        [1, "Stores 30 food"],
        [1, "A third less goes bad"],
        [-1, "A flood can take it"],
      ];
    case "gran":
      return [
        [1, "Stores 90 food"],
        [1, "Four fifths less goes bad, in every store on this level"],
        [1, "Floods take 60% less food"],
      ];
    case "sick":
      return [
        [1, "35% fewer of the sick die"],
        [1, "They pass it on 40% less"],
        [-1, "One in four hides it instead of going"],
      ];
    case "mine":
      return [
        [
          1,
          `Work for 6, about ${(6 * 0.2 * 10 * (chose(S, "fset") ? 1.7 : chose(S, "prop") ? 1.25 : 1)).toFixed(0)} ore every ten days`,
        ],
        [-1, "Empty places dig nothing"],
      ];
    case "terr":
      return [
        [1, `Food for ${fed(0.14)} people in the rain, ${fed(0.09)} in the dry`],
        [-1, "Drinks from the reservoir in the dry"],
      ];
    case "dam":
      return [
        [1, "Reservoir holds 60 more"],
        [1, "Swallows more of a storm before it reaches the Lowlands"],
        [-1, chose(S, "earth") ? "Heaped earth: it can burst" : "Wants a little clay every year"],
        [-1, "Puts Highland ground under water"],
      ];
    case "smelt":
      return [
        [1, "6 places. Each turns 2.6 ore into 1.6 crude iron every ten days"],
        [1, "Half as much again on a wheel"],
        [-1, "Burns timber: about 3.4 every ten days when it is full"],
        [-1, "Its waste scorches Lowland crops"],
      ];
    case "forge":
      return [
        [1, "6 places. Each makes 1.4 good iron every ten days, from crude"],
        [1, "Good iron is what every level builds with, and what tools are made of"],
        [-1, "Some waste goes in the river"],
      ];
    case "works":
      return [
        [1, "6 places. Each makes 1.7 tools every ten days, from good iron"],
        [1, "Every level wears tools out, and works at half speed without them"],
        [-1, "A little waste goes in the river"],
      ];
    case "heap":
      return [
        [1, "Keeps nearly all the waste of three works out of the river"],
        [-1, "Takes as much ground as a workshop"],
      ];
    case "shack":
      return [
        [1, "3 places to lie down"],
        [-1, "Coughs go through it fast"],
        [-1, "Comes down by itself when you build on it, or when there are beds"],
      ];
    case "wheel":
      return [
        [1, "Drives the 2 nearest works"],
        [1, "They make half as much again, for less timber and half the waste"],
        [1, "In a flood it pushes twice as hard"],
        [-1, "A flood can take it, unless it is lifted out"],
        [-1, "Stops in the dry unless the Highlands send plenty of water"],
      ];
    case "clay":
      return [
        [1, "Work for 3. About 4 clay every ten days"],
        [1, "Brick, furnace linings, the heart of a dam"],
        [-1, "The river fills it in for a few weeks after every flood"],
      ];
    case "field": {
      const v = 4 * 0.31 * 0.85 * 10;
      return [
        [1, `Work for 4. About ${Math.round(v)} food every ten days, all year`],
        [1, "Double that on black mud by the river"],
        [-1, "Rain slows it down, and dry weather does unless there is water to spare"],
        [-1, "Whatever is standing in it when the river comes up is gone"],
      ];
    }
    case "fire":
      return [
        [1, "Far more people find the canyon"],
        [-1, "So does whatever they are carrying"],
      ];
  }
  return d && d.d ? [[1, d.d]] : [];
}

export const brief = (S, k, z) => {
  const f = factsOf(S, k, z)[0];
  return f ? f[1].split(". ")[0] : "";
};
