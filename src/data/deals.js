// What levels can offer each other, and what a deal turns into once it is custom.

// from, to, what, what it is called, "w" or "d" if it only means something in one season, the most it can be

export const FL = {
  hm_w: [0, 1, "w", "Water down the sluice"],
  hm_o: [0, 1, "o", "Ore"],
  hm_c: [0, 1, "c", "Keep the steps open, sick or not", "", 1],
  mh_m: [1, 0, "m", "Tools"],
  mh_i: [1, 0, "i", "Iron, for building"],
  hl_w: [0, 2, "w", "Water down the sluice"],
  hl_k: [0, 2, "k", "Keep the reservoir low for the flood", "w", 1],
  hl_r: [0, 2, "r", "Open their homes when it floods", "w", 1],
  hl_c: [0, 2, "c", "Keep the steps open, sick or not", "", 1],
  lh_f: [2, 0, "f", "Food"],
  lh_t: [2, 0, "t", "Timber"],
  lh_y: [2, 0, "y", "Clay"],
  lh_c: [2, 0, "c", "Keep the pits off the food", "", 1],
  ml_m: [1, 2, "m", "Tools"],
  ml_i: [1, 2, "i", "Iron, for building"],
  ml_c: [1, 2, "c", "Keep their waste out of the river", "", 1],
  lm_f: [2, 1, "f", "Food"],
  lm_t: [2, 1, "t", "Timber"],
  lm_y: [2, 1, "y", "Clay"],
  lm_c: [2, 1, "c", "Keep the pits off the food", "", 1],
  lm_h: [2, 1, "h", "Take in families they have no beds for", "", 1],
};

export const PAIR = [
  [0, 1],
  [0, 2],
  [1, 2],
];

export const AMT = ["none", "some", "enough", "plenty"];

export const up = [0, 1, 1.75, 2.2];

export const cst = [0, 1, 2.1, 3.4];

export const CUST = {
  hm_o: "Ore goes down to the Midlands. It is custom.",
  mh_m: "The Midlands make the Highlands' tools. It is custom.",
  ml_m: "The Midlands make the Lowlands' tools. It is custom.",
  mh_i: "Good iron goes back up the hill it came out of. It is custom.",
  ml_i: "Good iron goes down to the Lowlands. It is custom.",
  lh_t: "Timber goes up the hill. It is custom.",
  lm_t: "Timber goes up to the fires. It is custom.",
  lh_y: "Clay goes up the hill in buckets. It is custom.",
  lm_y: "Clay goes up to the Midlands. It is custom.",
  hl_w: "The sluice opens for the Lowlands by the calendar. The Highlands no longer think of it as a favor.",
  hm_w: "Water runs to the Midlands in the dry. It is custom.",
  lh_f: "The first cart always goes up the hill. It is custom.",
  lm_f: "The Midlands are fed. It is custom.",
  hl_r: "When the river comes up, every door in the Highlands is open. It is custom.",
  hl_k: "The reservoir is left low for the rains. It is custom.",
  hm_c: "Nobody shuts the steps. It is custom.",
  hl_c: "Nobody shuts the steps. It is custom.",
  lh_c: "Nothing from the pits goes on the fields fresh. It is custom.",
  lm_c: "Nothing from the pits goes on the fields fresh. It is custom.",
  ml_c: "Nothing goes in the river. It is custom, and children say it to each other.",
  lm_h: "Midland families settle below when there is no room. It is custom.",
};
