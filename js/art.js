// Ürün çizimleri: gerçek ürün fotoğraflarınız gelene kadar her ürün türü için basit SVG çizimler.
// Fotoğraf eklemek için data.js'te ürüne img: 'img/urun.jpg' yazmanız yeterli.
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

window.art = function (p, label, attrs = '') {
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
    keychain: () => `${shadow}<circle cx="100" cy="46" r="20" fill="none" stroke="#a9a9b2" stroke-width="6"/><rect x="96" y="62" width="8" height="18" fill="#a9a9b2"/><rect x="64" y="78" width="72" height="90" rx="14" fill="${c}"/><circle cx="100" cy="92" r="5" fill="#fff"/>${T(100, 140, 34, c2)}`
  };
  return `<svg viewBox="0 0 200 200" ${attrs} role="img" aria-label="${esc(p.name || '')}">${(D[p.type] || D.box)()}</svg>`;
};

// Tanıtım kartlarının hareketli çizimleri (yılbaşı ağacı, kalp, doğum günü pastası)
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
  if (key === 'sevgili') return `<svg class="ba ba-heart" viewBox="0 0 220 220" role="img" aria-label="Kalp">
    ${[[110, 40], [168, 82], [150, 160], [70, 160], [52, 82]].map(([x, y], i) => `<circle class="dot" style="animation-delay:${i * .2}s" cx="${x}" cy="${y}" r="4" fill="#ff9f1c"/>`).join('')}
    <path class="hp" d="M110 150c-26-17-42-33-42-51 0-12 9-21 21-21 9 0 16 5 21 13 5-8 12-13 21-13 12 0 21 9 21 21 0 18-16 34-42 51z" fill="none" stroke="#ff6a3d" stroke-width="7" stroke-linejoin="round"/>
  </svg>`;
  return `<svg class="ba ba-cake" viewBox="0 0 220 220" role="img" aria-label="Doğum günü pastası">
    <circle cx="110" cy="110" r="96" fill="#8ea2c6"/><circle cx="110" cy="110" r="88" fill="#fff"/><circle cx="110" cy="110" r="82" fill="#0f3b7d"/>
    ${[80, 110, 140].map((x, i) => `<rect x="${x - 5}" y="64" width="10" height="34" rx="2" fill="#f6a623"/><path class="fl" style="animation-delay:${i * .15}s" d="M${x} 44c6 7 7 12 0 18-7-6-6-11 0-18z" fill="#ff5a4e"/>`).join('')}
    <path d="M58 100h104v58H58z" fill="#ffd21f"/>
    <path d="M58 98h104v16c-6 0-6 10-13 10s-6-10-13-10-6 12-13 12-6-12-13-12-6 10-13 10-6-10-13-10-6 10-13 10-6-10-13-10z" fill="#ff3d6b"/>
    <path d="M50 158h120" stroke="#cfd7e6" stroke-width="4" stroke-linecap="round"/>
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
