'use strict';
/* =====================================================================
   도담록 v2.4 — 그림체 통일(툰 셰이딩·배경 조명·밤빛 접지 그림자) ·
   원작 초창기 UI(재화 SVG·붓파도 대화창·턴 상반신·파란 불꽃 메달·
   치명타 먹·전투 북·다루마 승리 3단계·소환 구름·결계돌파/백귀야행/어혼 휠)
   ===================================================================== */
(function v24Boot() {
  if (window.V24 && window.V24.booted) return;
  const V24 = window.V24 = window.V24 || {};
  V24.version = '2.4'; V24.booted = true;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  /* =================================================================
     1. 마을 상단 재화 아이콘 SVG (원작 초창기 참조 — 엽전·선홍 곡옥·기울인 초밥·금테 둥근 버튼)
     ================================================================= */
  const ICON24 = {
    gold: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="v24gGold" cx="36%" cy="26%" r="86%"><stop offset="0" stop-color="#ffe9bc"/><stop offset=".34" stop-color="#d6a45c"/><stop offset=".72" stop-color="#93622c"/><stop offset="1" stop-color="#543414"/></radialGradient></defs><circle cx="12" cy="12" r="10.5" fill="url(#v24gGold)" stroke="#3a1e06" stroke-width="1.4"/><circle cx="12" cy="12" r="8.7" fill="none" stroke="#5e3a14" stroke-width="1.2" opacity=".85"/><circle cx="12" cy="12" r="7.1" fill="none" stroke="#f4dfa8" stroke-width=".8" opacity=".55"/><path d="M12 4.2v1.6M12 18.2v1.6M4.2 12h1.6M18.2 12h1.6" stroke="#6a441a" stroke-width="1" opacity=".7"/><rect x="9.2" y="9.2" width="5.6" height="5.6" rx=".6" fill="#241506" stroke="#ecd398" stroke-width="1.15"/><path d="M5.2 8.4c1.2-2.4 3.4-3.8 6-4.1" fill="none" stroke="#fff2cf" stroke-width="1.5" stroke-linecap="round" opacity=".8"/><path d="M16.8 17.8c-1.3 1.1-2.9 1.7-4.6 1.8" fill="none" stroke="#3e2208" stroke-width="1.2" stroke-linecap="round" opacity=".55"/></svg>',
    jade: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="v24gJade" x1="18%" y1="8%" x2="82%" y2="94%"><stop offset="0" stop-color="#ffd3c2"/><stop offset=".3" stop-color="#ff7a5c"/><stop offset=".64" stop-color="#E8452C"/><stop offset="1" stop-color="#8c1c0d"/></linearGradient></defs><path d="M14.2 2.2c4.3 0 7.5 3.2 7.5 7.4 0 4.8-4.1 8.5-9 8.5-1.5 0-2.7 1-2.7 2.2 0 .9.5 1.5.5 2.1 0 .8-.7 1.4-1.6 1.4-2.9 0-5.2-2.4-5.2-5.7 0-2.9 1.7-4.9 4.4-5.8 2.8-.9 4.5-2.3 4.5-4.5 0-1.4-.4-2.5-.4-3.6 0-1.2.8-2 2-2z" fill="url(#v24gJade)" stroke="#5e1208" stroke-width="1.5" stroke-linejoin="round"/><circle cx="15" cy="7.2" r="1.75" fill="#5e1208"/><circle cx="14.4" cy="6.6" r=".62" fill="#ffe9e0" opacity=".9"/><path d="M6.4 16.9c.5-1.3 1.5-2.2 2.7-2.7" fill="none" stroke="#ffe6dc" stroke-width="1.3" stroke-linecap="round" opacity=".85"/><path d="M12.2 3.6c2-.7 4.3-.4 5.9.8" fill="none" stroke="#fff0ea" stroke-width="1.25" stroke-linecap="round" opacity=".9"/></svg>',
    sushi: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><defs><linearGradient id="v24gSal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb677"/><stop offset=".42" stop-color="#ff8742"/><stop offset="1" stop-color="#d94e1c"/></linearGradient></defs><rect x="5.2" y="9.4" width="13.6" height="10.2" rx="4.2" fill="#fbf4e2" stroke="#6a4c2a" stroke-width="1.3"/><path d="M6.2 10.4c.6-2.2 2.9-3.4 5.8-3.4s5.2 1.2 5.8 3.4c.2 1-.6 1.8-1.8 1.8-1.4 0-1.8-.8-3.2-.8s-1.7 1-3.6 1-3.1-1-3.9-1c-.9 0-1.2-.5.9-1z" fill="url(#v24gSal)" stroke="#8e2c0e" stroke-width="1.1" stroke-linejoin="round"/><path d="M8.4 9.7c1.2-.9 2.6-1.4 4.2-1.4" fill="none" stroke="#ffe2cc" stroke-width="1.15" stroke-linecap="round" opacity=".9"/><rect x="10.55" y="6.4" width="2.9" height="13.4" rx=".5" fill="#1f2a25" stroke="#0c1411" stroke-width=".5"/><path d="M7.4 14.2c1.1.4 2.2.5 3.4.3" fill="none" stroke="#e2cfb0" stroke-width=".9" stroke-linecap="round" opacity=".8"/></g></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="v24gBtn" cx="40%" cy="28%" r="80%"><stop offset="0" stop-color="#fff0c4"/><stop offset=".5" stop-color="#e0b064"/><stop offset="1" stop-color="#8a5a22"/></radialGradient></defs><circle cx="12" cy="12" r="10.4" fill="rgba(36,24,16,.9)" stroke="#e8c07a" stroke-width="1.9"/><rect x="6.4" y="8.2" width="11.2" height="8" rx="1.2" fill="url(#v24gBtn)" stroke="#5a3610" stroke-width="1.2"/><path d="M6.8 9l5.2 3.8L17.2 9" fill="none" stroke="#5a3610" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="12.6" r="1" fill="#b3262c"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" fill="rgba(36,24,16,.9)" stroke="#e8c07a" stroke-width="1.9"/><path d="M6.6 7.6h10.8a1.4 1.4 0 0 1 1.4 1.4v5.2a1.4 1.4 0 0 1-1.4 1.4h-5.6l-2.6 2.4v-2.4H6.6a1.4 1.4 0 0 1-1.4-1.4V9a1.4 1.4 0 0 1 1.4-1.4z" fill="#f6e2b8" stroke="#5a3610" stroke-width="1.1"/><circle cx="9" cy="11.6" r="1" fill="#5a3610"/><circle cx="12" cy="11.6" r="1" fill="#5a3610"/><circle cx="15" cy="11.6" r="1" fill="#5a3610"/></svg>'
  };
  function applyIcons() {
    try {
      if (window.__v23Icons) {
        Object.keys(ICON24).forEach(k => { if (k in window.__v23Icons) window.__v23Icons[k] = ICON24[k]; });
      }
      const put = (sel, svg) => { const el = $(sel); if (el && el.dataset.v24icon !== svg) { el.innerHTML = svg; el.dataset.v24icon = svg; el.dataset.v23icon = svg; } };
      put('#chipGold .res-ic', ICON24.gold); put('#chipJade .res-ic', ICON24.jade); put('#chipSushi .res-ic', ICON24.sushi);
      put('#btnMail .ic-glyph', ICON24.mail);
    } catch (e) { }
  }
  try { applyIcons(); setInterval(applyIcons, 900); } catch (e) { }

  /* =================================================================
     2. 그림체 통일 — 툰 셰이딩 + 배경 맞춤 조명 + 밤빛 접지 그림자
     ================================================================= */
  let GMAP = null;
  function toonGradient() {
    if (GMAP) return GMAP;
    try {
      /* r128 WebGL2에서 RedFormat 그라데이션 텍스처가 색이 틀어져(RGBA 필요) RGBA 4단계로 만든다 */
      const vals = [72, 136, 200, 255];
      const data = new Uint8Array(vals.length * 4);
      for (let i = 0; i < vals.length; i++) { data[i * 4] = vals[i]; data[i * 4 + 1] = vals[i]; data[i * 4 + 2] = vals[i]; data[i * 4 + 3] = 255; }
      const t = new THREE.DataTexture(data, vals.length, 1, THREE.RGBAFormat);
      t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
      GMAP = t;
    } catch (e) { GMAP = null; }
    return GMAP;
  }
  function toonizeMat(old, boost) {
    const src = old || {};
    let col = new THREE.Color(0xffffff);
    if (src.color && src.color.isColor) col.copy(src.color);
    col.r = Math.min(1, col.r * (boost || 1)); col.g = Math.min(1, col.g * (boost || 1)); col.b = Math.min(1, col.b * (boost || 1));
    const m = new THREE.MeshToonMaterial({
      map: src.map || null, color: col, gradientMap: toonGradient(),
      side: THREE.DoubleSide, transparent: !!src.transparent, opacity: src.opacity != null ? src.opacity : 1,
      alphaTest: src.alphaTest || 0, skinning: true, depthWrite: src.depthWrite !== false
    });
    m.toneMapped = false; m.name = src.name || '';
    return m;
  }
  (function v24Toon() {
    const B3 = window.Battle3D, V3D = V23 && V23.village3d;
    if (!window.THREE || !B3) return;
    /* 모델 틴트를 밝게 (기존 0xd4e0eb 같은 어두운 곱셈값 → 달빛 아래 선명하게) */
    try {
      Object.keys(B3D_MODELS).forEach(k => {
        const c = new THREE.Color(B3D_MODELS[k].tint || 0xffffff);
        c.r = Math.min(1, c.r * 1.03); c.g = Math.min(1, c.g * 1.03); c.b = Math.min(1, c.b * 1.02);
        B3D_MODELS[k].tint = c.getHex();
      });
    } catch (e) { }
    if (!B3.__v24PrepHook && typeof B3.prepareModel === 'function') {
      B3.__v24PrepHook = true;
      const _prep = B3.prepareModel;
      B3.prepareModel = function (k, gltf) {
        const r = _prep.apply(this, arguments);
        try {
          const tpl = this.tpl && this.tpl[k];
          if (tpl && tpl.root) {
            let n = 0;
            tpl.root.traverse(o => {
              if ((o.isMesh || o.isSkinnedMesh) && o.material) {
                const old = o.material;
                if (old.isMeshToonMaterial) return;
                o.material = toonizeMat(old, 1.0);
                n++;
              }
            });
            tpl._v24toon = n;
          }
        } catch (e) { console.warn('v24 toon', e); }
        return r;
      };
    }
    function ensureBattleLights() {
      const sc = B3.scene; if (!sc || sc.__v24lit) return;
      sc.__v24lit = true;
      try {
        const hemi = new THREE.HemisphereLight(0xdce9ff, 0x2a3048, 0.5); sc.add(hemi);
        const amb = new THREE.AmbientLight(0x8aa8cf, 0.14); sc.add(amb);
        const key = new THREE.DirectionalLight(0xf0f8ff, 0.62); key.position.set(-5, 8, 6); sc.add(key);
        const rim = new THREE.DirectionalLight(0x7ad4f2, 0.28); rim.position.set(5, 4, -6); sc.add(rim);
        B3._v24lights = { hemi, amb, key, rim };
      } catch (e) { }
    }
    function tuneVillageLights() {
      const sc = V3D && V3D.scene; if (!sc) return;
      if (!sc.__v24lit) {
        sc.__v24lit = true;
        try {
          sc.children.forEach(o => {
            if (o.isAmbientLight) { o.color.setHex(0x8a90d8); o.intensity = 0.08; }
            else if (o.isDirectionalLight && !o.__v24) { o.intensity *= 0.06; }
          });
          const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x26284a, 0.26); hemi.__v24 = true; sc.add(hemi);
          const blossom = new THREE.DirectionalLight(0xeaf1ff, 0.84); blossom.position.set(-5, 7, 7); blossom.__v24 = true; sc.add(blossom);
          const rim = new THREE.DirectionalLight(0x9fb0ff, 0.34); rim.position.set(6, 4, -6); rim.__v24 = true; sc.add(rim);
          V3D._v24lights = { hemi, blossom, rim };
        } catch (e) { }
      }
    }
    function retintShadows() {
      try {
        if (B3.actors && B3.actors.length) B3.actors.forEach(a => {
          if (a.contactShadow) { a.contactShadow.material.color.setHex(0x1a1a46); a.contactShadow.material.opacity = 0.46; }
          if (a.contactCore) { a.contactCore.material.color.setHex(0x14143a); a.contactCore.material.opacity = 0.48; }
          if (a.castMat) { a.castMat.color.setHex(0x1a1a46); a.castMat.opacity = 0.4; }
        });
        if (V3D && V3D.scene) {
          V3D.scene.traverse(o => {
            if (!(o.isMesh)) return;
            const m = o.material; if (!m || m.userData && m.userData.v24sh) return;
            if (m.map === V3D.texSoft && m.color && m.isMeshBasicMaterial) {
              const hex = m.color.getHex();
              if (hex === 0x000000) { m.color.setHex(0x191743); if (m.opacity > 0.42) m.opacity = m.opacity * 0.86; m.userData.v24sh = 1; }
              else if (hex === 0xffdf9a) { m.opacity = Math.min(m.opacity, 0.2); m.userData.v24sh = 1; }
            }
          });
        }
      } catch (e) { }
    }
    /* 소프트웨어 렌더링(테스트·저사양)에서 마을 3D가 DOM 걷기 엔진을 막지 않도록 적응형 경감:
       프레임이 무거우면 내부 해상도 2/3 + 격프레임 렌더. 실기기(GPU)에서는 풀해상도·매프레임 유지. */
    function tuneVillagePerf() {
      const V = V3D; if (!V || !V.renderer || V._v24perf) return;
      V._v24perf = true;
      try {
        const r = V.renderer; const org = r.render.bind(r);
        let last = performance.now(), score = 0, skipped = false, downgraded = false;
        r.render = function () {
          const now = performance.now(); const dt = now - last; last = now;
          if (dt > 44) score = Math.min(90, score + 3); else if (dt < 27) score = Math.max(0, score - 2);
          if (!downgraded && score > 18) { downgraded = true; try { r.setSize(2560, 480, false); V._v24lowres = true; } catch (e) { } }
          if (score > 18) { if (skipped) { skipped = false; return; } skipped = true; } else skipped = false;
          return org.apply(r, arguments);
        };
      } catch (e) { }
    }
    setInterval(() => { try { ensureBattleLights(); tuneVillageLights(); retintShadows(); tuneVillagePerf(); } catch (e) { } }, 450);
    setTimeout(() => { try { ensureBattleLights(); tuneVillageLights(); retintShadows(); tuneVillagePerf(); } catch (e) { } }, 1200);
    V24.toonBoost = 1.0;
  })();

  /* ---------- 2.1 종이 인형 — 밤빛 톤 + 빗자루 쓸기 / 종종거리기 ---------- */
  (function v24Dolls() {
    const V3D = V23 && V23.village3d;
    if (!V3D || !window.THREE) return;
    /* 배회 범위 확장 (기존 좁은 60px → 정원 돌길 200px 안팎) */
    try {
      const RD = V23.villageRoam && V23.villageRoam.dolls;
      if (RD) { RD.mail = [1880, 650, 2110, 692]; RD.sushi = [1980, 650, 2170, 694]; RD.gift = [1630, 644, 1850, 694]; }
    } catch (e) { }
    function makeBroom() {
      const G = new THREE.Group();
      const stickG = new THREE.CylinderGeometry(0.022, 0.026, 0.6, 8); stickG.translate(0, -0.3, 0);
      const stickM = new THREE.MeshToonMaterial({ color: 0x9a7a48, gradientMap: toonGradient() }); stickM.toneMapped = false;
      const stick = new THREE.Mesh(stickG, stickM); G.add(stick);
      const headG = new THREE.ConeGeometry(0.13, 0.26, 10, 1, true); headG.translate(0, -0.68, 0); headG.rotateX(Math.PI);
      const headM = new THREE.MeshToonMaterial({ color: 0xc9a85c, gradientMap: toonGradient(), side: THREE.DoubleSide }); headM.toneMapped = false;
      const head = new THREE.Mesh(headG, headM); G.add(head);
      const tieG = new THREE.TorusGeometry(0.085, 0.02, 6, 14); tieG.rotateX(Math.PI / 2);
      const tieM = new THREE.MeshToonMaterial({ color: 0xc8402e, gradientMap: toonGradient() }); tieM.toneMapped = false;
      const tie = new THREE.Mesh(tieG, tieM); tie.position.y = -0.58; G.add(tie);
      return G;
    }
    function prepDoll(d) {
      if (d._v24) return;
      d._v24 = true;
      try {
        const inner = new THREE.Group(); d.root.add(inner); d._inner = inner;
        const keep = [];
        d.root.children.slice().forEach(ch => {
          if (ch === inner) return;
          const isHalo = ch.isMesh && ch.material && ch.material.blending === THREE.AdditiveBlending;
          const isShadow = ch.isMesh && ch.material && ch.material.map === V3D.texSoft;
          if (isHalo || isShadow) keep.push(ch); else inner.add(ch);
        });
        /* 밤빛 톤 툰 재질 */
        inner.traverse(o => {
          if (!o.isMesh || !o.material) return;
          const old = o.material;
          const c = new THREE.Color(old.color ? old.color.getHex() : 0xffffff);
          c.r *= 0.64; c.g *= 0.67; c.b *= 0.86;
          const m = new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient(), side: THREE.DoubleSide });
          m.toneMapped = false; o.material = m;
        });
        /* 부드러운 밤빛 외곽 글로우 */
        const gg = new THREE.PlaneGeometry(1.15, 1.55);
        const gm = new THREE.MeshBasicMaterial({ map: V3D.texSoft, color: 0x9a8cff, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
        const glow = new THREE.Mesh(gg, gm); glow.position.set(0, 0.55, -0.28); inner.add(glow); d._glow = glow;
        if (d.kind === 'mail') {
          const broom = makeBroom(); broom.position.set(0.26, 0.62, 0.3); broom.scale.setScalar(1.35); broom.rotation.z = -0.5; inner.add(broom); d._broom = broom;
        }
        d.phase = d.phase || 0;
      } catch (e) { console.warn('v24 doll prep', e); }
    }
    function loop(t) {
      requestAnimationFrame(loop);
      try {
        if (!V3D.dolls || !V3D.dolls.length) return;
        const sec = t / 1000;
        V3D.dolls.forEach((d, i) => {
          prepDoll(d);
          if (!d._inner) return;
          const moving = !!d.moving;
          const ph = (d.phase || i * 1.7);
          if (moving) {
            d._inner.position.y = Math.abs(Math.sin(sec * 8.6 + ph)) * 0.07;
            d._inner.rotation.z = Math.sin(sec * 8.6 + ph) * 0.11;
            d._inner.rotation.y = Math.sin(sec * 4.3 + ph) * 0.16;
          } else {
            d._inner.position.y = Math.sin(sec * 1.7 + ph) * 0.012 + Math.abs(Math.sin(sec * 2.4 + ph)) * 0.012;
            d._inner.rotation.z = Math.sin(sec * 1.5 + ph) * 0.025;
            d._inner.rotation.y = Math.sin(sec * 1.05 + ph) * 0.07;
          }
          if (d._broom) {
            if (moving) { d._broom.rotation.z = -0.22; d._broom.rotation.x = 0.1 + Math.sin(sec * 8.6 + ph) * 0.1; }
            else { d._broom.rotation.z = -0.5 + Math.sin(sec * 6.2 + ph) * 0.32; d._broom.rotation.x = 0.38 + Math.sin(sec * 6.2 + ph) * 0.16; }
          }
          if (d._glow) d._glow.material.opacity = 0.18 + Math.sin(sec * 1.8 + ph) * 0.05;
        });
      } catch (e) { }
    }
    requestAnimationFrame(loop);
  })();

  /* =================================================================
     3. 마을 캐릭터 상호작용 · 붓파도 대화창 (#cyDialog 재사용)
     ================================================================= */
  const DLG_LINES = {
    kohaku: [
      { who: '코하쿠', cid: 'kohaku', text: '달빛이 곱게 내렸네요. 오늘 밤 정원에도 꽃잎이 한가득이에요.' },
      { who: '코하쿠', cid: 'kohaku', text: '붉은 토리이 너머는 여정, 오른쪽 등불 아래는 소환이에요. 마을 팻말은 이 정원으로 돌아오는 길이구요!' },
      { who: '코하쿠', cid: 'kohaku', text: '어혼 던전의 무녀 오로치는 요일마다 다른 어혼을 떨어뜨린대요. 오늘 밤의 인연을 노려 보세요.' },
      { who: '세이메이', cid: 'sira', text: '…코하쿠는 여전히 말이 많군. 그래도 네 덕에 이 정원이 조용하지 않아.' }
    ],
    sira: [
      { who: '세이메이', cid: 'sira', text: '달빛이 좋군. 오늘은 어느 결계를 열어 볼까.' },
      { who: '세이메이', cid: 'sira', text: '준비가 되면 나를 불러. 부적은 이미 그어 두었다.' }
    ],
    kagura: [
      { who: '카구라', cid: 'kagura', text: '툇마루에 앉아 마을을 내려다보고 있어요. 손님이 오면 반갑게 맞이할게요.' },
      { who: '카구라', cid: 'kagura', text: '음양료 일은 서두르지 않아도 괜찮아요. 달은 아직 높이 떠 있으니까요.' }
    ],
    hiromasa: [
      { who: '히로마사', cid: 'hiromasa', text: '활을 손질하다가 잠깐 쉬는 중이야. 무슨 일로 왔어?' },
      { who: '히로마사', cid: 'hiromasa', text: '여정 길은 내가 훤히 알고 있어. 막히면 언제든 물어봐.' }
    ]
  };
  function linesFor(cid) {
    if (DLG_LINES[cid]) return DLG_LINES[cid];
    const d = CHARS[cid];
    return [{ who: d ? d.name : '식신', cid: cid, text: d && d.quote ? '“' + d.quote + '”' : '…' }];
  }
  const DLG24 = { open: false, lines: [], i: 0, typing: false, full: '', timer: 0, cid: '', side: 'left' };
  function dlgEl() {
    let el = $('#cyDialog');
    if (!el) {
      el = document.createElement('div'); el.id = 'cyDialog'; el.className = 'cy-dialog hidden';
      $('#scr-courtyard').appendChild(el);
    }
    if (!el.dataset.v24) {
      el.dataset.v24 = '1';
      el.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.closest && e.target.closest('.v24d-skip')) { e.stopPropagation(); e.preventDefault(); closeV24Dialog(); return; }
        e.stopPropagation(); advanceV24Dialog();
      });
    }
    return el;
  }
  function typeV24Line() {
    const el = dlgEl(); const ln = DLG24.lines[DLG24.i];
    if (!ln) return closeV24Dialog();
    const cid = ln.cid || DLG24.cid || 'sira';
    const def = CHARS[cid] || { name: ln.who || '', img: 'assets/sira.png' };
    const side = (DLG24.i % 2 === 0) ? 'left' : 'right';
    DLG24.side = side;
    el.classList.remove('side-left', 'side-right'); el.classList.add('side-' + side);
    el.innerHTML =
      '<div class="v24d-bust ' + side + '"><i class="v24d-glow"></i><img src="' + def.img + '" alt="' + esc(def.name || ln.who || '') + '" draggable="false"></div>' +
      '<button class="v24d-skip" type="button" aria-label="건너뛰기">Skip ▸</button>' +
      '<div class="v24d-box"><div class="v24d-name cy-dlg-name" data-who="' + esc(ln.who || def.name || '') + '"></div>' +
      '<div class="v24d-text cy-dlg-text"></div><div class="v24d-hint">탭하여 계속 ▸</div></div>';
    const nameEl = el.querySelector('.v24d-name'); nameEl.textContent = ln.who || def.name || '';
    const tx = el.querySelector('.v24d-text'); tx.textContent = '';
    const hint = el.querySelector('.v24d-hint'); hint.textContent = (DLG24.i < DLG24.lines.length - 1) ? '탭하여 계속 ▸' : '탭하여 닫기 ▸';
    DLG24.full = ln.text; DLG24.typing = true; clearInterval(DLG24.timer);
    let n = 0;
    DLG24.timer = setInterval(() => {
      n++; tx.textContent = DLG24.full.slice(0, n);
      if (n >= DLG24.full.length) { clearInterval(DLG24.timer); DLG24.typing = false; }
    }, 26);
    window.__v24Dialog = { open: true, speaker: cid, who: ln.who || def.name || '', line: DLG24.i, lines: DLG24.lines.length, side: side, typing: true, text: DLG24.full, elId: 'cyDialog' };
  }
  function advanceV24Dialog() {
    if (!DLG24.open) return;
    const el = dlgEl();
    if (DLG24.typing) { clearInterval(DLG24.timer); DLG24.typing = false; const tx = el.querySelector('.v24d-text'); if (tx) tx.textContent = DLG24.full; window.__v24Dialog.typing = false; return; }
    DLG24.i++;
    if (DLG24.i >= DLG24.lines.length) return closeV24Dialog();
    typeV24Line();
  }
  function closeV24Dialog() {
    clearInterval(DLG24.timer); DLG24.typing = false; DLG24.open = false; DLG24.lines = []; DLG24.i = 0;
    const el = dlgEl(); el.classList.add('hidden'); el.classList.remove('show', 'side-left', 'side-right');
    window.__v24Dialog = { open: false };
  }
  function openV24Dialog(speakerId, lines) {
    const el = dlgEl();
    el.className = 'cy-dialog v24-dlg'; el.classList.remove('hidden'); el.classList.remove('side-left', 'side-right');
    void el.offsetWidth; el.classList.add('show');
    DLG24.open = true; DLG24.lines = (lines || linesFor(speakerId)).slice(); DLG24.i = 0; DLG24.cid = speakerId;
    typeV24Line();
  }
  V24.dialog = { open: openV24Dialog, close: closeV24Dialog, advance: advanceV24Dialog, state: () => window.__v24Dialog || { open: false } };
  /* 마을 탭 규칙: 표시(?·…)가 있는 캐릭터만 대화, 일반 식신은 바닥 탭처럼 이동만 */
  function markedSet() {
    const out = { kohaku: '?' };
    const b = document.querySelector('#bubbles .bubble[data-cid]');
    if (b && b.dataset.cid) out[b.dataset.cid] = '…';
    return out;
  }
  function bindVillageTaps() {
    const cast = $('#cyCast'), bub = $('#bubbles');
    if (cast && !cast.dataset.v24tap) {
      cast.dataset.v24tap = '1';
      cast.addEventListener('click', function (e) {
        if (typeof curScreen !== 'undefined' && curScreen !== 'courtyard') return;
        const t = e.target;
        if (t.closest && t.closest('.cy-doll')) return;   /* 종이 인형은 기존 동작 유지 */
        const fig = t.closest && t.closest('.cast-fig, .cy-kohaku');
        if (!fig) return;
        e.stopPropagation(); e.stopImmediatePropagation();
        if (fig.classList.contains('cy-kohaku')) {
          e.preventDefault(); try { SFX.click(); } catch (er) { }
          window.__v24LastCastTap = { cid: 'kohaku', marked: true, at: Date.now() };
          openV24Dialog('kohaku', DLG_LINES.kohaku); return;
        }
        const cid = fig.dataset.cid || '';
        const marks = markedSet();
        if (cid && marks[cid]) {
          e.preventDefault(); try { SFX.click(); } catch (er) { }
          window.__v24LastCastTap = { cid: cid, marked: true, mark: marks[cid], at: Date.now() };
          openV24Dialog(cid, linesFor(cid)); return;
        }
        /* 표시 없는 일반 식신 → 대화/말풍선 없음. 그 자리로 자연스럽게 이동만 */
        e.preventDefault();
        window.__v24LastCastTap = { cid: cid, marked: false, dialog: false, at: Date.now() };
        try {
          const panEl = $('#cyPan'); const r = panEl.getBoundingClientRect();
          const sc = (window.V21 && V21.worldScale) ? V21.worldScale() : 1;
          const fr = fig.getBoundingClientRect();
          const cx = (e.clientX != null && e.clientX > 0) ? e.clientX : (fr.left + fr.width / 2);
          const cy2 = (e.clientY != null && e.clientY > 0) ? e.clientY : (fr.top + fr.height);
          const wx = (cx - r.left) / sc - pan.x;
          const wy = (cy2 - r.top) / sc;
          if (window.V21 && V21.walkTo) V21.walkTo(wx, wy);
        } catch (er) { }
      }, true);
    }
    if (bub && !bub.dataset.v24tap) {
      bub.dataset.v24tap = '1';
      bub.addEventListener('click', function (e) {
        const b = e.target && e.target.closest ? e.target.closest('.bubble') : null; if (!b) return;
        e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault();
        try { SFX.click(); } catch (er) { }
        if (b.dataset.b === 'kohaku') { window.__v24LastCastTap = { cid: 'kohaku', marked: true, at: Date.now() }; openV24Dialog('kohaku', DLG_LINES.kohaku); }
        else { const cid = b.dataset.cid || 'sira'; window.__v24LastCastTap = { cid: cid, marked: true, at: Date.now() }; openV24Dialog(cid, linesFor(cid)); }
      }, true);
    }
  }
  try { bindVillageTaps(); setInterval(bindVillageTaps, 900); } catch (e) { }
  /* v14 원래 대화창(#cyDialog)이 다른 경로로 열려도 v24 스타일 클래스 유지 */
  (function watchDialog() {
    const mo = new MutationObserver(() => {
      const el = $('#cyDialog');
      if (el && !DLG24.open && !el.classList.contains('hidden') && !el.classList.contains('v24-dlg')) {
        /* 외부 호출(예: V14World.showCyDialog)은 닫아 v2.4 대화창과 겹치지 않게 */
        el.classList.add('hidden'); el.classList.remove('show');
      }
    });
    try { if ($('#scr-courtyard')) mo.observe($('#scr-courtyard'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) { }
  })();

  /* =================================================================
     4. 전투 UX — 턴 상반신·행동 중 버튼 숨김·파란 불꽃·쿨타임·게이지·북 배너·치명타
     ================================================================= */
  const B3ref = window.Battle3D;
  let bustEl = null;
  function ensureBust() {
    const scr = $('#scr-battle'); if (!scr) return null;
    if (bustEl && bustEl.parentNode === scr) return bustEl;
    bustEl = $('#v24Bust');
    if (!bustEl) {
      bustEl = document.createElement('div'); bustEl.id = 'v24Bust'; bustEl.setAttribute('aria-hidden', 'true');
      bustEl.innerHTML = '<i class="v24b-glow"></i><img alt="" draggable="false"><span class="v24b-name"></span>';
      const acts = $('#btActions'); scr.insertBefore(bustEl, acts || null);
    }
    return bustEl;
  }
  function showBust(u) {
    const el = ensureBust(); if (!el) return;
    if (!u || u.side !== 'ally' || u.dead || typeof CHARS === 'undefined' || !CHARS[u.charId]) { hideBust(); return; }
    const def = CHARS[u.charId]; if (!def.img) { hideBust(); return; }
    const img = el.querySelector('img');
    if (img.getAttribute('src') !== def.img) { img.src = def.img; img.alt = def.name || ''; }
    el.querySelector('.v24b-name').textContent = def.name || '';
    el.dataset.cid = u.charId;
    el.classList.add('show');
    window.__v24Bust = { cid: u.charId, name: def.name, show: true };
  }
  function hideBust() {
    const el = $('#v24Bust'); if (el) el.classList.remove('show', 'acting');
    window.__v24Bust = { show: false };
  }
  function decorateMedals() {
    const acts = $('#btActions'); if (!acts || typeof B === 'undefined' || !B || !B.actionOwner) return;
    const u = B.actionOwner;
    const info = [];
    $$('.medal', acts).forEach(btn => {
      const key = btn.dataset.sk; const sk = u.kit && u.kit[key]; if (!sk) return;
      let fl = btn.querySelector('.v24-flame');
      if (!fl) { fl = document.createElement('i'); fl.className = 'v24-flame'; btn.insertBefore(fl, btn.firstChild); }
      const cd = (typeof skillCdLeft === 'function') ? skillCdLeft(u, sk) : 0;
      const fuel = (B.dokko || 0) >= (sk.cost || 0);
      btn.classList.toggle('v24-nofuel', !fuel || cd > 0);
      btn.classList.toggle('v24-cd', cd > 0);
      btn.dataset.fuel = (fuel && cd <= 0) ? '1' : '0';
      btn.dataset.cd = String(cd);
      info.push({ key: key, fuel: fuel && cd <= 0, cost: sk.cost || 0, cd: cd });
    });
    acts.dataset.v24 = JSON.stringify({ dokko: B.dokko || 0, owner: u.charId || '', medals: info });
    window.__v24Medals = { dokko: B.dokko || 0, owner: u.charId || '', medals: info, acting: $('#scr-battle').classList.contains('v24-acting') };
  }
  try {
    const _setActionOwner = setActionOwner;
    setActionOwner = function (u, live) {
      const r = _setActionOwner.apply(this, arguments);
      try {
        if (u && u.side === 'ally' && !u.dead) showBust(u);
        decorateMedals();
      } catch (e) { }
      return r;
    };
    const _renderActionButtons = renderActionButtons;
    renderActionButtons = function (u, live) {
      const r = _renderActionButtons.apply(this, arguments);
      try { decorateMedals(); } catch (e) { }
      return r;
    };
    const _refreshAff = refreshActionAffordability;
    refreshActionAffordability = function () { const r = _refreshAff.apply(this, arguments); try { decorateMedals(); } catch (e) { } return r; };
    const _renderDokko = renderDokko;
    renderDokko = function () { const r = _renderDokko.apply(this, arguments); try { decorateMedals(); } catch (e) { } return r; };
    const _performAction = performAction;
    performAction = async function (u, sk, target) {
      const scr = $('#scr-battle');
      const isAlly = !!(u && u.side === 'ally');
      if (isAlly && scr) {
        scr.classList.add('v24-acting');
        const el = $('#v24Bust'); if (el) el.classList.add('acting');
        window.__v24Acting = { on: true, at: Date.now(), cid: u.charId };
      }
      try { return await _performAction.apply(this, arguments); }
      finally {
        if (isAlly && scr) {
          scr.classList.remove('v24-acting');
          const el = $('#v24Bust'); if (el) el.classList.remove('acting');
          window.__v24Acting = { on: false, at: Date.now() };
        }
        try { decorateMedals(); } catch (e) { }
      }
    };
    const _takeTurn = takeTurn;
    takeTurn = async function (u) {
      try {
        if (u && u.side === 'enemy') hideBust();
        else if (u && u.side === 'ally' && !u.dead) showBust(u);
      } catch (e) { }
      return _takeTurn.apply(this, arguments);
    };
    const _endBattle = endBattle;
    endBattle = function (outcome) {
      try { hideBust(); const scr = $('#scr-battle'); if (scr) scr.classList.remove('v24-acting'); } catch (e) { }
      return _endBattle.apply(this, arguments);
    };
  } catch (e) { console.warn('v24 battle hooks', e); }

  /* ---------- 4.1 행동 게이지 확대 + 어혼 세트 배지 ---------- */
  try {
    const _renderTurnOrder = renderTurnOrder;
    renderTurnOrder = function () {
      const r = _renderTurnOrder.apply(this, arguments);
      try {
        const box = $('#btTurnOrder'); if (!box || typeof B === 'undefined' || !B) return r;
        const all = [].concat(B.allies, B.enemies);
        box.querySelectorAll('.to-item').forEach(el => {
          const u = all.find(x => String(x.uid) === String(el.dataset.uid)); if (!u) return;
          el.classList.toggle('v24-mycur', u === B.actor && u.side === 'ally');
          const eq = (u.side === 'ally' && u.charId && state && state.chars && state.chars[u.charId]) ? (state.chars[u.charId].souls || []).filter(Boolean) : [];
          let b = el.querySelector('.v24-soulbadge');
          if (!eq.length) { if (b) b.remove(); return; }
          let cls = 'v24-soulbadge'; try {
            const sums = (typeof soulSetSummary === 'function') ? soulSetSummary(u.charId) : [];
            const mx = sums.reduce((m, s) => Math.max(m, s.count || 0), 0);
            if (mx >= 4) cls += ' set4'; else if (mx >= 2) cls += ' set2';
          } catch (e2) { }
          if (!b) { b = document.createElement('i'); el.appendChild(b); }
          b.className = cls; b.textContent = String(eq.length);
          b.title = (u.name || '') + ' · 장착 어혼 ' + eq.length + '개';
        });
      } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v24 turnorder hook', e); }

  /* ---------- 4.2 발밑 황금 회전 이중 고리 ---------- */
  let ringEl = null;
  function ringLoop() {
    requestAnimationFrame(ringLoop);
    try {
      if (typeof curScreen === 'undefined' || curScreen !== 'battle' || typeof B === 'undefined' || !B || B.over) {
        if (ringEl) ringEl.classList.remove('show'); return;
      }
      if (!ringEl) {
        ringEl = document.createElement('div'); ringEl.id = 'v24TurnRing'; ringEl.setAttribute('aria-hidden', 'true');
        ringEl.innerHTML = '<i class="r1"></i><i class="r2"></i><i class="r3"></i>';
        $('#scr-battle').appendChild(ringEl);
      }
      const u = B.actor;
      if (u && u.side === 'ally' && !u.dead) {
        let x, y;
        const a = (window.Battle3D && Battle3D.actorOf) ? Battle3D.actorOf(u) : null;
        if (a) { x = a.curSx; y = a.curSy; }
        else { const p = unitFeetPos(u); x = p.x; y = p.y; }
        ringEl.style.left = x + 'px'; ringEl.style.top = (y + 4) + 'px';
        ringEl.classList.add('show');
        window.__v24TurnRing = { cid: u.charId || u.ref || '', x: Math.round(x), y: Math.round(y), show: true };
      } else { ringEl.classList.remove('show'); window.__v24TurnRing = { show: false }; }
    } catch (e) { }
  }
  requestAnimationFrame(ringLoop);

  /* ---------- 4.3 전투 시작 '전투' 큰 북 배너 ---------- */
  function drumSvg24() {
    return '<svg viewBox="0 0 320 330" aria-hidden="true"><defs>' +
      '<radialGradient id="v24dFace" cx="44%" cy="34%" r="76%"><stop offset="0" stop-color="#fff7e2"/><stop offset=".55" stop-color="#f0dcb2"/><stop offset="1" stop-color="#c9a566"/></radialGradient>' +
      '<radialGradient id="v24dBody" cx="40%" cy="26%" r="82%"><stop offset="0" stop-color="#e2503c"/><stop offset=".5" stop-color="#a82428"/><stop offset="1" stop-color="#5e1018"/></radialGradient></defs>' +
      '<ellipse cx="160" cy="288" rx="120" ry="26" fill="rgba(0,0,0,.45)"/>' +
      '<path d="M26 148 C26 210 294 210 294 148 L294 244 C294 314 26 314 26 244 Z" fill="url(#v24dBody)" stroke="#3a0a10" stroke-width="5"/>' +
      '<path d="M36 214 C80 252 240 252 284 214" fill="none" stroke="#f0c878" stroke-width="4" opacity=".6"/>' +
      '<ellipse cx="160" cy="150" rx="134" ry="112" fill="url(#v24dFace)" stroke="#8a5a22" stroke-width="6"/>' +
      '<ellipse cx="160" cy="150" rx="120" ry="99" fill="none" stroke="#d8b06a" stroke-width="2.5"/>' +
      '<g fill="#e8c07a" stroke="#5a3210" stroke-width="1.4">' +
      '<circle cx="44" cy="112" r="6"/><circle cx="66" cy="76" r="6"/><circle cx="108" cy="50" r="6"/><circle cx="160" cy="40" r="6"/><circle cx="212" cy="50" r="6"/><circle cx="254" cy="76" r="6"/><circle cx="276" cy="112" r="6"/>' +
      '<circle cx="40" cy="186" r="6"/><circle cx="280" cy="186" r="6"/><circle cx="70" cy="218" r="6"/><circle cx="250" cy="218" r="6"/></g>' +
      '</svg>';
  }
  function showDrum24() {
    const scr = $('#scr-battle'); if (!scr) return;
    let el = $('#v24Drum');
    if (!el) {
      el = document.createElement('div'); el.id = 'v24Drum'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div class="v24dr-wrap">' + drumSvg24() + '<span class="v24dr-txt">전투</span></div>';
      scr.appendChild(el);
    }
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    window.__v24Drum = { shownAt: Date.now(), text: '전투' };
    clearTimeout(showDrum24._t); showDrum24._t = setTimeout(() => { try { el.classList.remove('show'); } catch (e) { } }, 1850);
  }
  try {
    const _hideReady = hideReady;
    hideReady = function () {
      let wasOpen = false;
      try { const el = $('#readyUI'); wasOpen = !!(el && !el.classList.contains('hidden')); } catch (e) { }
      const r = _hideReady.apply(this, arguments);
      try { if (wasOpen && typeof B !== 'undefined' && B && typeof curScreen !== 'undefined' && curScreen === 'battle') setTimeout(showDrum24, 40); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v24 drum hook', e); }

  /* ---------- 4.4 치명타 — 검은 먹 덩어리 + '치명타' 붓글씨 + 흰/금빛 숫자 ---------- */
  try {
    const _popText = popText;
    popText = function (u, txt, cls) {
      try {
        if (String(cls || '').indexOf('crit') >= 0 && u && (u.slotEl || u.el)) {
          const num = String(txt == null ? '' : txt).replace(/[^0-9,+]/g, '') || String(txt || '').replace(/[✦\s]/g, '');
          const d = document.createElement('div'); d.className = 'dmg-pop crit v24-crit';
          d.innerHTML = '<i class="v24-ink"></i><em class="v24-crit-word">치명타</em><b class="v24-crit-num">' + esc(num) + '</b>';
          (u.slotEl || u.el).appendChild(d);
          setTimeout(() => { try { d.remove(); } catch (e) { } }, 1500);
          window.__v24LastCrit = { unit: u.charId || u.ref || u.name || '', dmg: num, at: Date.now() };
          return;
        }
      } catch (e) { }
      return _popText.apply(this, arguments);
    };
  } catch (e) { console.warn('v24 crit hook', e); }

  /* =================================================================
     5. 승리 3단계 — 빨간 '승' 다루마 → LV/EXP 가로 줄 → 배 열림 보상
     ================================================================= */
  function daruma24Svg(withBody) {
    return '<svg viewBox="0 0 260 280" aria-hidden="true"><defs>' +
      '<radialGradient id="v24darG" cx="38%" cy="28%" r="78%"><stop offset="0" stop-color="#ff8a6c"/><stop offset=".45" stop-color="#e03a34"/><stop offset="1" stop-color="#7e1520"/></radialGradient>' +
      '<radialGradient id="v24darF" cx="42%" cy="34%" r="72%"><stop offset="0" stop-color="#fff9ec"/><stop offset="1" stop-color="#f0dcc0"/></radialGradient></defs>' +
      '<ellipse cx="130" cy="262" rx="92" ry="14" fill="rgba(0,0,0,.5)"/>' +
      '<path d="M130 12 C196 12 236 78 236 152 C236 222 194 262 130 262 C66 262 24 222 24 152 C24 78 64 12 130 12Z" fill="url(#v24darG)" stroke="#3a0c12" stroke-width="5"/>' +
      '<path d="M66 92 C78 54 104 26 130 22 C108 48 98 76 96 104 C84 104 74 100 66 92Z" fill="rgba(255,255,255,.28)"/>' +
      '<path d="M56 152 C56 108 92 78 130 78 C168 78 204 108 204 152 C204 190 178 224 130 224 C82 224 56 190 56 152Z" fill="url(#v24darF)" stroke="#b3262c" stroke-width="3"/>' +
      '</svg>';
  }
  function victoryHtml24(win, st, rw, drops, mvp) {
    const ch = (typeof v14ChapterOf === 'function') ? v14ChapterOf(st) : (B && B.ch) || { id: 'dgn-soul', name: '오늘' };
    const bg = (B && typeof battleBgFor === 'function') ? battleBgFor(ch, st) : 'assets/bg_boss_arena.png';
    const allies = (B && B.allies) ? B.allies : state.party.map((id, i) => makeAllyUnit(id, i));
    const expGain = Math.round((rw.exp || 0) * 0.8);
    const specGain = Math.round((rw.exp || 0) * 0.4);
    const card = (id, gain, tag) => {
      const def = CHARS[id]; if (!def) return '';
      const cs = state.chars[id] || { lv: 1, exp: 0 }; const need = charExpNeed(cs.lv);
      const pct = clamp(cs.exp / need * 100, 0, 100);
      return '<div class="vic-card" style="--rc:' + rarColor(def.rarity) + '"><span class="vc-ic"><img src="' + def.img + '" alt=""></span>' +
        '<div class="vc-tx"><b>' + esc(def.name) + '</b><small>LV ' + cs.lv + (tag ? ' · ' + tag : '') + '</small>' +
        '<div class="vc-exp"><i style="width:' + pct + '%"></i></div><em>EXP +' + fmt(gain) + '</em></div></div>';
    };
    const teamCards = allies.map(u => card(u.charId, expGain, u.charId === state.avatar ? '음양사' : '')).join('');
    const specs = (state.spectators || []).filter(id => state.chars[id]);
    const specCards = specs.map(id => card(id, specGain, '관전')).join('');
    const heroIds = allies.map(u => u.charId).concat(specs);
    const heroes = heroIds.map((id, i) => {
      const def = CHARS[id]; if (!def) return '';
      return '<div class="vic-hfig h' + i + '" style="--d:' + i + '"><img src="' + def.img + '" alt="' + esc(def.name) + '"></div>';
    }).join('');
    const rwChips = [];
    if (rw.gold) rwChips.push('<div class="rs-rw"><i>◈</i>금화 +' + fmt(rw.gold) + '</div>');
    if (rw.exp) rwChips.push('<div class="rs-rw"><i>✦</i>경험 +' + fmt(rw.exp) + '</div>');
    if (rw.jade) rwChips.push('<div class="rs-rw"><i>◆</i>곡옥 +' + rw.jade + '</div>');
    if (rw.ticket) rwChips.push('<div class="rs-rw"><i>符</i>부적 +' + rw.ticket + '</div>');
    (drops || []).forEach(d => rwChips.push('<div class="rs-drop r-' + d.rarity + '" style="--rc:' + rarColor(d.rarity) + '">' + esc(d.name) + ' <small>' + esc(d.two || d.txt || '') + '</small></div>'));
    return '<div class="vic-screen v24-vic" id="vicScreen">' +
      '<div class="vic-bg" style="background-image:url(\'' + bg + '\')"></div><div class="vic-veil"></div>' +
      '<div class="vic-title"><span class="vt-ki">勝利</span><span class="vt-kr">승리</span></div>' +
      '<div class="vic-drum">' + drumSvg24() + '</div>' +
      /* 1단계 — 승 다루마 */
      '<div class="v24v-layer s1 on" data-stage="1">' +
        '<div class="v24v-cloud"></div><div class="v24v-cushion"></div>' +
        '<div class="vic-daruma">' + daruma24Svg() + '<b class="v24dar-seal">승</b></div>' +
      '</div>' +
      /* 2단계 — 출전 식신 LV / EXP+ 가로 줄 */
      '<div class="v24v-layer s2" data-stage="2">' +
        '<div class="vic-sec"><span>출전 식신</span><small>Battle Team</small><i>' + allies.length + ' / 3</i></div>' +
        '<div class="vic-sec"><span>관전 식신</span><small>Spectators</small><i>' + specs.length + ' / 2</i></div>' +
        '<div class="vic-heroes">' + heroes + '</div>' +
        '<div class="vic-cards">' + teamCards + specCards + '</div>' +
      '</div>' +
      /* 3단계 — 다루마 배 열림 + 보상 팝업 + 화면을 터치해 주세요 */
      '<div class="v24v-layer s3" data-stage="3">' +
        '<div class="v24v-open">' + daruma24Svg() +
          '<div class="v24v-belly"><div class="vic-rewards">' + rwChips.join('') + '</div></div>' +
        '</div>' +
        '<div class="v24v-hint">화면을 터치해 주세요</div>' +
      '</div>' +
      '<div id="vicTap" class="vic-tap">화면을 터치해 주세요</div>' +
      '<div class="vic-btns hidden" id="vicBtns">' +
        '<button class="btn-main" id="rsRetry"><b>다시 도전</b><small>초밥 ' + st.cost + ' 소모</small></button>' +
        '<button class="btn-main alt" id="rsBack"><b>돌아가기</b><small>여정 지도로</small></button>' +
      '</div>' +
    '</div>';
  }
  function bindVictory24(ov, st) {
    const screen = ov.querySelector('#vicScreen'); if (!screen) return;
    const V = { stage: 1, revealed: false, t1: 0, t2: 0 };
    window.__v24Victory = V;
    const setStage = (n) => {
      V.stage = n;
      screen.querySelectorAll('.v24v-layer').forEach(l => l.classList.toggle('on', +l.dataset.stage === n));
      const title = screen.querySelector('.vic-title'); if (title) title.style.opacity = (n === 1 ? '1' : '0');
    };
    V.t1 = setTimeout(() => { if (V.stage < 2) setStage(2); }, 820);
    V.t2 = setTimeout(() => { if (V.stage < 3) setStage(3); }, 1580);
    V.setStage = setStage;
    const reveal = () => {
      if (V.revealed) return;
      V.revealed = true; clearTimeout(V.t1); clearTimeout(V.t2); setStage(3);
      const bt = ov.querySelector('#vicBtns'); if (bt) bt.classList.remove('hidden');
      const vt = ov.querySelector('#vicTap'); if (vt) vt.classList.add('dim');
      const h = screen.querySelector('.v24v-hint'); if (h) h.style.display = 'none';
      window.__v24Victory = V;
    };
    V.reveal = reveal;
    screen.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      try { SFX.click(); } catch (er) { }
      if (V.revealed) return;
      if (V.stage < 3) { clearTimeout(V.t1); clearTimeout(V.t2); if (V.stage === 1) setStage(2); else reveal(); }
      else reveal();
    });
    const back = () => { try { SFX.click(); } catch (e) { } clearTimeout(V.t1); clearTimeout(V.t2); ov.classList.add('hidden'); ov.innerHTML = ''; B = null; showScreen('explore'); renderExplore(); updateRes(); };
    const retry = () => {
      try { SFX.click(); } catch (e) { }
      if (state.sushi < st.cost) { try { SFX.err(); toast('초밥이 부족해요!'); } catch (e) { } return; }
      const ch = (typeof v14ChapterOf === 'function') ? v14ChapterOf(st) : (B && B.ch) || CHAPTERS[0];
      clearTimeout(V.t1); clearTimeout(V.t2); ov.classList.add('hidden'); ov.innerHTML = '';
      state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
      startBattle(ch, st);
    };
    const rb = ov.querySelector('#rsBack'), rt = ov.querySelector('#rsRetry');
    if (rb) rb.addEventListener('click', (e) => { e.stopPropagation(); back(); });
    if (rt) rt.addEventListener('click', (e) => { e.stopPropagation(); retry(); });
  }
  try {
    const _v24PrevShowResult = showResult;
    showResult = function (win, st, rw, drops, mvp) {
      if (!win) return _v24PrevShowResult.apply(this, arguments);
      try {
        const specGain = Math.round((rw.exp || 0) * 0.4);
        (state.spectators || []).forEach(id => { try { gainCharExp(id, specGain); } catch (e) { } });
        saveNow();
        const ov = $('#result'); ov.classList.remove('hidden'); ov.className = 'overlay result-v14';
        ov.innerHTML = victoryHtml24(true, st, rw, drops, mvp);
        bindVictory24(ov, st);
        window.__v24VictoryInfo = { st: st && st.name, rw: rw, drops: (drops || []).length, at: Date.now() };
      } catch (e) {
        console.warn('v24 victory', e);
        return _v24PrevShowResult.apply(this, arguments);
      }
    };
  } catch (e) { console.warn('v24 showResult hook', e); }

  /* =================================================================
     6. 공용 소환 등장 — 파란 빛기둥 + 흰 몽글 구름 연기
     ================================================================= */
  (function v24SummonClouds() {
    function decorate(cine) {
      try {
        const targets = cine.querySelectorAll('.sr-res, .ten-grid');
        targets.forEach(el => {
          if (el.dataset.v24cloud) return;
          el.dataset.v24cloud = '1';
          el.classList.add('v24-summon');
          if (el.classList.contains('sr-res')) {
            const c = document.createElement('div'); c.className = 'v24-cloudsmoke'; c.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
            el.appendChild(c);
          }
        });
      } catch (e) { }
    }
    const cine = $('#cine'); if (!cine) return;
    const mo = new MutationObserver(() => { if (!cine.classList.contains('hidden')) decorate(cine); });
    mo.observe(cine, { childList: true, subtree: true });
    window.__v24SummonDecorate = () => decorate(cine);
  })();

  /* =================================================================
     7. 초창기 핵심 메뉴 — 결계돌파 3×3 · 백귀야행 · 어혼 6슬롯 휠
     ================================================================= */
  /* ---------- 7.1 결계돌파 3×3 ---------- */
  let breachSel24 = 0;
  function renderBreach24() {
    const ex = window.__V14EX; if (!ex || ex.tab !== 'breach') return;
    const map = $('#exMap'); if (!map) return;
    try { V17.ensure(); } catch (e) { }
    const gen = (state.breach && state.breach.gen) || 1;
    const cards = V17.breach.cards(gen);
    const oldChs = $('#exChapters'), oldDet = $('#exDetail');
    if (oldChs) oldChs.innerHTML = ''; if (oldDet) oldDet.innerHTML = '';   /* v17 사이드 패널 제거(중복 id·숨김 패널 정리) */
    const isDone = c => !!(state.breach.cleared && state.breach.cleared[gen + '-' + c.idx]);
    if (!cards.some(c => c.idx === breachSel24)) {
      const first = cards.find(c => !isDone(c)); breachSel24 = first ? first.idx : 1;
    }
    const doneN = cards.filter(isDone).length;
    const cardHtml = cards.map(c => {
      const done = isDone(c);
      const shiki = (c.shiki || []).slice(0, 3).map(id => CHARS[id] ? '<img src="' + CHARS[id].img + '" alt="' + esc(CHARS[id].name) + '" title="' + esc(CHARS[id].name) + '" draggable="false">' : '').join('');
      return '<div class="v24b-card ' + (done ? 'done ' : '') + (breachSel24 === c.idx ? 'sel' : '') + '" data-idx="' + c.idx + '">' +
        (done ? '<span class="v24b-stamp"><i>⇧</i>돌파</span>' : '') +
        '<div class="v24b-top"><span class="v24b-lv">' + c.lv + '</span><div><div class="v24b-name">' + esc(c.name) + '</div><div class="v24b-sub">' + esc(c.title) + '</div></div></div>' +
        '<div class="v24b-foes">' + shiki + '<span class="v24b-dots"><i></i><i></i><i></i><i></i><i></i></span></div>' +
        '<div class="v24b-foot"><span class="rw"><b>破 ' + c.medal + '</b><span>◆ ' + c.jade + '</span><span>◈ ' + fmt(c.gold) + '</span></span>' +
        '<button class="v24b-go ' + (done ? 'alt' : '') + '" data-go="' + c.idx + '">' + (done ? '재도전' : '도전') + '</button></div>' +
      '</div>';
    }).join('');
    map.innerHTML = '<div class="v24b-board">' +
      '<div class="v24b-head"><h3>결계돌파</h3><small>상대 음양사 9인의 결계를 차례로 무너뜨려라 · 승리하면 돌파 도장</small>' +
        '<div class="v24b-pill"><span>훈장 破 <b>' + fmt(state.medals || 0) + '</b></span><span>달마 조각 <b>' + fmt(state.darumaShards || 0) + '</b></span></div></div>' +
      '<div class="v24b-grid">' + cardHtml + '</div>' +
      '<div class="v24b-bottom"><div class="v24b-miles"><div class="v24b-milebar"><i style="width:' + (doneN / 9 * 100).toFixed(1) + '%"></i>' +
        [3, 6, 9].map(n => '<div class="v24b-mile ' + (doneN >= n ? 'on' : '') + '" style="left:' + (n / 9 * 100) + '%"><div class="dar">' + n + '</div><span>' + n + '승</span></div>').join('') +
      '</div></div><div class="v24b-actions"><span class="v24b-count">돌파 ' + doneN + ' / 9</span>' +
        '<button class="v24b-shop" id="btnBreachShop" type="button">달빛 상점</button>' +
        '<button class="v24b-refresh" id="btnBreachRefresh" type="button">새로고침</button></div></div>' +
    '</div>';
    window.__v24Breach = { gen: gen, done: doneN, sel: breachSel24, stamps: cards.filter(isDone).length };
    map.querySelectorAll('.v24b-card').forEach(el => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-go]')) return;
      try { SFX.click(); } catch (er) { }
      breachSel24 = +el.dataset.idx; renderBreach24();
    }));
    map.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation(); try { SFX.click(); } catch (er) { }
      try { V17.breach.start(+b.dataset.go); } catch (er) { console.warn('v24 breach start', er); }
    }));
    const rf = $('#btnBreachRefresh');
    if (rf) rf.addEventListener('click', () => {
      try { SFX.coin(); } catch (e) { }
      state.breach.gen++; state.breach.cleared = {}; breachSel24 = 0; saveNow();
      try { bigToast('새로고침', '새로운 결계 9인이 깔렸다', 1300); } catch (e) { }
      renderBreach24();
    });
    const bs = $('#btnBreachShop');
    if (bs) bs.addEventListener('click', () => { try { if (window.V18 && V18.shop) V18.shop.open('medal'); } catch (e) { } });
  }

  /* ---------- 7.2 백귀야행 (v2.4) ---------- */
  const HK24 = {
    phase: 'idle', contract: null, shot: 5, beans: 50, time: 20, t0: 0, raf: 0,
    targets: [], seq: 0, spawnIn: 0, hits: 0, misses: 0, gained: 0,
    lastHit: null, lastMiss: null, countdown: null, token: 0,
    cands: ['yukino', 'ubume', 'mio']
  };
  window.__v24Hyakki = HK24;
  function hk24UpdatePills() {
    try {
      const b = $('#v24hkBeans'), bt = $('#v24hkBeansTop'), g = $('#v24hkGain'), c = $('#v24hkContractName');
      if (b) b.textContent = HK24.beans; if (bt) bt.textContent = HK24.beans; if (g) g.textContent = HK24.gained;
      if (c) { const d = CHARS[HK24.contract]; c.textContent = d ? d.name : '—'; }
      const gn = $('#v24hkGnum'); if (gn) gn.textContent = HK24.shot;
      $$('#v24hkGbar .v24hk-gseg').forEach(seg => seg.classList.toggle('on', +seg.dataset.n <= HK24.shot));
    } catch (e) { }
  }
  function hk24ClearFxes() { const fx = $('#v24hkFx'); if (fx) fx.innerHTML = ''; }
  function hk24ShowScroll(main, sub, big) {
    const el = $('#v24hkScroll'); if (!el) return;
    el.innerHTML = esc(main) + (big ? '<b>' + esc(big) + '</b>' : '') + (sub ? '<small>' + esc(sub) + '</small>' : '');
    el.classList.add('show');
    clearTimeout(hk24ShowScroll._t); hk24ShowScroll._t = setTimeout(() => { try { el.classList.remove('show'); } catch (e) { } }, 1200);
  }
  function hk24Miss(x, y) {
    const fx = $('#v24hkFx'); if (!fx) return;
    const m = document.createElement('div'); m.className = 'v24hk-miss';
    m.style.left = x + 'px'; m.style.top = y + 'px';
    m.innerHTML = '<i></i><b>회피</b>';
    fx.appendChild(m); setTimeout(() => { try { m.remove(); } catch (e) { } }, 640);
    HK24.misses++; HK24.lastMiss = { x: Math.round(x), y: Math.round(y), at: Date.now() };
    window.__v24Hyakki = HK24;
  }
  function hk24Spawn() {
    const box = $('#v24hkTargets'); if (!box) return;
    const pool = ['yukino', 'ubume', 'mio', 'zashiki', 'yama', 'kohaku', 'akatsuki', 'tenmaru'].filter(id => CHARS[id]);
    const cid = pool[Math.floor(Math.random() * pool.length)] || 'yukino';
    const def = CHARS[cid];
    const lane = (Math.random() - 0.5) * 2;      /* -1 .. 1 */
    const speed = 0.2 + Math.random() * 0.1;
    const el = document.createElement('button'); el.type = 'button';
    el.className = 'v24hk-tg' + (cid === HK24.contract ? ' contract' : '');
    el.dataset.cid = cid; el.dataset.tid = String(++HK24.seq);
    el.innerHTML = '<img src="assets/' + def.id + '.png" alt="' + esc(def.name) + '" draggable="false"><span class="v24hk-tgname">' + esc(def.name) + '</span>';
    box.appendChild(el);
    HK24.targets.push({ el: el, cid: cid, t: 0, lane: lane, speed: speed, tid: HK24.seq, done: false });
  }
  function hk24LayoutTargets() {
    const sc = $('#v24hkScene'); if (!sc) return;
    HK24.targets.forEach(tg => {
      if (tg.done) return;
      const p = tg.t;
      const h = 58 + p * 70;
      tg.el.style.height = h + 'px';
      tg.el.style.left = (50 + tg.lane * (10 + p * 16)) + '%';
      tg.el.style.top = (33 + p * 42) + '%';
      tg.el.style.zIndex = String(4 + Math.round(p * 100));
    });
  }
  function hk24Hit(tg, cx, cy) {
    if (!tg || tg.done || HK24.phase !== 'run') return;
    if (HK24.beans <= 0) return;
    tg.done = true; HK24.beans = HK24.beans;
    const shot = Math.min(HK24.shot, HK24.beans);
    HK24.beans -= shot; HK24.hits++;
    const cid = tg.cid; const contracted = cid === HK24.contract;
    const gain = contracted ? 3 : 1;
    try { V17.ensure(); state.shards[cid] = (state.shards[cid] || 0) + gain; } catch (e) { }
    HK24.gained += gain;
    HK24.lastHit = { cid: cid, gain: gain, contract: contracted, shard: (state.shards && state.shards[cid]) || gain, at: Date.now() };
    tg.el.classList.add('hit'); setTimeout(() => { try { tg.el.remove(); } catch (e) { } }, 320);
    const fx = $('#v24hkFx'); if (fx) {
      const m = document.createElement('div'); m.className = 'v24hk-miss'; m.style.left = cx + 'px'; m.style.top = cy + 'px';
      m.innerHTML = '<i style="width:84px;height:66px"></i><b style="font-size:24px;color:#ffd36a">+ ' + gain + '</b>';
      fx.appendChild(m); setTimeout(() => { try { m.remove(); } catch (e) { } }, 640);
    }
    const def = CHARS[cid];
    hk24ShowScroll('계약서 조각 획득!', (def ? def.name : cid) + (contracted ? ' · 계약 3배!' : '') + ' · 남은 복콩 ' + HK24.beans, '+' + gain);
    try { SFX.coin(); } catch (e) { }
    try { save(); } catch (e) { }
    const list = $('#hkShList'); if (list) { try { list.innerHTML = V17.hyakki.shardList(); } catch (e) { } }
    hk24UpdatePills();
    window.__v24Hyakki = HK24;
    if (HK24.beans <= 0) setTimeout(() => { try { hk24End('복콩을 모두 던졌다'); } catch (e) { } }, 360);
  }
  function hk24End(reason) {
    if (HK24.phase === 'end' || HK24.phase === 'idle') return;
    HK24.phase = 'end'; HK24.token++;
    if (HK24.raf) { cancelAnimationFrame(HK24.raf); HK24.raf = 0; }
    HK24.targets.forEach(t => { if (!t.done) { t.done = true; try { t.el.remove(); } catch (e) { } } });
    HK24.targets = [];
    const st = $('#v24hkStart'); if (st) { st.disabled = false; st.lastChild && (st.lastChild.textContent = '다시 시작'); st.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 22 L4 15 A17 17 0 0 1 36 15 Z" fill="#b3262c" stroke="#5a1810" stroke-width="1.5"/><path d="M20 22 L11 35 M20 22 L20 37 M20 22 L29 35" stroke="#8a5a22" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#ffe9b8"/></svg>다시 시작'; }
    const hint = $('#v24hkHint'); if (hint) hint.textContent = '라운드 종료 — ' + (reason || '시간 종료') + ' · 획득 조각 ' + HK24.gained + ' · 적중 ' + HK24.hits + ' · 회피 ' + HK24.misses;
    hk24ShowScroll('백귀야행 종료', (reason || '시간 종료') + ' · 계약서 조각 ' + HK24.gained + '개 획득', '+' + HK24.gained);
    try { saveNow(); } catch (e) { }
    window.__v24Hyakki = HK24;
  }
  function hk24Loop(now) {
    if (HK24.phase !== 'run') return;
    try {
      const sc = $('#v24hkScene');
      HK24.time = Math.max(0, HK24.timeMax - (now - HK24.t0) / 1000);
      const tm = $('#v24hkTime'); if (tm) tm.textContent = String(Math.ceil(HK24.time));
      const dt = Math.min(0.05, (now - (HK24.last || now)) / 1000); HK24.last = now;
      HK24.spawnIn -= dt;
      if (HK24.spawnIn <= 0) { hk24Spawn(); HK24.spawnIn = 0.78 + Math.random() * 0.5; }
      for (let i = HK24.targets.length - 1; i >= 0; i--) {
        const tg = HK24.targets[i]; if (tg.done) continue;
        tg.t += tg.speed * dt;
        if (tg.t >= 1) { tg.done = true; try { tg.el.remove(); } catch (e) { } HK24.targets.splice(i, 1); continue; }
        hk24LayoutTargets();
      }
      if (HK24.time <= 0) { hk24End('시간 종료'); return; }
      HK24.raf = requestAnimationFrame(hk24Loop);
    } catch (e) { console.warn('v24 hyakki loop', e); }
  }
  const HANJA_CNT = ['三', '二', '一'];
  function hk24Start() {
    if (HK24.phase === 'count' || HK24.phase === 'run') return;
    try { V17.ensure(); } catch (e) { }
    const tok = ++HK24.token;
    HK24.phase = 'count'; HK24.beans = 50; HK24.timeMax = 20; HK24.time = 20; HK24.hits = 0; HK24.misses = 0; HK24.gained = 0;
    HK24.targets.forEach(t => { try { t.el.remove(); } catch (e) { } }); HK24.targets = []; HK24.seq = 0;
    const box = $('#v24hkTargets'); if (box) box.innerHTML = '';
    hk24ClearFxes();
    const cnt = $('#v24hkCount'); const hint = $('#v24hkHint');
    if (hint) hint.textContent = '달빛 골목에 나타난 백귀를 맞히면 계약서 조각을 얻는다';
    const st = $('#v24hkStart'); if (st) { st.disabled = true; st.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 22 L4 15 A17 17 0 0 1 36 15 Z" fill="#b3262c" stroke="#5a1810" stroke-width="1.5"/><path d="M20 22 L11 35 M20 22 L20 37 M20 22 L29 35" stroke="#8a5a22" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#ffe9b8"/></svg>진행 중'; }
    let i = 0;
    const step = () => {
      if (HK24.token !== tok) return;
      if (i < HANJA_CNT.length) {
        HK24.countdown = HANJA_CNT[i];
        if (cnt) { cnt.textContent = HANJA_CNT[i]; cnt.classList.remove('show'); void cnt.offsetWidth; cnt.classList.add('show'); }
        window.__v24Hyakki = HK24;
        i++;
        setTimeout(step, 560);
      } else {
        HK24.countdown = null; if (cnt) { cnt.classList.remove('show'); cnt.textContent = ''; }
        if (HK24.token !== tok) return;
        HK24.phase = 'run'; HK24.t0 = performance.now(); HK24.last = HK24.t0; HK24.spawnIn = 0.35;
        /* 테스트/검증용 첫 표적 즉시 등장 */
        hk24Spawn(); hk24LayoutTargets();
        HK24.raf = requestAnimationFrame(hk24Loop);
        hk24UpdatePills();
        window.__v24Hyakki = HK24;
      }
    };
    step();
  }
  function hk24Abort() {
    HK24.token++;
    if (HK24.raf) { cancelAnimationFrame(HK24.raf); HK24.raf = 0; }
    HK24.phase = 'idle'; HK24.targets = []; HK24.countdown = null; HK24.time = 20; HK24.beans = 50; HK24.hits = 0; HK24.misses = 0; HK24.gained = 0;
  }
  function renderHyakki24() {
    const ex = window.__V14EX; if (!ex || ex.tab !== 'hyakki') return;
    const map = $('#exMap'); if (!map) return;
    try { V17.ensure(); } catch (e) { }
    hk24Abort();
    const cands = HK24.cands.filter(id => CHARS[id]);
    if (!HK24.contract || cands.indexOf(HK24.contract) < 0) HK24.contract = cands[0];
    const fan = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 22 L4 15 A17 17 0 0 1 36 15 Z" fill="#b3262c" stroke="#5a1810" stroke-width="1.5"/><path d="M20 22 L11 35 M20 22 L20 37 M20 22 L29 35" stroke="#8a5a22" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#ffe9b8"/></svg>';
    const silhs = cands.map(cid => {
      const d = CHARS[cid]; const sel = cid === HK24.contract;
      return '<button type="button" class="v24hk-sil ' + (sel ? 'sel' : '') + '" data-hkcid="' + cid + '">' +
        (sel ? '<span class="v24hk-contract">계약</span>' : '') +
        '<img src="assets/' + cid + '.png" alt="' + esc(d.name) + '" draggable="false"><span class="v24hk-silname">' + esc(d.name) + '</span></button>';
    }).join('');
    const segs = [1, 2, 3, 4, 5].map(n => '<i class="v24hk-gseg ' + (n <= HK24.shot ? 'on' : '') + '" data-n="' + n + '"></i>').join('');
    map.innerHTML = '<div class="v24hk">' +
      '<div class="v24hk-top"><div class="v24hk-title">백귀야행</div><div class="v24hk-timer" id="v24hkTime">20</div>' +
        '<div class="v24hk-pill"><span>복콩 <b id="v24hkBeansTop">' + HK24.beans + '</b></span><span>계약 <b id="v24hkContractName">' + esc(CHARS[HK24.contract].name) + '</b></span><span>조각 <b id="v24hkGain">0</b></span></div></div>' +
      '<div class="v24hk-scene" id="v24hkScene">' +
        '<div class="v24hk-moon"></div>' +
        '<svg class="v24hk-torii" viewBox="0 0 220 120" aria-hidden="true"><g fill="#7a1c22" stroke="#3a0c10" stroke-width="2"><rect x="16" y="26" width="188" height="11" rx="3"/><rect x="26" y="42" width="168" height="8"/><rect x="46" y="30" width="14" height="90"/><rect x="160" y="30" width="14" height="90"/></g></svg>' +
        '<div class="v24hk-sak s1"></div><div class="v24hk-sak s2"></div>' +
        '<div class="v24hk-carpet"></div>' +
        '<div class="v24hk-statue l"><img class="v24hk-fox l" src="assets/kohaku_npc.png" alt="" draggable="false"></div><div class="v24hk-statue r"><img class="v24hk-fox r" src="assets/kohaku_npc.png" alt="" draggable="false"></div>' +
        '<img class="v24hk-seimei" src="assets/back_seimei.png" alt="세이메이 뒷모습" draggable="false">' +
        '<div class="v24hk-silhs" id="v24hkSilhs">' + silhs + '</div>' +
        '<div class="v24hk-targets" id="v24hkTargets"></div>' +
        '<div class="v24hk-fx" id="v24hkFx"></div>' +
        '<div class="v24hk-count" id="v24hkCount"></div>' +
        '<div class="v24hk-scroll" id="v24hkScroll"></div>' +
        '<div class="v24hk-hint" id="v24hkHint">검은 실루엣 중 한 명과 계약하고, 우하단 부채로 시작하세요</div>' +
      '</div>' +
      '<div class="v24hk-bottom">' +
        '<div class="v24hk-beans"><i></i>복콩 <b id="v24hkBeans">50</b></div>' +
        '<div class="v24hk-gauge"><button type="button" class="v24hk-gbtn" id="v24hkMinus">−</button>' +
          '<div class="v24hk-gbar" id="v24hkGbar">' + segs + '</div>' +
          '<button type="button" class="v24hk-gbtn" id="v24hkPlus">+</button>' +
          '<div class="v24hk-gnum" id="v24hkGnum">5</div></div>' +
        '<button type="button" class="v24hk-fan" id="v24hkStart">' + fan + '시작</button>' +
      '</div>' +
      '<div class="v24hk-shards"><div class="v24hk-shhead">식신 조각</div><div class="hk-sh-list" id="hkShList">' + V17.hyakki.shardList() + '</div></div>' +
    '</div>';
    const silBox = $('#v24hkSilhs');
    if (silBox) silBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hkcid]'); if (!b) return;
      if (HK24.phase !== 'idle' && HK24.phase !== 'end') return;
      try { SFX.click(); } catch (er) { }
      HK24.contract = b.dataset.hkcid;
      renderHyakki24();
    });
    const scene = $('#v24hkScene');
    if (scene) scene.addEventListener('click', (e) => {
      if (e.target.closest('.v24hk-sil')) return;
      if (HK24.phase !== 'run') return;
      const r = scene.getBoundingClientRect(); const sc = r.width / Math.max(1, scene.clientWidth || r.width);
      const x = (e.clientX - r.left), y = (e.clientY - r.top);
      const tEl = e.target.closest('.v24hk-tg');
      if (tEl) {
        const tg = HK24.targets.find(t => t.el === tEl && !t.done);
        if (tg) { hk24Hit(tg, x, y); return; }
      }
      if (HK24.beans <= 0) return;
      const shot = Math.min(HK24.shot, HK24.beans); HK24.beans -= shot;
      hk24Miss(x, y); hk24UpdatePills();
      if (HK24.beans <= 0) setTimeout(() => { try { hk24End('복콩을 모두 던졌다'); } catch (er) { } }, 360);
    });
    const minus = $('#v24hkMinus'), plus = $('#v24hkPlus'), gbar = $('#v24hkGbar');
    if (minus) minus.addEventListener('click', () => { HK24.shot = Math.max(1, HK24.shot - 1); hk24UpdatePills(); });
    if (plus) plus.addEventListener('click', () => { HK24.shot = Math.min(5, HK24.shot + 1); hk24UpdatePills(); });
    if (gbar) gbar.addEventListener('click', (e) => {
      const r = gbar.getBoundingClientRect(); const k = Math.ceil((e.clientX - r.left) / Math.max(1, r.width) * 5);
      HK24.shot = Math.max(1, Math.min(5, k)); hk24UpdatePills();
    });
    const st = $('#v24hkStart'); if (st) st.addEventListener('click', (e) => { e.stopPropagation(); try { SFX.click(); } catch (er) { } if (HK24.phase === 'idle' || HK24.phase === 'end') hk24Start(); });
    const list = $('#hkShList');
    if (list) list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hk-summon]'); if (!b) return; e.stopPropagation();
      try { const info = V17.hyakki.summon(b.dataset.hkSummon); if (info && info.ok) { list.innerHTML = V17.hyakki.shardList(); hk24UpdatePills(); } } catch (er) { }
    });
    hk24UpdatePills();
    window.__v24Hyakki = HK24;
  }

  /* ---------- 7.3 어혼 6슬롯 휠 & 강화 팝업 ---------- */
  const SLOT_KANJI = ['一', '二', '三', '四', '五', '六'];
  let soulSel24 = 0;
  function soulPanel24() {
    try {
      if (typeof panelTab === 'undefined' || panelTab !== 'roster' || typeof rosterTab === 'undefined' || rosterTab !== 'soul') return;
      const body = $('#panelBody'); if (!body) return;
      const wrap = body.querySelector('.ss-wrap'); if (!wrap) return;
      const id = (typeof rosterSel !== 'undefined') ? rosterSel : null; if (!id) return;
      const def = CHARS[id], cs = state.chars[id]; if (!def || !cs) return;
      try { if (typeof ensureV14State === 'function') ensureV14State(); } catch (e) { }
      const st = (typeof statWithSouls === 'function') ? statWithSouls(id, cs.lv) : { hp: 0, atk: 0, def: 0, spd: 0, crit: 0 };
      let sets = []; try { sets = (typeof soulSetSummary === 'function') ? soulSetSummary(id) : []; } catch (e) { }
      const slots = [0, 1, 2, 3, 4, 5].map(i => {
        const ang = (-90 + i * 60) * Math.PI / 180;
        const x = 170 + Math.cos(ang) * 126, y = 170 + Math.sin(ang) * 126;
        const uid = cs.souls ? cs.souls[i] : null;
        const inst = uid ? state.souls.find(s => s.uid === uid) : null;
        const sd = inst ? (typeof soulById === 'function' ? soulById(SOUL_LEGACY_MAP[inst.id] || inst.id) : null) : null;
        const sel = soulSel24 === i;
        if (!sd) return '<button type="button" class="v24soul-slot ss-slot empty ' + (sel ? 'sel' : '') + '" data-soulslot="' + i + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px"><span class="kan">' + SLOT_KANJI[i] + '</span><small>빈 슬롯</small></button>';
        const lv = (typeof soulLv === 'function') ? soulLv(inst) : (inst.lv || 0);
        return '<button type="button" class="v24soul-slot ss-slot filled ' + (sel ? 'sel' : '') + '" data-soulslot="' + i + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;--rc:' + rarColor(sd.rarity) + '"><span class="kan">' + SLOT_KANJI[i] + '</span><em>' + esc(sd.name) + ' +' + lv + '</em></button>';
      }).join('');
      const setRows = sets.length ? sets.map(s => {
        const on2 = !!s.twoOn, on4 = !!s.fourOn;
        return '<div class="v24soul-setrow ss-set ' + (on4 ? 'on4' : on2 ? 'on2' : '') + '">' +
          '<span class="nm" style="color:' + rarColor(s.def.rarity) + '">' + esc(s.def.name) + ' ×' + s.count + '</span>' +
          '<div class="opt two ' + (on2 ? '' : 'dim') + '"><b>2세트</b>' + esc(s.def.two) + '</div>' +
          '<div class="opt four ' + (on4 ? '' : 'dim') + '"><b>4세트</b>' + esc(s.def.four) + '</div></div>';
      }).join('') : '<div class="v24soul-setrow"><span class="opt">같은 어혼을 2개 모으면 2세트, 4개 모으면 4세트 옵션이 켜진다.</span></div>';
      const bonus = [
        ['공격', fmt(st.atk)], ['생명', fmt(st.hp)], ['방어', fmt(st.def)],
        ['속도', String(st.spd)], ['치명타', (st.crit * 100).toFixed(1) + '%'], ['치명피해', '165%']
      ].map(b => '<span>' + b[0] + ' <b>' + b[1] + '</b></span>').join('');
      wrap.innerHTML = '<div class="v24soul-wrap">' +
        '<div class="v24soul-left"><div class="v24soul-wheel"><div class="v24soul-ring"></div>' +
          '<div class="v24soul-center"><img src="' + def.img + '" alt="' + esc(def.name) + '" draggable="false"></div>' +
          '<button type="button" class="v24soul-change" id="v24SoulChange" title="어혼 변경"><b>鬼</b>변경</button>' +
          slots + '</div></div>' +
        '<div class="v24soul-right">' +
          '<div class="v24soul-sec"><h4>속성 보너스 <small>' + esc(def.name) + ' Lv.' + cs.lv + ' · 어혼 ' + (cs.souls || []).filter(Boolean).length + ' / 6</small></h4><div class="v24soul-bonus">' + bonus + '</div></div>' +
          '<div class="v24soul-sec"><h4>세트 옵션 <small>2세트 / 4세트</small></h4><div class="v24soul-sets">' + setRows + '</div></div>' +
          '<div class="v24soul-btns"><button type="button" class="enh" id="v24SoulEnh">강화</button><button type="button" class="eqp" id="v24SoulEqp">장착</button></div>' +
        '</div></div>';
      wrap.querySelectorAll('[data-soulslot]').forEach(b => b.addEventListener('click', () => { try { SFX.click(); } catch (e) { } soulSel24 = +b.dataset.soulslot; soulPanel24(); try { openSoulPicker(id, soulSel24); } catch (e) { } }));
      const openP = () => { try { openSoulPicker(id, soulSel24); } catch (e) { } };
      const ch = $('#v24SoulChange'), en = $('#v24SoulEnh'), eq = $('#v24SoulEqp');
      if (ch) ch.addEventListener('click', () => { try { SFX.click(); } catch (e) { } openP(); });
      if (en) en.addEventListener('click', () => { try { SFX.click(); } catch (e) { } openP(); });
      if (eq) eq.addEventListener('click', () => { try { SFX.click(); } catch (e) { } openP(); });
      window.__v24Soul = { cid: id, sel: soulSel24, sets: sets.map(s => ({ name: s.def.name, count: s.count, twoOn: !!s.twoOn, fourOn: !!s.fourOn })) };
    } catch (e) { console.warn('v24 soul panel', e); }
  }
  try {
    const _openSoulPicker = openSoulPicker;
    openSoulPicker = function (charId, slot) {
      const r = _openSoulPicker.apply(this, arguments);
      try {
        const cards = $$('.overlay.modal-gen .panel-card.soul-modal');
        const card = cards[cards.length - 1]; if (!card) return r;
        card.classList.add('v24-soul-modal');
        const body = card.querySelector('.panel-body'); if (!body || body.querySelector('.v24sm-sets')) return r;
        let sets = []; try { sets = soulSetSummary(charId); } catch (e) { }
        const div = document.createElement('div'); div.className = 'v24sm-sets';
        div.innerHTML = (sets.length ? sets : []).filter(s => s.count >= 1).slice(0, 4).map(s => {
          return '<div class="v24sm-set ' + (s.fourOn ? 'on4' : s.twoOn ? 'on2' : '') + '"><b>' + esc(s.def.name) + ' ×' + s.count + '</b>' +
            '<span class="two ' + (s.twoOn ? '' : 'off') + '">2세트 · ' + esc(s.def.two) + '</span>' +
            '<span class="four ' + (s.fourOn ? '' : 'off') + '">4세트 · ' + esc(s.def.four) + '</span></div>';
        }).join('') || '<div class="v24sm-set"><b>세트 옵션</b><span>같은 어혼 2개 · 4개를 모으면 세트 효과가 발동한다.</span></div>';
        const foot = body.querySelector('.soul-pick-foot') || body.querySelector('div[style*="justify-content:center"]');
        if (foot && foot.parentNode) foot.parentNode.insertBefore(div, foot); else body.appendChild(div);
      } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v24 soulpicker hook', e); }

  /* ---------- 7.4 renderExplore / renderPanel 래핑 ---------- */
  try {
    const _v24RenderExplore = renderExplore;
    renderExplore = function () {
      const r = _v24RenderExplore.apply(this, arguments);
      try {
        const ex = window.__V14EX || {};
        const scr = $('#scr-explore'), map = $('#exMap');
        if (scr) {
          scr.classList.toggle('v24-breach', ex.tab === 'breach');
          scr.classList.toggle('v24-hyakki', ex.tab === 'hyakki');
        }
        if (map) {
          if (ex.tab === 'breach' || ex.tab === 'hyakki') map.classList.add('v24-map'); else map.classList.remove('v24-map');
        }
        if (ex.tab === 'breach') renderBreach24();
        else if (ex.tab === 'hyakki') renderHyakki24();
        else hk24Abort();
      } catch (e) { console.warn('v24 explore decorate', e); }
      return r;
    };
    const _v24RenderPanel = renderPanel;
    renderPanel = function () {
      const r = _v24RenderPanel.apply(this, arguments);
      try { soulPanel24(); } catch (e) { console.warn('v24 panel decorate', e); }
      return r;
    };
    const _v24ShowScreen = showScreen;
    showScreen = function (name) {
      const r = _v24ShowScreen.apply(this, arguments);
      try { if (name !== 'explore') hk24Abort(); if (name !== 'battle') { hideBust(); const ring = $('#v24TurnRing'); if (ring) ring.classList.remove('show'); } } catch (e) { }
      return r;
    };
    try { if (window.MG) MG.showScreen = showScreen; } catch (e) { }
  } catch (e) { console.warn('v24 explore hook', e); }

  /* =================================================================
     8. 설정 버전 표기 + 공개 API
     ================================================================= */
  function patchSettings24() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v24-gver')) return;
      const prev = body.querySelector('.v23-gver') || body.querySelector('.v22-gver');
      const el = document.createElement('span'); el.className = 'v24-gver';
      el.innerHTML = '<b>v2.4</b><small>그림체 통일 툰 셰이딩 · 턴 상반신 일러스트 · 파란 도깨비불 스킬 테두리 · 다루마 승리 3단계 · 붓파도 대화창 · 결계돌파/백귀야행/어혼 개편</small>';
      if (prev && prev.parentNode) prev.parentNode.insertBefore(el, prev.nextSibling); else body.appendChild(el);
    } catch (e) { }
  }
  try {
    const _openSettings = openSettings;
    openSettings = function () { const r = _openSettings.apply(this, arguments); try { patchSettings24(); } catch (e) { } return r; };
  } catch (e) { }
  try {
    const ver = $('#scr-title .v20-ver'); if (ver) ver.textContent = 'v2.4';
    const desc = document.querySelector('meta[name="description"]'); if (desc) desc.setAttribute('content', '도담록 · 달빛의 뜰 — 달빛 아래 백귀의 기록, 오리지널 동양풍 웹게임 v2.4');
  } catch (e) { }

  V24.debug = {
    breach: () => window.__v24Breach || null,
    hyakki: () => window.__v24Hyakki || null,
    hyakkiStart: () => hk24Start(),
    soul: () => window.__v24Soul || null,
    bust: () => window.__v24Bust || null,
    medals: () => window.__v24Medals || null,
    dialog: () => window.__v24Dialog || { open: false },
    victory: () => window.__v24Victory || null,
    castTap: () => window.__v24LastCastTap || null,
    drum: () => window.__v24Drum || null,
    crit: () => window.__v24LastCrit || null,
    icons: ICON24
  };
})();
