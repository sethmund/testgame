// one line of every year there was: how many were down with it, out of everybody
const spark2 = (v, c, unit) => {
  const m = Math.max(...v, 1e-9),
    n = v.length;
  return `<svg viewBox="0 0 320 34" aria-hidden="true" style="margin-top:3px">${v.map((q, i) => (q > 0 ? `<rect x="${((i * 320) / Math.max(1, n)).toFixed(1)}" y="${(32 - 30 * (q / m)).toFixed(1)}" width="${Math.max(1, 320 / n - 0.6).toFixed(1)}" height="${((30 * q) / m).toFixed(1)}" fill="${c}"/>` : "")).join("")}<path d="M0 33H320" stroke="var(--ink)"/></svg><p class="dim" style="margin:0;font-size:14.5px">Worst year: ${unit(m, v.indexOf(m) + 1)}</p>`;
};
const HEAR = (z) =>
  S.lost[z]
    ? "They have stopped listening to you"
    : S.stand[z] < 32
      ? "They are close to turning their backs on you"
      : S.stand[z] < 50
        ? "They hear you out, and then they argue"
        : S.stand[z] < 70
          ? "They go along with you"
          : "They would follow you anywhere";
const veil = (h, k) => {
    if (k !== "put") putOff();
    open = k;
    $("#veil").innerHTML =
      `<section class="sheet${k === "put" || k === "thing" ? " low" : k === "build" ? " mid2" : ""}" role="dialog" aria-modal="true">${h}</section>`;
    $("#veil").hidden = false;
    $("#veil button")?.focus({ preventScroll: true });
  },
  shut = () => {
    putOff();
    open = "";
    $("#veil").hidden = true;
    if (S && S.first != null)
      queueMicrotask(() => {
        if (!open && S.first != null && !document.body.classList.contains("menu")) startPut(FIRST[S.first]);
      });
  };
const unfound = () => {
  if (!S.first) return;
  const k = FIRST[--S.first];
  if (k === "farm" || k === "camp") S.land.pop();
  else S.P.pop();
  S.B[k]--;
  S.pv++;
  window.MAP?.sync(S);
  startPut(k);
  save();
};
const X = '<button type="button" class="x" data-shut aria-label="Close">×</button>';
const policy = (k) => {
  const p = POL[k];
  veil(
    `<h2>${p[0]}</h2><p>${p[1]}</p>${p[2].map((o, i) => `<button type="button" class="opt" data-set="${k},${i}" aria-pressed="${S.pol[k] === i}" ${k === "sick" && i === 1 && !S.B.far ? "disabled" : ""}><b>${o[0]}</b><span>${k === "sick" && i === 1 && !S.B.far ? (S.un.far ? "There is no sanatorium to send them to" : "Nobody has thought of anywhere to send them") : o[1]}</span></button>`).join("")}${X}`,
    "pol",
  );
};
const wait = (i) => {
  const p = S.pact[i];
  return p.open || !p.on ? 0 : Math.max(0, Math.ceil(2 - (S.t - p.last) / TICKS));
};
