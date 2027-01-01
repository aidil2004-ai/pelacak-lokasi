// Proxy: sumber ADS-B tidak bisa dipanggil langsung dari browser (CORS)
export default async function handler(req, res) {
  const lat = Number(req.query.lat), lon = Number(req.query.lon);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return res.status(400).json({ error: 'Koordinat salah' });
  const r = Math.min(250, Math.max(25, Number(req.query.r) || 150));
  const a = lat.toFixed(2), o = lon.toFixed(2), d = Math.round(r);
  res.setHeader('X-Robots-Tag', 'noindex');
  const sources = [
    ['adsb.fi', `https://opendata.adsb.fi/api/v2/lat/${a}/lon/${o}/dist/${d}`],
    ['adsb.lol', `https://api.adsb.lol/v2/point/${a}/${o}/${d}`]
  ];
  for (const [source, url] of sources) {
    try {
      const x = await fetch(url, { headers: { 'User-Agent': 'radar-pesawat/1.0 (proyek pribadi)' }, signal: AbortSignal.timeout(6000) });
      if (!x.ok) continue;
      const j = await x.json();
      res.setHeader('Cache-Control', 's-maxage=8');
      return res.status(200).json({ source, ac: j.ac || j.aircraft || [] });
    } catch (e) { /* coba sumber berikutnya */ }
  }
  res.status(502).json({ error: 'Sumber data sedang tidak tersedia' });
}
