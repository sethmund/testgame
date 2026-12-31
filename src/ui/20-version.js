/* the page fetches a newer one by itself, if there is one and nobody has started playing yet */
const VERSION = "0000000";
fetch("version.txt?" + Date.now(), { cache: "no-store" })
  .then((r) => (r.ok ? r.text() : VERSION))
  .then((t) => {
    const v = t.trim();
    if (/^[0-9a-f]{7}$/.test(v) && v !== VERSION && !play && !location.search.includes(v)) location.replace("?v=" + v);
  })
  .catch(() => {});
