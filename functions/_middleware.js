// Site ve panel HTML'i için:
// 1) Paylaşım görselinin (og:image) adresini tam adrese çevirir (Instagram, WhatsApp, Facebook önizlemeleri göreli adresi okuyamaz).
// 2) css/js dosyalarının adresine sürüm ekler (?v=...). Alan adındaki Cloudflare "Browser Cache TTL" ayarı bu dosyaları
//    tarayıcıda saatlerce tutabiliyor; adres her yayında değişince müşteri hep güncel dosyayı alır.
//    api/katalog.js (panelden girilen ürünler, fiyat, stok) dakikada bir değişen adresle yüklenir.
export async function onRequest(ctx) {
  const res = await ctx.next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  const origin = new URL(ctx.request.url).origin;
  const ver = (ctx.env.CF_PAGES_COMMIT_SHA || '').slice(0, 8) || String(Math.floor(Date.now() / 864e5));
  const abs = attr => ({ element(e) { const v = e.getAttribute(attr); if (v && v.startsWith('/')) e.setAttribute(attr, origin + v) } });
  const bust = attr => ({ element(e) {
    const v = e.getAttribute(attr) || '';
    if (/^api\/katalog\.js$/.test(v)) e.setAttribute(attr, v + '?t=' + Math.floor(Date.now() / 6e4));
    else if (/^(js|css)\/[^?]+$/.test(v)) e.setAttribute(attr, v + '?v=' + ver);
  } });
  const out = new HTMLRewriter()
    .on('meta[property="og:image"]', abs('content')).on('meta[property="og:url"]', abs('content'))
    .on('script[src]', bust('src')).on('link[rel="stylesheet"]', bust('href'))
    .transform(res);
  const h = new Headers(out.headers); h.set('cache-control', 'no-cache');
  return new Response(out.body, { status: out.status, headers: h });
}
