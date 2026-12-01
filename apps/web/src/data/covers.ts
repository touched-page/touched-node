function createCalvinoCoverDataUri(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
    <defs>
      <linearGradient id="night" x2="1" y2="1"><stop stop-color="#172e38"/><stop offset="1" stop-color="#09161f"/></linearGradient>
      <linearGradient id="gold" x2="1" y2="1"><stop stop-color="#f1d9a0"/><stop offset="0.5" stop-color="#b89559"/><stop offset="1" stop-color="#e3c88d"/></linearGradient>
      <pattern id="paper" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="0.5" fill="#e2cd9b" opacity="0.08"/></pattern>
    </defs>
    <rect width="600" height="900" fill="url(#night)"/>
    <rect width="600" height="900" fill="url(#paper)"/>
    <rect x="28" y="28" width="544" height="844" fill="none" stroke="#bd9e65" stroke-opacity="0.45"/>
    <g fill="none" stroke="#d7bb7c" stroke-width="1" opacity="0.48">
      <path d="M88 310L204 256L325 303L474 224L512 368L406 421L325 303L202 398L88 310M204 256L202 398M474 224L406 421"/>
      <circle cx="325" cy="303" r="58" stroke-dasharray="2 8"/>
    </g>
    <g fill="#ead39b">
      <circle cx="88" cy="310" r="3"/><circle cx="204" cy="256" r="4"/><circle cx="325" cy="303" r="3"/>
      <circle cx="474" cy="224" r="4"/><circle cx="512" cy="368" r="2"/><circle cx="406" cy="421" r="3"/><circle cx="202" cy="398" r="2"/>
    </g>
    <g fill="none" stroke="url(#gold)">
      <path d="M116 684V519A184 184 0 0 1 484 519V684" stroke-width="3"/>
      <path d="M140 684V519A160 160 0 0 1 460 519V684" stroke-width="1"/>
      <path d="M208 684V555A92 92 0 0 1 392 555V684" stroke-width="3"/>
      <path d="M230 684V555A70 70 0 0 1 370 555V684" stroke-width="1"/>
      <path d="M278 684V595A22 22 0 0 1 322 595V684M82 684H518M116 697H484M157 710H443" stroke-width="1.5"/>
      <path d="M300 618V678M291 632H309M287 648H313M282 665H318" stroke-width="1"/>
    </g>
    <g fill="#ead6a6" text-anchor="middle">
      <text x="300" y="100" font-family="Georgia,serif" font-size="19" letter-spacing="6">ITALO CALVINO</text>
      <text x="300" y="157" font-family="Georgia,serif" font-size="31" letter-spacing="2">LE CITTÀ INVISIBILI</text>
      <path d="M265 190H335" stroke="#c5a66a"/>
      <text x="300" y="779" font-family="Noto Serif SC,Songti SC,serif" font-size="32" letter-spacing="8">看不见的城市</text>
      <text x="300" y="824" font-family="Georgia,serif" font-size="11" letter-spacing="4">CITIES · MEMORY · DESIRE</text>
    </g>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
}

export const calvinoCoverUrl = createCalvinoCoverDataUri();

export function makeEditorialCoverDataUri(title: string, subtitle = 'TOUCHED.PAGE', bgStart = '#0f172a', bgEnd = '#1e293b', accent = '#38bdf8'): string {
  const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
    <defs><linearGradient id="background" x2="1" y2="1"><stop stop-color="${escapeXml(bgStart)}"/><stop offset="1" stop-color="${escapeXml(bgEnd)}"/></linearGradient></defs>
    <rect width="600" height="900" fill="url(#background)"/>
    <g fill="none" stroke="${escapeXml(accent)}">
      <rect x="30" y="30" width="540" height="840" stroke-opacity="0.3"/>
      <path d="M62 170V62H170M430 838H538V730" stroke-opacity="0.55"/>
      <circle cx="300" cy="350" r="155" stroke-opacity="0.24"/>
      <circle cx="300" cy="350" r="112" stroke-opacity="0.14"/>
      <path d="M145 350H455M300 195V505M190 460L410 240" stroke-opacity="0.2"/>
      <path d="M265 620H335" stroke-width="2" stroke-opacity="0.7"/>
    </g>
    <circle cx="410" cy="240" r="5" fill="${escapeXml(accent)}"/>
    <g text-anchor="middle">
      <text x="300" y="700" fill="#f4f4f5" font-family="Noto Serif SC,Songti SC,serif" font-size="40" letter-spacing="5">${escapeXml(title)}</text>
      <text x="300" y="753" fill="${escapeXml(accent)}" font-family="Georgia,serif" font-size="15" letter-spacing="2">${escapeXml(subtitle)}</text>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
}
