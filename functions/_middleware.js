// Ana sayfa HTML'inde paylaşım görselinin (og:image) adresini tam adrese çevirir.
// Instagram, WhatsApp ve Facebook önizlemeleri göreli adresi okuyamaz; alan adı değişse de doğru çalışır.
export async function onRequest(ctx) {
  const res = await ctx.next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  const origin = new URL(ctx.request.url).origin;
  const abs = attr => ({ element(e) { const v = e.getAttribute(attr); if (v && v.startsWith('/')) e.setAttribute(attr, origin + v) } });
  return new HTMLRewriter().on('meta[property="og:image"]', abs('content')).on('meta[property="og:url"]', abs('content')).transform(res);
}
