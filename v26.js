'use strict';
/* =====================================================================
   도담록 v2.6 — 24인 v2 3D 전원 투입(지연 로딩·캐시) · 도감 한지 톤
   · 보상획득 팝업(나무 기둥·시데·금구름·한지·보상 슬롯)
   · 전투 승리 4단계(승리 → 닫힌 승 다루마 → 달마상자 개봉 보상 → 탐험 복귀)
   ===================================================================== */
(function v26Boot() {
  if (window.V26 && window.V26.booted) return;
  const V26 = window.V26 = window.V26 || {};
  V26.version = '2.6'; V26.booted = true;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => (typeof window.fmt === 'function') ? window.fmt(n) : String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  /* =================================================================
     0. 버전 표기 v2.6
     ================================================================= */
  try {
    const ver = $('#scr-title .v20-ver'); if (ver) ver.textContent = 'v2.6';
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', '도담록 · 달빛의 뜰 — 달빛 아래 백귀의 기록, 오리지널 동양풍 웹게임 v2.6 — 24인 3D 전원·마을 부드러운 움직임·한지 도감·원작 보상/승리');
    document.title = '도담록';
  } catch (e) { }
  function patchSettings26() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v26-gver')) return;
      const prev = body.querySelector('.v25-gver') || body.querySelector('.v24-gver') || body.querySelector('.v23-gver');
      const el = document.createElement('span'); el.className = 'v26-gver';
      el.innerHTML = '<b>v2.6</b><small>24인 v2 3D 전원(지연 로딩) · 마을 크로스페이드 부드러운 움직임 · 시시오 4족 일러 · 도감 한지 테마 · 원작 보상획득 팝업·승리 4단계</small>';
      if (prev && prev.parentNode) prev.parentNode.insertBefore(el, prev.nextSibling); else body.appendChild(el);
      const ver = $('#scr-title .v20-ver'); if (ver) ver.textContent = 'v2.6';
    } catch (e) { }
  }
  try {
    const _openSettings26 = openSettings;
    openSettings = function () { const r = _openSettings26.apply(this, arguments); try { patchSettings26(); } catch (e) { } return r; };
  } catch (e) { }

  /* =================================================================
     1. 아이콘 SVG — 금화·곡옥·초밥(v24) + 부적·달마조각·경험·어혼·돌파권·칭호
     ================================================================= */
  const IC = {};
  function baseIcons() {
    const I = window.__v24Icons || (window.V24 && V24.debug && V24.debug.icons) || null;
    if (I) { IC.gold = I.gold; IC.jade = I.jade; IC.sushi = I.sushi; }
  }
  IC.ticket = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="v26icTk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cc"/><stop offset=".5" stop-color="#f0c25a"/><stop offset="1" stop-color="#a86a20"/></linearGradient></defs><path d="M18 5h28a3 3 0 0 1 3 3v48l-7-5-6 5-6-5-6 5-6-5-7 5V8a3 3 0 0 1 3-3z" fill="url(#v26icTk)" stroke="#5a3410" stroke-width="2.6" stroke-linejoin="round"/><path d="M32 13v30M22 22h20M24 31h16" stroke="#b3262c" stroke-width="3.4" stroke-linecap="round" fill="none"/><circle cx="32" cy="47" r="4.2" fill="#b3262c"/></svg>';
  IC.shard = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="v26icSh" cx="38%" cy="28%" r="82%"><stop offset="0" stop-color="#ff8a68"/><stop offset=".55" stop-color="#d63a2e"/><stop offset="1" stop-color="#7a1218"/></radialGradient></defs><path d="M32 6C46 6 55 20 55 36C55 51 45 59 32 59C19 59 9 51 9 36C9 20 18 6 32 6Z" fill="url(#v26icSh)" stroke="#3a0c10" stroke-width="2.6"/><ellipse cx="32" cy="37" rx="14.5" ry="15" fill="#fff4e0" stroke="#b3262c" stroke-width="2"/><path d="M25 33h14M26 41c3 3 9 3 12 0" stroke="#3a1c10" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';
  IC.exp = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="v26icEx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8d0"/><stop offset=".48" stop-color="#ffd257"/><stop offset="1" stop-color="#c2801c"/></linearGradient></defs><path d="M32 4l7.6 18.6L58 26 43.6 38.2 48.4 58 32 47.4 15.6 58 20.4 38.2 6 26l18.4-3.4z" fill="url(#v26icEx)" stroke="#6a3c0c" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  IC.soul = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="v26icSo" cx="36%" cy="28%" r="82%"><stop offset="0" stop-color="#f0e4ff"/><stop offset=".45" stop-color="#8a6ce0"/><stop offset="1" stop-color="#2a1858"/></radialGradient></defs><circle cx="32" cy="32" r="24" fill="url(#v26icSo)" stroke="#e6d4a0" stroke-width="3"/><text x="32" y="41" text-anchor="middle" font-family="serif" font-weight="900" font-size="24" fill="#fff3d0">魂</text></svg>';
  IC.breach = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="v26icBr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b4"/><stop offset=".5" stop-color="#e8b04a"/><stop offset="1" stop-color="#96601c"/></linearGradient></defs><path d="M12 8h40v48l-6-5-7 5-7-5-6 5-7-5-7 5z" fill="url(#v26icBr)" stroke="#5a3410" stroke-width="2.6" stroke-linejoin="round"/><text x="32" y="41" text-anchor="middle" font-family="serif" font-weight="900" font-size="28" fill="#8e1c18">破</text></svg>';
  IC.title = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="v26icTi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c4"/><stop offset=".5" stop-color="#f2b848"/><stop offset="1" stop-color="#a8641a"/></linearGradient></defs><circle cx="32" cy="26" r="17" fill="url(#v26icTi)" stroke="#5a3410" stroke-width="2.6"/><path d="M24 40l-4 18 12-6 12 6-4-18" fill="#b3262c" stroke="#4a0c10" stroke-width="2.6" stroke-linejoin="round"/><text x="32" y="33" text-anchor="middle" font-family="serif" font-weight="900" font-size="18" fill="#5a2c0a">號</text></svg>';

  /* 장식 SVG — 시데(흰 종이 지그재그) · 금구름 */
  function shideSvg() {
    return '<svg viewBox="0 0 54 124" aria-hidden="true"><g stroke="#9a927e" stroke-width="1.6" stroke-linejoin="round" fill="#fdfbf4">' +
      '<path d="M24 0 L46 10 L36 26 L16 16 Z"/>' +
      '<path d="M16 16 L36 26 L48 42 L28 32 Z"/>' +
      '<path d="M28 32 L48 42 L36 58 L16 48 Z"/>' +
      '<path d="M16 48 L36 58 L46 74 L26 64 Z"/>' +
      '<path d="M26 64 L46 74 L34 92 L14 82 Z"/>' +
      '<path d="M14 82 L34 92 L42 110 L22 100 Z"/>' +
      '</g><path d="M24 2 L16 17 L28 33 L16 49 L26 65 L14 83 L22 100" fill="none" stroke="#cfc6b2" stroke-width="1.6"/></svg>';
  }
  function cloudSvg(id) {
    const gid = 'v26cld' + (id || 'a');
    return '<svg viewBox="0 0 200 124" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff2bc"/><stop offset=".48" stop-color="#ecc068"/><stop offset="1" stop-color="#a8742a"/></linearGradient></defs>' +
      '<g fill="url(#' + gid + ')" stroke="#7a4c16" stroke-width="2.6" stroke-linejoin="round">' +
      '<path d="M20 98c-14-2-18-16-8-27 7-8 20-9 29-4 1-15 16-25 31-21 5-17 26-25 42-15 11-13 32-13 43 2 15-3 32 4 36 18 17-2 32 7 34 22 2 15-9 25-24 27-9 11-26 15-41 11-9 9-26 11-39 5-13 9-32 9-45 1-17 7-42 3-58-19z"/></g>' +
      '<path d="M44 80c15 8 34 10 51 4M104 62c13 8 30 10 45 4" fill="none" stroke="#fff8d8" stroke-width="3.2" stroke-linecap="round" opacity=".65"/></svg>';
  }

  /* 토모에 큰 북 (붉은 테두리 + 흰 가죽 + 세 개의 홍빛 파도무늬) */
  function drumSvg() {
    return '<svg viewBox="0 0 250 240" aria-hidden="true"><defs>' +
      '<linearGradient id="v26dBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".5" stop-color="#5a3418"/><stop offset="1" stop-color="#2e1808"/></linearGradient>' +
      '<radialGradient id="v26dHead" cx="42%" cy="36%" r="72%"><stop offset="0" stop-color="#fffdf6"/><stop offset=".74" stop-color="#f6ead2"/><stop offset="1" stop-color="#d9c39a"/></radialGradient>' +
      '<linearGradient id="v26dRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0684a"/><stop offset=".5" stop-color="#b3262c"/><stop offset="1" stop-color="#6e1214"/></linearGradient>' +
      '<radialGradient id="v26dTomoe" cx="38%" cy="28%" r="82%"><stop offset="0" stop-color="#ff7450"/><stop offset=".6" stop-color="#d6362c"/><stop offset="1" stop-color="#981a16"/></radialGradient>' +
      '</defs>' +
      /* 아래 원통 몸체 */
      '<path d="M30 128 C30 190 84 224 146 222 C192 220 222 202 228 176 L228 136 C212 164 172 178 128 174 C84 170 48 152 30 128 Z" fill="url(#v26dBody)" stroke="#2a1408" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M36 148 C54 170 88 184 128 188 C172 192 208 180 224 158" fill="none" stroke="#c9a05a" stroke-width="2.6" opacity=".7"/>' +
      '<g fill="#e8c983" stroke="#3a1e0a" stroke-width="1.6"><circle cx="52" cy="176" r="5"/><circle cx="82" cy="198" r="5"/><circle cx="118" cy="210" r="5"/><circle cx="154" cy="212" r="5"/><circle cx="188" cy="204" r="5"/><circle cx="214" cy="188" r="5"/></g>' +
      /* 붉은 북테 */
      '<ellipse cx="130" cy="108" rx="100" ry="92" fill="url(#v26dRim)" stroke="#4a0c0c" stroke-width="5"/>' +
      '<ellipse cx="130" cy="104" rx="85" ry="77" fill="url(#v26dHead)" stroke="#b98a52" stroke-width="4"/>' +
      '<circle cx="130" cy="104" r="57" fill="none" stroke="#c9342c" stroke-width="5" opacity=".8"/>' +
      /* 세 개의 홍빛 파도(토모에) */
      '<g transform="translate(130 104)"><g fill="url(#v26dTomoe)" stroke="#8e1614" stroke-width="2.4" stroke-linejoin="round">' +
      '<path id="v26tm" d="M2 -44 C 22 -40 34 -20 26 -2 C 18 14 -2 22 -18 14 C -2 10 10 -2 14 -16 C 16 -26 12 -38 2 -44 Z"/>' +
      '<use href="#v26tm" transform="rotate(120)"/><use href="#v26tm" transform="rotate(240)"/>' +
      '</g></g></svg>';
  }
  /* 붉은 리본 — 북 뒤로 흐르는 두 줄기 */
  function ribbonSvg() {
    return '<svg viewBox="0 0 600 260" aria-hidden="true"><defs><linearGradient id="v26rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a4e"/><stop offset=".5" stop-color="#e0402c"/><stop offset="1" stop-color="#9a1c18"/></linearGradient></defs>' +
      '<path d="M26 118 C86 44 150 128 232 92 C310 58 368 22 440 60 C500 92 548 60 590 40" fill="none" stroke="url(#v26rb)" stroke-width="15" stroke-linecap="round" opacity=".95"/>' +
      '<path d="M40 196 C120 230 196 150 286 176 C360 198 420 236 502 190 C540 168 566 150 592 160" fill="none" stroke="url(#v26rb)" stroke-width="13" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M70 54 C120 96 170 20 236 26" fill="none" stroke="#ffb07a" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M110 206 C180 176 240 216 310 200" fill="none" stroke="#ffb07a" stroke-width="3" stroke-linecap="round" opacity=".5"/></svg>';
  }
  /* 닫힌 '승' 다루마(달마상자) */
  function darumaClosedSvg() {
    return '<svg viewBox="0 0 260 280" aria-hidden="true"><defs>' +
      '<radialGradient id="v26darR" cx="38%" cy="26%" r="80%"><stop offset="0" stop-color="#ff8a68"/><stop offset=".42" stop-color="#e03a34"/><stop offset="1" stop-color="#7e1520"/></radialGradient>' +
      '<radialGradient id="v26darF" cx="42%" cy="32%" r="74%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#eedcc0"/></radialGradient>' +
      '<linearGradient id="v26darG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6a0"/><stop offset=".5" stop-color="#e0a840"/><stop offset="1" stop-color="#9a641c"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="130" cy="264" rx="94" ry="14" fill="rgba(0,0,0,.5)"/>' +
      '<path d="M130 12 C196 12 236 78 236 152 C236 222 194 262 130 262 C66 262 24 222 24 152 C24 78 64 12 130 12Z" fill="url(#v26darR)" stroke="#3a0c12" stroke-width="6"/>' +
      '<path d="M64 94 C78 54 104 26 130 22 C108 48 96 76 94 106 C82 106 72 102 64 94Z" fill="rgba(255,255,255,.3)"/>' +
      /* 금테 장식 띠 */
      '<path d="M30 176 C52 200 88 214 130 214 C172 214 208 200 230 176" fill="none" stroke="url(#v26darG)" stroke-width="9" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M36 132 C58 108 92 96 130 96 C168 96 202 108 224 132" fill="none" stroke="url(#v26darG)" stroke-width="6" stroke-linecap="round" opacity=".85"/>' +
      /* 얼굴 패널 + 승 */
      '<path d="M70 150 C74 116 98 92 130 92 C162 92 186 116 190 150 C192 190 168 220 130 220 C92 220 68 190 70 150Z" fill="url(#v26darF)" stroke="#b3262c" stroke-width="3.5"/>' +
      '<text x="130" y="196" text-anchor="middle" font-family="\'Nanum Brush Script\',var(--serif),serif" font-weight="700" font-size="106" fill="#241208">승</text>' +
      '</svg>';
  }
  /* 열린 '승' 다루마 — 뚜껑이 뒤로 젖혀지고 금빛 속에서 보물이 쏟아지는 상자 */
  function darumaOpenSvg() {
    return '<svg viewBox="0 0 300 310" aria-hidden="true"><defs>' +
      '<radialGradient id="v26daR" cx="38%" cy="26%" r="82%"><stop offset="0" stop-color="#ff8a68"/><stop offset=".42" stop-color="#e03a34"/><stop offset="1" stop-color="#7e1520"/></radialGradient>' +
      '<radialGradient id="v26daF" cx="42%" cy="30%" r="74%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#eedcc0"/></radialGradient>' +
      '<radialGradient id="v26daGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff8d0"/><stop offset=".55" stop-color="#ffc356"/><stop offset="1" stop-color="#c9741a"/></radialGradient>' +
      '<linearGradient id="v26daG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6a0"/><stop offset=".5" stop-color="#e0a840"/><stop offset="1" stop-color="#9a641c"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="150" cy="294" rx="106" ry="15" fill="rgba(0,0,0,.5)"/>' +
      /* 젖혀진 뚜껑(뒤) */
      '<g transform="rotate(24 232 92)"><path d="M196 26 C252 22 286 62 282 112 C280 132 268 146 246 152 L188 120 Z" fill="url(#v26daR)" stroke="#3a0c12" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M204 44 C240 42 264 66 264 100" fill="none" stroke="url(#v26daG)" stroke-width="6" stroke-linecap="round" opacity=".9"/></g>' +
      /* 몸통(아래 절반) */
      '<path d="M34 160 C34 236 80 286 150 286 C220 286 266 236 266 160 C266 140 238 124 150 124 C62 124 34 140 34 160Z" fill="url(#v26daR)" stroke="#3a0c12" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M42 176 C66 200 104 214 150 214 C196 214 234 200 258 176" fill="none" stroke="url(#v26daG)" stroke-width="9" stroke-linecap="round" opacity=".9"/>' +
      /* 열린 입구 — 금빛 내부 */
      '<ellipse cx="150" cy="148" rx="100" ry="34" fill="#3a0c0e" stroke="url(#v26daG)" stroke-width="8"/>' +
      '<ellipse cx="150" cy="150" rx="82" ry="24" fill="url(#v26daGlow)"/>' +
      /* 입구에서 솟는 보물(금화·주사위·두루마리·방울) */
      '<g stroke="#6a3c0c" stroke-width="2.2"><circle cx="96" cy="132" r="15" fill="#ffd257"/><rect x="91" y="127" width="10" height="10" fill="#7a4a14" stroke="none"/>' +
      '<circle cx="196" cy="128" r="17" fill="#ffd257"/><rect x="190" y="122" width="12" height="12" fill="#7a4a14" stroke="none"/>' +
      '<rect x="132" y="92" width="34" height="46" rx="4" fill="#fff3c8" transform="rotate(-8 149 115)"/>' +
      '<rect x="150" y="96" width="22" height="42" rx="4" fill="#c9342c" transform="rotate(10 161 117)"/>' +
      '<circle cx="118" cy="108" r="9" fill="#ffe38a"/><circle cx="180" cy="104" r="8" fill="#ffe38a"/></g>' +
      /* 앞면 얼굴 패널 + 승 */
      '<path d="M84 190 C92 230 116 260 150 260 C184 260 208 230 216 190 C194 202 172 206 150 206 C128 206 106 202 84 190Z" fill="url(#v26daF)" stroke="#b3262c" stroke-width="3.5"/>' +
      '<text x="150" y="246" text-anchor="middle" font-family="\'Nanum Brush Script\',var(--serif),serif" font-weight="700" font-size="58" fill="#241208">승</text>' +
      /* 좌우 금술 장식 */
      '<g fill="url(#v26daG)" stroke="#6a3c0c" stroke-width="2"><circle cx="34" cy="206" r="9"/><circle cx="266" cy="206" r="9"/></g>' +
      '</svg>';
  }

  /* =================================================================
     2. 보상획득 팝업 (임무·업적·스토리 보상 수령 시)
     ================================================================= */
  const RW = { timer: 0, lastKey: '', lastAt: 0, info: null };
  function ensureRewardEl() {
    let el = document.getElementById('v26Reward');
    if (!el) { el = document.createElement('div'); el.id = 'v26Reward'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '보상획득'); document.body.appendChild(el); }
    return el;
  }
  function rwItems(rw) {
    const out = [];
    if (!rw) return out;
    if (rw.gold) out.push({ kind: 'gold', cls: 'gold', n: fmt(rw.gold) });
    if (rw.jade) out.push({ kind: 'jade', cls: 'violet', n: fmt(rw.jade) });
    if (rw.tickets) out.push({ kind: 'ticket', cls: 'gold', n: String(rw.tickets) });
    if (rw.sushi) out.push({ kind: 'sushi', cls: 'teal', n: String(rw.sushi) });
    if (rw.darumaShards) out.push({ kind: 'shard', cls: 'red', n: String(rw.darumaShards) });
    if (rw.exp) out.push({ kind: 'exp', cls: 'teal', n: fmt(rw.exp) });
    if (rw.daruma) Object.keys(rw.daruma).forEach(k => { if (rw.daruma[k]) out.push({ kind: 'shard', cls: 'red', n: String(rw.daruma[k]) }); });
    if (rw.title) out.push({ kind: 'title', cls: 'gold', n: '', title: rw.title });
    return out;
  }
  function slotHtml(it) {
    if (it.img) return '<div class="v26rw-slot char"><img src="' + esc(it.img) + '" alt=""></div>';
    const svg = IC[it.kind] || IC.gold;
    const num = it.n ? '<b class="v26rw-n' + (String(it.n).length > 4 ? ' small' : '') + '">' + esc(it.n) + '</b>' : '';
    return '<div class="v26rw-slot ' + (it.cls || 'item') + '" data-kind="' + esc(it.kind) + '">' + svg + num + '</div>';
  }
  function showReward(items, opts) {
    opts = opts || {};
    if (!items || !items.length) return null;
    const el = ensureRewardEl();
    el.classList.remove('out');
    el.innerHTML = '<div class="v26rw-dim"></div>' +
      '<div class="v26rw-stage">' +
        '<div class="v26rw-title">보상획득</div>' +
        '<div class="v26rw-frame">' +
          '<i class="v26rw-pillar l"></i><i class="v26rw-pillar r"></i>' +
          '<i class="v26rw-beam"></i>' +
          '<i class="v26rw-shide l">' + shideSvg() + '</i><i class="v26rw-shide r">' + shideSvg() + '</i>' +
          '<i class="v26rw-cloud l">' + cloudSvg('l') + '</i><i class="v26rw-cloud r">' + cloudSvg('r') + '</i>' +
          '<div class="v26rw-paper"><div class="v26rw-items">' + items.map(slotHtml).join('') + '</div></div>' +
        '</div>' +
      '</div>';
    void el.offsetWidth; el.classList.add('show');
    clearTimeout(RW.timer);
    RW.timer = setTimeout(() => hideReward(), opts.ms || 3200);
    RW.info = { items: items.slice(), at: Date.now(), title: opts.title || '보상획득', kind: opts.kind || '' };
    window.__v26Reward = RW.info;
    return RW.info;
  }
  function hideReward() {
    clearTimeout(RW.timer);
    const el = document.getElementById('v26Reward'); if (!el || !el.classList.contains('show')) return;
    el.classList.add('out');
    setTimeout(() => { try { el.classList.remove('show', 'out'); } catch (e) { } }, 240);
  }
  function rewardFromInfo(info, key) {
    if (!info || !info.ok || !info.rw) return;
    const k = key || (info.id || info.name || '') + '@' + (info.at || 0);
    if (k === RW.lastKey && Date.now() - RW.lastAt < 120) return;
    RW.lastKey = k; RW.lastAt = Date.now();
    showReward(rwItems(info.rw), { title: '보상획득', kind: info.kind || '' });
  }
  /* 임무/업적/스토리 보상 버튼 클릭을 잡아 팝업 표시 (팝업은 pointer-events:none — 클릭을 막지 않는다) */
  try {
    document.addEventListener('click', function (e) {
      const b = e.target && e.target.closest ? e.target.closest('[data-v25qclaim],[data-v19claim],[data-v19bonus],[data-v19ach]') : null;
      if (!b || b.disabled) return;
      const t0 = Date.now();
      setTimeout(() => {
        try {
          const q = window.__v25LastQuest;
          if (q && q.ok && q.rw && (q.at || 0) >= t0 - 60) { rewardFromInfo(q, 'q:' + q.id + ':' + q.at); return; }
          const m = window.__v19LastMission;
          if (m && m.ok && m.rw && (m.at || 0) >= t0 - 60) { rewardFromInfo(m, 'm:' + (m.kind || '') + ':' + (m.id || m.name || '') + ':' + m.at); return; }
        } catch (er) { }
      }, 90);
    }, true);
  } catch (e) { }
  /* 프로그램 호출(V25.claim / V19.daily.claim / V19.ach.claim)도 같은 팝업으로 */
  function wrapRewardFn(obj, fnName) {
    try {
      if (!obj || typeof obj[fnName] !== 'function') return;
      const orig = obj[fnName];
      obj[fnName] = function () {
        const r = orig.apply(this, arguments);
        try { if (r && r.ok && r.rw) rewardFromInfo(r); } catch (e) { }
        return r;
      };
    } catch (e) { }
  }
  try {
    if (window.V25) wrapRewardFn(window.V25, 'claim');
    if (window.V19) { wrapRewardFn(window.V19.daily, 'claim'); wrapRewardFn(window.V19.daily, 'claimBonus'); wrapRewardFn(window.V19.ach, 'claim'); }
  } catch (e) { }
  /* 아무 곳이나 터치하면 팝업을 일찍 닫는다(클릭 자체는 막지 않음) */
  try { document.addEventListener('pointerdown', function () { if (RW.timer) hideReward(); }, true); } catch (e) { }

  /* =================================================================
     3. 전투 승리 — 4단계 (승리 → 닫힌 승 다루마 → 달마상자 개봉 → 탐험 복귀)
     ================================================================= */
  let VICT = null;
  function victoryContext(win, st, rw, drops, mvp) {
    let curB = null; try { curB = (typeof B !== 'undefined') ? B : null; } catch (e) { }
    const ch = (typeof v14ChapterOf === 'function') ? v14ChapterOf(st) : (curB && curB.ch) || null;
    const bg = (curB && typeof battleBgFor === 'function') ? battleBgFor(ch, st) : 'assets/bg_boss_arena.png';
    const allies = (curB && curB.allies) ? curB.allies : [];
    const expGain = Math.round((rw.exp || 0) * 0.8);
    const specs = (state.spectators || []).filter(id => state.chars && state.chars[id] && CHARS[id]);
    const specGain = Math.round((rw.exp || 0) * 0.4);
    return { ch, bg, allies, specs, expGain, specGain, rw, drops: drops || [], mvp };
  }
  function teamCardHtml(id, gain, tag) {
    const def = CHARS[id]; if (!def) return '';
    const cs = state.chars[id] || { lv: 1, exp: 0 };
    const need = (typeof charExpNeed === 'function') ? charExpNeed(cs.lv) : 100;
    const pct = Math.max(0, Math.min(100, cs.exp / need * 100));
    const rc = (typeof rarColor === 'function') ? rarColor(def.rarity) : '#ffd36a';
    return '<div class="vic-card v26v-card" data-cid="' + esc(id) + '" style="--rc:' + rc + '">' +
      '<span class="vic-hfig v26v-port"><img src="' + esc(def.img) + '" alt="' + esc(def.name) + '"></span>' +
      '<div class="vc-tx v26v-tx">' +
        '<div class="v26v-topl"><b>LV.' + cs.lv + '</b><span class="v26v-up">레벨업</span></div>' +
        '<div class="vc-exp v26v-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
        '<em>EXP+' + fmt(gain) + '</em>' +
      '</div></div>';
  }
  function rewardBoxHtml(rw, drops) {
    const boxes = [];
    if (rw.gold) boxes.push({ kind: 'gold', cls: 'gold', n: fmt(rw.gold), label: '금화' });
    if (rw.jade) boxes.push({ kind: 'jade', cls: 'violet', n: fmt(rw.jade), label: '곡옥' });
    if (rw.ticket) boxes.push({ kind: 'ticket', cls: 'gold', n: String(rw.ticket), label: '부적' });
    if (rw.exp) boxes.push({ kind: 'exp', cls: 'teal', n: fmt(rw.exp), label: '경험' });
    (drops || []).forEach(d => boxes.push({ kind: 'soul', cls: 'violet', n: '', label: (d && d.name) || '어혼', drop: true }));
    return boxes.map(b => '<div class="rs-rw' + (b.drop ? ' rs-drop' : '') + ' ' + b.cls + '" data-kind="' + b.kind + '">' +
      '<span class="rl">' + esc(b.label) + '</span>' + (IC[b.kind] || IC.gold) + (b.n ? '<b class="rn">' + esc(b.n) + '</b>' : '') + '</div>').join('');
  }
  function victoryHtml26(win, st, rw, drops, mvp) {
    const c = victoryContext(win, st, rw, drops, mvp);
    const team = c.allies.map(u => teamCardHtml(u.charId, c.expGain, '')).join('');
    const spec = c.specs.map(id => teamCardHtml(id, c.specGain, '')).join('');
    const boxes = rewardBoxHtml(rw, drops);
    return '<div class="vic-screen v26-vic" id="vicScreen">' +
      '<div class="vic-bg" style="background-image:url(\'' + c.bg + '\')"></div><div class="vic-veil"></div>' +
      /* ---- 1단계: 승리 ---- */
      '<div class="v26v-layer s1 on" data-stage="1">' +
        '<div class="v26v-hero">' +
          '<div class="v26v-cloudbg">' + cloudSvg('v') + '</div>' +
          '<div class="v26v-ribbon">' + ribbonSvg() + '</div>' +
          '<div class="vic-drum v26v-drum">' + drumSvg() + '</div>' +
          '<div class="v26v-wintxt"><span class="vt-ki">勝利</span><span class="v26v-win">승리</span></div>' +
          '<div class="vic-sec v26v-compat"><span>출전 식신</span><small>Battle Team</small><i>' + c.allies.length + ' / 3</i></div>' +
        '</div>' +
        '<div class="v26v-team">' + team + '</div>' +
        '<div class="v26v-specs">' + spec + '</div>' +
        '<div class="v26v-hint">화면을 터치해 주세요</div>' +
      '</div>' +
      /* ---- 2단계: 닫힌 '승' 다루마 ---- */
      '<div class="v26v-layer s2" data-stage="2">' +
        '<div class="v26v-daruma-wrap"><div class="v26v-daruma-bob vic-daruma">' + darumaClosedSvg() + '<b class="v24dar-seal">승</b></div></div>' +
        '<div class="v26v-hint">화면을 터치해 주세요</div>' +
      '</div>' +
      /* ---- 3단계: 달마상자 팡! + 보상 아이콘 박스 ---- */
      '<div class="v26v-layer s3" data-stage="3">' +
        '<div class="v26v-glow"></div>' +
        '<div class="v26v-open">' +
          '<div class="vic-rewards v26v-rewards">' + boxes + '</div>' +
          '<div class="v26v-daruma-open">' + darumaOpenSvg() + '</div>' +
        '</div>' +
        '<div class="v26v-hint v24v-hint">화면을 터치해 주세요</div>' +
      '</div>' +
      '<div class="v26v-flash" id="v26vFlash"></div>' +
    '</div>';
  }
  function bindVictory26(ov, st) {
    const screen = ov.querySelector('#vicScreen'); if (!screen) return;
    const V = { stage: 1, at: Date.now(), revealed: false, closed: false, setStage: null, close: null, next: null };
    VICT = V;
    window.__v26Victory = V; window.__v24Victory = V;
    const layers = Array.from(screen.querySelectorAll('.v26v-layer'));
    const setStage = (n) => {
      V.stage = n;
      layers.forEach(l => l.classList.toggle('on', +l.dataset.stage === n));
      try { window.__v26VictoryStage = { stage: n, at: Date.now() }; } catch (e) { }
    };
    V.setStage = setStage;
    const close = () => {
      if (V.closed) return; V.closed = true; V.stage = 4;
      try { ov.classList.add('hidden'); ov.innerHTML = ''; } catch (e) { }
      try { document.body.classList.remove('v26-victory'); } catch (e) { }
      try { if (typeof B !== 'undefined') B = null; } catch (e) { }
      try { showScreen('explore'); renderExplore(); } catch (e) { }
      try { updateRes(); } catch (e) { }
      window.__v26Victory = V;
    };
    V.close = close;
    V.next = () => {
      if (V.stage === 1) { try { SFX.click(); } catch (e) { } setStage(2); }
      else if (V.stage === 2) {
        try { SFX.buff ? SFX.buff() : SFX.click(); } catch (e) { }
        setStage(3);
        try { const fl = screen.querySelector('#v26vFlash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); } } catch (e) { }
      }
      else if (V.stage === 3) {
        try { SFX.click(); } catch (e) { }
        V.stage = 4; V.revealed = true;
        layers.forEach(l => l.classList.remove('on'));
        window.__v26Victory = V;
        setTimeout(close, 220);
      }
      return V.stage;
    };
    const onTap = (e) => {
      if (e && e.target && e.target.closest && e.target.closest('button')) return;
      if (V.closed) return;
      V.next();
    };
    screen.addEventListener('click', onTap);
    window.__v24Victory = V;
    try { document.body.classList.add('v26-victory'); } catch (e) { }
    /* v17이 승리 화면의 .vic-rewards에 덧붙이는 달마·어혼 텍스트 칩을 네모 보상 박스로 바꿔 준다 */
    try { normalizeVictoryDrops(ov); setTimeout(() => normalizeVictoryDrops(ov), 120); } catch (e) { }
    try { window.__v26VictoryInfo = { st: st && st.name, rw: null, at: Date.now() }; } catch (e) { }
  }
  function normalizeVictoryDrops(ov) {
    const box = ov && ov.querySelector('.v26v-rewards'); if (!box) return;
    box.querySelectorAll('.v17-daruma-chip, .v17-soul-chip').forEach(ch => {
      if (ch.dataset.v26box) return; ch.dataset.v26box = '1';
      const txt = (ch.textContent || '').replace(/\s+/g, ' ').trim();
      let kind = 'shard', cls = 'gold', label = '달마', n = '';
      if (ch.classList.contains('v17-daruma-chip')) {
        if (/붉은/.test(txt)) { label = '붉은 달마'; cls = 'gold'; }
        else if (/하얀/.test(txt)) { label = '하얀 달마'; cls = 'teal'; }
        else { label = '검은 달마'; cls = 'violet'; }
        const mm = txt.match(/(\d+)\s*$/); n = mm ? mm[1] : '';
      } else {
        kind = 'soul'; cls = 'violet';
        const mm = txt.match(/(\d+)\s*★/); n = mm ? mm[1] + '★' : '';
        const nm = txt.replace(/^어혼\s*/, '').replace(/\d+\s*★/, '').split(' ')[0]; label = nm || '어혼';
      }
      ch.className = 'rs-rw rs-drop ' + cls;
      ch.innerHTML = '<span class="rl">' + esc(label) + '</span>' + (IC[kind] || IC.shard) + (n ? '<b class="rn">' + esc(n) + '</b>' : '');
    });
  }
  try {
    baseIcons();
    const _prevShowResult26 = showResult;
    showResult = function (win, st, rw, drops, mvp) {
      /* 상위 훅(v24 승리 화면·v25 챕터 컷인 감시)을 그대로 태우기 위해 먼저 호출하고, 승리 화면 DOM만 v2.6으로 교체 */
      const r = _prevShowResult26.apply(this, arguments);
      if (!win) return r;
      try {
        try { document.body.classList.remove('v26-victory'); } catch (e) { }
        const ov = $('#result');
        ov.classList.remove('hidden'); ov.className = 'overlay result-v14 result-v26';
        ov.innerHTML = victoryHtml26(true, st, rw, drops, mvp);
        bindVictory26(ov, st);
        window.__v26VictoryInfo = { st: st && st.name, rw: rw, drops: (drops || []).length, at: Date.now() };
      } catch (e) { console.warn('v26 victory', e); }
      return r;
    };
  } catch (e) { console.warn('v26 showResult hook', e); }

  /* =================================================================
     4. 3D 지연 로딩 오케스트레이터 — 지금 화면에 나오는 캐릭터만 요청 + 캐시
     ================================================================= */
  function castKeysFromDom() {
    const keys = [];
    const box = document.getElementById('cyCast');
    if (box) {
      box.querySelectorAll('.cast-fig[data-cid]').forEach(el => { const id = el.dataset.cid; if (id) keys.push(id); });
      if (box.querySelector('.cy-kohaku')) keys.push('kohaku_npc');
    }
    try { if (state && state.avatar) keys.push(state.avatar); } catch (e) { }
    return keys;
  }
  function battleKeys() {
    const keys = [];
    try {
      if (typeof B === 'undefined' || !B) return keys;
      (B.allies || []).forEach(u => { if (u && u.charId) keys.push(u.charId); });
      (B.enemies || []).forEach(u => { if (!u) return; const k = (window.V23 && V23.enemyModelKey) ? V23.enemyModelKey(u.ref) : null; if (k) keys.push(k); });
    } catch (e) { }
    return keys;
  }
  function keysForScreen() {
    try {
      if (typeof curScreen !== 'undefined' && curScreen === 'battle') return battleKeys();
      if (typeof curScreen !== 'undefined' && curScreen === 'courtyard') return castKeysFromDom();
    } catch (e) { }
    return [];
  }
  function v26WantNow() {
    try {
      const B3 = window.Battle3D, V3D = window.V23 && V23.village3d;
      if (!B3 || !B3.want || !B3.supported) return;
      const ks = keysForScreen(); if (!ks.length) return;
      B3.want(ks);
    } catch (e) { }
  }
  let reattachTimer = 0;
  function onModelLoaded() {
    try {
      const V3D = window.V23 && V23.village3d;
      if (typeof curScreen !== 'undefined' && curScreen === 'courtyard' && V3D) V3D.sig = '';   /* 다음 v3dSync가 새 모델로 재구성 */
      if (typeof curScreen !== 'undefined' && curScreen === 'battle' && typeof B !== 'undefined' && B && Battle3D && Battle3D.active) {
        clearTimeout(reattachTimer);
        reattachTimer = setTimeout(() => { try { if (typeof B !== 'undefined' && B && Battle3D.active) Battle3D.attach(); } catch (e) { } }, 40);
      }
    } catch (e) { }
  }
  try { window.addEventListener('b3d:model', onModelLoaded); } catch (e) { }
  try {
    /* 준비 화면에서 식신을 바꾸면 새 출전 식신의 3D 모델을 바로 요청 */
    if (typeof window.refreshReadyTeam === 'function') {
      const _rrt = window.refreshReadyTeam;
      window.refreshReadyTeam = function () {
        const r = _rrt.apply(this, arguments);
        try { if (window.Battle3D && Battle3D.want) Battle3D.want(battleKeys()); } catch (e) { }
        return r;
      };
      try { refreshReadyTeam = window.refreshReadyTeam; } catch (e) { }
    }
  } catch (e) { }
  try { setInterval(v26WantNow, 450); } catch (e) { }
  try { setTimeout(v26WantNow, 900); } catch (e) { }

  /* =================================================================
     5. 공개 API
     ================================================================= */
  V26.reward = {
    show: showReward, hide: hideReward, items: rwItems,
    info: function () { const el = document.getElementById('v26Reward'); return { visible: !!(el && el.classList.contains('show')), data: RW.info, slots: el ? el.querySelectorAll('.v26rw-slot').length : 0, title: el ? (el.querySelector('.v26rw-title') || {}).textContent : null }; }
  };
  V26.victory = {
    info: function () { return VICT ? { stage: VICT.stage, closed: !!VICT.closed } : null; },
    next: function () { return VICT ? VICT.next() : null; },
    close: function () { if (VICT) VICT.close(); }
  };
  V26.step3d = {
    keys: keysForScreen, want: v26WantNow,
    info: function () {
      const B3 = window.Battle3D; if (!B3) return null;
      const tpl = B3.tpl || {};
      return { models: B3.totalModels ? B3.totalModels() : Object.keys(B3D_MODELS).length, loaded: Object.keys(tpl).filter(k => tpl[k]).length, loadedKeys: Object.keys(tpl).filter(k => tpl[k]), pending: Object.keys(B3._pending || {}), ready: !!B3.ready };
    }
  };
  V26.icons = IC;
  V26.art = { drumSvg, darumaClosedSvg, darumaOpenSvg, cloudSvg, ribbonSvg, shideSvg };
  window.__v26Icons = IC;
})();
