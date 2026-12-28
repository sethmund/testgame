// The decisions nobody wants. What people say would stop it, what it would cost, who argues which way, and what can be promised for it.
import { THE } from "./levels.js";

// Every sickness that comes for everybody has one thing that ends it for good, and nobody can know that until it is done.
// who: what has to be chosen first. base: where each level starts, before trust and before what it has lost.
// args: s 1 for and -1 against, z whose argument it is (or how to work it out), e what each level makes of it if you stand behind it, w when it is true enough to be said.
// pro: what can be promised, and what each level makes of that. do: what happens. yes and no: what they would tell you to expect.

const own = (z, a, b) => [0, 1, 2].map((q) => (q === z ? a : b));
const lots = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const num = (n) => lots[n] || String(n);

/* promises that turn up in more than one of these */
const NEXT = { k: "next", n: "The next one is somebody else's turn", e: (C) => [null, own(C.z, 4, -1)] };
const REBUILD = (n) => ({ k: "build", n, e: (C) => [null, own(C.z, 5, -1)] });
const DAY = { k: "day", n: "A day for it every year, with no work done", e: () => [null, [1, 1, 1]] };

export const HARD = {
  moth: {
    n: "The pale marks",
    say: "People say whoever lived through it carries the answer in their blood. Dried, and breathed in. It would take all of it.",
    who: "person",
    ask: "Who have we got?",
    take: (C) => `Put ${C.p.n} to the table`,
    act: (C) => `Take ${C.p.n}'s blood`,
    small: (C) => `${C.he} does not live through it. Two levels have to agree.`,
    keep: (C) => `Let ${C.him} live`,
    base: (C) => own(C.z, C.offer ? -3 : -8, -1),
    args: [
      {
        s: 1,
        z: "worst",
        w: (C) => C.took,
        q: (C) => `I have buried ${num(C.buried)}. Ask me about one ${C.word}.`,
        e: (C) => own(C.z, 0, 3),
      },
      { s: 1, z: 0, q: (C) => `${C.lived} had it and got up again. Not one of them has it now.`, e: () => [3, 1, 1] },
      {
        s: 1,
        z: "own",
        w: (C) => C.offer,
        q: (C) => `${C.he} has said yes. It is ${C.his} to give.`,
        e: (C) => own(C.z, 4, 1),
      },
      {
        s: 1,
        z: 1,
        q: () => "If it does nothing, that is one more. If it works, that is the last one.",
        e: () => [1, 2, 1],
      },
      {
        s: -1,
        z: "own",
        w: (C) => C.kids,
        q: (C) => `${C.he} has ${C.kids > 1 ? "children" : "a child"}. You will be the one who tells them.`,
        e: (C) => own(C.z, -3, -1),
      },
      { s: -1, z: "own", w: (C) => C.paid === C.z, q: () => "It is always one of ours.", e: (C) => own(C.z, -3, 0) },
      {
        s: -1,
        z: 2,
        q: () => "Nobody here knows that it works. You do not know that it works.",
        e: () => [-1, -2, -2],
      },
      {
        s: -1,
        z: 0,
        w: (C) => C.p.age < 25,
        q: (C) => `${C.p.age}. Say it out loud before you do it. ${C.p.age}.`,
        e: () => [-2, -1, -1],
      },
      { s: -1, z: 1, q: () => "And when the next thing comes? Whose blood is that in?", e: () => [0, -2, -1] },
    ],
    pro: [
      {
        k: "fed",
        n: "Whoever they leave behind is fed, for good",
        o: ["No", "By their own", "By everyone"],
        e: (C) => [null, own(C.z, 2, 0), own(C.z, 5, -1)],
      },
      NEXT,
      DAY,
    ],
    yes: (C) => [
      [1, "Nobody ever has it again, if they are right"],
      [-1, `${C.p.n} dies`],
    ],
    did: (C) =>
      `${C.p.n} went out under the old tree with two people ${C.he.toLowerCase()} trusted. By the end of the week nobody had the marks.`,
  },
  thorn: {
    n: "The thorns",
    say: "They say it lives in the bedding. In the blankets, in the straw, in the walls behind the straw. They say you would have to burn all of it.",
    who: "level",
    ask: "Whose homes?",
    take: (C) => `Ask it of ${THE[C.z]}`,
    act: (C) => `Burn every home in ${THE[C.z]}`,
    small: (C) => `${C.homes} roofs, and everything under them. Two levels have to agree.`,
    keep: () => "Leave them standing",
    base: (C) => own(C.z, -9, 0),
    args: [
      {
        s: 1,
        z: "worst",
        w: (C) => C.took,
        q: (C) =>
          `${num(C.buried)[0].toUpperCase() + num(C.buried).slice(1)} of ours. We burnt the blankets and it stopped in that house.`,
        e: () => [2, 2, 2],
      },
      {
        s: 1,
        z: "away",
        q: () => "It is over there. It is not here yet. You can see where I am going with this.",
        e: (C) => own(C.z, -1, 3),
      },
      { s: 1, z: "own", q: () => "I would sleep outside for a month if I could sleep.", e: (C) => own(C.z, 3, 0) },
      { s: -1, z: "own", q: () => "My father built that. With his hands. I was there.", e: (C) => own(C.z, -3, -1) },
      { s: -1, z: 1, q: () => "And put them where, exactly?", e: () => [-2, -1, -1] },
      {
        s: -1,
        z: "own",
        w: (C) => C.paid === C.z,
        q: () => "It is always ours that has to go.",
        e: (C) => own(C.z, -3, 0),
      },
      {
        s: -1,
        z: 0,
        q: () => "It could be in the walls. It could be in us. You want to burn the walls first and see.",
        e: () => [-2, -1, 0],
      },
    ],
    pro: [
      REBUILD("The other two send timber to build again"),
      { k: "roof", n: "They sleep with the others until it is done", e: (C) => [null, own(C.z, 3, -2)] },
      DAY,
    ],
    yes: (C) => [
      [1, "Nobody ever has it again, if they are right"],
      [-1, `${C.homes} homes to build again, and ${C.live} people outside until they are`],
    ],
    did: (C) =>
      `They carried out the old and the babies, and lit it. It burnt for two days. Nobody in ${THE[C.z]} has had a mark on them since.`,
  },
  lodger: {
    n: "The thin ones",
    say: "There is a mold that comes on grain if you leave it wet. The ones who ate it because they had nothing else are the ones who got fatter again. It would take all of it.",
    act: () => "Let the grain rot, and eat the mold",
    small: (C) => `${C.food} food, on all three levels. Two levels have to agree.`,
    keep: () => "Keep the grain",
    base: () => [-5, -5, -7],
    args: [
      {
        s: 1,
        z: "worst",
        w: (C) => C.took,
        q: (C) => `It has been in my house for a year. It has eaten ${num(C.buried)} of us and it is not full.`,
        e: () => [2, 2, 3],
      },
      {
        s: 1,
        z: 2,
        q: () => "Three families ate the bad sacks last winter. All three of them are still here.",
        e: () => [1, 1, 3],
      },
      {
        s: 1,
        z: 1,
        q: () => "It does not matter how much you feed them. Have you watched them eat?",
        e: () => [2, 3, 1],
      },
      { s: -1, z: 2, q: () => "I grew that. On my knees. You want to pour water on it.", e: () => [0, -1, -3] },
      { s: -1, z: 0, q: () => "So nobody dies of that, and everybody dies of the other thing.", e: () => [-3, -2, -1] },
      {
        s: -1,
        z: 1,
        w: (C) => C.hungry,
        q: () => "We are already hungry. I am only mentioning it.",
        e: () => [-1, -3, -2],
      },
      { s: -1, z: 0, q: () => "It is mold. You scrape it off and give it to the pig.", e: () => [-2, -1, -1] },
    ],
    pro: [
      { k: "even", n: "What is left is shared out by the head", e: () => [null, [2, 4, 1]] },
      { k: "seed", n: "The Lowlands keep a tenth back to sow", e: () => [null, [-1, -1, 4]] },
      { k: "tools", n: "The Midlands send ten tools to the fields", e: () => [null, [0, -1, 3]] },
    ],
    yes: () => [
      [1, "Nobody ever has it again, if they are right"],
      [-1, "Nine tenths of the food is gone, on every level, tonight"],
    ],
    did: () =>
      "They wetted it down and shut the doors on it, and nine days later they ate what was growing there. It tasted the way it looked. Nobody has got thinner since. Not from that.",
  },
  ember: {
    n: "The ones who talk all night",
    say: "Everybody who ever got up from it still has it. That is what they say. They look well. They cook for people. It goes wherever they go, so they would have to go somewhere else.",
    act: (C) => `Send away everyone who ever had it`,
    small: (C) => `${C.lived} people, and the children who will not be left. Two levels have to agree.`,
    keep: () => "Let them stay",
    list: 1,
    base: (C) => C.gone.map((n) => 0 - n * 1.7),
    args: [
      {
        s: 1,
        z: "worst",
        w: (C) => C.took,
        q: () => "She brought us soup. That is all she did. She brought us soup.",
        e: () => [2, 2, 2],
      },
      {
        s: 1,
        z: 0,
        q: () => "Look at who was in the house before each one. Then look at who was in the house before that.",
        e: () => [3, 1, 1],
      },
      {
        s: 1,
        z: "least",
        q: () => "Nobody is saying it is their fault. I am saying which side of the gate it should be on.",
        e: (C) => own(C.least, 3, 1),
      },
      {
        s: -1,
        z: "most",
        q: () => "They are well. They got better. You are throwing out the ones who got better.",
        e: (C) => own(C.most, -3, -1),
      },
      { s: -1, z: 1, q: () => "Out where? You have seen what is out there.", e: () => [-1, -2, -2] },
      {
        s: -1,
        z: 2,
        w: (C) => C.children,
        q: (C) => `There are ${num(C.children)} children in that. I counted twice.`,
        e: () => [-2, -2, -2],
      },
      { s: -1, z: 0, q: () => "One of them is my brother. He has not coughed in a year.", e: () => [-3, 0, 0] },
    ],
    pro: [
      {
        k: "pack",
        n: "They go with food and tools",
        o: ["No", "A little", "Plenty"],
        e: (C) => [null, own(C.most, 2, 1), own(C.most, 4, 0)],
      },
      { k: "back", n: "They can come home in a year", e: (C) => [null, own(C.most, 4, C.most === C.least ? 0 : 1)] },
      DAY,
    ],
    yes: (C) => [
      [1, "Nobody ever has it again, if they are right"],
      [-1, `${C.goers} people walk out of the gate, and most of them are grown and strong`],
    ],
    did: (C) =>
      `${num(C.goers)[0].toUpperCase() + num(C.goers).slice(1)} of them went up over the rim before it was light, so that nobody would have to watch. Everybody watched. It has not been seen since.`,
  },
  glass: {
    n: "The ones who cannot stop drinking",
    say: "It is in the bed of the river. In the slime on the stones. They say one great push of clean water, all at once, would scour it out down to the rock.",
    act: () => "Empty the reservoir, all of it, at once",
    small: (C) => `${C.water} water. Two levels have to agree.`,
    keep: () => "Keep the water",
    base: () => [-8, -2, -1],
    args: [
      {
        s: 1,
        z: "worst",
        w: (C) => C.took,
        q: (C) => `${num(C.buried)[0].toUpperCase() + num(C.buried).slice(1)}. They died thirsty, next to a river.`,
        e: () => [3, 2, 1],
      },
      {
        s: 1,
        z: 2,
        q: () => "After the last flood nobody had it for a month. I am not clever, but I can count to a month.",
        e: () => [2, 2, 2],
      },
      {
        s: 1,
        z: 1,
        q: () => "You have a lake. We have a disease. I think I can see a way to do this.",
        e: () => [-1, 3, 2],
      },
      { s: -1, z: 0, q: () => "And then it does not rain. And then what do you drink?", e: () => [-3, -2, -1] },
      { s: -1, z: 0, q: () => "It took us eleven years to fill.", e: () => [-3, 0, 0] },
      { s: -1, z: 2, q: () => "All at once is called a flood. We have a word for it.", e: () => [0, 0, -3] },
      {
        s: -1,
        z: 1,
        w: (C) => !C.wet,
        q: () => "In the middle of the dry. Say it again, slowly.",
        e: () => [-1, -3, -2],
      },
    ],
    pro: [
      { k: "last", n: "Everyone drinks from the barrels by turns until it rains", e: () => [null, [4, -1, 0]] },
      { k: "up", n: "The Lowlands sleep in the Highlands that week", e: () => [null, [-1, 0, 3]] },
      { k: "course", n: "Everyone sends timber for the wall", e: () => [null, [4, -1, -1]] },
    ],
    yes: () => [
      [1, "Nobody ever has it again, if they are right"],
      [-1, "There is no water behind the wall until it rains"],
      [-1, "It goes through the low part of the Lowlands on its way"],
    ],
    did: () =>
      "They knocked out the gate and it went, all of it, brown and then white and then clear. You could see the stones. You could hear people drinking, and then stopping.",
  },
  kneel: {
    n: "The black sores",
    say: "It is in the mud. Whatever died there a long time ago is not finished. They say nothing lives under slag, and there is plenty of slag. You would have to put it on all of the black ground.",
    act: () => "Bury the black mud in slag",
    small: () => "Nothing much will ever grow there again. Two levels have to agree.",
    keep: () => "Keep the ground",
    base: () => [-1, -1, -9],
    args: [
      {
        s: 1,
        z: "worst",
        w: (C) => C.took,
        q: (C) =>
          `It does not even hurt. That is how you know. ${num(C.buried)[0].toUpperCase() + num(C.buried).slice(1)}, and it did not hurt any of them.`,
        e: () => [1, 1, 3],
      },
      {
        s: 1,
        z: 1,
        q: () => "Nobody who works the heaps has ever had it. Nothing that works the heaps has ever had anything.",
        e: () => [2, 2, 1],
      },
      {
        s: 1,
        z: 2,
        q: () => "I am not putting my son in that field. So you tell me what it is worth.",
        e: () => [0, 1, 4],
      },
      { s: -1, z: 2, q: () => "That is the best ground there is. That is why we are here.", e: () => [0, 0, -3] },
      { s: -1, z: 0, q: () => "And when there is half as much to eat, whose half is it?", e: () => [-3, -2, 0] },
      { s: -1, z: 1, q: () => "You want us to carry it down there. By hand. All of it.", e: () => [0, -3, 0] },
      { s: -1, z: 2, w: (C) => C.paid === 2, q: () => "It is always ours that has to go.", e: () => [0, 0, -3] },
    ],
    pro: [
      { k: "share", n: "The other two eat less until new ground is broken", e: () => [null, [-2, -2, 5]] },
      { k: "tools", n: "The Midlands send ten tools to the fields", e: () => [null, [0, -1, 3]] },
      DAY,
    ],
    yes: () => [
      [1, "Nobody ever has it again, if they are right"],
      [-1, "The black fields give less than a third of what a dry one does, for good"],
    ],
    did: () =>
      "They came down with it in carts, for eleven days, and tipped it until there was no black left, only gray. Nobody has knelt since. Nothing has come up, either.",
  },
  work: {
    n: "The mark over your head",
    say: "A boy went up the gorge after a goat and came back down asking who had scratched lines on the rock. There are twelve of them. The top one is higher than the roofs. They come about as often as a person grows old, and nobody here is old enough.",
    who: "plan",
    ask: "What do we do about it?",
    take: () => "Put it to the table",
    keep: () => "Do nothing",
    plans: {
      wall: {
        n: "The high wall",
        d: "Stone and clay down both sides of the Lowlands, as high as the mark.",
        good: "Homes stay where they are, and stay dry",
        bad: "Whoever keeps the gates in it keeps the water, for good",
        act: () => "Build the high wall",
        base: [1, -4, -4],
        args: [
          {
            s: 1,
            z: 0,
            q: () => "We know how to build a wall. Ask anybody. It is that one, there.",
            e: () => [2, 2, 1],
          },
          {
            s: 1,
            z: 2,
            q: () => "I was born in that house. If there is a way to stay in it, I am staying in it.",
            e: () => [0, 1, 4],
          },
          {
            s: 1,
            z: 1,
            w: (C) => C.drowned,
            q: (C) => `${C.drowned} drowned already, in the little ones.`,
            e: () => [2, 2, 2],
          },
          { s: -1, z: 2, q: () => "And who has the key to it? Go on. Say who has the key.", e: () => [0, -1, -4] },
          {
            s: -1,
            z: 1,
            q: () => "It takes every bucket of clay there is. We will be living in shacks behind a very nice wall.",
            e: () => [0, -3, -1],
          },
          {
            s: -1,
            z: 2,
            w: (C) => C.burst,
            q: () => "The last wall you built came down on us.",
            e: () => [-1, -1, -3],
          },
        ],
        pro: [
          { k: "water", n: "The sluice is opened by a count, not by the Highlands", e: () => [null, [-3, 3, 4]] },
          { k: "shift", n: "Every level sends the same number of hands", e: () => [null, [-1, 1, 2]] },
        ],
      },
      cut: {
        n: "The cut",
        d: "A second river, dug past the Lowlands from the bottom of the Midlands. It has to go through something, and there are homes and workshops on it.",
        good: "More than half of every flood goes round, for good, the great one too",
        bad: "It goes through Midland homes and works",
        act: () => "Dig the cut",
        base: [-2, -9, 1],
        args: [
          {
            s: 1,
            z: 2,
            q: () => "It goes round. All of it goes round. I would dig that with a spoon.",
            e: () => [1, 1, 2],
          },
          {
            s: 1,
            z: 0,
            q: () => "Water wants to go somewhere. You will not stop it. You can give it directions.",
            e: () => [3, 1, 1],
          },
          {
            s: 1,
            z: 1,
            q: () => "It would turn four wheels on the way. I am only saying what I am thinking.",
            e: () => [0, 4, 0],
          },
          { s: -1, z: 1, q: () => "Through my house. You have drawn it through my house.", e: () => [-1, -3, -1] },
          {
            s: -1,
            z: 1,
            q: () => "There is nowhere else to put a forge. That is the entire problem with the Midlands.",
            e: () => [-1, -3, 0],
          },
          {
            s: -1,
            z: 0,
            q: () => "So the Midlands pay so that the Lowlands can go on living in a river.",
            e: () => [-3, -2, 0],
          },
        ],
        pro: [
          REBUILD("Everyone builds the Midlands new homes"),
          { k: "land", n: "The Lowlands take in whoever loses a home", e: () => [null, [0, 4, -1]] },
        ],
      },
      town: {
        n: "The new town",
        d: "Everybody in the Lowlands moves up the slope, onto the high ground, for good.",
        good: "Nobody who has moved can drown, ever",
        bad: "The black mud is given up, and the other two levels get crowded",
        act: () => "Move the Lowlands up the hill",
        base: [-5, -4, -4],
        args: [
          {
            s: 1,
            z: 1,
            q: () => "It is the only one of the three that does not depend on being right about the water.",
            e: () => [2, 3, 1],
          },
          {
            s: 1,
            z: 2,
            q: () => "My mother moved the beds upstairs every year. I am tired of moving the beds upstairs.",
            e: () => [1, 1, 4],
          },
          {
            s: 1,
            z: 0,
            w: (C) => C.sheltered,
            q: () => "They have slept in our kitchen. They snore. Nobody died of it.",
            e: () => [4, 1, 1],
          },
          { s: -1, z: 2, q: () => "You want me to look at that field from the top of a hill.", e: () => [0, 0, -4] },
          { s: -1, z: 0, q: () => "Who is feeding us while they carry their houses about?", e: () => [-3, -2, 0] },
          { s: -1, z: 1, q: () => "It takes more timber than there are trees.", e: () => [-1, -3, -1] },
        ],
        pro: [
          { k: "share", n: "The other two eat less until new ground is broken", e: () => [null, [-2, -2, 5]] },
          { k: "water", n: "Water goes up to the new town by a count, not by a favor", e: () => [null, [-2, 1, 4]] },
        ],
      },
    },
  },
};
