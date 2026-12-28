// Everything the test players need, in one object. The interface imports from the modules directly.
import { asks } from "../data/asks.js";
import { B } from "../data/buildings.js";
import { AMT, CUST, FL, PAIR } from "../data/deals.js";
import { factsOf } from "../data/facts.js";
import { REQ } from "../data/forks.js";
import { GOALS } from "../data/goals.js";
import { G, NM, THE } from "../data/levels.js";
import { BEL, SK } from "../data/sicknesses.js";
import { TROUBLES, WAYS } from "../data/troubles.js";
import { suits } from "./advise.js";
import { alarms } from "./alarm.js";
import { bad, build, cant, lower, lvOf, raze, room } from "./building.js";
import { CAL, END, YEARS, now, wet, year } from "./calendar.js";
import { DO, answer, can, walk } from "./choices.js";
import { newGame, tick } from "./day.js";
import { dailyList, lineList, report } from "./epi.js";
import {
  BANK,
  BRIDGE,
  CLIFF,
  FALL,
  GRASS,
  H,
  L,
  MARSH,
  ROAD,
  ROCK,
  SANDS,
  W,
  WATER,
  arid,
  at,
  damp,
  face,
  half,
  hash,
  hi,
  lake,
  lev,
  riv,
  runs,
  silt,
  soft,
  zone,
} from "./land.js";
import { closeSteps } from "./paths.js";
import { grown, pop, ppl } from "./people.js";
import { admit, come, party, pull } from "./road.js";
import { pleas, rush } from "./rush.js";
import { beds, capF, capW, days, heldBack, live, needF, needW, spare, step } from "./stores.js";
import { both, dry, goOn, hurt, legal, pairs, pk, plead, recall, rise, shake, skip, view, want } from "./table.js";
import { sendOff, swap, swapOf } from "./trade.js";
import { cantDo, known, later, openT, settle } from "./troubles.js";
import { belief } from "./trust.js";
import { and, cap, clamp, far } from "./util.js";

export const CAN = {
  room,
  openT,
  alarms,
  asks,
  swapOf,
  sendOff,
  rush,
  pleas,
  swap,
  suits,
  factsOf,
  cantDo,
  settle,
  later,
  TROUBLES,
  WAYS,
  runs,
  lower,
  silt,
  report,
  lineList,
  dailyList,
  closeSteps,
  known,
  W,
  H,
  NM,
  THE,
  YEARS,
  G,
  CAL,
  now,
  wet,
  year,
  END,
  L,
  B,
  SK,
  BEL,
  FL,
  PAIR,
  AMT,
  REQ,
  GOALS,
  DO,
  riv,
  half,
  zone,
  at,
  hi,
  lev,
  face,
  damp,
  arid,
  soft,
  hash,
  lake,
  bad,
  cant,
  lvOf,
  build,
  raze,
  start: newGame,
  tick,
  ppl,
  pop,
  grown,
  live,
  beds,
  days,
  held: heldBack,
  needF,
  needW,
  capW,
  capF,
  belief,
  step,
  want,
  hurt,
  legal,
  view,
  both,
  pairs,
  pk,
  shake,
  rise,
  pull,
  spare,
  come,
  admit,
  party,
  walk,
  plead,
  skip,
  dry,
  recall,
  goOn,
  CUST,
  can,
  answer,
  clamp,
  far,
  cap,
  and,
  T: { GRASS, MARSH, SANDS, WATER, BANK, ROAD, BRIDGE, CLIFF, FALL, ROCK },
};
