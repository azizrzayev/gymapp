// Bütün şəkillər SVG ilə çəkilir: internet və kənar fayl lazım deyil.

/* ---------- Fokus kartının səhnəsi: ay və atlet ---------- */
export const scene = kind => `<svg class="scene" viewBox="0 0 220 220" aria-hidden="true"><circle class="r3" cx="130" cy="96" r="104"/><circle class="r2" cx="130" cy="96" r="88"/><circle class="r1" cx="130" cy="96" r="70"/>${{
  strength: `<g class="man"><circle cx="130" cy="52" r="9.500"/><path class="torso" d="M112 70Q130 62 148 70L141 110Q130 114 119 110z"/>
    <path class="arm" d="M114 73L99 95L93 117M146 73L161 95L167 117"/><path class="leg" d="M123 110L116 142L118 178M137 110L144 142L142 178"/><path class="foot" d="M118 178h-9M142 178h9"/>
    <path class="bar" d="M46 118h168"/><rect x="52" y="90" width="10" height="56" rx="4"/><rect x="66" y="98" width="7" height="40" rx="3"/><rect x="198" y="90" width="10" height="56" rx="4"/><rect x="187" y="98" width="7" height="40" rx="3"/></g>`,
  cardio: '<path class="road" d="M60 196C150 184 70 140 128 124S120 84 158 62"/><circle class="pin0" cx="60" cy="196" r="7"/><circle class="pin" cx="158" cy="62" r="10"/>',
  walk: '<g class="man"><circle cx="150" cy="104" r="9.500"/><path class="arm" d="M140 114L118 122L100 118"/><path class="leg" d="M136 118L104 146L74 160L46 172M104 146L132 168L168 172"/></g>',
}[kind]}<path class="ground" d="M-20 220V188Q110 156 240 188V220z"/></svg>`;

/* ---------- Disk: seriya kartının obrazı. mood: done | wait | danger | start ---------- */
export function mascot(mood) {
  const face = {
    done: '<path class="fl" d="M39 47q5-7 10 0M71 47q5-7 10 0"/><path class="fl" d="M45 74q15 16 30 0"/>',
    wait: '<circle class="ff" cx="44" cy="47" r="5"/><circle class="ff" cx="76" cy="47" r="5"/><path class="fl" d="M49 77q11 6 22 0"/>',
    danger: '<path class="fl" d="M36 38l12 5M84 38l-12 5"/><circle class="ff" cx="44" cy="51" r="5"/><circle class="ff" cx="76" cy="51" r="5"/><path class="fl" d="M48 82q12-10 24 0"/><path class="sweat" d="M95 22q7 9 0 13q-7-4 0-13z"/>',
    start: '<path class="fl" d="M38 48h12M70 48h12"/><circle class="fl" cx="60" cy="77" r="4"/>',
  }[mood];
  return `<svg class="mascot ${mood}" viewBox="0 0 120 120" aria-hidden="true"><circle class="p1" cx="60" cy="60" r="52"/><circle class="p2" cx="60" cy="60" r="42"/><circle class="hub" cx="60" cy="61" r="5"/>${face}</svg>`;
}
