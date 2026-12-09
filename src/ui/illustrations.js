export function getMissionIllustration(key) {
  switch (key) {
    case 'cairn':
      return `
        <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Stone monument cairn blueprint beside Aberdeen Waterfall">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d241c"/>
              <stop offset="100%" stop-color="#133328"/>
            </linearGradient>
            <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.85"/>
              <stop offset="100%" stop-color="#0284c7" stop-opacity="0.45"/>
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#sky)"/>
          <!-- Cliff & foliage -->
          <path d="M0 40 L125 32 L150 165 L0 175 Z" fill="#172c24"/>
          <path d="M270 50 L400 35 L400 180 L250 170 Z" fill="#14261f"/>
          <!-- Waterfall cascade -->
          <rect x="64" y="34" width="44" height="128" rx="6" fill="url(#water)"/>
          <line x1="75" y1="42" x2="75" y2="152" stroke="#e0f2fe" stroke-width="2" stroke-dasharray="10 6" opacity="0.7"/>
          <line x1="92" y1="50" x2="92" y2="154" stroke="#e0f2fe" stroke-width="2" stroke-dasharray="12 7" opacity="0.6"/>
          <!-- Mist & river -->
          <ellipse cx="88" cy="166" rx="66" ry="14" fill="#bae6fd" opacity="0.25"/>
          <path d="M0 172 Q180 155 400 175 L400 220 L0 220 Z" fill="#0e292d"/>
          <!-- Shoreline rock slab -->
          <ellipse cx="240" cy="182" rx="84" ry="18" fill="#334155"/>
          <!-- 5-stone balanced cairn monument -->
          <ellipse cx="240" cy="165" rx="46" ry="13" fill="#64748b" stroke="#94a3b8" stroke-width="1.5"/>
          <ellipse cx="240" cy="144" rx="35" ry="11" fill="#78879a" stroke="#cbd5e1" stroke-width="1.5"/>
          <ellipse cx="240" cy="126" rx="26" ry="9" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.5"/>
          <ellipse cx="240" cy="110" rx="18" ry="7.5" fill="#cbd5e1" stroke="#f1f5f9" stroke-width="1.5"/>
          <ellipse cx="240" cy="96" rx="11" ry="6" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.5"/>
          <!-- Blueprint callout -->
          <line x1="256" y1="96" x2="312" y2="76" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="3 3"/>
          <text x="316" y="78" fill="#fde68a" font-size="10" font-family="sans-serif" font-weight="bold">Capstone</text>
          <line x1="286" y1="165" x2="316" y2="148" stroke="#34d399" stroke-width="1.2" stroke-dasharray="3 3"/>
          <text x="319" y="151" fill="#a7f3d0" font-size="10" font-family="sans-serif" font-weight="bold">Flat Base</text>
          <text x="16" y="24" fill="#a7f3d0" font-size="11" font-family="sans-serif" font-weight="bold">BLUEPRINT: 5-STONE CAIRN MONUMENT</text>
        </svg>`;
    case 'countryside':
      return `
        <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="12km solo countryside road route map">
          <rect width="400" height="220" fill="#0d1b16"/>
          <!-- Rolling hills -->
          <path d="M0 128 Q110 82 220 116 T400 105 L400 220 L0 220 Z" fill="#142d23"/>
          <path d="M0 155 Q150 120 290 150 T400 142 L400 220 L0 220 Z" fill="#183a2d"/>
          <!-- Winding country road -->
          <path d="M40 210 C120 175 110 155 190 142 C270 129 295 95 345 78" fill="none" stroke="#334155" stroke-width="18" stroke-linecap="round"/>
          <path d="M40 210 C120 175 110 155 190 142 C270 129 295 95 345 78" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="8 8" stroke-linecap="round"/>
          <!-- Waypoint markers -->
          <circle cx="52" cy="202" r="7" fill="#34d399" stroke="#ecfdf5" stroke-width="2"/>
          <text x="64" y="206" fill="#ecfdf5" font-size="10" font-family="sans-serif" font-weight="bold">0 km Start</text>
          <circle cx="192" cy="141" r="7" fill="#38bdf8" stroke="#ecfdf5" stroke-width="2"/>
          <text x="148" y="128" fill="#bae6fd" font-size="10" font-family="sans-serif" font-weight="bold">6 km Turnaround</text>
          <circle cx="345" cy="78" r="8" fill="#fbbf24" stroke="#ecfdf5" stroke-width="2"/>
          <text x="292" y="62" fill="#fde68a" font-size="10" font-family="sans-serif" font-weight="bold">12 km Finish</text>
          <!-- Sun -->
          <circle cx="330" cy="36" r="16" fill="#fbbf24" opacity="0.8"/>
          <text x="16" y="24" fill="#a7f3d0" font-size="11" font-family="sans-serif" font-weight="bold">SOLO ENDURANCE ROUTE · 12.0 KM</text>
        </svg>`;
    case 'stars':
      return `
        <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Night sky constellation chart">
          <rect width="400" height="220" fill="#071019"/>
          <circle cx="95" cy="65" r="2.5" fill="#fde68a"/><circle cx="145" cy="48" r="3" fill="#fff"/>
          <circle cx="195" cy="78" r="2.5" fill="#fde68a"/><circle cx="245" cy="52" r="3.5" fill="#38bdf8"/>
          <circle cx="290" cy="92" r="2.5" fill="#fff"/><circle cx="325" cy="62" r="3" fill="#fde68a"/>
          <polyline points="95,65 145,48 195,78 245,52 290,92 325,62" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.7"/>
          <path d="M0 175 L90 138 L175 162 L270 126 L400 168 L400 220 L0 220 Z" fill="#0d1d18"/>
          <text x="16" y="24" fill="#bae6fd" font-size="11" font-family="sans-serif" font-weight="bold">DARK SKY OBSERVATION · 3 CONSTELLATIONS</text>
        </svg>`;
    default:
      return `
        <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Outdoor adventure expedition card">
          <rect width="400" height="220" fill="#0e1f19"/>
          <path d="M0 160 L85 95 L165 145 L245 78 L335 140 L400 112 L400 220 L0 220 Z" fill="#17382b"/>
          <circle cx="200" cy="95" r="36" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="6 5" opacity="0.75"/>
          <polygon points="200,66 208,95 200,89 192,95" fill="#fbbf24"/>
          <text x="16" y="24" fill="#a7f3d0" font-size="11" font-family="sans-serif" font-weight="bold">FIELD EXPEDITION BRIEFING</text>
        </svg>`;
  }
}
