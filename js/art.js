// Ürün çizimleri: gerçek ürün fotoğraflarınız gelene kadar her ürün türü için basit SVG çizimler.
// Fotoğraf eklemek için data.js'te ürüne img: 'img/urun.jpg' yazmanız yeterli.
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

window.art = function (p, label, attrs = '') {
  if (p.imgs && p.imgs.length) return `<img class="pimg" src="${esc(p.imgs[0])}" alt="${esc(p.name || '')}" loading="lazy" decoding="async" ${attrs}>`;
  const c = p.c || '#d6245f', c2 = p.c2 || '#ffc93c';
  const raw = label ?? p.label ?? '';
  const L = esc(raw);
  const T = (x, y, s, fill = '#fff', rot = 0) => {
    if (!L) return '';
    const size = Math.max(8, s - Math.max(0, raw.length - 5) * 1.6);
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif" font-weight="600"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${L}</text>`;
  };
  const shadow = '<ellipse cx="100" cy="178" rx="62" ry="7" fill="#00000014"/>';
  const D = {
    mug: () => `${shadow}<path d="M128 78h12a20 20 0 0 1 0 52h-12" fill="none" stroke="${c}" stroke-width="11"/><rect x="48" y="58" width="82" height="114" rx="12" fill="${c}"/><ellipse cx="89" cy="60" rx="41" ry="6" fill="#00000026"/><path d="M89 112 73 96a9 9 0 0 1 16-11 9 9 0 0 1 16 11z" fill="${c2}"/>${T(89, 145, 18)}`,
    puzzle: () => `${shadow}<rect x="42" y="42" width="56" height="56" rx="6" fill="${c}"/><rect x="102" y="42" width="56" height="56" rx="6" fill="${c2}"/><rect x="42" y="102" width="56" height="56" rx="6" fill="${c2}"/><rect x="102" y="102" width="56" height="56" rx="6" fill="${c}"/><circle cx="100" cy="70" r="10" fill="${c}"/><circle cx="70" cy="100" r="10" fill="${c2}"/><circle cx="130" cy="100" r="10" fill="${c}"/><circle cx="100" cy="130" r="10" fill="${c2}"/><circle cx="72" cy="66" r="9" fill="#fff8"/><path d="M58 92a14 12 0 0 1 28 0" fill="#fff8"/>`,
    frame: () => `${shadow}<rect x="38" y="30" width="124" height="140" rx="6" fill="${c}"/><rect x="52" y="44" width="96" height="112" fill="#fff"/><circle cx="122" cy="72" r="11" fill="#ffc93c"/><path d="M52 156 88 102l22 28 14-16 24 42z" fill="${c2}"/>`,
    globe: () => `<path d="M58 138h84l12 34H46z" fill="${c}"/><circle cx="100" cy="86" r="58" fill="#cdeaf8" stroke="#ffffffcc" stroke-width="4"/><path d="M100 46l24 52H76z" fill="#2e7d4f"/><path d="M100 66l30 46H70z" fill="#3a9460"/><rect x="95" y="112" width="10" height="12" fill="#6d4c41"/><path d="M50 118q50 14 100 0v6a58 58 0 0 1-100 0z" fill="#fff"/>${[[70, 60], [130, 58], [80, 40], [122, 90], [62, 92], [140, 78], [108, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}${T(100, 162, 14)}`,
    socks: () => `${shadow}<path d="M96 30h34v84l18 16a17 17 0 0 1-20 27l-40-32z" fill="${c2}"/><path d="M60 38h34v84l18 16a17 17 0 0 1-20 27l-40-32z" fill="${c}"/><rect x="60" y="38" width="34" height="12" fill="#fff"/><rect x="60" y="62" width="34" height="8" fill="#fff6"/><circle cx="77" cy="96" r="11" fill="#fff"/><circle cx="77" cy="93" r="4" fill="${c2}"/><path d="M69 104a8 6 0 0 1 16 0" fill="${c2}"/>`,
    pen: () => `${shadow}<g transform="rotate(-32 100 100)"><rect x="30" y="88" width="122" height="24" rx="10" fill="${c}"/><path d="M152 90l28 10-28 10z" fill="#d9b85c"/><rect x="52" y="82" width="7" height="34" rx="2" fill="#d9b85c"/><rect x="120" y="88" width="6" height="24" fill="#d9b85c"/>${T(92, 105, 14, '#f3dc8a')}</g>`,
    thermos: () => `${shadow}<rect x="74" y="26" width="52" height="22" rx="7" fill="${c2}"/><rect x="68" y="42" width="64" height="132" rx="18" fill="${c}"/><rect x="80" y="70" width="40" height="18" rx="5" fill="#111c"/><text x="100" y="83" font-size="11" text-anchor="middle" fill="#7cffb2" font-family="monospace">62°C</text>${T(100, 128, 15, '#fff', -90)}`,
    box: () => `${shadow}<rect x="46" y="86" width="108" height="86" rx="6" fill="${c}"/><rect x="38" y="68" width="124" height="26" rx="6" fill="${c}"/><rect x="38" y="86" width="124" height="8" fill="#0002"/><rect x="92" y="68" width="16" height="104" fill="${c2}"/><path d="M100 68c-30-28-46-6-30 2 8 4 22-1 30-2zM100 68c30-28 46-6 30 2-8 4-22-1-30-2z" fill="${c2}"/>`,
    magnet: () => `${shadow}<path d="M100 30l52 110H48z" fill="#2e7d4f"/><rect x="92" y="140" width="16" height="22" fill="#6d4c41"/><path d="M100 18l5 10 11 1-8 7 3 11-11-6-11 6 3-11-8-7 11-1z" fill="#ffc93c"/><circle cx="100" cy="102" r="24" fill="#fff"/><circle cx="100" cy="97" r="8" fill="${c}"/><path d="M84 118a16 12 0 0 1 32 0" fill="${c}"/>${[[74, 128, c], [128, 126, c2], [86, 70, c2], [116, 80, c]].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="5" fill="${f}"/>`).join('')}`,
    shirt: () => `${shadow}<path d="M72 36 48 48 30 84l26 11 6-14v87h76V81l6 14 26-11-18-36-24-12a28 16 0 0 1-56 0z" fill="${c}"/><rect x="76" y="78" width="48" height="48" rx="4" fill="#fff"/><circle cx="100" cy="96" r="9" fill="${c2}"/><path d="M84 120a16 12 0 0 1 32 0" fill="${c2}"/>${T(100, 148, 15)}`,
    pillow: () => `${shadow}<path d="M42 46q58-14 116 0 12 54 0 108-58 14-116 0-12-54 0-108z" fill="${c}"/><rect x="66" y="62" width="68" height="62" rx="4" fill="#fff"/><circle cx="100" cy="84" r="10" fill="${c2}"/><path d="M82 118a18 13 0 0 1 36 0" fill="${c2}"/>${T(100, 144, 16)}`,
    lamp: () => `${shadow}<circle cx="100" cy="86" r="54" fill="#ffe08a"/><circle cx="100" cy="86" r="66" fill="#ffe08a33"/><circle cx="80" cy="70" r="9" fill="#f2c24e"/><circle cx="118" cy="104" r="12" fill="#f2c24e"/><circle cx="112" cy="62" r="5" fill="#f2c24e"/><rect x="96" y="138" width="8" height="20" fill="${c}"/><rect x="66" y="156" width="68" height="16" rx="5" fill="${c}"/>${T(100, 168, 11)}`,
    chocolate: () => `${shadow}<g transform="rotate(-10 100 100)"><rect x="52" y="34" width="96" height="136" rx="6" fill="#5d3a29"/><path d="M52 68h96M52 102h96M84 34v68M116 34v68" stroke="#3f2519" stroke-width="4"/><rect x="52" y="100" width="96" height="70" rx="6" fill="${c}"/><rect x="52" y="100" width="96" height="10" fill="${c2}"/>${T(100, 146, 18)}</g>`,
    glass: () => `${shadow}<g fill="#e9f5ff" stroke="${c}" stroke-width="4"><path d="M50 44h42l-6 58a15 15 0 0 1-30 0z"/><path d="M108 44h42l-6 58a15 15 0 0 1-30 0z"/></g><path d="M54 76h34l-3 26a12 12 0 0 1-28 0z" fill="${c2}"/><path d="M112 76h34l-3 26a12 12 0 0 1-28 0z" fill="${c2}"/><g stroke="${c}" stroke-width="5"><path d="M71 117v40M129 117v40"/><path d="M54 160h34M112 160h34"/></g>`,
    newspaper: () => `${shadow}<rect x="44" y="30" width="112" height="142" rx="4" fill="#fff" stroke="#d8d2cc" stroke-width="2"/><rect x="54" y="42" width="92" height="16" fill="${c}"/><text x="100" y="54" font-size="10" fill="#fff" text-anchor="middle" font-family="Georgia,serif" font-weight="700">AŞK GAZETESİ</text><rect x="54" y="66" width="46" height="44" fill="${c2}"/><circle cx="77" cy="82" r="7" fill="#fff"/><path d="M64 106a13 10 0 0 1 26 0" fill="#fff"/>${[70, 80, 90, 100].map(y => `<rect x="106" y="${y}" width="40" height="4" fill="#cfc7bf"/>`).join('')}${[120, 130, 140, 150, 160].map(y => `<rect x="54" y="${y}" width="92" height="4" fill="#cfc7bf"/>`).join('')}`,
    prints: () => `${shadow}<g transform="rotate(-12 100 100)"><rect x="46" y="44" width="92" height="112" fill="#fff" stroke="#e5ddd5"/><rect x="54" y="52" width="76" height="76" fill="${c2}"/></g><g transform="rotate(8 100 100)"><rect x="60" y="40" width="92" height="112" fill="#fff" stroke="#e5ddd5"/><rect x="68" y="48" width="76" height="76" fill="${c}"/><circle cx="122" cy="68" r="9" fill="#ffc93c"/><path d="M68 124l26-34 18 22 12-12 20 24z" fill="#ffffff99"/></g>`,
    journal: () => `${shadow}<rect x="50" y="30" width="104" height="142" rx="6" fill="#00000022"/><rect x="46" y="26" width="104" height="142" rx="6" fill="${c}"/><rect x="46" y="26" width="14" height="142" rx="4" fill="#0002"/><rect x="136" y="26" width="8" height="142" fill="${c2}"/><path d="M136 168v12l4-4 4 4v-12z" fill="${c2}"/><rect x="72" y="58" width="58" height="44" rx="4" fill="#fff"/><path d="M101 92 90 81a6 6 0 0 1 11-7 6 6 0 0 1 11 7z" fill="${c}"/>${T(101, 132, 15)}`,
    set: () => `${shadow}<rect x="34" y="96" width="132" height="76" rx="6" fill="#d9c7a1"/><rect x="34" y="96" width="132" height="14" fill="#0001"/><g transform="rotate(-8 80 80)"><rect x="50" y="34" width="62" height="84" rx="5" fill="${c}"/><rect x="50" y="34" width="9" height="84" fill="#0002"/><rect x="66" y="52" width="36" height="24" rx="3" fill="#fff"/>${T(84, 98, 12)}</g><circle cx="134" cy="66" r="18" fill="${c2}"/><circle cx="134" cy="66" r="7" fill="#fff"/><rect x="118" y="34" width="30" height="20" rx="2" fill="#fff" transform="rotate(12 133 44)"/><circle cx="70" cy="140" r="9" fill="${c2}"/><path d="M100 132l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${c}"/><rect x="122" y="128" width="30" height="22" rx="3" fill="#fff"/>`,
    stickers: () => `${shadow}<rect x="40" y="30" width="120" height="142" rx="8" fill="#fff" stroke="#e5ddd5" stroke-width="2"/><g stroke="#fff" stroke-width="4"><path d="M76 72 62 58a10 10 0 0 1 14-14 10 10 0 0 1 14 14z" fill="${c}"/><circle cx="124" cy="60" r="16" fill="${c2}"/><path d="M76 100l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z" fill="${c2}"/><rect x="104" y="98" width="36" height="28" rx="14" fill="${c}"/><circle cx="122" cy="150" r="10" fill="${c}"/></g>${L ? `<rect x="54" y="138" width="50" height="22" rx="11" fill="${c}" stroke="#fff" stroke-width="3"/>${T(79, 154, 13)}` : `<circle cx="72" cy="150" r="10" fill="${c2}" stroke="#fff" stroke-width="4"/>`}<path d="M150 30v20h-20" fill="#f1ece6"/>`,
    washi: () => `${shadow}${[[66, 88, c], [118, 76, c2], [92, 132, c]].map(([x, y, f], i) => `<circle cx="${x}" cy="${y}" r="34" fill="${f}"/><circle cx="${x}" cy="${y}" r="34" fill="none" stroke="#fff6" stroke-width="2" stroke-dasharray="4 5"/><circle cx="${x}" cy="${y}" r="16" fill="#fff"/><circle cx="${x}" cy="${y}" r="16" fill="none" stroke="#0001" stroke-width="3"/>`).join('')}<path d="M126 132h44l-4 8 4 8h-44z" fill="${c}" opacity=".85"/>`,
    pattern: () => `${shadow}<g transform="rotate(-10 100 100)"><rect x="44" y="34" width="98" height="130" fill="${c2}"/>${[52, 78, 104, 130].map(y => `<circle cx="66" cy="${y}" r="5" fill="${c}"/><circle cx="96" cy="${y + 10}" r="5" fill="${c}"/><circle cx="124" cy="${y}" r="5" fill="${c}"/>`).join('')}</g><g transform="rotate(6 100 100)"><rect x="60" y="40" width="98" height="130" fill="#fff" stroke="#e5ddd5"/>${[56, 86, 116, 146].map((y, i) => `<path d="M${i % 2 ? 78 : 92} ${y}a8 8 0 1 1 0 .1M${i % 2 ? 128 : 116} ${y + 4}a8 8 0 1 1 0 .1" fill="none" stroke="${c}" stroke-width="5"/>`).join('')}</g>`,
    polaroid: () => `${shadow}<g transform="rotate(-10 100 100)"><rect x="40" y="40" width="86" height="104" rx="2" fill="#fff" stroke="#e5ddd5"/><rect x="48" y="48" width="70" height="70" fill="${c2}"/></g><g transform="rotate(7 100 100)"><rect x="70" y="34" width="86" height="104" rx="2" fill="#fff" stroke="#e5ddd5"/><rect x="78" y="42" width="70" height="70" fill="${c}"/><circle cx="130" cy="60" r="8" fill="#ffc93c"/><path d="M78 112l22-30 16 20 10-10 22 20z" fill="#ffffff99"/><path d="M86 126h40" stroke="#9aa" stroke-width="2" stroke-linecap="round"/></g>`,
    strip: () => `${shadow}<g transform="rotate(-8 100 100)"><rect x="70" y="18" width="56" height="160" rx="2" fill="#fff" stroke="#e5ddd5"/>${[24, 61, 98, 135].map((y, i) => `<rect x="76" y="${y}" width="44" height="33" fill="${i % 2 ? c2 : c}"/><circle cx="98" cy="${y + 14}" r="6" fill="#fff9"/>`).join('')}</g>`,
    letter: () => `${shadow}<g transform="rotate(-6 100 100)"><rect x="52" y="24" width="96" height="112" fill="#fffdf8" stroke="#e5ddd5"/>${[50, 62, 74, 86, 98].map(y => `<path d="M64 ${y}h72" stroke="#d8cfc4" stroke-width="3" stroke-linecap="round"/>`).join('')}${T(100, 42, 11, '#7a5a4a')}</g><path d="M36 96h128v76H36z" fill="${c2}"/><path d="M36 96l64 46 64-46" fill="none" stroke="#0002" stroke-width="3"/><path d="M36 172l50-38M164 172l-50-38" stroke="#0001" stroke-width="3"/><circle cx="100" cy="140" r="15" fill="${c}"/><circle cx="100" cy="140" r="15" fill="none" stroke="#fff5" stroke-width="2" stroke-dasharray="3 3"/><path d="M100 147l-6-6a4 4 0 0 1 6-5 4 4 0 0 1 6 5z" fill="#fff8"/>`,
    club: () => `${shadow}<rect x="30" y="54" width="140" height="104" rx="6" fill="${c}"/><path d="M30 60l70 52 70-52" fill="none" stroke="#fff6" stroke-width="4"/><rect x="132" y="66" width="26" height="30" fill="#fff"/><rect x="136" y="70" width="18" height="22" fill="${c2}"/><path d="M48 30l18 22M150 26l-12 24M100 20v26" stroke="${c2}" stroke-width="5" stroke-linecap="round"/><path d="M70 84l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${c2}"/>${T(100, 144, 15)}`,
    postcard: () => `${shadow}<g transform="rotate(-8 100 100)"><rect x="30" y="50" width="120" height="82" rx="3" fill="${c2}"/><path d="M30 112l30-26 22 18 20-14 48 36v6H30z" fill="${c}"/><circle cx="122" cy="72" r="9" fill="#fff"/></g><g transform="rotate(5 100 100)"><rect x="52" y="76" width="120" height="82" rx="3" fill="#fffdf8" stroke="#e5ddd5"/><path d="M112 86v62" stroke="#d8cfc4" stroke-width="2"/><rect x="146" y="84" width="18" height="22" fill="${c}"/>${[118, 130, 142].map(y => `<path d="M120 ${y}h40" stroke="#d8cfc4" stroke-width="2"/>`).join('')}<path d="M62 100h40M62 112h34M62 124h40" stroke="#c9bdb0" stroke-width="3" stroke-linecap="round"/></g>`,
    seal: () => `${shadow}<g transform="rotate(-30 100 100)"><rect x="92" y="18" width="16" height="90" rx="8" fill="#8d6e63"/><rect x="88" y="100" width="24" height="16" rx="3" fill="${c2}"/><rect x="84" y="114" width="32" height="14" rx="3" fill="${c2}"/></g><circle cx="138" cy="140" r="24" fill="${c}"/><circle cx="138" cy="140" r="24" fill="none" stroke="#0002" stroke-width="5"/><path d="M138 150l-9-9a6 6 0 0 1 9-8 6 6 0 0 1 9 8z" fill="#0003"/><rect x="34" y="132" width="44" height="9" rx="4" fill="${c}"/><rect x="38" y="148" width="44" height="9" rx="4" fill="#d9b85c"/><rect x="36" y="164" width="44" height="9" rx="4" fill="#1f6b45"/>`,
    keychain: () => `${shadow}<circle cx="100" cy="46" r="20" fill="none" stroke="#a9a9b2" stroke-width="6"/><rect x="96" y="62" width="8" height="18" fill="#a9a9b2"/><rect x="64" y="78" width="72" height="90" rx="14" fill="${c}"/><circle cx="100" cy="92" r="5" fill="#fff"/>${T(100, 140, 34, c2)}`
  };
  return `<svg viewBox="0 0 200 200" ${attrs} role="img" aria-label="${esc(p.name || '')}">${(D[p.type] || D.box)()}</svg>`;
};

// Tanıtım kartlarının hareketli çizimleri (yılbaşı ağacı, açılan defter, kalpli zarf, mühürlü mektup)
window.bannerArt = function (key) {
  if (key === 'yilbasi') return `<svg class="ba ba-tree" viewBox="0 0 220 220" role="img" aria-label="Süslü yılbaşı ağacı">
    <rect width="220" height="220" fill="#f6f8f8"/>
    ${[[30, 40], [190, 30], [40, 120], [196, 110], [150, 22], [70, 18]].map(([x, y], i) => `<circle class="tw" style="animation-delay:${i * .35}s" cx="${x}" cy="${y}" r="2" fill="#d5dde0"/>`).join('')}
    <ellipse cx="110" cy="198" rx="62" ry="7" fill="#e3e9ec"/>
    <rect x="102" y="172" width="16" height="22" fill="#8a5a3c"/>
    <path d="M110 34 64 96h22l-34 42h24l-36 44h140l-36-44h24l-34-42h22z" fill="#2f7d55"/>
    <path d="M110 34v148h70l-36-44h24l-34-42h22z" fill="#25663f"/>
    ${[[92, 80, '#f2c14e'], [124, 92, '#e2453c'], [84, 120, '#e2453c'], [132, 132, '#f2c14e'], [76, 160, '#f2c14e'], [104, 150, '#e2453c'], [150, 166, '#f2c14e']].map(([x, y, c], i) => `<circle class="tw" style="animation-delay:${i * .25}s" cx="${x}" cy="${y}" r="4" fill="${c}"/>`).join('')}
    <g class="star"><path d="M110 14l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#f2c14e"/>
      <path d="M110 2v6M94 8l4 5M126 8l-4 5M88 24h6M126 24h6" stroke="#f2c14e" stroke-width="2" stroke-linecap="round" class="rays"/></g>
    <g class="orn"><path d="M156 120v14" stroke="#c99a3c" stroke-width="2"/><rect x="151" y="130" width="10" height="7" rx="1.5" fill="#d9b05b"/>
      <circle cx="156" cy="156" r="21" fill="#e2453c"/><circle cx="149" cy="148" r="5" fill="#ffffff40"/>
      <text x="156" y="164" text-anchor="middle" font-family="'Brush Script MT','Segoe Script',cursive" font-style="italic" font-size="24" fill="#fff">A</text></g>
  </svg>`;
  if (key === 'defter') return `<svg class="ba ba-book" viewBox="0 0 220 220" role="img" aria-label="Açılan anı defteri">
    <rect width="220" height="220" fill="#f6f8f8"/>
    ${[[30, 40], [190, 30], [40, 170], [196, 150], [150, 22], [70, 18]].map(([x, y], i) => `<circle class="tw" style="animation-delay:${i * .35}s" cx="${x}" cy="${y}" r="2" fill="#d5dde0"/>`).join('')}
    <ellipse cx="110" cy="186" rx="80" ry="7" fill="#e3e9ec"/>
    <path d="M30 60q40-10 80 6v116q-40-16-80-6z" fill="#fffdf8" stroke="#e0d6ca" stroke-width="2"/>
    <path d="M110 66q40-16 80-6v116q-40-10-80 6z" fill="#fffdf8" stroke="#e0d6ca" stroke-width="2"/>
    <g transform="rotate(-6 70 100)"><rect x="46" y="76" width="44" height="52" fill="#fff" stroke="#e5ddd5"/><rect x="50" y="80" width="36" height="36" fill="#e2453c"/><circle cx="76" cy="90" r="5" fill="#f2c14e"/></g>
    <rect x="52" y="70" width="22" height="8" fill="#f2c14e" opacity=".8" transform="rotate(-20 63 74)"/>
    ${[96, 108, 120, 132].map(y => `<path d="M126 ${y}h48" stroke="#d8cfc4" stroke-width="3" stroke-linecap="round"/>`).join('')}
    <g class="pg"><path d="M110 66q40-16 80-6v116q-40-10-80 6z" fill="#2f7d55"/><rect x="132" y="92" width="40" height="30" rx="4" fill="#fff"/><path d="M152 114l-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6z" fill="#e2453c"/></g>
    <path d="M150 176v26l6-6 6 6v-26" fill="#e2453c"/>
  </svg>`;
  if (key === 'mailclub') return `<svg class="ba ba-heart" viewBox="0 0 220 220" role="img" aria-label="Kalpli zarf">
    ${[[110, 30], [178, 70], [170, 176], [50, 176], [42, 70]].map(([x, y], i) => `<circle class="dot" style="animation-delay:${i * .2}s" cx="${x}" cy="${y}" r="4" fill="#ff9f1c"/>`).join('')}
    <rect x="44" y="88" width="132" height="90" rx="6" fill="none" stroke="#ff6a3d" stroke-width="6" stroke-linejoin="round"/>
    <path d="M44 94l66 48 66-48" fill="none" stroke="#ff6a3d" stroke-width="6" stroke-linejoin="round"/>
    <path class="hp" d="M110 92c-17-11-28-21-28-33 0-8 6-14 14-14 6 0 11 3 14 9 3-6 8-9 14-9 8 0 14 6 14 14 0 12-11 22-28 33z" fill="#ff6a3d"/>
  </svg>`;
  return `<svg class="ba ba-cake" viewBox="0 0 220 220" role="img" aria-label="Mum mühürlü mektup">
    <circle cx="110" cy="110" r="96" fill="#8ea2c6"/><circle cx="110" cy="110" r="88" fill="#fff"/><circle cx="110" cy="110" r="82" fill="#0f3b7d"/>
    <path d="M52 76h116v74H52z" fill="#f6efe4"/>
    <path d="M52 76l58 44 58-44" fill="none" stroke="#d8cfc4" stroke-width="4"/>
    <rect x="140" y="84" width="20" height="24" fill="#ffd21f"/><rect x="144" y="88" width="12" height="16" fill="#ff3d6b"/>
    <circle cx="110" cy="122" r="17" fill="#ff3d6b"/><circle cx="110" cy="122" r="17" fill="none" stroke="#0002" stroke-width="4"/>
    <path d="M110 129l-7-7a4.5 4.5 0 0 1 7-6 4.5 4.5 0 0 1 7 6z" fill="#fff8"/>
    <rect x="104" y="40" width="12" height="26" rx="2" fill="#f6a623"/><path class="fl" d="M110 20c6 7 7 12 0 18-7-6-6-11 0-18z" fill="#ff5a4e"/>
    <path d="M60 164h100" stroke="#cfd7e6" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
};

// Keşfet videolarının kapak görseli (video yokken): ışıklı arka plan üzerinde ürün
window.reelPoster = function (p) {
  const lights = [[30, 40, '#ffd166'], [170, 60, '#ef476f'], [60, 120, '#ffd166'], [150, 150, '#06d6a0'], [40, 230, '#ef476f'], [180, 250, '#ffd166'], [110, 30, '#ffffff'], [90, 300, '#ffd166'], [20, 310, '#ef476f'], [175, 320, '#ffffff']];
  return `<svg class="poster" viewBox="0 0 200 356" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="rg${p.id}" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${p.bg}"/><stop offset=".55" stop-color="${p.c || '#7a1f2b'}" stop-opacity=".55"/><stop offset="1" stop-color="#1b0f12"/></radialGradient></defs>
    <rect width="200" height="356" fill="#1b0f12"/><rect width="200" height="356" fill="url(#rg${p.id})"/>
    ${lights.map(([x, y, c], i) => `<circle cx="${x}" cy="${y}" r="${6 + (i % 3) * 4}" fill="${c}" opacity=".35"/>`).join('')}
    ${art(p, undefined, 'x="20" y="90" width="160" height="160"')}
  </svg>`;
};

// Ana sayfa banner'ı (SLIDES). Site ve yönetim paneli önizlemesi aynı HTML'i kullanır.
window.sparkleSvg = `<svg class="bgd" viewBox="0 0 260 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[30, 40, 'g'], [220, 50, 'r'], [40, 210, 'r'], [228, 200, 'g'], [130, 22, 'd'], [18, 130, 'd'], [244, 128, 'd'], [120, 240, 'd']].map(([x, y, k]) => k === 'd' ? `<circle cx="${x}" cy="${y}" r="1.6" fill="#c9b8a8"/>` : `<path d="M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="${k === 'g' ? '#e2b04a' : '#e9736a'}"/>`).join('')}</svg>`;
window.slideHtml = function (s, i = 0, n = 1) {
  const title = s.title || (window.TAGN && TAGN[s.tag]) || s.t;
  const a = `data-tag="${esc(s.tag)}" data-title="${esc(title)}" aria-roledescription="slide" aria-label="${i + 1} / ${n}: ${esc(s.t)}"`;
  if (s.img) return `<button class="slide pic" ${a}><picture>${s.imgM ? `<source media="(max-width: 900px)" srcset="${esc(s.imgM)}">` : ''}<img src="${esc(s.img)}" alt="${esc(s.t)}"${i ? ' loading="lazy"' : ''}></picture></button>`;
  return `<button class="slide" ${a} style="--sb:${esc(s.bg || '#f6efe4')};--si:${esc(s.fg || '#0b2a3c')}"><span class="s-txt">${s.kicker ? `<small>${esc(s.kicker)}</small>` : ''}<span class="s-h">${esc(s.t)}</span>${s.p ? `<span class="s-p">${esc(s.p)}</span>` : ''}${s.btn ? `<span class="s-btn">${esc(s.btn)}</span>` : ''}</span>
    <span class="s-art" aria-hidden="true">${sparkleSvg}${(s.art || []).slice(0, 3).map((x, k) => `<span class="a a${k}">${art(x, x.label || '')}</span>`).join('')}</span></button>`;
};

// Panelde yazılan sayfa metinleri için basit biçim: "## Başlık", "### Alt başlık", "- madde", **kalın**, boş satır = yeni paragraf
window.mdLite = function (txt) {
  const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inl = s => e(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  let out = '', list = false, para = [];
  const flush = () => { if (para.length) { out += `<p>${para.map(inl).join('<br>')}</p>`; para = [] } if (list) { out += '</ul>'; list = false } };
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const l = raw.trim();
    if (!l) { flush(); continue }
    let m;
    if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { flush(); out += `<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`; continue }
    if ((m = l.match(/^[-•]\s+(.*)$/))) { if (para.length) { out += `<p>${para.map(inl).join('<br>')}</p>`; para = [] } if (!list) { out += '<ul>'; list = true } out += `<li>${inl(m[1])}</li>`; continue }
    if (list) { out += '</ul>'; list = false }
    para.push(l);
  }
  flush();
  return out;
};
