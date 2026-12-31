const menu = () => {
  play = false;
  document.body.classList.add("menu");
  $("#book").hidden = true;
  const on = S.t > 0 || S.first > 0;
  veil(
    `<div class="front"><h1>Foulground</h1><p>Three levels of a canyon, one river, and whatever is in it.</p></div>${on ? `<button type="button" class="opt" data-menu="on"><b>Go on with ${nm9()}</b><span>Year ${year(S)}, ${fmt(S.ppl.length)} people</span></button>` : ""}<button type="button" class="opt" data-menu="${on ? "sure" : "new"}"><b>A new canyon</b>${on ? "" : "<span>Nobody lives there yet</span>"}</button><button type="button" class="opt" data-menu="kn"><b>What is known</b><span>${kGot()} of ${kAll()} written down</span></button>${KN.past.length ? '<button type="button" class="opt" data-menu="past"><b>Canyons before this one</b></button>' : ""}`,
    "menu",
  );
  draw();
};
const menuDo = (m) => {
  if (m === "on") return carry();
  if (m === "back") return menu();
  if (m === "kn") return glossary();
  if (m === "sure")
    return veil(
      `<h2>Leave ${nm9()}?</h2><p>There is only room for one canyon at a time. ${fmt(S.ppl.length)} people live in this one.</p><button type="button" class="opt" data-menu="new"><b>Leave it</b></button><button type="button" class="opt" data-menu="back"><b>Stay</b></button>`,
      "menu",
    );
  if (m === "past")
    return veil(
      `<h2>Canyons before this one</h2><ul class="rows">${KN.past.map((p) => `<li style="display:block"><b style="font-weight:400">${p.n}</b><p class="dim" style="margin:0">${ENDS9[p.o] ? ENDS9[p.o][0] : "It ended"}, year ${p.y}. ${fmt(p.p)} people.</p></li>`).join("")}</ul><button type="button" class="opt" data-menu="back" style="text-align:center"><b>Back</b></button>`,
      "menu",
    );
  try {
    localStorage.removeItem(KEY);
  } catch {}
  document.body.classList.remove("menu");
  shut();
  begin(true);
};
const intro = () =>
  veil(
    `<h2>A river with nobody on it</h2><p>Twenty-eight people have stopped here, because the wheel came off the cart. What will they call it?</p><input id="nm" maxlength="22" autocomplete="off" value="Foulground" aria-label="The name of this place"><button type="button" class="opt" data-go style="text-align:center"><b>Look round</b></button>`,
    "intro",
  );
