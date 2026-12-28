// What the interface is holding: the game, the camera, what is open.

export const ui = {
  tour: null,
  river: null,
  roads: null,
  more: 0,
  dayN: 0,
  S: null,
  speed: 1,
  held: "",
  sheet: null,
  placing: null,
  spot: null,
  tab: 1,
  pairAt: null,
  peek: 0,
  tried: 0,
  to: 1,
  ask: 1,
  cam: {
    x: 20,
    y: 60,
    z: 16,
  },
  dpr: 1,
  vw: 0,
  vh: 0,
  land: null,
  dryland: null,
  pond: null,
  pondK: "",
  marks: [],
  act: {},
  saveT: 0,
  hudT: 0,
  last: 0,
  rip: 0,
  moved: 0,
  pinch: 0,
  fails: 0,
  hs: 0,
  rec: "people",
  good: "f",
  whole: 0,
};

export const $ = (id) => document.getElementById(id);

export const KEY = "foulground-7";

export const cv = $("view");

export const g = cv.getContext("2d");

export const P = 16;

export const snap = {};

/* which build this is. The number is filled in by build.js */
export const BUILD = "0000000";
