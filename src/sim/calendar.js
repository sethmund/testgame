// Wet and dry seasons, and how long each one lasts.

export const YEARS = 12;

export const CAL = [];

{
  let d = 0;
  for (let y = 1; y <= 400; y++) {
    const w = y === 1 ? 62 : y === 2 ? 50 : Math.max(24, Math.round(46 - 1.6 * (y - 1))),
      k = y === 1 ? 30 : y === 2 ? 32 : Math.min(100, 26 + 5 * (y - 1));
    CAL.push({
      y,
      wet: 1,
      s: d,
      n: w,
    });
    d += w;
    CAL.push({
      y,
      wet: 0,
      s: d,
      n: k,
    });
    d += k;
  }
}

export const now = (S) => {
  const c = CAL[S.ci || 0];
  return {
    ...c,
    d: S.day - c.s,
    left: c.s + c.n - S.day,
    // how long the next rains will be
    rain: CAL[(S.ci || 0) + (c.wet ? 2 : 1)].n,
    // how long the next dry will be
    next: CAL[(S.ci || 0) + (c.wet ? 1 : 2)].n,
  };
};

export const wet = (S) => CAL[S.ci || 0].wet;

export const year = (S) => CAL[S.ci || 0].y;

/* the season that opens with the last table: the dry of the last year */
export const LAST = YEARS * 2 - 1;
