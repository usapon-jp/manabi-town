// 手描き風イラスト（インラインSVG）。くすみカラー＋焦げ茶の細い線。
(() => {
  const L = '#665044', S = 'stroke="#665044" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  // 埴輪：丸い頭、点の目、縦長の穴の口、短い腕、土色
  const haniwa = (cls = '') => `<svg class="haniwa ${cls}" viewBox="0 0 80 100" aria-hidden="true"><g class="hn-body">
    <path d="M22 54Q19 88 25 95H55Q61 88 58 54Q40 47 22 54Z" fill="#d8a77c" ${S}/>
    <path d="M24 70Q40 75 56 70" fill="none" stroke="#b98558" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="17" cy="62" rx="6" ry="4.5" fill="#d8a77c" ${S} transform="rotate(-25 17 62)"/>
    <ellipse cx="63" cy="62" rx="6" ry="4.5" fill="#d8a77c" ${S} transform="rotate(25 63 62)"/>
    <ellipse cx="40" cy="30" rx="22" ry="21" fill="#e2b48b" ${S}/>
    <path d="M20 21Q40 5 60 21" fill="none" stroke="#b98558" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="31" cy="29" r="2.6" fill="${L}"/><circle cx="49" cy="29" r="2.6" fill="${L}"/>
    <ellipse cx="40" cy="41" rx="2.8" ry="5.5" fill="${L}"/>
    <circle cx="26" cy="38" r="3.2" fill="#f0b9a4" opacity=".8"/><circle cx="54" cy="38" r="3.2" fill="#f0b9a4" opacity=".8"/></g></svg>`;
  const rabbit = (cls = '') => `<svg class="haniwa ${cls}" viewBox="0 0 80 100" aria-hidden="true"><g class="hn-body">
    <ellipse cx="40" cy="76" rx="20" ry="19" fill="#fbf3e6" ${S}/>
    <ellipse cx="29" cy="20" rx="7" ry="19" fill="#fbf3e6" ${S} transform="rotate(-8 29 20)"/><ellipse cx="51" cy="20" rx="7" ry="19" fill="#fbf3e6" ${S} transform="rotate(8 51 20)"/>
    <ellipse cx="29" cy="22" rx="3" ry="12" fill="#f0c4c0" transform="rotate(-8 29 22)"/><ellipse cx="51" cy="22" rx="3" ry="12" fill="#f0c4c0" transform="rotate(8 51 22)"/>
    <ellipse cx="40" cy="46" rx="22" ry="19" fill="#fbf3e6" ${S}/>
    <circle cx="31" cy="45" r="2.6" fill="${L}"/><circle cx="49" cy="45" r="2.6" fill="${L}"/>
    <path d="M37 52Q40 55 43 52" fill="none" ${S}/><circle cx="40" cy="50" r="1.6" fill="#d9948f"/>
    <circle cx="26" cy="52" r="3.2" fill="#f0b9a4" opacity=".8"/><circle cx="54" cy="52" r="3.2" fill="#f0b9a4" opacity=".8"/></g></svg>`;

  // 小さな埴輪の列（雪景色用）
  const snowScene = () => `<svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="360" height="200" fill="#dfeaee"/><circle cx="286" cy="48" r="20" fill="#f6e6b0"/>
    <path d="M0 120L60 62l44 44 52-58 64 72 52-40 88 60v60H0z" fill="#c8d6dd"/><path d="M45 77l15-15 14 14-8-3-6 5-6-5zM140 62l16-14 17 18-9-3-8 6-8-6z" fill="#fbfaf5"/>
    <path d="M0 150Q90 120 190 146T360 132V200H0z" fill="#f6f4ee"/><path d="M0 172Q120 146 230 170T360 160V200H0z" fill="#fffdf7"/>
    <g ${S} fill="#9db59d"><path d="M40 156l-14 28h28z"/><path d="M40 142l-11 22h22z"/><path d="M300 150l-13 26h26z"/><path d="M300 136l-10 20h20z"/></g>
    <g fill="#fffdf7"><path d="M40 142l-6 10h12zM300 136l-5 8h10z"/></g>
    <g transform="translate(-62 0)"><g ${S}><path d="M86 166h118" fill="none" stroke="#b9a99a"/><rect x="100" y="148" width="34" height="16" rx="4" fill="#f2c9b5"/><rect x="138" y="148" width="34" height="16" rx="4" fill="#bcd3dc"/><rect x="176" y="148" width="28" height="16" rx="4" fill="#f0dc9a"/>
    <g fill="#fffdf7"><rect x="106" y="152" width="8" height="6" rx="1"/><rect x="118" y="152" width="8" height="6" rx="1"/><rect x="144" y="152" width="8" height="6" rx="1"/><rect x="156" y="152" width="8" height="6" rx="1"/></g></g>
    <g ${S} fill="#c0c8c8"><circle cx="212" cy="144" r="5"/><circle cx="222" cy="136" r="4"/><circle cx="231" cy="130" r="3"/></g></g></svg>`;

  const mound = '<path d="M0 78Q90 70 180 74T360 72V90H0z" fill="#b9c9a8"/>';
  const scenes = {
    jomon: `${mound}<g ${S}><path d="M40 80Q70 56 100 80z" fill="#e0b98a"/><path d="M60 80V70h22v10" fill="#d8a77c"/><path d="M130 80Q160 52 195 80z" fill="#e0b98a"/><path d="M150 80V68h24v12" fill="#d8a77c"/></g><g ${S} fill="#9db59d"><circle cx="270" cy="56" r="10"/><path d="M270 66v14" fill="none"/><circle cx="310" cy="60" r="8"/><path d="M310 68v12" fill="none"/></g><path d="M215 80q10-8 20 0z" fill="#f6f1e6" stroke="#665044" stroke-width="2"/>`,
    yayoi: `${mound}<g fill="none" stroke="#9db59d" stroke-width="2"><path d="M0 86h360M0 80h200"/></g><g ${S}><path d="M120 70h90" fill="none"/><path d="M130 70v10M150 70v10M170 70v10M190 70v10M205 70v10" fill="none"/><path d="M118 70l17-22h60l17 22z" fill="#e0b98a"/><path d="M130 70V58h70v12z" fill="#d8a77c"/></g><g ${S} fill="#bcd3dc"><path d="M262 80l16-22 16 22z"/></g>`,
    asuka: `${mound}<g ${S}><path d="M150 80V62h60v18z" fill="#f2c9b5"/><path d="M142 62h76l-8-9h-60z" fill="#8fa3a8"/><path d="M155 53V40h50v13z" fill="#f2c9b5"/><path d="M147 40h66l-8-9h-50z" fill="#8fa3a8"/><path d="M160 31V20h40v11z" fill="#f2c9b5"/><path d="M152 20h56l-8-8h-40z" fill="#8fa3a8"/><path d="M180 12V4" fill="none"/></g>`,
    taisho: `${mound}<g ${S}><path d="M70 80V46h110v34z" fill="#d9a89a"/><path d="M62 46h126l-10-12H72z" fill="#8c7767"/><g fill="#fbf3e6"><rect x="82" y="52" width="12" height="16" rx="2"/><rect x="108" y="52" width="12" height="16" rx="2"/><rect x="134" y="52" width="12" height="16" rx="2"/><rect x="158" y="52" width="12" height="16" rx="2"/></g><path d="M230 80V30" fill="none"/><path d="M222 30h16v-8h-16z" fill="#f3e2a6"/><path d="M280 80V58h50v22z" fill="#c5dae0"/><path d="M275 58l30-14 30 14z" fill="#8fa3a8"/></g>`,
    showa: `${mound}<g ${S}><path d="M60 80V40h40v40z" fill="#c9bfd9"/><path d="M110 80V54h36v26z" fill="#d9e8e3"/><path d="M200 80l16-52 16 52z" fill="#f2c9b5"/><path d="M216 28V14" fill="none"/><path d="M208 56h16M204 68h24" fill="none"/><path d="M280 80V50h50v30z" fill="#f3e2a6"/></g><g fill="#fbf3e6"><rect x="68" y="48" width="8" height="8"/><rect x="84" y="48" width="8" height="8"/><rect x="68" y="62" width="8" height="8"/><rect x="84" y="62" width="8" height="8"/></g>`,
    heisei: `${mound}<g ${S}><path d="M40 80V30h30v50z" fill="#bcd3dc"/><path d="M80 80V44h36v36z" fill="#d6cbe0"/><path d="M126 80V18h26v62z" fill="#c5dae0"/><path d="M162 80V50h40v30z" fill="#f5d3c0"/><path d="M212 80V34h30v46z" fill="#c9d8b8"/><path d="M262 80V58h60v22z" fill="#fbf3e6"/></g><g fill="#fffaf0"><rect x="48" y="38" width="6" height="6"/><rect x="58" y="38" width="6" height="6"/><rect x="48" y="52" width="6" height="6"/><rect x="132" y="26" width="6" height="6"/><rect x="132" y="40" width="6" height="6"/><rect x="220" y="42" width="6" height="6"/></g>`,
    sci: `<path d="M0 80Q90 70 180 76T360 74V90H0z" fill="#c9d8b8"/><g ${S}><path d="M60 78v-24l-12-14h40l-12 14v24" fill="#e3eff0"/><path d="M52 62h28v16H52z" fill="#bcd3dc"/><path d="M250 80Q250 56 266 52Q286 54 286 80z" fill="#b9c9a8"/><path d="M268 80V58" fill="none"/></g><g fill="#f0dc9a"><path d="M150 22l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/><path d="M320 28l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z"/></g>`,
    geo: `${mound}<path d="M20 78L80 30l50 48z" fill="#c9bfd9"/><path d="M80 30l12 12-8-3-5 5-5-5z" fill="#fbfaf5"/><path d="M110 78L190 40l70 38z" fill="#bcd3dc"/><g fill="none" stroke="#9db59d" stroke-width="2"><path d="M220 84h140M230 80h130"/></g><g ${S} fill="#f0dc9a"><circle cx="318" cy="24" r="10"/></g>`,
    civ: `${mound}<g ${S}><path d="M110 80V50h140v30z" fill="#fbf3e6"/><path d="M100 50L180 22l80 28z" fill="#cfc3dc"/><g fill="#e8dccb"><rect x="124" y="54" width="8" height="26"/><rect x="148" y="54" width="8" height="26"/><rect x="172" y="54" width="8" height="26"/><rect x="196" y="54" width="8" height="26"/><rect x="220" y="54" width="8" height="26"/></g></g>`,
    kofun: `${mound}<g ${S}><path d="M40 80Q60 40 100 38Q140 40 160 80z" fill="#b9c9a8"/><path d="M230 80l30-34 30 34z" fill="#e0b98a"/><path d="M243 80V64h34v16" fill="#d8a77c"/></g><g ${S} fill="#9db59d"><circle cx="76" cy="52" r="8"/><circle cx="124" cy="52" r="8"/></g>`,
    nara: `${mound}<g ${S}><path d="M150 80V62h60v18z" fill="#f2c9b5"/><path d="M140 62h80l-10-12h-60z" fill="#8fa3a8"/><path d="M155 50h50l-8-12h-34z" fill="#8fa3a8"/><path d="M165 38h30l-6-12h-18z" fill="#8fa3a8"/><path d="M180 26v-10" fill="none"/><path d="M60 80V58h40v22z" fill="#f2c9b5"/><path d="M52 58h56l-8-10H60z" fill="#8fa3a8"/></g>`,
    heian: `${mound}<g ${S}><path d="M80 80V58h200v22z" fill="#f2c9b5"/><path d="M62 58Q180 38 298 58l-12-14Q180 26 74 44z" fill="#9aa8a2"/><g fill="#fbf3e6"><rect x="100" y="62" width="14" height="18"/><rect x="140" y="62" width="14" height="18"/><rect x="206" y="62" width="14" height="18"/><rect x="246" y="62" width="14" height="18"/></g></g><ellipse cx="180" cy="86" rx="60" ry="5" fill="#bcd3dc"/>`,
    kamakura: `${mound}<g ${S}><path d="M120 80V56h120v24z" fill="#e8d3b5"/><path d="M108 56L180 34l72 22z" fill="#a89483"/><path d="M165 80V64h30v16z" fill="#8c7767"/><path d="M290 80V30" fill="none"/><path d="M290 32h26l-6 8 6 8h-26z" fill="#f0dc9a"/></g>`,
    muromachi: `${mound}<g ${S}><path d="M120 80V60h120v20z" fill="#f6e6b0"/><path d="M130 60V42h100v18z" fill="#f6e6b0"/><path d="M112 60h136l-8-8H120z" fill="#8fa3a8"/><path d="M122 42h116l-8-10H130z" fill="#8fa3a8"/><path d="M180 32v-8" fill="none"/></g><ellipse cx="180" cy="86" rx="90" ry="5" fill="#bcd3dc"/>`,
    azuchi: `${mound}<g ${S}><path d="M130 80l-6-12h112l-6 12z" fill="#a89483"/><path d="M146 68V52h68v16z" fill="#fbf3e6"/><path d="M138 52h84l-8-9H146z" fill="#6f7f86"/><path d="M158 43V30h44v13z" fill="#fbf3e6"/><path d="M150 30h60l-8-9h-44z" fill="#6f7f86"/><path d="M168 21l12-10 12 10z" fill="#f0dc9a"/></g>`,
    edo: `${mound}<g ${S}><path d="M30 80V54h90v26z" fill="#e8d3b5"/><path d="M22 54h106l-8-10H30z" fill="#8fa3a8"/><path d="M130 80V56h90v24z" fill="#f2c9b5"/><path d="M122 56h106l-8-10H130z" fill="#8fa3a8"/><path d="M230 80V54h90v26z" fill="#cfd9c3"/><path d="M222 54h106l-8-10H230z" fill="#8fa3a8"/><path d="M52 58h26v10H52zM152 60h26v10h-26zM252 58h26v10h-26z" fill="#bcd3dc"/></g>`,
    meiji: `${mound}<g ${S}><path d="M100 80V44h160v36z" fill="#e6b9a6"/><path d="M92 44h176l-12-12H104z" fill="#a89483"/><g fill="#fbf3e6"><rect x="114" y="52" width="14" height="20" rx="7"/><rect x="146" y="52" width="14" height="20" rx="7"/><rect x="200" y="52" width="14" height="20" rx="7"/><rect x="232" y="52" width="14" height="20" rx="7"/></g><rect x="168" y="56" width="24" height="24" fill="#8c7767"/><path d="M300 80V50" fill="none"/><circle cx="300" cy="46" r="6" fill="#f0dc9a"/></g>`
  };
  const era = {
    'soc-1-2': 'azuchi', 'soc-1-3': 'heian', 'soc-2-3': 'kamakura', 'soc-3-3': 'meiji',
    'soc-0-1': 'geo', 'soc-0-2': 'geo', 'soc-0-3': 'geo', 'soc-0-4': 'geo', 'soc-1-1': 'geo', 'soc-1-5': 'geo', 'soc-2-1': 'geo', 'soc-2-2': 'geo', 'soc-2-4': 'geo', 'soc-2-5': 'geo', 'soc-3-1': 'geo', 'soc-3-2': 'geo', 'soc-3-4': 'geo',
    'soc-0-5': 'civ', 'soc-1-4': 'civ', 'soc-3-5': 'civ'
  };
  const noHint = { 'his-edo-1': 'azuchi' };  // 答えを推測できてしまう背景は別の時代に
  const scene = (q) => { const k = q.s === 'sci' ? 'sci' : (q.era ? (noHint[q.id] || q.era) : (era[q.id] || 'geo')); return `<svg viewBox="0 0 360 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${scenes[k] || scenes.geo}</svg>`; };
  const sceneOf = (key) => `<svg viewBox="0 0 360 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${scenes[key === 'heisei' ? 'heisei' : key]}</svg>`;
  window.PD_ART = { haniwa, rabbit, snowScene, scene, sceneOf, scenes };
})();
