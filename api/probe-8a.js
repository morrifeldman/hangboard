// Throwaway probe, feature branch only: does 8a.nu answer a plain, honestly
// labelled request from a Vercel function, or does Cloudflare challenge it?
// No browser disguise: if this is challenged, the answer is no.
export default async function handler(req, res) {
  const user = String(req.query.user || "adam-ondra").replace(/[^a-z0-9-]/gi, "");
  const url =
    `https://www.8a.nu/unificationAPI/ascent/v1/web/users/${user}/ascents` +
    "?category=sportclimbing&pageIndex=0&pageSize=5&sortField=date_desc&timeFilter=0&gradeFilter=0&typeFilter=&isAscented=true";
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Cairn (climbing log; probe)" } });
    const body = await r.text();
    const challenged = /Just a moment|_cf_chl_opt/.test(body);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.status(200).send(
      `8a.nu answered ${r.status} (${r.headers.get("content-type")})\n` +
        `Cloudflare challenge: ${challenged ? "YES, blocked" : "no, got through"}\n\n` +
        body.slice(0, 1500),
    );
  } catch (e) {
    res.status(500).send(`fetch failed: ${e.message}`);
  }
}
