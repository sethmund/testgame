// What a building does, in numbers. The numbers come from the rules, so change them there.
import { B } from "./buildings.js";
import { now, wet } from "../sim/calendar.js";
import { pop } from "../sim/people.js";
import { needF } from "../sim/stores.js";
import { chose } from "../sim/troubles.js";

/* [1, text] is a gain, [-1, text] is what it costs you. The first one is the short version */
export function factsOf(S, k, z) {
  const d = B[k],
    eat = pop(S, 2) ? needF(S, 2) / pop(S, 2) : 0.043,
    fed = (perDay) => Math.max(1, Math.round(perDay / eat));
  switch (k) {
    case "home":
      return z === 1 && chose(S, "shifts")
        ? [
            [1, "10 beds"],
            [-1, "Shared beds spread sickness 40% more"],
          ]
        : [[1, "6 beds"]];
    case "stilt":
      return [
        [1, "12 beds"],
        [1, "Floods go under it. Nobody in it drowns"],
        [1, "60% fewer gnat bites for everyone who sleeps there"],
        [1, "Dry floors: coughs spread a third less inside"],
        [1, "The Lowlands trust you 3 more for each one"],
      ];
    case "row":
      return [
        [1, "10 beds"],
        [1, "Nearly twice a home, on the same ground"],
        [-1, "Coughs spread faster on the whole level"],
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
        [-1, "Gnats breed in it in the dry"],
      ];
    case "shed":
      return [
        [1, "Stores 30 food"],
        [1, "A third less spoils in the rain"],
        [-1, "Floods and rats still get in"],
      ];
    case "gran":
      return [
        [1, "Stores 90 food"],
        [1, "Nothing spoils in the rain, in any store on this level"],
        [1, "Floods take 60% less food"],
        [1, "No rye sickness from damp grain"],
      ];
    case "sick":
      return [
        [1, "35% fewer of the sick die"],
        [1, "They pass it on 40% less"],
        [-1, "One in four hides it instead of going"],
      ];
    case "mine":
      return [
        [1, `Work for 6, about ${(6 * 0.2 * 10 * (S.m.i || 1)).toFixed(0)} iron every ten days`],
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
        [1, "Swallows bigger storms before they reach the Lowlands"],
        [-1, "Puts Highland ground under water"],
      ];
    case "hall":
      return [
        [1, "In a flood the whole of the Lowlands can shelter here, and nobody drowns"],
        [-1, "Only if the Highlands agree to open it"],
        [-1, "Coughs spread while they are in it"],
      ];
    case "smelt":
      return [
        [1, "6 places. Each turns 2.6 ore into 1.6 crude iron every ten days"],
        [1, "Nearly twice that on a wheel, or with a kiln going"],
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
        [1, "They make nearly twice as much"],
        [-1, "Stops in the dry unless the Highlands send plenty of water"],
      ];
    case "saw":
      return [
        [1, "50% more timber from every Lowland load"],
        [-1, "Only while something is driving it"],
      ];
    case "clay":
      return [
        [1, "Clay for the kiln: brick rows, tenements"],
        [-1, "Goes up with the timber, so the Midlands need a timber deal"],
      ];
    case "kiln":
      return [
        chose(S, "hearth") ? [1, "Drives every workshop and forge"] : [1, "Lets the Midlands build in brick"],
        [-1, "Burns 5 timber every hundred days"],
      ];
    case "drain":
      return [
        [1, "Clears the waste of about 6 people a day off the Midlands' streets"],
        [-1, "Puts it in the river when it rains"],
      ];
    case "wash":
      return [
        [1, "70% less passes by touch in the Midlands"],
        [-1, "Drinks as much as six people"],
      ];
    case "field": {
      const v = 4 * 0.7 * (S.m.f || 1) * (wet(S) ? now(S).n : now(S).rain) * 0.85;
      return [
        [1, `Work for 4. About ${Math.round(v)} food at harvest`],
        [1, "Double that on black mud by the river"],
        [-1, "Nothing until the rain stops, and a flood takes part of it"],
        [-1, "In the dry it needs water to give anything"],
      ];
    }
    case "cart":
      return [
        [1, "Up to 20% more from every field"],
        [-1, "Only if somebody empties the pits"],
        [-1, "It gets on the food"],
      ];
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
