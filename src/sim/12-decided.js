// why it cannot be started now, or nothing if it can
function barred(S, k) {
  const w = WAY[k],
    o = SCHEMES[w.id].w.find((q) => has(S, q[0]));
  if (o) return o[0] === k ? "This is how it is done now" : "They chose the other way";
  if (w.all ? S.lost.some(Boolean) : S.lost[w.z]) return "Somebody would have to be listening to you";
  return "";
}
function begun(S, k) {
  if (barred(S, k)) return false;
  decided(S, k);
  return true;
}
const WORSE = {
  fset: [
    "The roof in the mine has started to drip.",
    "They have stopped sending anybody with children into the far end of the mine.",
  ],
  earth: [
    "There is a wet patch at the foot of the dam. It is the shape of a hand.",
    "You can hear the dam at night now.",
  ],
  burnt: ["There is more hill at the bottom of the hill every year.", "The goats have eaten it down to the stones."],
  night: [
    "The works have been hot for so long that the bricks have gone soft.",
    "Nobody at the works can remember a quiet night, or half of what they were told to do.",
  ],
  stack: ["The top floors have started to lean toward one another.", "You can put a fist in the cracks. Children do."],
  pipe: [
    "The drains run slower than they did, and the river below them is brown.",
    "The Lowlands have stopped letting their children in the river.",
  ],
  bank: [
    "The river is higher than the fields now. It is only the bank that says otherwise.",
    "Every year they put another row on the bank, and every year the river comes up to look at it.",
  ],
  fresh: ["The fields want more of it every year to do the same.", "Nobody eats anything raw any more."],
  ditch: [
    "The drained ground has sunk a hand, and cracked.",
    "What used to stop in the marsh comes straight through now.",
  ],
  feast: [
    "They are still arguing about who paid for the long night.",
    "Everybody remembers the long night differently, and worse.",
  ],
};
const BETTER = {
  prop: "They can get a cart all the way in now. Nobody has been hurt in there for years.",
  core: "There is grass on the dam, and it has settled.",
  terrace: "There are beans on every step of the hill.",
  race: "The wheels have worn in. You can hold a conversation next to one.",
  brick: "Every barracks has a window that opens now.",
  lined: "It has been so long that children have to be told what the smell was.",
  legs: "Everybody knows the way to the mound in the dark.",
  rot: "You can put your arm into the ground up to the elbow.",
  nets: "There is a net over every bed, and somebody who mends it.",
  barn: "Nobody can remember which door was whose.",
};
function decided(S, k) {
  const w = WAY[k],
    z = w.z;
  S.at9 = S.at9 || {};
  S.at9[k] = S.t;
  if (S.wn) S.wn[k] = 0;
  if (k === "feast") {
    S.fed = S.t;
    for (const a of [0, 1, 2])
      for (const b of [0, 1, 2])
        if (a !== b) {
          ease(S, a, b, 0.5);
          S.scar[a][b] *= 0.8;
        }
    [0, 2].forEach((q) => trust(S, q, 7));
  }
  S.did[k] = 1;
  S.done.push({ k, y: year(S) });
  trust(S, z, QUICK[k] ? 7 : 3);
  if (w.all && k !== "feast") [0, 2].forEach((q) => trust(S, q, 3));
  for (const [b, c] of w.harm) {
    hurt(S, b, z, c, 9);
    trust(S, b, -4);
  }
  if (k === "earth") S.dam += 1;
  if (k === "burnt") S.high = Math.max(0.03, S.high - 0.3);
  S.quiet = 1;
  const said = {
    fset: "The rock came away like bread.",
    prop: "You can stand up straight in there now.",
    earth: "It is a taller wall. Nobody is leaning on it.",
    core: "They walked across the top of it to show that you could.",
    burnt: "There are goats. The goats are pleased.",
    terrace: "It looks like a staircase for somebody enormous.",
    night: "You can read by it, from the Lowlands.",
    race: "Everybody came to watch the wheel start. Then nobody could hear anybody.",
    stack: "There is another street on top of the street.",
    brick: "Somebody has put a flower in a window.",
    pipe: "You can see the ground. It is brown as well.",
    lined: "It stays where it is put.",
    bank: "You cannot see the river any more, which was the idea.",
    legs: "Children are being called down from things.",
    fresh: "The beans are up to your shoulder.",
    rot: "It is only dirt. It is very good dirt.",
    feast: "They ate until it got light. Two people fell in the river and one of them is engaged.",
    ditch: "There is a field where the singing was.",
    nets: "Somebody slept until noon and was not ill.",
    barn: "It has three doors. They argued about the doors for a year.",
  }[k];
  tell(S, `${w.n}. ${said}`, "good", z);
  S.quiet = 0;
}
