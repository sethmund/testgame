/* what each level has, on the button that takes you there: months of food, lumber, iron. Red when there is not enough to put up a house, or to see the winter out */
const PIC9 = {
  f: '<svg viewBox="0 0 12 12"><path d="M6 12V3M6 5Q3 5 2.6 2Q5.6 2 6 5Q6.400 2 9.400 2Q9 5 6 5M6 8.500Q3 8.500 2.600 5.500Q5.600 5.500 6 8.500Q6.400 5.500 9.400 5.500Q9 8.500 6 8.500"/></svg>',
  t: '<svg viewBox="0 0 12 12"><path d="M1 3.500 9 1.500 11 3 3 5zM1 3.500V6L3 7.500V5M3 7.500 11 5.500V3M1 7V9.500L3 11 11 9V6.500"/></svg>',
  i: '<svg viewBox="0 0 12 12"><path d="M3 4H9L11 9.500H1zM3 4 4 2.500H8L9 4"/></svg>',
};
const k9 = (v) => (v < 1000 ? `${Math.floor(v)}` : `${(v / 1000).toFixed(1)}k`);
const stocks = (c) => {
  ["high", "mid", "low"].forEach((k, z) => {
    const b = $(`#go [data-fly=${k}]`);
    if (!b) return;
    const m = months(S, c, z),
      C = cost(S, HOME[z]),
      few = (v, n) => v < Math.max(1, n),
      R = [
        ["f", c.z[z] ? (m > 99 ? "99" : m < 1 ? "0" : `${Math.round(m)}`) : "–", c.z[z] > 0 && m < 3, "months of food"],
        ["t", k9(S.Tz[z]), few(S.Tz[z], C.t), "lumber"],
        ["i", k9(S.Iz[z]), few(S.Iz[z], C.i), "iron"],
      ],
      h = R.map(([g, v, bad]) => `<i class="${bad ? "bad" : ""}">${PIC9[g]}${v}</i>`).join("");
    if (b.dataset.g === h) return;
    b.dataset.g = h;
    b.lastElementChild.innerHTML = h;
    b.setAttribute("aria-label", `${LEVELS[z]}. ${R.map(([, v, , n]) => `${v} ${n}`).join(", ")}`);
  });
};
