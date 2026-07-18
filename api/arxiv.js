// Serverless proxy for the arXiv API. arXiv sends no CORS headers, so the
// browser cannot call it directly. Runs on Vercel in production; Vite's dev
// server proxies the same path locally (see vite.config.js).
export default async function handler(req, res) {
  const idList = (req.query?.id_list || "").toString().trim();
  if (!/^[\d.,v]+$/.test(idList) || !idList) {
    res.status(400).send("bad id_list");
    return;
  }
  try {
    const r = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(idList)}&max_results=1`);
    const xml = await r.text();
    res.setHeader("Content-Type", "application/xml");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.status(200).send(xml);
  } catch {
    res.status(502).send("upstream error");
  }
}
