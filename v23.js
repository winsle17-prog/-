'use strict';
/* =====================================================================
   도담록 v2.3 — PART 0 · 코어
   · v12 톤 12인 일러 전 화면 투입
   · 원작 초창기 순서 소환 풀·도감 확장 (SSR 8 → SR 24 → R 29 → N 12, 신규 66인)
   · 설정 버전 v2.3 · 공용 API V23
   ===================================================================== */
(function v23Core() {
  const V23 = window.V23 = window.V23 || {};
  V23.version = '2.3';
  const P23 = V23.parts = V23.parts || {};

  /* ---------------- 1. v12 톤 12인 일러 (원래 체형 유지, 톤만 통일) ---------------- */
  const V12_ART = {
    sira:     { file: 'assets/sira_v12.png',     src: 'seimei_v12_tone',   kind: '음양사' },
    kagura:   { file: 'assets/kagura_v12.png',   src: 'kagura_v12_tone',   kind: '음양사' },
    hiromasa: { file: 'assets/hiromasa_v12.png', src: 'hiromasa_v12_tone', kind: '음양사' },
    tenmaru:  { file: 'assets/tenmaru_v12.png',  src: 'ootengu_v12_tone',  kind: '식신' },
    akatsuki: { file: 'assets/ibaraki_v7.png',   src: 'ibaraki_v12_aura',  kind: '식신' },
    yukino:   { file: 'assets/yukino_v12.png',   src: 'yuki_v12_tone',     kind: '식신' },
    ubume:    { file: 'assets/ubume_v12.png',    src: 'ubume_v12_tone',    kind: '식신' },
    mio:      { file: 'assets/mio_v12.png',      src: 'mio_v12_tone',      kind: '식신' },
    zashiki:  { file: 'assets/zashiki_v2.png',   src: 'zashiki_v12_tone',  kind: '식신' },
    yama:     { file: 'assets/yama_v12.png',     src: 'yamausagi_v12_tone', kind: '식신' },
    oni:      { file: 'assets/oni_v12.png',      src: 'oni_v12_tone',      kind: '식신' },
    kohaku:   { file: 'assets/kohaku_v12.png',   src: 'kohaku_v12_tone',   kind: 'NPC' }
  };
  Object.keys(V12_ART).forEach(id => { if (CHARS[id]) { CHARS[id].img = V12_ART[id].file; CHARS[id].artTone = 'v12'; } });
  V23.art = function () {
    const out = {};
    Object.keys(V12_ART).forEach(id => { out[id] = Object.assign({ id: id, tone: 'v12', url: V12_ART[id].file, source: V12_ART[id].src, exists: !!CHARS[id] }, V12_ART[id]); });
    return out;
  };
  V23.kohakuArt = V12_ART.kohaku.file;

  /* ---------------- 2. 원작 초창기 식신 로스터 (원작 초창기 순서 고정) ---------------- */
  const EARLY_ORDER = {
    SSR: ['tenmaru', 'shuten', 'arakawa', 'enma', 'ryomen', 'shishio', 'akatsuki', 'aoandon'],
    SR: ['momoka', 'yukino', 'hakumujo', 'kuromujo', 'manpa', 'inugami', 'honeonna', 'momiji', 'jiangshi1', 'ningyou', 'umibozu', 'hankan', 'hououka', 'kyuuketsuki', 'youko', 'yakusha', 'baku', 'kiyohime', 'kamaitachi', 'ubume', 'futakuchi', 'hakurou', 'sakura_sr', 'ebisu'],
    R: ['mio', 'zashiki', 'koi', 'nekomata', 'tanuki', 'gappa', 'toribo', 'toriko', 'agwi', 'mugosa', 'shotengu', 'kamikui', 'yuurei', 'uwo', 'jiangshi2', 'jiangshi3', 'yoroi', 'noroi', 'hitotsume', 'nezumi', 'kajou', 'tsurune', 'yama', 'hotarugusa', 'ageha', 'yamakko', 'kubinashi', 'satori', 'kaeru'],
    N: ['tourou', 'toubon', 'sekisetsu', 'dokutsu', 'kisei', 'kasa', 'aooni', 'oni', 'kioni', 'ao_oni', 'houki', 'nurikabe']
  };
  const EXISTING = { tenmaru: 1, akatsuki: 1, yukino: 1, ubume: 1, mio: 1, zashiki: 1, yama: 1, oni: 1 };
  const GRADES = ['SSR', 'SR', 'R', 'N'];
  const EARLY_LIST = [];
  GRADES.forEach(g => EARLY_ORDER[g].forEach(id => EARLY_LIST.push({ id: id, grade: g })));
  V23.earlyOrder = EARLY_ORDER;
  V23.roster = EARLY_LIST.map(x => x.id);
  V23.gradeOrder = GRADES;

  /* 신규 66인 데이터: [id, 한국명, 일본명, 등급, 역할, [평타, 스킬, 필살], 대사] */
  const NEW_DEFS = [
    /* ---- 초창기 SSR 6인 (다이텐구·자목동자 제외) ---- */
    ['shuten', '주천동자', '酒呑童子', 'SSR', '공격', ['귀호로', '광소', '주기'], '「한 잔 더 따르지. 달이 질 때까지는…」'],
    ['arakawa', '아라카와', '荒川の主', 'SSR', '방어', ['격류', '대하의 주인', '분노의 파도'], '「이 강의 주인은 이 몸이다.」'],
    ['enma', '염라', '閻魔', 'SSR', '속공', ['탈혼', '업화의 심판', '염라 대왕'], '「생전의 죄를 세어 보아라.」'],
    ['ryomen', '양면불', '両面仏', 'SSR', '보조', ['두 얼굴', '공덕의 불꽃', '업의 저울'], '「두 얼굴로 세상을 보노라.」'],
    ['shishio', '시시오', '小鹿男', 'SSR', '보조', ['뿔 들이받기', '숲의 노래', '어린 사슴의 축복'], '「숲의 바람이 부른다…」'],
    ['aoandon', '청행등', '青行燈', 'SSR', '보조', ['푸른 등불', '백귀 이야기', '꺼지지 않는 불꽃'], '「백 번째 이야기를 들어 보겠는가.」'],
    /* ---- 초창기 SR 23인 (모모카 · 설녀 · 고획조 제외) ---- */
    ['momoka', '모모카', '桃花妖', 'SR', '치유', ['복숭아꽃', '꽃잎 치유', '봄바람 만개'], '「복숭아꽃 피는 날에 만나요.」'],
    ['hakumujo', '백무상', '白無常', 'SR', '보조', ['사슬', '명계의 인도', '백기의 응원'], '「자, 앞을 보시오. 명계는 이쪽.」'],
    ['kuromujo', '흑무상', '黒無常', 'SR', '공격', ['흑사슬', '저승의 낫', '흑기의 일격'], '「형이 이 틈에… 응?」'],
    ['manpa', '맹파', '孟婆', 'SR', '보조', ['국물 한 사발', '망천의 안개', '잊혀진 기억'], '「한 사발 들면 다 잊혀요.」'],
    ['inugami', '이누가미', '犬神', 'SR', '공격', ['물기', '개들의 습격', '충견의 분노'], '「주인을 지키는 게 본능이다!」'],
    ['honeonna', '골녀', '骨女', 'SR', '공격', ['뼈 가시', '백골의 칼날', '원한의 비수'], '「원한이 뼈까지 스며들었어요.」'],
    ['momiji', '모미지', '紅葉', 'SR', '공격', ['단풍 잎', '붉은 단풍춤', '불타는 가을'], '「단풍은 나무에게 보내는 작별이야.」'],
    ['jiangshi1', '첫째강시', '跳跳哥哥', 'SR', '방어', ['도약', '강시의 팔', '동결의 관'], '「콩콩… 도약은 놓치지 않겠다.」'],
    ['ningyou', '인형사', '傀儡師', 'SR', '공격', ['실 조종', '인형극', '백 개의 인형'], '「실을 한 번 당겨 볼까.」'],
    ['umibozu', '우미보즈', '海坊主', 'SR', '방어', ['거친 파도', '바다의 포효', '해신의 진노'], '「바다에서 한 번 건져 올려 주지.」'],
    ['hankan', '판관', '判官', 'SR', '보조', ['판결', '생사의 장부', '염라의 명'], '「장부에 적혀 있는 것은 바꿀 수 없다.」'],
    ['hououka', '봉황화', '鳳凰火', 'SR', '공격', ['불꽃 깃', '봉황의 불', '열화의 날개'], '「봉황의 불꽃은 꺼지지 않아.」'],
    ['kyuuketsuki', '흡혈귀', '吸血姫', 'SR', '공격', ['송곳니', '피의 갈증', '흡혈'], '「피가 … 달콤하구나.」'],
    ['youko', '요호', '妖狐', 'SR', '공격', ['가면', '여우 불꽃', '천 개의 가면'], '「진짜 내 얼굴을 찾아 보시겠어요?」'],
    ['yakusha', '요악사', '楽師', 'SR', '보조', ['거문고', '선율의 가호', '백귀의 합주'], '「한 곡조 들려드릴까요.」'],
    ['baku', '바쿠', '食夢貘', 'SR', '보조', ['꿈먹기', '잠의 노래', '몽환의 잠'], '「좋은 꿈만 먹어 드릴게요.」'],
    ['kiyohime', '키요히메', '清姫', 'SR', '보조', ['종소리', '뱀의 집념', '불타는 질투'], '「종소리가 들리면 … 돌아오세요.」'],
    ['kamaitachi', '낫족제비', '鎌鼬', 'SR', '속공', ['할퀴기', '회오리 칼날', '세 겹 베기'], '「후― 세 번은 베고 시작이야.」'],
    ['futakuchi', '후타쿠치', '二口女', 'SR', '보조', ['두 입', '먹어치우기', '검은 이빨'], '「먹어도 먹어도 배가 고파요.」'],
    ['hakurou', '백랑', '白狼', 'SR', '속공', ['백발의 화살', '달빛 조준', '관통의 일격'], '「바람이 불면, 쏘겠습니다.」'],
    ['sakura_sr', '사쿠라', '桜妖', 'SR', '치유', ['벚꽃잎', '꽃바람', '만개'], '「벚꽃 아래에서 잠시 쉬어 가세요.」'],
    ['ebisu', '에비스', '恵比寿', 'SR', '보조', ['낚싯대', '복의 물고기', '풍어의 축복'], '「오늘은 대어가 물릴 것 같군.」'],
    /* ---- 초창기 R 26인 (삼미호 · 좌부동자 · 산토끼 제외) ---- */
    ['koi', '잉어요정', '鯉の精', 'R', '보조', ['물보라', '잉어의 비늘', '용문의 꿈'], '「용문을 넘으면 진짜 용이 된대요.」'],
    ['nekomata', '네코마타', '猫又', 'R', '공격', ['할퀴기', '고양이 발톱', '아홉 목숨'], '「야옹, 발톱 조심하시지.」'],
    ['tanuki', '타누키', '狸', 'R', '보조', ['변신', '너구리 배', '도깨비북'], '「북을 두드리면 배가 불러요.」'],
    ['gappa', '갓파', '河童', 'R', '보조', ['물대포', '오이', '강의 장난'], '「오이 한 개면 용서해 줄게요.」'],
    ['toribo', '토리보', '鳥坊', 'R', '공격', ['부리', '깃털 폭풍', '불의 숨결'], '「짹짹, 불어 드릴게요!」'],
    ['toriko', '토리코', '鳥子', 'R', '보조', ['작은 날개', '노랫소리', '둥지의 가호'], '「둥지에선 조용히 해 주세요.」'],
    ['agwi', '아귀', '餓鬼', 'R', '공격', ['먹어치우기', '굶주림', '폭식'], '「배… 고파…」'],
    ['mugosa', '무고사', '蜈蚣師', 'R', '보조', ['독니', '지네의 독', '독안개'], '「독이 스며들면 늦어요.」'],
    ['shotengu', '쇼텐구', '小天狗', 'R', '공격', ['바람 일격', '작은 날개', '돌풍'], '「작아도 바람은 진짜예요!」'],
    ['kamikui', '카미쿠이', '髪喰い', 'R', '공격', ['머리카락 베기', '검은 가위', '갈기갈기'], '「머리카락이 참 고소하겠군.」'],
    ['yuurei', '유령무사', '幽霊武士', 'R', '방어', ['낫 휘두르기', '망령의 갑옷', '원혼의 검'], '「…아직 칼은 놓지 않았다.」'],
    ['uwo', '우녀', '雨女', 'R', '보조', ['빗물', '우산', '슬픈 비'], '「비가 그치지 않네요…」'],
    ['jiangshi2', '둘째강시', '跳跳妹妹', 'R', '방어', ['콩콩', '강시의 손톱', '얼음 관'], '「콩콩! 나도 도약할 수 있어.」'],
    ['jiangshi3', '막내강시', '跳跳弟弟', 'R', '보조', ['꼬마 도약', '작은 관', '울음소리'], '「콩… 콩…」'],
    ['yoroi', '갑옷무사', '兵俑', 'R', '방어', ['갑옷 베기', '도발의 함성', '철벽'], '「이 몸을 지나가려면…」'],
    ['noroi', '저주소녀', '丑の刻参り', 'R', '보조', ['못 박기', '저주의 인형', '원한 전가'], '「한 밤중에, 못을 박으면…」'],
    ['hitotsume', '외눈동자', '一つ目', 'R', '공격', ['눈알 굴리기', '외눈 시선', '섬뜩한 응시'], '「계속 보고 있어요, 당신을.」'],
    ['nezumi', '엽전생쥐', '銭鼠', 'R', '보조', ['동전 긁기', '저금', '황금 쥐'], '「짤랑짤랑! 동전 소리 좋다.」'],
    ['kajou', '꽃조개', '椒图', 'R', '보조', ['조개 껍데기', '생명의 연결', '진주의 빛'], '「제 껍데기 안으로 들어오세요.」'],
    ['tsurune', '대롱여우', '提灯狐', 'R', '보조', ['대롱 불빛', '여우의 등불', '인도의 빛'], '「이 등불 따라오시게요.」'],
    ['hotarugusa', '반디풀', '蛍草', 'R', '보조', ['반디 불빛', '풀의 가호', '치유의 빛'], '「따뜻한 빛을 드릴게요.」'],
    ['ageha', '나비요정', '蝶の精', 'R', '보조', ['나비 날개', '꿈의 가루', '인도의 나비'], '「꿈속으로 날아갈래요?」'],
    ['yamakko', '산꼬마', '山童', 'R', '공격', ['돌 던지기', '산의 주먹', '바위 굴리기'], '「돌 맞으면 아파!」'],
    ['kubinashi', '쿠비나시', '辘轳首', 'R', '보조', ['목 늘이기', '기괴한 목', '물기'], '「목이… 좀 길어요.」'],
    ['satori', '사토리', '覚', 'R', '보조', ['마음 읽기', '생각 도둑', '기억 엿보기'], '「무슨 생각 하는지 다 알아요.」'],
    ['kaeru', '개굴자기', '青蛙瓷器', 'R', '보조', ['도자기 부딪치기', '개굴개굴', '청자 파편'], '「개굴! 깨지면 조심하세요.」'],
    /* ---- 초창기 N 11인 (적도깨비 제외) ---- */
    ['tourou', '등롱귀', '提灯お化け', 'N', '보조', ['등불 흔들기', '촛불', '환한 등'], '「어둠 속을 밝혀 드릴게요.」'],
    ['toubon', '등불동자', '提灯童子', 'N', '보조', ['작은 불꽃', '등불', '반짝'], '「이 불꽃 작은 거 맞아요.」'],
    ['sekisetsu', '적설귀', '雪童子', 'N', '공격', ['눈덩이', '서리', '눈바람'], '「눈이… 차갑겠지.」'],
    ['dokutsu', '도굴귀신', '盗墓小鬼', 'N', '공격', ['흙 파기', '삽질', '도굴'], '「무덤은 조용해야 좋은 법.」'],
    ['kisei', '기생혼', '寄生魂', 'N', '공격', ['기생', '붙잡기', '씨앗'], '「…안에서 자라날 거야.」'],
    ['kasa', '우산요괴', '唐傘お化け', 'N', '공격', ['우산 찌르기', '폴짝', '혀'], '「폴짝! 놀랐지?」'],
    ['aooni', '녹도깨비', '天邪鬼緑', 'N', '방어', ['육탄전차', '도발', '분노'], '「히히, 날 때리겠다고?」'],
    ['kioni', '황도깨비', '天邪鬼黄', 'N', '공격', ['뿔들이기', '도발', '분노'], '「노란 색이 제일 세!」'],
    ['ao_oni', '청도깨비', '天邪鬼青', 'N', '보조', ['물대포', '도발', '분노'], '「파란 건 씻기는 거야.」'],
    ['houki', '빗자루귀신', '帚神', 'N', '공격', ['빗자루질', '먼지', '휘두르기'], '「쓸고 닦는 건 자신 있어요.」'],
    ['nurikabe', '누리카베', '塗壁', 'N', '방어', ['벽', '막아서기', '튕겨내기'], '「이 벽은… 안 넘어가요.」']
  ];

  function skillDesc(name, sk) {
    const pct = Math.round((sk.mult || 1) / (sk.hits || 1) * 100);
    const tg = sk.target === 'all' ? '적 전체' : sk.target === 'self' ? '자신' : (sk.target === 'low' ? '생명이 낮은 아군' : (sk.target === 'ally' ? '아군' : '적 하나'));
    let s;
    if (sk.kind === 'heal') s = sk.target === 'all' ? '아군 전체의 생명을 최대 생명 ' + Math.round((sk.healPct || 0.2) * 100) + '%만큼 회복한다' : '생명이 가장 낮은 아군의 생명을 ' + Math.round((sk.healPct || 0.28) * 100) + '% 회복한다';
    else if (sk.kind === 'buff') s = tg + '의 ' + (sk.buff === 'defUp' ? '방어력을' : sk.buff === 'spdUp' ? '속도를' : '공격력을') + ' ' + (sk.buffTurns || 3) + '턴 높인다';
    else if (sk.kind === 'shield') s = (sk.target === 'all' ? '아군 전체' : '자신') + '에게 최대 생명 ' + Math.round((sk.shieldPct || 0.18) * 100) + '%의 보호막을 두른다 (' + (sk.buffTurns || 3) + '턴)';
    else if (sk.kind === 'debuff') s = tg + '에게 받는 피해 증가를 ' + (sk.buffTurns || 2) + '턴 새긴다';
    else s = tg + '에게 ' + (sk.hits > 1 ? sk.hits + '회 · 각 ' + pct + '%' : pct + '%') + '의 피해를 준다';
    if (sk.status && sk.statusChance) {
      const sn = (STATUS[sk.status] && STATUS[sk.status].name) || sk.status;
      s += ', ' + Math.round(sk.statusChance * 100) + '% 확률로 ' + sn;
    }
    if (sk.cd) s += ' · 재사용 ' + sk.cd + '턴';
    s += sk.cost ? ' (도깨비불 ' + sk.cost + ')' : '';
    return '「' + name + '」 ' + s + '.';
  }

  function mkEarlyChar(d) {
    const id = d[0], ko = d[1], ja = d[2], rar = d[3], role = d[4], skn = d[5], quote = d[6];
    const c = mkChar({
      id: id, name: ko, rarity: rar, role: role, img: 'assets/sil_' + rar + '.png', cv: null,
      quote: quote, v23early: true, silhouette: true, jaName: ja,
      desc: ['', '', '']
    });
    const kit = DEFAULT_KITS[role] ? DEFAULT_KITS[role]() : DEFAULT_KITS['공격']();
    const keys = ['basic', 'skill', 'ult'];
    const out = {};
    keys.forEach((k, i) => {
      const sk = Object.assign({}, kit[k], { name: skn[i], key: k });
      if (!sk.icon) sk.icon = skillIconFor(id, k, sk);
      if (!sk.vfx) sk.vfx = vfxStyleFor(id, k, sk);
      sk.desc = skillDesc(skn[i], sk);
      c.desc[i] = sk.desc;
      out[k] = sk;
    });
    c.kit = out;
    CHARS[id] = c;
    return c;
  }
  NEW_DEFS.forEach(d => { try { if (!EXISTING[d[0]]) mkEarlyChar(d); } catch (e) { console.warn('v23 early char', d[0], e); } });
  V23.newIds = NEW_DEFS.map(d => d[0]).filter(id => !EXISTING[id]);
  const NEW_JA = {}; NEW_DEFS.forEach(d => { NEW_JA[d[0]] = { ko: d[1], ja: d[2] }; });
  V23.newNames = NEW_JA;

  function v23ApplyLangNames(lang) {
    const ja = (lang === 'ja');
    Object.keys(NEW_JA).forEach(id => { if (CHARS[id]) CHARS[id].name = ja ? NEW_JA[id].ja : NEW_JA[id].ko; });
    try { document.querySelectorAll('.v23-card[data-cid]').forEach(c => { const b = c.querySelector('.v23c-name'); if (!b) return; const id = c.dataset.cid; const owned = !!state.chars[id]; if (owned) b.textContent = CHARS[id].name; }); } catch (e) { }
  }
  V23.applyLang = v23ApplyLangNames;

  /* 소환 풀 — 원작 초창기 순서: SSR 8 → SR 24 → R 29 → N 12 (음양사 제외) */
  V23.pool = function (rar) {
    const list = EARLY_ORDER[rar] || [];
    return list.filter(id => CHARS[id] && !CHARS[id].fixed);
  };
  V23.poolAll = function () { return EARLY_LIST.map(x => x.id).filter(id => CHARS[id] && !CHARS[id].fixed); };
  V23.poolIndex = function (id) { return V23.poolAll().indexOf(id); };

  /* ---- doSummon 교체: 초창기 순서 풀에서 뽑는다 (확률 구조 동일) ---- */
  try {
    doSummon = function (count) {
      const results = [];
      let guarantee = count >= 10;
      for (let i = 0; i < count; i++) {
        const rar = rollRarity(guarantee);
        if (RAR_ORDER[rar] >= RAR_ORDER.SR) guarantee = false;
        const pool = V23.pool(rar);
        const res = grantChar(pick(pool));
        results.push(res);
      }
      state.stats.summons += count;
      missionAdd('summon', count);
      updateRes(); save();
      playSummonCinematic(results);
      window.__v23LastSummon = { count: count, results: results.map(r => r.id), pool: results.map(r => r.rarity), at: Date.now() };
    };
  } catch (e) { console.warn('v23 doSummon hook', e); }
  /* 테스트·검증용 순수 함수(연출 없이 뽑기만) */
  V23.summonPure = function (count) {
    const out = [];
    let guarantee = count >= 10;
    for (let i = 0; i < count; i++) {
      const rar = rollRarity(guarantee);
      if (RAR_ORDER[rar] >= RAR_ORDER.SR) guarantee = false;
      out.push({ rarity: rar, pool: V23.pool(rar).slice(), picked: pick(V23.pool(rar)) });
    }
    return out;
  };

  /* ---------------- 3. 도감 — 초창기 식신 두루마리 섹션 (기존 .ch-card 11장은 그대로) ---------------- */
  function v23EarlyCodexHtml() {
    try {
      const flt = (typeof codexFilter !== 'undefined' && codexFilter && codexFilter !== 'ALL') ? codexFilter : null;
      const lang = (state && state.lang === 'ja') ? 'ja' : 'ko';
      let total = 0, have = 0;
      let secs = '';
      GRADES.forEach(g => {
        if (flt && flt !== g) return;
        const ids = V23.pool(g);
        const own = ids.filter(id => state.chars[id]).length;
        total += ids.length; have += own;
        const cards = ids.map(id => {
          const def = CHARS[id]; const owned = !!state.chars[id];
          const nm = owned ? (lang === 'ja' ? (def.jaName || def.name) : def.name) : '???';
          return `<button type="button" class="v23-card r-${def.rarity} ${owned ? 'lit' : 'ink'}" data-cid="${id}" style="--rc:${rarColor(def.rarity)}" title="${owned ? esc(nm) : '미획득 식신'}">
            <span class="v23c-rar rch">${def.rarity}</span>
            <span class="v23c-art"><img src="${def.img}" alt="" draggable="false"></span>
            <span class="v23c-name">${esc(nm)}</span>
            <span class="v23c-ink">墨</span>
          </button>`;
        }).join('');
        secs += `<div class="cd-sec v23-early-sec r-${g}" data-v23grade="${g}" style="--rc:${rarColor(g)}">
          <div class="cd-sec-head"><b>${g}</b><i>${own} / ${ids.length}</i><div class="cd-reward"><span class="cd-lock">원작 초창기 순서 · ${g}</span></div></div>
          <div class="v23c-grid">${cards}</div>
        </div>`;
      });
      return `<div class="v23-early" data-v23early="1">
        <div class="v23-early-head"><b>원작 초창기 식신 전서</b><small>원작 초창기 순서(SSR 8 → SR 24 → R 29 → N 12) · 아직 일러가 없는 식신은 수묵 실루엣(墨)</small><i class="v23-early-cnt">${have} / ${total}</i></div>
        ${secs}
        <div id="v23CodexDetail" class="v23-detail"></div>
      </div>`;
    } catch (e) { console.warn('v23 early codex', e); return ''; }
  }
  function v23BindEarlyCodex() {
    try {
      const box = document.querySelector('#panelBody .v23-early'); if (!box) return;
      const lang = (state && state.lang === 'ja') ? 'ja' : 'ko';
      box.querySelectorAll('.v23-card[data-cid]').forEach(c => c.addEventListener('click', () => {
        try { SFX.click(); } catch (e) { }
        const id = c.dataset.cid, def = CHARS[id], owned = !!state.chars[id];
        const d = document.getElementById('v23CodexDetail'); if (!d) return;
        const nm = owned ? (lang === 'ja' ? (def.jaName || def.name) : def.name) : '??? (미획득)';
        const skills = ['basic', 'skill', 'ult'].map(k => def.kit[k]).filter(Boolean).map((s, i) => `<div class="v23d-sk"><span>${i === 0 ? '평타' : i === 1 ? '스킬' : '필살'}</span><b>${owned ? esc(s.name) : '???'}</b><small>${owned ? esc(s.desc || '') : '인연을 맺으면 확인할 수 있다.'}</small></div>`).join('');
        d.innerHTML = `<div class="v23d-box">
          <div class="v23d-art ${owned ? 'lit' : 'ink'} r-${def.rarity}" style="--rc:${rarColor(def.rarity)}"><img src="${def.img}" alt=""></div>
          <div class="v23d-info">
            <div class="v23d-top"><span class="rch r-${def.rarity}">${def.rarity}</span><b>${esc(nm)}</b><span>${ROLE_BADGE[def.role] || ''} ${esc(def.role)}</span><em>원작 초창기 #${V23.poolIndex(id) + 1}</em></div>
            <p class="v23d-quote">${owned ? '“' + esc(def.quote) + '”' : '아직 소환되지 않은 식신이다. 소환실에서 인연을 맺어 보자.'}</p>
            <div class="v23d-stats">생명 ${fmt(def.hp)} · 공격 ${fmt(def.atk)} · 방어 ${fmt(def.def)} · 속도 ${def.spd} · 치명 ${Math.round(def.crit * 100)}%</div>
            <div class="v23d-skills">${skills}</div>
          </div></div>`;
        d.scrollIntoView({ block: 'nearest' });
      }));
    } catch (e) { console.warn('v23 bind early codex', e); }
  }
  try {
    const _v23RenderCodex = renderCodex;
    renderCodex = function () {
      const html = _v23RenderCodex();
      try { return html + v23EarlyCodexHtml(); } catch (e) { return html; }
    };
    const _v23BindCodex = bindCodex;
    bindCodex = function () {
      _v23BindCodex();
      try { v23BindEarlyCodex(); } catch (e) { }
    };
  } catch (e) { console.warn('v23 codex hook', e); }

  /* ---------------- 4. 설정 버전 v2.3 ---------------- */
  function v23PatchSettings() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v23-gver')) return;
      const prev = body.querySelector('.v22-gver') || body.querySelector('.v21-gver') || body.querySelector('.v20-gver');
      const el = document.createElement('span'); el.className = 'v23-gver';
      el.innerHTML = '<b>v2.3</b><small>이전 v2.2 → v2.3 · v12 톤 12인 · 정원 3D 리깅 모션 · 원작 초창기 식신 66인 · 사선 패럴랙스 · ?/… 퀘스트 · 수묵 이펙트 · 어혼 착용</small>';
      if (prev && prev.parentNode) prev.parentNode.insertBefore(el, prev.nextSibling); else body.appendChild(el);
    } catch (e) { }
  }
  try {
    const _v23OpenSettings = openSettings;
    openSettings = function () { _v23OpenSettings(); try { v23PatchSettings(); } catch (e) { } };
  } catch (e) { console.warn('v23 settings hook', e); }
  try { if (typeof state !== 'undefined' && state) { if (state.v23 !== 23) state.v23 = 23; } } catch (e) { }

  /* 언어 토글 클릭 후 신규 식신 이름 동기화 */
  try {
    document.addEventListener('click', e => {
      const b = e.target && e.target.closest ? e.target.closest('.v22-lang-opt') : null;
      if (b) setTimeout(() => { try { v23ApplyLangNames(state && state.lang); } catch (er) { } }, 90);
    }, true);
  } catch (e) { }

  /* ---------------- 5. 공개 API ---------------- */
  V23.newCount = V23.newIds.length;
  V23.early = function (id) { return CHARS[id] ? { id: id, rarity: CHARS[id].rarity, role: CHARS[id].role, name: CHARS[id].name, ja: CHARS[id].jaName || null, silhouette: !!CHARS[id].silhouette, skills: ['basic', 'skill', 'ult'].map(k => CHARS[id].kit[k] && CHARS[id].kit[k].name) } : null; };
  V23.debug = { NEW_DEFS: NEW_DEFS.length, EARLY_ORDER: EARLY_ORDER };
})();

/* =====================================================================
   도담록 v2.3 — PART 1 · 수묵 이펙트 엔진 (V23Ink)
   · 지옥의 손 4단 타임라인 (0.0–0.3 수렴 / 0.3–0.6 균열·보라 빛 솟음 /
     0.6–0.9 먹 구름 폭발 / 0.9–1.4 붓 고리·불티 소멸)
   · 전 캐릭터 스킬 FX를 실제 먹 붓 텍스처(갈필·번짐·먹봇)로 교체
   ===================================================================== */
(function v23Ink() {
  'use strict';
  const V23 = window.V23 = window.V23 || {};
  const FX = (window.V22 && window.V22.debug && window.V22.debug.V22FX) || null;
  if (!FX) { console.warn('v23 ink: V22FX 없음'); return; }
  const V = v => (typeof v === 'function') ? v() : v;
  const SPD = () => { try { return (typeof window.SPD === 'function' && SPDd()) || 1; } catch (e) { return 1; } };
  function SPDd() { try { return (typeof B !== 'undefined' && B && (B.speed || 1)) || 1; } catch (e) { return 1; } }

  /* ---------- 먹 텍스처 로더 + 색 입히기 캐시 ---------- */
  const TEXSRC = {
    slash: 'assets/fx_slash_ink.png',
    ring: 'assets/fx_ring_ink.png',
    flame: 'assets/fx_flame_ink.png',
    smoke: 'assets/fx_smoke_ink.png',
    splat: 'assets/fx_splat_ink.png',
    talisman: 'assets/fx_talisman.png',
    crack: 'assets/fx_hell_crack.png',
    cloud: 'assets/fx_hell_cloud.png',
    burst: 'assets/fx_ink_burst.png',
    vortex: 'assets/fx_ink_vortex.png'
  };
  const TEX = {}, TINT = {};
  const INK = '#0c0b12';            /* 진한 먹 */
  const INK2 = '#1b1724';           /* 옅은 먹 */
  function loadTex() {
    Object.keys(TEXSRC).forEach(k => {
      const im = new Image();
      im.onload = () => { TEX[k] = im; };
      im.src = TEXSRC[k] + '?v=23';
    });
  }
  function tinted(name, color) {
    const key = name + '|' + color;
    if (TINT[key]) return TINT[key];
    const img = TEX[name];
    if (!img || !img.complete || !img.naturalWidth) return null;
    try {
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d');
      if (name === 'talisman') { x.drawImage(img, 0, 0); }
      else { x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); }
      TINT[key] = c; return c;
    } catch (e) { return null; }
  }
  /* 텍스처 그리기: w=폭(px), h 미지정 시 원본 비율 유지 */
  function tex(ctx, name, color, x, y, w, h, rot, alpha, comp) {
    const c = tinted(name, color); if (!c) return false;
    if (h == null) h = w * (c.height / c.width);
    ctx.save();
    ctx.globalAlpha = (alpha == null ? 1 : alpha);
    if (comp) ctx.globalCompositeOperation = comp;
    ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.drawImage(c, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  }
  function soft(ctx, x, y, r, col, a) {   /* 부드러운 빛무리(먹 안개·보라 광기) */
    if (!(r > 0)) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ',' + a + ')');
    g.addColorStop(0.55, 'rgba(' + col + ',' + (a * 0.35) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }
  function hexRgb(h) {
    try {
      h = String(h || '#ffffff').replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    } catch (e) { return '255,255,255'; }
  }
  function blend(hex, mixHex, t) {   /* 색 섞기 */
    try {
      const a = String(hex).replace('#', ''), b = String(mixHex).replace('#', '');
      const p = i => parseInt(i, 16);
      const A = [p(a.slice(0, 2)), p(a.slice(2, 4)), p(a.slice(4, 6))], Bc = [p(b.slice(0, 2)), p(b.slice(2, 4)), p(b.slice(4, 6))];
      const c = A.map((v, i) => Math.round(v + (Bc[i] - v) * t));
      return '#' + c.map(v => ('0' + v.toString(16)).slice(-2)).join('');
    } catch (e) { return hex; }
  }
  /* 먹 점(봇) — 불규칙한 둥근 점 */
  function inkBlot(ctx, x, y, r, a, color) {
    if (r <= 0.2) return;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = color || INK;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.15, r, (x + y) * 0.013 % 3.14, 0, 6.283);
    ctx.fill();
  }

  /* =================================================================
     1) 지옥의 손 — 4단 타임라인
        0.0–0.3s  바닥 검보라 소용돌이·검은 균열 예고
        0.3–0.6s  검게 갈라진 원형 틈 + 보라-흰 빛이 솟음
        0.6–0.9s  검은 먹 구름·보랏빛 연기 폭발 (적을 덮음)
        0.9–1.4s  붓 고리 확산 + 먹불티·봇 소멸
     ================================================================= */
  FX.giantHand = function (p, o) {
    o = o || {};
    const col = o.color || '#6C3FB5';       /* 자목동자 확정 보라 */
    const colDeep = '#2A1B3D';
    const colHi = o.color2 || '#c9a8ff';
    const life = o.life || 1400;
    const t0 = performance.now();
    const seeds = [];
    for (let i = 0; i < 26; i++) seeds.push({ a: Math.random() * 6.283, r: 0.35 + Math.random() * 0.65, s: 0.5 + Math.random() * 0.7, ph: Math.random() * 6.283, d: Math.random() });
    FX.add({
      t0: t0, life: life, draw(ctx, k, t) {
        const q = V(p); if (!q) return;
        const gx = q.x;
        const gy = (isFinite(q.fy) ? q.fy : q.y + 38) + 6;
        const ms = k * life;
        const s1 = Math.max(0, Math.min(1, ms / 300));            /* 0–300 수렴 */
        const s2 = Math.max(0, Math.min(1, (ms - 300) / 300));      /* 300–600 균열 */
        const s3 = Math.max(0, Math.min(1, (ms - 600) / 300));      /* 600–900 폭발 */
        const s4 = Math.max(0, Math.min(1, (ms - 900) / 500));      /* 900–1400 소멸 */
        const ease = x => x * x * (3 - 2 * x);
        const fadeOut = 1 - ease(s4);

        /* ── 1단계: 바닥 검보라 소용돌이(마법진) — 작고 또렷하게 ── */
        if (ms < 620) {
          const a1 = Math.min(1, ms / 220) * (ms > 420 ? Math.max(0, 1 - (ms - 420) / 200) : 1);
          ctx.save(); ctx.translate(gx, gy); ctx.scale(1, 0.40);
          soft(ctx, 0, 0, 96 * (0.5 + 0.5 * s1), '108,63,181', 0.34 * a1);
          tex(ctx, 'vortex', colDeep, 0, 0, 196 * (0.55 + 0.45 * s1), 196 * (0.55 + 0.45 * s1), ms * 0.004, 0.92 * a1);
          tex(ctx, 'vortex', col, 0, 0, 162 * (0.5 + 0.5 * s1), 162 * (0.5 + 0.5 * s1), -ms * 0.003, 0.62 * a1, 'screen');
          tex(ctx, 'ring', INK, 0, 0, 204 * (0.6 + 0.4 * s1), 204 * (0.6 + 0.4 * s1), -0.6 + ms * 0.001, 0.9 * a1);
          ctx.restore();
          /* 솟는 보라 입자 */
          for (let i = 0; i < seeds.length; i++) {
            const sd = seeds[i]; if (sd.d > 0.55) continue;
            const pr = ((t * 0.0011 * sd.s + sd.ph) % 1);
            const ang = sd.a + pr * 1.4;
            const px = gx + Math.cos(ang) * 88 * sd.r, py = gy + Math.sin(ang) * 36 * sd.r - pr * 92;
            ctx.globalCompositeOperation = 'screen';
            inkBlot(ctx, px, py, (1.2 + sd.s * 2.2) * (1 - pr * 0.6), (1 - pr) * 0.85 * a1, sd.d < 0.25 ? colHi : col);
            ctx.globalCompositeOperation = 'source-over';
          }
        }

        /* ── 2단계: 검게 갈라진 원형 틈 + 빛이 솟는다 ── */
        if (ms >= 260) {
          const inA = ease(Math.min(1, (ms - 260) / 220));
          const aCrack = inA * (ms < 900 ? 1 : fadeOut);
          const grow = 0.72 + 0.28 * ease(Math.min(1, (ms - 260) / 320)) + s4 * 0.08;
          /* 바닥 먹 봇(원판 그림자) */
          ctx.save(); ctx.translate(gx, gy); ctx.scale(1, 0.38);
          soft(ctx, 0, 0, 128 * grow, '10,8,16', 0.55 * aCrack);
          if (ms >= 600) soft(ctx, 0, 0, (78 + 32 * s3) * grow, '124,72,214', 0.13 * s3 * aCrack);
          ctx.restore();
          tex(ctx, 'crack', INK, gx, gy + 6, 290 * grow, 290 * grow * 0.78, Math.sin(ms * 0.0012) * 0.03, aCrack);
          ctx.save(); ctx.translate(gx, gy); ctx.scale(1, 0.40);
          tex(ctx, 'crack', colDeep, 0, 0, 290 * grow, 290 * grow * 0.78, Math.sin(ms * 0.0012) * 0.03, 0.28 * aCrack);
          ctx.restore();
          /* 틈 안쪽에서 솟는 보라-흰 빛줄기 (2단계 후반~3단계) */
          if (s2 > 0 && ms < 1000) {
            const rayA = Math.min(1, s2 * 1.6) * (ms > 880 ? Math.max(0, 1 - (ms - 880) / 120) : 1);
            ctx.save(); ctx.globalCompositeOperation = 'screen';
            soft(ctx, gx, gy - 14, 64 + 28 * s2, '216,196,255', 0.6 * rayA);
            soft(ctx, gx, gy - 10, 34 + 16 * s2, '255,250,255', 0.55 * rayA);
            for (let i = 0; i < 7; i++) {
              const off = (i - 3) * 11 + Math.sin(i * 2.3 + ms * 0.006) * 4;
              const hgt = (48 + (i % 3) * 26) * (0.4 + 0.9 * ease(s2));
              tex(ctx, 'slash', i % 2 ? '#e9dcff' : colHi, gx + off, gy - hgt * 0.5 - 10, 26 + (i % 2) * 7, hgt * 1.15, (i - 3) * 0.05, 0.72 * rayA, 'screen');
            }
            ctx.restore();
            /* 쐐기 모양 검은 먹 조각이 틈에서 들썩 */
            ctx.save(); ctx.translate(gx, gy + 2); ctx.scale(1, 0.42);
            tex(ctx, 'vortex', colHi, 0, 0, 132 + 26 * s2, 132 + 26 * s2, ms * 0.005, 0.46 * rayA, 'screen');
            ctx.restore();
          }
        }

        /* ── 3단계: 먹 구름·보랏빛 연기 폭발 ── */
        if (ms >= 560) {
          const e3 = ease(Math.min(1, (ms - 560) / 340));
          const up = s3 * 34 + s4 * 70;
          const aCloud = Math.min(1, (ms - 560) / 90) * (1 - s4 * 0.96);
          /* 뒤: 보랏빛 먹불 덩어리 (screen) — 손 주변에만 작게 응축 */
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          soft(ctx, gx, gy - 40 - up * 0.4, 78 * (0.5 + 0.8 * e3), '122,63,224', 0.2 * aCloud);
          tex(ctx, 'burst', col, gx, gy - 30 - up * 0.5, 150 * (0.5 + 0.9 * e3), 150 * (0.5 + 0.9 * e3), ms * 0.0006, 0.14 * aCloud, 'screen');
          tex(ctx, 'burst', colHi, gx, gy - 34 - up * 0.55, 96 * (0.4 + 0.9 * e3), 96 * (0.4 + 0.9 * e3), -ms * 0.0009, 0.16 * aCloud, 'screen');
          ctx.restore();
          /* 앞: 검은 먹 구름이 솟아오른다 */
          tex(ctx, 'cloud', INK, gx, gy - 46 - up, 200 * (0.42 + 0.78 * e3), 300 * (0.42 + 0.78 * e3), Math.sin(ms * 0.0015) * 0.05, 0.97 * aCloud);
          tex(ctx, 'cloud', '#06050a', gx + 26, gy - 30 - up * 0.8, 136 * (0.4 + 0.7 * e3), 212 * (0.4 + 0.7 * e3), -0.12 + Math.sin(ms * 0.0018 + 1) * 0.06, 0.88 * aCloud);
          tex(ctx, 'cloud', colDeep, gx - 26, gy - 34 - up * 0.7, 116 * (0.4 + 0.7 * e3), 178 * (0.4 + 0.7 * e3), 0.14, 0.56 * aCloud);
          /* 검은 먹봇이 방사형으로 튐 */
          for (let i = 0; i < seeds.length; i++) {
            const sd = seeds[i];
            const pk = Math.min(1, (ms - 600 - sd.d * 120) / 460);
            if (pk <= 0 || pk >= 1) continue;
            const dist = (26 + sd.r * 120) * Math.sqrt(pk);
            const px = gx + Math.cos(sd.a) * dist, py = gy - 20 + Math.sin(sd.a) * dist * 0.52 - pk * 26 + sd.d * 34 * pk;
            inkBlot(ctx, px, py, (2.5 + sd.s * 8) * (1 - pk * 0.55), (1 - pk) * 0.95, i % 4 === 0 ? col : INK);
          }
        }

        /* ── 4단계: 붓 고리 확산 + 불티 소멸 ── */
        if (ms >= 880) {
          const r4 = ease(s4);
          const a4 = (1 - s4) * 0.92;
          /* 퍼지는 먹 붓 고리(2겹) — 지옥의 손 발동 지점 주변으로 축소 */
          const rw = 140 + r4 * 170;
          ctx.save(); ctx.translate(gx, gy + 2); ctx.scale(1, 0.42);
          tex(ctx, 'ring', INK, 0, 0, rw, rw, s4 * 1.1, a4 * 0.95);
          tex(ctx, 'ring', col, 0, 0, rw * 0.86, rw * 0.86, -s4 * 0.8 + 0.4, a4 * 0.85, 'screen');
          tex(ctx, 'ring', colHi, 0, 0, rw * 0.58, rw * 0.58, s4 * 1.6, a4 * 0.45, 'screen');
          ctx.restore();
          /* 먹불티가 흩어져 사라짐 */
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < seeds.length; i++) {
            const sd = seeds[i];
            const pk = Math.min(1, (ms - 900 - sd.d * 140) / 500);
            if (pk <= 0 || pk >= 1) continue;
            const px = gx + Math.cos(sd.a) * (22 + sd.r * 100 * pk) + Math.sin(pk * 9 + sd.ph) * 8;
            const py = gy - 40 - pk * (60 + sd.r * 60) + sd.d * 24;
            soft(ctx, px, py, 5 + sd.s * 5, i % 3 === 0 ? '201,168,255' : '108,63,181', (1 - pk) * 0.9);
          }
          ctx.restore();
          /* 잔여 검은 먹 번짐 */
          ctx.save(); ctx.translate(gx, gy + 4); ctx.scale(1, 0.4);
          tex(ctx, 'splat', INK, 0, 0, 168 + r4 * 60, 168 + r4 * 60, 0.3 + s4 * 0.2, a4 * 0.42);
          ctx.restore();
        }
      }
    });
    window.__v23HellHand = { at: Date.now(), color: col, stages: [0, 300, 600, 900, 1400], life: life };
  };
  V23.hellHandInfo = function () { return window.__v23HellHand || null; };

  /* =================================================================
     2) 공통 프리미티브 → 먹 붓 스타일로 교체
     ================================================================= */
  const ORIG = { ring: FX.ring, sigil: FX.sigil, charge: FX.charge, flash: FX.flash, flight: FX.flight, sparks: FX.sparks, slash: FX.slash, vortex: FX.vortex, rays: FX.rays, iceSpears: FX.iceSpears, claw: FX.claw };

  /* 붓 고리 */
  FX.ring = function (p, o) {
    o = o || {};
    const color = o.color || '#ffe1a0', col2 = o.color2 || '#ffffff';
    const life = o.life || 520, r0 = o.r0 != null ? o.r0 : 18, r1 = o.r1 != null ? o.r1 : 120, sy = o.sy || 0.42;
    const t0 = performance.now() + (o.delay || 0);
    FX.add({
      t0: t0, life: life, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const e = 1 - Math.pow(1 - k, 2.4); const r = r0 + (r1 - r0) * e;
        const a = k < 0.5 ? 1 : Math.max(0, (1 - k) / 0.5);
        const w = Math.min(r * 2.5, 360);
        ctx.save(); ctx.translate(q.x, q.y + (o.dy || 0)); ctx.scale(1, sy);
        soft(ctx, 0, 0, r * 0.82, hexRgb(color), 0.075 * a);
        tex(ctx, 'ring', INK, 0, 0, w, w, k * 0.5 + (o.rot0 || 0), a * 0.92);
        tex(ctx, 'ring', color, 0, 0, w * 0.96, w * 0.96, k * 0.5 + (o.rot0 || 0), a * 0.36, 'screen');
        if (o.rings && o.rings > 1) tex(ctx, 'ring', col2, 0, 0, w * 0.66, w * 0.66, -k * 0.7, a * 0.34, 'screen');
        ctx.restore();
      }
    });
  };

  /* 바닥 문양 → 먹으로 그린 원 + 먹봇 */
  FX.sigil = function (p, o) {
    o = o || {};
    const color = o.color || '#ffd98a', col2 = o.color2 || o.color || '#ffffff';
    const R = o.maxR || 110, life = o.life || 820, spin = o.spin == null ? 1.1 : o.spin;
    const t0 = performance.now() + (o.delay || 0);
    FX.add({
      t0: t0, life: life, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const e = 1 - Math.pow(1 - Math.min(1, k * 3.4), 3); const rr = R * (0.2 + 0.8 * e);
        const a = k < 0.6 ? 1 : Math.max(0, (1 - k) / 0.4);
        ctx.save(); ctx.translate(q.x, q.y + (o.dy || 14)); ctx.scale(1, o.sy || 0.42); ctx.rotate((o.rot0 || 0) + k * spin);
        soft(ctx, 0, 0, rr * 0.9, hexRgb(color), 0.22 * a);
        tex(ctx, 'ring', INK, 0, 0, rr * 2.6, rr * 2.6, 0, a * 0.95);
        tex(ctx, 'ring', color, 0, 0, rr * 2.35, rr * 2.35, 0.4, a * 0.7, 'screen');
        tex(ctx, 'splat', INK2, 0, 0, rr * 1.05, rr * 1.05, 0.8, a * 0.42);
        tex(ctx, 'ring', col2, 0, 0, rr * 1.5, rr * 1.5, -0.3, a * 0.34, 'screen');
        ctx.restore();
      }
    });
  };

  /* 기 모으기 → 먹 소용돌이 + 먹 점 */
  FX.charge = function (p, color, ms, size) {
    const col = color || '#ffe1a0'; const m = Math.max(40, ms || 260), sz = size || 28;
    const t0 = performance.now();
    FX.add({
      t0: t0, life: m + 150, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const tt = k * (m + 150); const prog = Math.min(1, tt / m);
        const a = prog < 1 ? 1 : Math.max(0, 1 - (tt - m) / 150);
        const fx = (isFinite(q.fx) ? q.fx : q.x), fy = (isFinite(q.fy) ? q.fy : q.y + 40);
        ctx.save(); ctx.globalAlpha = a;
        soft(ctx, q.x, q.y, sz * (2.4 - 0.8 * prog), hexRgb(col), 0.26);
        ctx.restore();
        /* 발밑 먹 소용돌이 */
        ctx.save(); ctx.translate(fx, fy); ctx.scale(1, 0.40);
        tex(ctx, 'vortex', INK, 0, 0, sz * 3.0 * (0.5 + 0.5 * prog), sz * 3.0 * (0.5 + 0.5 * prog), prog * 3.2, 0.85 * a);
        tex(ctx, 'vortex', col, 0, 0, sz * 2.6 * (0.5 + 0.5 * prog), sz * 2.6 * (0.5 + 0.5 * prog), -prog * 2.6, 0.34 * a, 'screen');
        tex(ctx, 'ring', INK, 0, 0, sz * 3.4, sz * 3.4, 0.4 + prog, 0.8 * a);
        ctx.restore();
        /* 위로 모여드는 먹 티끌 */
        for (let i = 0; i < 9; i++) {
          const ang = i * 0.698 + prog * 2.2 + (sz * 0.1);
          const d = (1 - prog) * sz * 2.4 + 8;
          const px = fx + Math.cos(ang) * d, py = fy + Math.sin(ang) * d * 0.4 - (1 - prog) * sz * 1.6;
          inkBlot(ctx, px, py, 1.4 + (i % 3) * 1.1, a * 0.9, i % 3 === 0 ? col : INK);
        }
      }
    });
  };

  /* 빛 번쩍 → 옅은 먹 안개 번짐으로 약화 */
  FX.flash = function (p, color, r, life) {
    const col = hexRgb(color || '#ffe1a0'); const t0 = performance.now(); const R = r || 70, L = life || 340;
    FX.add({
      t0: t0, life: L, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const a = k < 0.22 ? k / 0.22 : Math.max(0, 1 - (k - 0.22) / 0.78);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        soft(ctx, q.x, q.y, R * (0.7 + 0.55 * k), col, 0.42 * a);
        ctx.restore();
        tex(ctx, 'splat', INK, q.x, q.y, R * (1.6 + 1.5 * k), R * (1.6 + 1.5 * k), 0.2, 0.42 * a);
      }
    });
  };

  /* 붓 자국 베기 */
  FX.slash = function (p, o) {
    o = o || {}; const color = o.color || '#fff1d0';
    const len = o.len || 130, life = o.life || 390, ang = o.angle || 0;
    const t0 = performance.now() + (o.delay || 0);
    FX.add({
      t0: t0, life: life, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const sw = Math.min(1, k * 2.8); const a = k < 0.45 ? 1 : Math.max(0, (1 - k) / 0.55);
        const w = len * 2.35;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang); ctx.scale(0.35 + 0.65 * sw, 1);
        tex(ctx, 'slash', INK, 0, 0, w, w * 0.56, 0, a * 0.96);
        tex(ctx, 'slash', color, 0, -2, w * 0.94, w * 0.52, 0, a * 0.5, 'screen');
        ctx.restore();
      }
    });
  };
  FX.claw = function (p, o) {
    o = o || {};
    const color = o.color || '#ff9a5c';
    for (let i = 0; i < 3; i++) FX.slash(p, { color: i === 1 ? '#f3ead4' : color, angle: (o.angle != null ? o.angle : -0.5) + i * 0.34, len: 150, life: 420, delay: i * 55 });
  };

  /* 먹봇 튀김 (원형 파티클 대체) */
  FX.sparks = function (p, o) {
    o = o || {};
    const n = o.n || 14; const cols = o.colors || ['#ffe6a0']; const spMax = o.sp || 5.2, life0 = o.life || 560;
    const ps = [];
    for (let i = 0; i < n; i++) {
      const full = (o.ang == null);
      const an = full ? Math.random() * 6.283 : o.ang + (Math.random() - 0.5) * (o.spread || 1.0);
      const s = (0.35 + Math.random() * 0.65) * spMax;
      ps.push({ vx: Math.cos(an) * s, vy: Math.sin(an) * s - (o.up != null ? o.up : 0.9), life: life0 * (0.6 + Math.random() * 0.5), col: cols[i % cols.length], r: (o.size || 3) * (0.7 + Math.random() * 1.0), ink: i % 3 !== 0, rot: Math.random() * 6.28 });
    }
    const g = o.g == null ? 0.11 : o.g; const t0 = performance.now() + (o.delay || 0);
    FX.add({
      t0: t0, life: life0, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const tt = k * life0 / 16.67;
        for (const pt of ps) {
          const kk = Math.min(1, (k * life0) / pt.life); if (kk >= 1) continue;
          const px = q.x + pt.vx * tt, py = q.y + pt.vy * tt + g * tt * tt * 0.5;
          if (pt.ink) inkBlot(ctx, px, py, pt.r * (1 - kk * 0.4), (1 - kk) * 0.95, INK);
          else {
            ctx.save(); ctx.globalCompositeOperation = 'screen';
            soft(ctx, px, py, pt.r * 2.6, hexRgb(pt.col), (1 - kk) * 0.85);
            ctx.restore();
            inkBlot(ctx, px, py, pt.r * 0.55, (1 - kk), pt.col);
          }
        }
      }
    });
  };

  /* 비행체: 부적(종이 그대로) · 화살(먹 획) · 깃(먹) · 불꽃(먹불) */
  FX.flight = function (from, to, dur, o) {
    o = o || {}; const shape = o.shape || 'card'; const color = o.color || '#ffe1a0';
    const t0 = performance.now(), hold = o.hold != null ? o.hold : 130, life = dur + hold, sc = o.scale || 1;
    FX.add({
      t0: t0, life: life, draw(ctx, k, t) {
        const f = V(from), gg = V(to); if (!f || !gg) return;
        const el = k * life; const u = Math.min(1, el / dur);
        const ang = Math.atan2(gg.y - f.y, gg.x - f.x);
        const x = f.x + (gg.x - f.x) * u, y = f.y + (gg.y - f.y) * u;
        const fade = u < 1 ? 1 : Math.max(0, 1 - (el - dur) / hold);
        ctx.globalAlpha = fade;
        if (shape === 'card') {
          tex(ctx, 'talisman', '#fff', x, y, 30 * sc, 84 * sc, ang + 1.57, fade);
          /* 먹 꼬리 */
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang); tex(ctx, 'slash', INK, -46, 0, 96, 40, 0, 0.55 * fade); ctx.restore();
          return;
        }
        if (u >= 1) return;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        if (shape === 'arrow') {
          tex(ctx, 'slash', INK, -8, 0, 130 * sc, 52 * sc, 0, 0.95);
          tex(ctx, 'slash', color, -4, 0, 120 * sc, 46 * sc, 0, 0.65, 'screen');
        } else if (shape === 'feather') {
          tex(ctx, 'slash', INK, -4, 0, 92 * sc, 46 * sc, 0, 0.9);
          tex(ctx, 'slash', color, 0, -3, 84 * sc, 40 * sc, 0, 0.7, 'screen');
        } else if (shape === 'flame' || shape === 'ghost') {
          ctx.rotate(-ang);
          tex(ctx, 'flame', INK, 0, 0, 54 * sc, 74 * sc, Math.sin(t * 0.02) * 0.08, 0.95);
          ctx.globalCompositeOperation = 'screen';
          tex(ctx, 'flame', color, 0, 4, 42 * sc, 58 * sc, Math.cos(t * 0.017) * 0.1, 0.44, 'screen');
          ctx.globalCompositeOperation = 'source-over';
        } else {
          tex(ctx, 'burst', INK, 0, 0, 66 * sc, 66 * sc, t * 0.004, 0.95);
          ctx.globalCompositeOperation = 'screen';
          tex(ctx, 'slash', color, 0, 0, 80 * sc, 34 * sc, 0, 0.6, 'screen');
        }
        ctx.restore();
      }
    });
    window.__v22LastShot = { at: Date.now(), shape: shape, color: color, style: 'ink', dur: dur };
    return;
  };

  /* 먹 소용돌이 */
  FX.vortex = function (p, o) {
    o = o || {}; const color = o.color || '#ffd98a', R = o.r || 96, life = o.life || 760, dir = o.dir || 1, sy = o.sy || 0.86;
    const t0 = performance.now() + (o.delay || 0);
    FX.add({
      t0: t0, life: life, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const a = k < 0.2 ? k / 0.2 : (k > 0.75 ? Math.max(0, (1 - k) / 0.25) : 1);
        ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, sy);
        tex(ctx, 'vortex', INK, 0, 0, R * 2.5, R * 2.5, dir * k * 5, 0.9 * a);
        tex(ctx, 'vortex', color, 0, 0, R * 2.15, R * 2.15, dir * k * 5 + 0.5, 0.36 * a, 'screen');
        ctx.restore();
      }
    });
  };

  /* 솟는 빛줄기 → 위로 뻗는 먹 획 */
  FX.rays = function (p, o) {
    o = o || {}; const color = o.color || '#ffd98a', life = o.life || 880, H = o.h || 120;
    const t0 = performance.now() + (o.delay || 0);
    FX.add({
      t0: t0, life: life, draw(ctx, k) {
        const q = V(p); if (!q) return;
        const a = k < 0.22 ? k / 0.22 : Math.max(0, (1 - k) / 0.78);
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        soft(ctx, q.x, q.y - 16, 54, hexRgb(color), 0.28 * a);
        for (let i = 0; i < 6; i++) {
          const dx = (i - 2.5) * 17 + Math.sin(i * 2.1) * 4;
          const rise = (k * 1.4 + i * 0.15) % 1;
          tex(ctx, 'slash', i % 2 ? color : '#f3ead4', q.x + dx, q.y + 14 - rise * H - 30, 20, 96, -Math.PI / 2 + (i - 2.5) * 0.04, (0.66 - rise * 0.4) * a, 'screen');
        }
        ctx.restore();
        tex(ctx, 'ring', INK, q.x, q.y + 18, 150, 150, k * 0.6, a * 0.6);
      }
    });
  };

  /* 얼음 창 → 먹으로 그은 창 */
  FX.iceSpears = function (from, to, dur, o) {
    o = o || {}; const n = o.n || 3;
    for (let i = 0; i < n; i++) {
      const dy = (i - (n - 1) / 2) * 22;
      FX.add({
        t0: performance.now() + i * 46 + (o.delay || 0), life: dur + 140, draw(ctx, k) {
          const f = V(from), gg = V(to); if (!f || !gg) return;
          const u = Math.min(1, k * (dur + 140) / dur);
          const x = f.x + (gg.x - f.x) * u, y = f.y + (gg.y - f.y) * u + dy * (1 - u * 0.6);
          const ang = Math.atan2(gg.y - f.y, gg.x - f.x);
          const a = u < 1 ? 1 : Math.max(0, 1 - (k - dur / (dur + 140)) / 0.14);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          tex(ctx, 'slash', '#0b1622', -6, 0, 120, 46, 0, 0.9 * a);
          tex(ctx, 'slash', '#bfe4ff', -2, 0, 112, 40, 0, 0.8 * a, 'screen');
          ctx.restore();
        }
      });
    }
  };

  /* =================================================================
     3) 전투 먹 오버레이 + 마을 먹 안개 DOM
     ================================================================= */
  function ensureBattleInk() {
    try {
      const scr = document.getElementById('scr-battle'); if (!scr) return;
      if (scr.querySelector('.v23-bt-ink')) return;
      const d = document.createElement('div'); d.className = 'v23-bt-ink'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<i class="v23-streak"></i><i class="v23-streak s2"></i><i class="v23-streak s3"></i><i class="v23-fog"></i><i class="v23-fog f2"></i>';
      scr.appendChild(d);
    } catch (e) { }
  }
  function v23Tick() { ensureBattleInk(); }
  try {
    document.addEventListener('DOMContentLoaded', v23Tick);
    setTimeout(v23Tick, 60); setTimeout(v23Tick, 600);
    const _ss = window.showScreen;
    if (typeof _ss === 'function') { window.showScreen = function (n) { try { ensureBattleInk(); } catch (e) { } return _ss.apply(this, arguments); }; }
    setInterval(v23Tick, 1500);
  } catch (e) { }

  /* =================================================================
     4) 모션 개선 — 평타=한 걸음 내딛고 팔·무기 뻗기 · 스킬=모으기→발동→복귀
        (Battle3D.computePose 뒤에 캐릭터별 시그니처 자세를 얹는다)
     ================================================================= */
  function installMotion() {
    const B3 = window.Battle3D; if (!B3 || B3._v23Motion) return;
    const _cast = B3.cast, _pose = B3.computePose;
    B3.cast = function (u, kind) {
      const r = _cast.call(this, u, kind);
      try { const a = this.actorOf(u); if (a) { a.v23Cast = { kind: kind, t0: performance.now(), key: (u && u.charId) || a.key }; } } catch (e) { }
      return r;
    };
    B3.computePose = function (a, dt, sec, t, now, ctx) {
      const P = _pose.call(this, a, dt, sec, t, now, ctx);
      try {
        if (ctx && ctx.frozen) return P;
        const c = a.v23Cast; if (!c) return P;
        const key = c.key || a.key, kind = c.kind || 'basic';
        const dur = kind === 'basic' ? 640 : 880;
        const ck = (now - c.t0) / dur;
        if (ck > 1.35) { return P; }
        const s2 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
        const wind = s2(ck / 0.28) * (1 - s2((ck - 0.28) / 0.30));       /* 모으기: 뒤로 젖힘 */
        const hit = s2((ck - 0.30) / 0.16) * (1 - s2((ck - 0.52) / 0.42)); /* 발동: 앞으로 뻗음 */
        const B0 = P.bones;
        /* 평타: 한 걸음 내딛으며 팔·무기를 뻗는 한 번의 동작 */
        if (kind === 'basic') {
          P.push += hit * 0.26 - wind * 0.08;
          P.pitch += hit * 0.10 - wind * 0.05;
          P.y += hit * 0.025;
          B0.Spine = [hit * 0.12 - wind * 0.05, -hit * 0.22 + wind * 0.14, 0];
          B0.RightArm = [0, wind * 0.22 - hit * 0.72, wind * 0.42 - hit * 1.08];
          B0.RightForeArm = [0, wind * 0.12 - hit * 0.30, 0];
          B0.LeftArm = [0, -wind * 0.12 + hit * 0.30, -wind * 0.18 + hit * 0.34];
          return P;
        }
        /* 스킬: 캐릭터별 시그니처 */
        if (key === 'akatsuki') {
          /* 자목동자 — 오른팔을 앞으로 뻗어 움켜쥐는 지옥의 손 */
          if (kind !== 'skill') return P;
          P.push += hit * 0.16 - wind * 0.10;
          P.pitch += hit * 0.12 - wind * 0.10;
          P.y += hit * 0.05 - wind * 0.03;
          B0.Spine = [hit * 0.16 - wind * 0.12, wind * 0.22 - hit * 0.34, hit * 0.06];
          B0.Spine2 = [hit * 0.10, wind * 0.12 - hit * 0.18, 0];
          B0.Neck = [hit * 0.04, 0, 0];
          B0.Head = [-wind * 0.06 + hit * 0.10, -wind * 0.14 + hit * 0.18, 0];
          B0.RightArm = [0, wind * 0.30 - hit * 1.18, wind * 0.95 - hit * 0.98];
          B0.RightForeArm = [0, 0, wind * 0.55 - hit * 0.22];
          B0.RightHand = [0, 0, wind * 0.30 - hit * 0.95];       /* 쥐어짐 */
          B0.LeftArm = [0, -wind * 0.18 + hit * 0.30, -wind * 0.72 + hit * 0.46];
          B0.LeftForeArm = [0, 0, -wind * 0.30 + hit * 0.20];
          return P;
        }
        if (key === 'hiromasa') {
          /* 히로마사 — 활시위를 당겼다 놓는 자세 */
          P.push += hit * 0.10 - wind * 0.04;
          P.pitch += -wind * 0.04 + hit * 0.08;
          B0.Spine = [-wind * 0.05 + hit * 0.10, wind * 0.30 - hit * 0.36, 0];
          B0.Head = [0, -wind * 0.22 + hit * 0.26, 0];
          B0.LeftArm = [0, wind * 0.15 - hit * 0.85, -1.15 * (wind * 0.8 + hit * 0.35)];
          B0.RightArm = [0, -wind * 0.5 + hit * 0.5, wind * 0.9 - hit * 0.55];
          B0.RightForeArm = [0, 0, wind * 0.9 - hit * 0.4];
          return P;
        }
        if (key === 'kagura') {
          /* 카구라 — 팔을 펼쳐 돌며 나비를 보내는 춤 */
          P.yaw += wind * 0.28 - hit * 0.34;
          P.y += hit * 0.06;
          P.roll += -wind * 0.06 + hit * 0.08;
          B0.Spine = [hit * 0.08, wind * 0.26 - hit * 0.30, wind * 0.05];
          B0.Head = [0, wind * 0.18 - hit * 0.22, 0];
          B0.RightArm = [0, wind * 0.2 - hit * 0.55, wind * 1.2 - hit * 0.7];
          B0.LeftArm = [0, -wind * 0.2 + hit * 0.55, -wind * 1.2 + hit * 0.7];
          B0.RightForeArm = [0, 0, wind * 0.3 - hit * 0.2];
          B0.LeftForeArm = [0, 0, -wind * 0.3 + hit * 0.2];
          return P;
        }
        if (key === 'ubume') {
          /* 고획조 — 날개(소매)를 크게 펼쳐 내리치는 일격 */
          P.push += hit * 0.2 - wind * 0.06;
          P.pitch += hit * 0.14 - wind * 0.08;
          B0.Spine = [hit * 0.14, wind * 0.30 - hit * 0.42, 0];
          B0.RightArm = [0, wind * 0.5 - hit * 1.05, wind * 1.1 - hit * 1.25];
          B0.RightForeArm = [0, 0, wind * 0.4 - hit * 0.3];
          B0.LeftArm = [0, -wind * 0.4 + hit * 0.7, -wind * 1.0 + hit * 1.15];
          return P;
        }
        if (key === 'tenmaru') {
          /* 다이텐구 — 부채를 크게 펼쳐 바람을 일으킨다 */
          P.push += hit * 0.12 - wind * 0.06;
          P.pitch += hit * 0.06 - wind * 0.06;
          P.y += hit * 0.04;
          B0.Spine = [hit * 0.10 - wind * 0.06, wind * 0.26 - hit * 0.32, 0];
          B0.RightArm = [0, wind * 0.35 - hit * 1.0, wind * 1.25 - hit * 0.85];
          B0.RightForeArm = [0, 0, wind * 0.35 - hit * 0.15];
          B0.LeftArm = [0, -wind * 0.25 + hit * 0.45, -wind * 0.9 + hit * 0.7];
          return P;
        }
        if (key === 'mio') {
          /* 삼미호 — 손톱을 세워 앞으로 할퀴는 자세 */
          P.push += hit * 0.24 - wind * 0.08;
          P.pitch += hit * 0.1 - wind * 0.05;
          P.roll += wind * 0.05 - hit * 0.07;
          B0.Spine = [hit * 0.12, wind * 0.34 - hit * 0.44, 0];
          B0.RightArm = [0, wind * 0.4 - hit * 1.0, wind * 0.9 - hit * 0.95];
          B0.RightForeArm = [0, 0, wind * 0.5 - hit * 0.15];
          B0.LeftArm = [0, -wind * 0.2 + hit * 0.35, -wind * 0.7 + hit * 0.65];
          return P;
        }
        if (key === 'zashiki') {
          /* 좌부동자 — 두 손을 앞으로 내밀어 도깨비불을 보낸다 */
          P.push += hit * 0.18 - wind * 0.06;
          P.y += hit * 0.07;
          B0.Spine = [hit * 0.08, wind * 0.14 - hit * 0.18, 0];
          B0.RightArm = [0, wind * 0.2 - hit * 0.85, wind * 0.8 - hit * 0.55];
          B0.LeftArm = [0, -wind * 0.2 + hit * 0.85, -wind * 0.8 + hit * 0.55];
          B0.RightForeArm = [0, 0, wind * 0.3 - hit * 0.15];
          B0.LeftForeArm = [0, 0, -wind * 0.3 + hit * 0.15];
          return P;
        }
        if (key === 'yama') {
          /* 산토끼 — 폴짝 뛰어 내리치는 망치 */
          P.y += Math.sin(Math.min(1, ck / 0.6) * Math.PI) * 0.24;
          P.pitch += hit * 0.14 - wind * 0.06;
          P.push += hit * 0.14;
          B0.RightArm = [0, wind * 0.3 - hit * 0.9, wind * 1.2 - hit * 1.3];
          B0.LeftArm = [0, -wind * 0.2 + hit * 0.4, -wind * 0.6 + hit * 0.8];
          return P;
        }
        return P;
      } catch (e) { return P; }
    };
    B3._v23Motion = true;
    window.__v23Motion = { installed: true, at: Date.now() };
  }
  try { installMotion(); } catch (e) { console.warn('v23 motion', e); }
  setTimeout(function () { try { installMotion(); } catch (e) { } }, 1200);

  /* ---------- 공개 API ---------- */
  V23.ink = {
    version: '2.3',
    loaded: function () { return Object.keys(TEX).length; },
    textures: function () { return TEXSRC; },
    inkFX: true,
    hellHand: function (p, o) { FX.giantHand(p, o); return window.__v23HellHand; }
  };
  loadTex();
  try { if (window.V22) { V22.ink = V23.ink; } } catch (e) { }
})();

/* =====================================================================
   도담록 v2.3 — PART 2 · 스킬 연출 UI (원작 전투 화면 구성)
   · 풀컬러 스킬 메달(금테 원형) · 시전자 머리 위 금테 스킬명 판
   · 우측 대형 스킬 컷인 일러 · 적 HP 숫자·해골 표식
   ===================================================================== */
(function v23BattleUI() {
  'use strict';
  const V23 = window.V23 = window.V23 || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 1) 풀컬러 스킬 메달 아트 ---------- */
  const MEDAL_ART = {
    sira:     { basic: 'sk_talisman_hit', skill: 'sk_metsu', skill2: 'sk_guard', ult: 'sk_guard' },
    yukino:   { basic: 'sk_snowball', skill: 'sk_blizzard', ult: 'sk_el_ice' },
    kohaku:   { basic: 'sk_foxfire', skill: 'sk_fox_dance', ult: 'sk_el_fire' },
    tenmaru:  { basic: 'sk_el_wind', skill: 'sk_el_wind', ult: 'sk_el_wind' },
    akatsuki: { basic: 'sk_el_dark', skill: 'sk_hellhand', ult: 'sk_el_dark' },
    hiromasa: { basic: 'sk_el_slash', skill: 'sk_el_slash', ult: 'sk_el_wind' },
    kagura:   { basic: 'sk_el_talisman', skill: 'sk_el_fire', ult: 'sk_el_talisman' },
    ubume:    { basic: 'sk_el_slash', skill: 'sk_el_slash', ult: 'sk_el_wind' },
    mio:      { basic: 'sk_el_fire', skill: 'sk_el_fire', ult: 'sk_foxfire' },
    zashiki:  { basic: 'sk_foxfire', skill: 'sk_foxfire', ult: 'sk_el_heal' },
    yama:     { basic: 'sk_el_slash', skill: 'sk_el_slash', ult: 'sk_guard' },
    oni:      { basic: 'sk_el_slash', skill: 'sk_el_slash', ult: 'sk_el_fire' }
  };
  const _origEmblem = (typeof window.skillEmblemSvg === 'function') ? window.skillEmblemSvg : null;
  window.skillEmblemSvg = function (charId, key, sk) {
    try {
      let art = (MEDAL_ART[charId] && MEDAL_ART[charId][key]) || null;
      if (!art) {
        art = (typeof window.skillIconFor === 'function') ? window.skillIconFor(charId, key, sk) : null;
        if (art) art = String(art).replace(/^assets\//, '').replace(/\.png.*$/, '');
      }
      if (art) {
        const fallback = _origEmblem ? _origEmblem(charId, key, sk) : '';
        return `<img class="v23-emblem" src="assets/${art}.png" alt="" draggable="false" data-emblem="${esc(charId)}-${esc(key)}">` + `<span class="v23-emblem-fb" style="display:none">${fallback}</span>`;
      }
    } catch (e) { }
    return _origEmblem ? _origEmblem(charId, key, sk) : '';
  };
  try { if (typeof skillEmblemSvg === 'function') skillEmblemSvg = window.skillEmblemSvg; } catch (e) { }

  /* ---------- 2) 스킬명 판 + 우측 컷인 일러 ---------- */
  const ACCENT = {
    sira: '#ffb24a', yukino: '#8fd8ff', kohaku: '#7ff0d4', tenmaru: '#6fb8ff', akatsuki: '#a877ff',
    hiromasa: '#ffd27a', kagura: '#ff7a6a', ubume: '#ffd9a0', mio: '#ff8ad0', zashiki: '#7fe4ff', yama: '#ffe08a', oni: '#ff7a4a'
  };
  function ensureCutin() {
    const scr = $('#scr-battle'); if (!scr) return null;
    let el = $('#v23Cutin', scr);
    if (!el) {
      el = document.createElement('div'); el.id = 'v23Cutin'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<i class="v23c-glow"></i><i class="v23c-frame"></i><img alt=""><i class="v23c-ink"></i><span class="v23c-name"></span>';
      scr.appendChild(el);
    }
    return el;
  }
  let cutinTimer = 0;
  window.showCutin = function (u, sk, isUlt) {
    try {
      const layer = $('#btFx');
      const name = (sk && sk.name) || '';
      const cid = (u && u.charId) || '';
      const def = (typeof CHARS !== 'undefined' && CHARS[cid]) || null;
      const col = ACCENT[cid] || '#ffc46a';
      /* 금테 스킬명 판 — 시전자 머리 위 */
      if (layer) {
        layer.querySelectorAll('.skill-badge').forEach(x => x.remove());
        const el = document.createElement('div');
        el.className = 'skill-badge v23-plate' + (isUlt ? ' ult' : '');
        /* 상자·태그 없이 붓글씨 스킬명만 (사용자: "그냥 지옥의손만 멋잇는 글씨로") */
        el.innerHTML = `<b>${esc(name)}</b>`;
        layer.appendChild(el);
        let px = 640, py = 168;
        try {
          const FX = window.V22 && V22.debug && V22.debug.V22FX;
          const A3 = (window.Battle3D && Battle3D.actorOf) ? Battle3D.actorOf(u) : null;
          if (A3 && A3.home && isFinite(A3.home.sx)) {
            /* 3D 캐릭터는 돌진(push) 중에도 자리(slot) 바로 위에 뜨게 — 시전자 머리 위 고정 */
            const hh = (u && u.slotCfg && u.slotCfg.h) ? u.slotCfg.h : 170;
            px = A3.home.sx; py = Math.max(110, A3.home.sy - hh * 1.07 - 26);
          } else if (FX && u) { const q = FX.tpos(u); if (q) { px = q.x; py = Math.max(110, (q.y - (q.h || 120) * 0.55) - 34); } }
        } catch (e) { }
        const w = Math.min(360, name.length * 34 + 30);
        /* 어느 슬롯의 캐릭터가 쓰든 항상 시전자 머리 바로 위에 — 화면 좌우 경계·상단 여백만 보정 */
        px = Math.max(w / 2 + 12, Math.min(1280 - w / 2 - 12, px));
        py = Math.max(74, py);
        el.style.left = px + 'px'; el.style.top = py + 'px';
        el.style.transform = 'translate(-50%,-100%)';
        setTimeout(() => { if (el.parentNode) el.remove(); }, 1400);
      }
      /* 우측 대형 컷인 일러 */
      const cu = ensureCutin();
      if (cu && def && def.img) {
        cu.style.setProperty('--v23c-col', col);
        const img = cu.querySelector('img'); img.onerror = () => { cu.classList.remove('show'); };
        img.src = def.img; img.alt = def.name || '';
        cu.querySelector('.v23c-name').textContent = name;
        cu.classList.remove('show'); void cu.offsetWidth; cu.classList.add('show');
        clearTimeout(cutinTimer);
        cutinTimer = setTimeout(() => { try { cu.classList.remove('show'); } catch (e) { } }, isUlt ? 1650 : 1400);
        window.__v23LastCutin = { char: cid, skill: name, at: Date.now() };
      }
    } catch (e) { console.warn('v23 cutin', e); }
  };
  try { if (typeof showCutin === 'function') showCutin = window.showCutin; } catch (e) { }

  /* ---------- 3) 적 HP 숫자 · 해골 표식 ---------- */
  const _refresh = (typeof window.refreshUnit === 'function') ? window.refreshUnit : null;
  if (_refresh) {
    const wrapped = function (u) {
      const r = _refresh.apply(this, arguments);
      try {
        if (!u || !u.el) return r;
        const plate = u.el.querySelector('.u-plate');
        if (!plate) return r;
        const hp = Math.max(0, Math.round(u.hp || 0));
        let num = plate.querySelector('.v23-hpnum');
        if (!num) {
          num = document.createElement('span'); num.className = 'v23-hpnum';
          plate.appendChild(num);
        }
        num.textContent = u.side === 'enemy' ? String(hp) : (hp + '/' + Math.round(u.maxHp || 0));
        num.dataset.hp = String(hp);
        if (u.side === 'enemy') {
          if (!plate.querySelector('.u-skull')) {
            const sk = document.createElement('span'); sk.className = 'u-skull'; sk.textContent = '☠';
            plate.insertBefore(sk, plate.firstChild);
          }
          u.el.classList.add('v23-hpnum-on');
        }
      } catch (e) { }
      return r;
    };
    try { refreshUnit = wrapped; window.refreshUnit = wrapped; } catch (e) { }
  }
  try {
    const _refreshAll = window.refreshAllUnits;
    if (typeof _refreshAll === 'function') {
      window.refreshAllUnits = function () { const r = _refreshAll.apply(this, arguments); try { if (typeof B !== 'undefined' && B) [...B.allies, ...B.enemies].forEach(x => { try { refreshUnit(x); } catch (e) { } }); } catch (e) { } return r; };
      refreshAllUnits = window.refreshAllUnits;
    }
  } catch (e) { }

  /* 설정 버전 설명 갱신 */
  try {
    const _patch = window.v23PatchSettings;
    setTimeout(function () {
      const el = document.querySelector('.v23-gver small');
      if (el) el.textContent = '이전 v2.2 → v2.3 · 지옥의 손 먹·보라 연출 재구축 · 스킬별 먹 이펙트 · 우측 스킬 컷인 일러 · 금테 스킬명 판 · 풀컬러 스킬 메달 · 스킬 선택 강조 · 적 HP 숫자 · 평타·스킬 모션 · v12 톤 12인 · 원작 초창기 식신';
    }, 1500);
  } catch (e) { }

  V23.battleUI = { medalArt: MEDAL_ART, cutin: ensureCutin, lastCutin: () => window.__v23LastCutin || null };
  window.V23BattleUI = V23.battleUI;
})();

/* =====================================================================
   도담록 v2.3 — PART 3 · 한 줄 대형(일렬 진형) + 상태 이상 아이콘
   ===================================================================== */
(function v23LineAndStatus() {
  'use strict';
  const V23 = window.V23 = window.V23 || {};

  /* ---------- 1) 원작식 2-3 진형 (전열 2 · 후열 3) ----------
     사용자 스케치(attachments/2027-01-02/1000028408…jpg)의 검은 동그라미 10개 = 발 위치 슬롯(1280×720 디자인 px):
       · 아군(왼쪽): 후열 3 = (160,450)·(338,482)·(464,538) / 전열 2 = (280,574)·(422,628)
       · 적군(오른쪽): 후열 3 = (662,302)·(760,322)·(856,350) / 전열 2 = (682,370)·(778,396) — v9 열린 평지 지평선 아래로 보정
     · 보스(boss:true)는 인원·등장 순서와 무관하게 적군 '후열 가운데' EB2(760,322)에 1.30배로 선다
     · 최하단 아군 슬롯 AF2(422,628)는 하단 도깨비불 UI(상단 y≈672) 위로 안전 여백 확보
  ---------------------------------------------------------------- */
  const F23_ALLY = {
    AF1: { x: 280, y: 574, h: 184, w: 132 },
    AB3: { x: 464, y: 538, h: 176, w: 132 },
    AB2: { x: 338, y: 482, h: 170, w: 126 },
    AB1: { x: 160, y: 450, h: 166, w: 122 },
    AF2: { x: 422, y: 628, h: 190, w: 136 }
  };
  const F23_ALLY_ORDER = ['AF1', 'AB3', 'AB2', 'AB1', 'AF2'];
  const F23_ENEMY = {
    /* 확정 배경(v9 열린 평지)의 지평선·안개 경계(y≈290) 아래로 살짝 내려 발을 평지에 붙인다 */
    EB1: { x: 662, y: 302, h: 150, w: 120 },
    EB2: { x: 760, y: 322, h: 156, w: 124 },   /* 후열 가운데 = 보스 자리 */
    EB3: { x: 856, y: 350, h: 162, w: 126 },
    EF1: { x: 682, y: 370, h: 166, w: 128 },
    EF2: { x: 778, y: 396, h: 172, w: 132 }
  };
  /* 보스가 없을 때 인원별 대표 슬롯(겹침 최소) / 보스가 있으면 보스는 EB2 고정,
     나머지는 EF1→EF2(전열 2)→EB3→EB1 순으로 채워 보스 앞을 가리지 않는다 */
  const F23_ENEMY_SUB = {
    1: ['EB2'],
    2: ['EF1', 'EF2'],
    3: ['EB1', 'EB2', 'EB3'],
    4: ['EB1', 'EB2', 'EB3', 'EF1'],
    5: ['EB1', 'EB2', 'EB3', 'EF1', 'EF2']
  };
  const F23_ENEMY_ORDER_BOSS = ['EF1', 'EF2', 'EB3', 'EB1'];
  function f23Slot(s) { return { x: s.x, y: s.y, h: s.h, w: s.w }; }
  function allyLine(n) {
    n = Math.max(1, Math.min(5, n || 1));
    const out = [];
    for (let i = 0; i < n; i++) out.push(f23Slot(F23_ALLY[F23_ALLY_ORDER[i]]));
    return out;
  }
  function enemyLine(list) {
    const arr = (list || []).slice(0, 5);
    const n = Math.max(1, arr.length);
    const out = new Array(n);
    let bi = -1;
    try { bi = arr.findIndex(u => u && u.boss); } catch (e) { bi = -1; }
    if (bi >= 0) {
      out[bi] = f23Slot(F23_ENEMY.EB2);
      out[bi].boss = true; out[bi].h = Math.round(out[bi].h * 1.30); out[bi].w = 160;
      let k = 0;
      for (let i = 0; i < n; i++) {
        if (out[i]) continue;
        out[i] = f23Slot(F23_ENEMY[F23_ENEMY_ORDER_BOSS[k++ % F23_ENEMY_ORDER_BOSS.length]]);
      }
    } else {
      const keys = F23_ENEMY_SUB[n] || F23_ENEMY_SUB[5];
      for (let i = 0; i < n; i++) out[i] = f23Slot(F23_ENEMY[keys[i]]);
    }
    return out;
  }
  try {
    window.allySlotsFor = function (n /*, formation */) { return allyLine(n); };
    allySlotsFor = window.allySlotsFor;
  } catch (e) { }
  try {
    window.enemySlots = function (list) { return enemyLine(list); };
    enemySlots = window.enemySlots;
  } catch (e) { }
  V23.lineFormation = { ally: allyLine, enemy: enemyLine };
  V23.formation23 = { ally: F23_ALLY, enemy: F23_ENEMY, allyOrder: F23_ALLY_ORDER, enemySub: F23_ENEMY_SUB, enemyOrderBoss: F23_ENEMY_ORDER_BOSS };

  /* ---------- 2) 상태 이상 아이콘 (타입별 고유 그림·색 + 남은 턴) ---------- */
  const S = 'viewBox="0 0 24 24" aria-hidden="true"';
  const ICON = {
    atkUp: `<svg ${S}><path d="M12 2.5l3.6 5.6H13v7.2h6.5L12 21.5 4.5 15.3H11V8.1H8.4z" fill="currentColor"/></svg>`,
    defUp: `<svg ${S}><path d="M12 2.4l7.8 2.8v6.2c0 4.8-3.2 8.8-7.8 10.6-4.6-1.8-7.8-5.8-7.8-10.6V5.2z" fill="currentColor" opacity=".92"/><path d="M12 6.4v10.4M8 11.2h8" stroke="#1a1206" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    spdUp: `<svg ${S}><path d="M13.5 2L4 13.6h5.6L8.6 22 20 9.6h-6.2z" fill="currentColor"/></svg>`,
    shield: `<svg ${S}><path d="M12 2.6l7.8 2.8v6c0 4.9-3.2 9-7.8 10.8-4.6-1.8-7.8-5.9-7.8-10.8V5.4z" fill="currentColor"/><path d="M12 6.6v10M8.4 10.4h7.2" stroke="#0e2238" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    atkDown: `<svg ${S}><path d="M12 21.5l3.6-5.6H13V8.7h6.5L12 2.5 4.5 8.7H11v7.2H8.4z" fill="currentColor"/></svg>`,
    defDown: `<svg ${S}><path d="M12 2.4l7.8 2.8v6.2c0 4.8-3.2 8.8-7.8 10.6-4.6-1.8-7.8-5.8-7.8-10.6V5.2z" fill="currentColor" opacity=".9"/><path d="M12 5.6l-4 6 3 2-2.6 4.4" fill="none" stroke="#1a1206" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    weak: `<svg ${S}><path d="M12 2.6l6 8.4h-3.4v3.4h-5.2V11H6z" fill="currentColor"/><path d="M12 21.4l-6-8.4h3.4v-3.4h5.2V13H18z" fill="currentColor" opacity=".55"/></svg>`,
    poison: `<svg ${S}><path d="M12 2.2c3.4 4.6 6.4 7.8 6.4 11.6a6.4 6.4 0 1 1-12.8 0C5.6 10 8.6 6.8 12 2.2z" fill="currentColor"/><circle cx="9.6" cy="14.4" r="1.3" fill="#1a0f26"/><circle cx="14.4" cy="14.4" r="1.3" fill="#1a0f26"/><path d="M9.8 18.1c1.4.9 3 .9 4.4 0" stroke="#1a0f26" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
    freeze: `<svg ${S}><g stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none"><path d="M12 2.4v19.2M3.7 7.2l16.6 9.6M20.3 7.2L3.7 16.8"/><path d="M9.2 4.2L12 6l2.8-1.8M9.2 19.8L12 18l2.8 1.8M4.6 10.4l2.5 1.3-.7 2.8M19.4 10.4L16.9 11.7l.7 2.8"/></g></svg>`,
    stun: `<svg ${S}><path d="M12 2.4l2.3 5.2 5.6.5-4.2 3.8 1.2 5.5L12 14.5 7.1 17.4l1.2-5.5L4.1 8.1l5.6-.5z" fill="currentColor"/><circle cx="5" cy="19.4" r="1.9" fill="currentColor" opacity=".85"/><circle cx="19" cy="19.4" r="1.9" fill="currentColor" opacity=".85"/></svg>`,
    silence: `<svg ${S}><path d="M4 9.4h3.4L12 5.2v13.6l-4.6-4.2H4z" fill="currentColor"/><path d="M15.4 9l4.8 6M20.2 9l-4.8 6" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>`
  };
  const CLS = { atkUp: 't-atkUp', defUp: 't-defUp', spdUp: 't-spdUp', shield: 't-shield', atkDown: 't-atkDown', defDown: 't-defDown', weak: 't-weak', poison: 't-poison', freeze: 't-freeze', stun: 't-stun', silence: 't-silence' };

  function paintStatus(u) {
    if (!u || !u.el) return;
    const bf = u.el.querySelector('.u-buffs'); if (!bf) return;
    const list = (u.statuses || []);
    if (!list.length) { if (bf.innerHTML) bf.innerHTML = ''; return; }
    const html = list.map(s => {
      const st = (typeof STATUS !== 'undefined' && STATUS[s.type]) || { name: s.type, kind: 'bad' };
      const svg = ICON[s.type] || ICON.weak;
      const nm = (st.name || s.type) + (isFinite(s.turns) && s.turns < 90 ? ' (' + s.turns + '턴)' : '');
      return `<span class="bf-ic bf-sq ${CLS[s.type] || 't-weak'}" data-st="${s.type}" title="${nm}" aria-label="${nm}">${svg}${isFinite(s.turns) && s.turns < 90 ? `<i class="bf-n">${s.turns}</i>` : ''}</span>`;
    }).join('');
    if (bf.dataset.v23 !== html) { bf.innerHTML = html; bf.dataset.v23 = html; }
    bf.dataset.v23n = String(list.length);
  }
  const _ref = window.refreshUnit;
  if (typeof _ref === 'function') {
    const wrapped = function (u) { const r = _ref.apply(this, arguments); try { paintStatus(u); } catch (e) { } return r; };
    window.refreshUnit = wrapped;
    try { refreshUnit = wrapped; } catch (e) { }
  }
  V23.statusIcon = { icon: ICON, paint: paintStatus };
  /* 전투 시작·턴 넘김 때 기존 유닛도 다시 칠한다 */
  try {
    const _ra = window.refreshAllUnits;
    if (typeof _ra === 'function') {
      window.refreshAllUnits = function () { const r = _ra.apply(this, arguments); try { if (typeof B !== 'undefined' && B) [...B.allies, ...B.enemies].forEach(paintStatus); } catch (e) { } return r; };
      refreshAllUnits = window.refreshAllUnits;
    }
  } catch (e) { }
})();

/* =====================================================================
   도담록 v2.3 — PART 4 · 가짜 월드 소식(SSR 전광판 시드) 제거
   혼자 하는 게임 — 남의 소환 전광판·가짜 플레이어 문구를 모두 지운다.
   ===================================================================== */
(function v23NoFakeWorldChat() {
  'use strict';
  try { localStorage.removeItem('dodamrok_world_chat_v14'); } catch (e) { }
  function scrub() {
    try {
      const tk = document.getElementById('cyTicker'); if (tk && tk.parentNode) tk.parentNode.removeChild(tk);
      const b = document.getElementById('btnWorldChat'); if (b && b.parentNode) b.parentNode.removeChild(b);
      /* 월드 채팅 모달이 열려 있으면 닫는다 */
      document.querySelectorAll('.overlay').forEach(ov => {
        const t = ov.querySelector('.panel-title');
        if (t && /월드 채팅/.test(t.textContent || '')) ov.classList.add('hidden');
      });
    } catch (e) { }
  }
  try { window.v14AnnounceSSR = function () { }; window.announceSSR = function () { }; } catch (e) { }
  try { window.openWorldChatV14 = function () { }; } catch (e) { }
  try {
    const mo = new MutationObserver(() => { if (document.getElementById('cyTicker') || document.getElementById('btnWorldChat')) scrub(); });
    mo.observe(document.body, { childList: true, subtree: true });
    scrub();
    setInterval(scrub, 700);
  } catch (e) { }
  window.__v23NoFakeChat = true;
})();

/* =====================================================================
   도담록 v2.3 — PART 5 · 자원·버튼 그림 아이콘 (한자 글자 대용 제거) + 자원 이름 통일
   ===================================================================== */
(function v23Icons() {
  'use strict';
  const SVG = {
    /* 금화 — 네모 구멍 뚫린 전통 황금 동전(원작 재화 아이콘) */
    gold: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="v23gGold" cx="36%" cy="26%" r="82%"><stop offset="0" stop-color="#fff6bc"/><stop offset=".42" stop-color="#ffd451"/><stop offset=".8" stop-color="#e39a22"/><stop offset="1" stop-color="#a85f0e"/></radialGradient></defs><circle cx="12" cy="12" r="10.1" fill="url(#v23gGold)" stroke="#4e2c06" stroke-width="1.5"/><circle cx="12" cy="12" r="7.7" fill="none" stroke="#8a5410" stroke-width="1.05" opacity=".8"/><rect x="9.15" y="9.15" width="5.7" height="5.7" rx=".8" fill="#2a1808" stroke="#f8e29a" stroke-width="1.15"/><path d="M5.6 8.6c1.3-2.5 3.5-3.8 6.1-4" fill="none" stroke="#fffbe0" stroke-width="1.35" stroke-linecap="round" opacity=".85"/><path d="M16.4 17.6c-1.4 1.2-3 1.8-4.8 1.8" fill="none" stroke="#8a4a08" stroke-width="1.2" stroke-linecap="round" opacity=".55"/></svg>',
    /* 곡옥 — 반짝이는 비취빛 콤마 모양 勾玉 */
    jade: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="v23gJade" x1="18%" y1="10%" x2="82%" y2="92%"><stop offset="0" stop-color="#d8ffef"/><stop offset=".34" stop-color="#63e8bb"/><stop offset=".72" stop-color="#20b894"/><stop offset="1" stop-color="#0a6c5c"/></linearGradient></defs><path d="M14.2 2.2c4.3 0 7.5 3.2 7.5 7.4 0 4.8-4.1 8.5-9 8.5-1.5 0-2.7 1-2.7 2.2 0 .9.5 1.5.5 2.1 0 .8-.7 1.4-1.6 1.4-2.9 0-5.2-2.4-5.2-5.7 0-2.9 1.7-4.9 4.4-5.8 2.8-.9 4.5-2.3 4.5-4.5 0-1.4-.4-2.5-.4-3.6 0-1.2.8-2 2-2z" fill="url(#v23gJade)" stroke="#053f35" stroke-width="1.5" stroke-linejoin="round"/><circle cx="15" cy="7.2" r="1.75" fill="#053f35"/><circle cx="14.4" cy="6.6" r=".62" fill="#d8ffef" opacity=".85"/><path d="M6.4 16.9c.5-1.3 1.5-2.2 2.7-2.7" fill="none" stroke="#eafff7" stroke-width="1.25" stroke-linecap="round" opacity=".75"/><path d="M12.2 3.6c2-.7 4.3-.4 5.9.8" fill="none" stroke="#f2fff9" stroke-width="1.15" stroke-linecap="round" opacity=".75"/></svg>',
    /* 초밥 — 흰 샤리 위 주황빛 연어/새우 초밥 */
    sushi: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="v23gSal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc08a"/><stop offset=".5" stop-color="#ff8b52"/><stop offset="1" stop-color="#df5228"/></linearGradient></defs><path d="M4.2 13.8c0-3 3.4-5.4 7.8-5.4s7.8 2.4 7.8 5.4v3.2c0 1.6-1.4 2.6-3 2.6H7.2c-1.6 0-3-1-3-2.6z" fill="#fffaf0" stroke="#6f5433" stroke-width="1.4"/><path d="M7.8 12.2c1.2-.8 2.6-1.2 4.2-1.2M8.6 15.2c1-.5 2-.8 3.2-.8" fill="none" stroke="#d8c4a4" stroke-width="1" stroke-linecap="round"/><path d="M3 13.1c.9-3.4 4.4-5.8 8.9-5.8s8 2.4 8.9 5.8c0 1.5-1.2 2.2-2.6 2.2-1.6 0-2.3-1-3.8-1s-2.1 1.3-4.4 1.3-3.1-1.3-4.5-1.3-2.7.6-2.5-1.2z" fill="url(#v23gSal)" stroke="#942f12" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.9 11.2c1.4-1.1 3.2-1.7 5.2-1.7" fill="none" stroke="#ffe0cc" stroke-width="1.25" stroke-linecap="round" opacity=".9"/><rect x="10.4" y="8.5" width="3.2" height="10.5" rx=".7" fill="#1f2c27" stroke="#0e1613" stroke-width=".6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.4" width="18" height="13.2" rx="2.2" fill="#ffe9b6" stroke="#8a5a1e" stroke-width="1.6"/><path d="M3.6 7l8.4 6 8.4-6" fill="none" stroke="#8a5a1e" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zm8.4 5.1l-1.9.4a6.7 6.7 0 0 1-.5 1.3l1.2 1.5-1.4 1.4-1.5-1.2a6.7 6.7 0 0 1-1.3.5l-.4 1.9h-2l-.4-1.9a6.7 6.7 0 0 1-1.3-.5l-1.5 1.2-1.4-1.4 1.2-1.5a6.7 6.7 0 0 1-.5-1.3l-1.9-.4v-2l1.9-.4a6.7 6.7 0 0 1 .5-1.3L6.2 8.4l1.4-1.4 1.5 1.2a6.7 6.7 0 0 1 1.3-.5l.4-1.9h2l.4 1.9a6.7 6.7 0 0 1 1.3.5l1.5-1.2 1.4 1.4-1.2 1.5a6.7 6.7 0 0 1 .5 1.3l1.9.4z" fill="currentColor"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.2a2.6 2.6 0 1 1-1.6-2.4V5.4l9-1.8v4l-7.4 1.5v9.1z" fill="currentColor"/><ellipse cx="7.4" cy="18.2" rx="3.2" ry="2.4" fill="currentColor"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.6h16a2 2 0 0 1 2 2v8.4a2 2 0 0 1-2 2h-8.6L7 21v-4H4a2 2 0 0 1-2-2V6.6a2 2 0 0 1 2-2z" fill="currentColor"/><circle cx="8" cy="10.8" r="1.4" fill="#2a1a0a"/><circle cx="12" cy="10.8" r="1.4" fill="#2a1a0a"/><circle cx="16" cy="10.8" r="1.4" fill="#2a1a0a"/></svg>',
    rank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="#ffe9b6" stroke="#8a5410" stroke-width="1.5"/><path d="M7 5H4.4a2.6 2.6 0 0 0 2.8 4.2M17 5h2.6a2.6 2.6 0 0 1-2.8 4.2" fill="none" stroke="#8a5410" stroke-width="1.5"/><path d="M12 14v3.2M8.6 20.4h6.8l-1-3.2h-4.8z" fill="#e0a440" stroke="#8a5410" stroke-width="1.4" stroke-linejoin="round"/></svg>'
  };
  function put(sel, svg) { const el = document.querySelector(sel); if (el && el.dataset.v23icon !== svg) { el.innerHTML = svg; el.dataset.v23icon = svg; } }
  function paint() {
    try {
      put('#chipGold .res-ic', SVG.gold); put('#chipJade .res-ic', SVG.jade); put('#chipSushi .res-ic', SVG.sushi);
      put('#btnRank .ic-rank', SVG.rank); put('#btnMail .ic-glyph', SVG.mail);
      put('#btnSettings .ic-glyph', SVG.gear);
      const snd = document.getElementById('soundIcon'); if (snd && !snd.querySelector('svg')) { snd.innerHTML = SVG.note; snd.style.display = 'flex'; snd.style.alignItems = 'center'; snd.style.justifyContent = 'center'; snd.style.width = '100%'; snd.style.height = '100%'; }
      const chatBtn = document.querySelector('#btnBattleChat'); if (chatBtn) chatBtn.style.display = 'none';
      /* 자원 이름 통일 */
      const cg = document.getElementById('chipGold'); if (cg) cg.title = '금화';
      const cj = document.getElementById('chipJade'); if (cj) cj.title = '곡옥';
      const cs = document.getElementById('chipSushi'); if (cs) cs.title = '기력';
      /* 주의: 예전엔 모든 .res-ic의 textContent를 비워 SVG까지 지워 빈 동그라미만 남았었다.
         이제 칩 3종에 넣은 SVG를 건드리지 않는다. */
      ['#chipGold .res-ic', '#chipJade .res-ic', '#chipSushi .res-ic'].forEach(sel => {
        const e = document.querySelector(sel); if (e) e.classList.remove('v23-ic-empty');
      });
    } catch (e) { }
  }
  try { paint(); setInterval(paint, 1200); document.addEventListener('DOMContentLoaded', paint); } catch (e) { }
  window.__v23Icons = SVG;
})();

/* =====================================================================
   도담록 v2.3 마무리 (v23k)
   PART 6 · 스킬 아이콘 고유화(12인×3 = 36종) · 마을 글자 라벨 제거 ·
            등불/표지판 그림 교체 · 마을 3D 식신(Village3D) · 종이 인형 3D
   ===================================================================== */
(function v23kFinish() {
  'use strict';
  const V23 = window.V23 = window.V23 || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const W = 3840, H = 720;      /* v2.3w: 2배 광폭 파노라마(중앙 1920 = 기존 정원, +960 오프셋) */
  const CX0 = 960;              /* 기존 1920 월드 → 새 3840 월드 오프셋 */

  /* ---------------- 1. 스킬 아이콘 고유 일러 (12인 × 3 = 36종) ---------------- */
  const SK23 = {
    sira:     { basic: 'sk23_sira_basic',     skill: 'sk23_sira_skill',     skill2: 'sk23_sira_skill2',     ult: 'sk23_sira_ult' },
    /* (참고) 아이콘 39종: 헤이안 심플·만화틱 — assets/sk23_*.png */
    yukino:   { basic: 'sk23_yukino_basic',   skill: 'sk23_yukino_skill',   ult: 'sk23_yukino_ult' },
    kohaku:   { basic: 'sk23_kohaku_basic',   skill: 'sk23_kohaku_skill',   ult: 'sk23_kohaku_ult' },
    tenmaru:  { basic: 'sk23_tenmaru_basic',  skill: 'sk23_tenmaru_skill',  ult: 'sk23_tenmaru_ult' },
    akatsuki: { basic: 'sk23_akatsuki_basic', skill: 'sk23_akatsuki_skill', ult: 'sk23_akatsuki_ult' },
    hiromasa: { basic: 'sk23_hiromasa_basic', skill: 'sk23_hiromasa_skill', skill2: 'sk23_hiromasa_skill2', ult: 'sk23_hiromasa_ult' },
    kagura:   { basic: 'sk23_kagura_basic',   skill: 'sk23_kagura_skill',   skill2: 'sk23_kagura_skill2',   ult: 'sk23_kagura_ult' },
    ubume:    { basic: 'sk23_ubume_basic',    skill: 'sk23_ubume_skill',    ult: 'sk23_ubume_ult' },
    mio:      { basic: 'sk23_mio_basic',      skill: 'sk23_mio_skill',      ult: 'sk23_mio_ult' },
    zashiki:  { basic: 'sk23_zashiki_basic',  skill: 'sk23_zashiki_skill',  ult: 'sk23_zashiki_ult' },
    yama:     { basic: 'sk23_yama_basic',     skill: 'sk23_yama_skill',     ult: 'sk23_yama_ult' },
    oni:      { basic: 'sk23_oni_basic',      skill: 'sk23_oni_skill',      ult: 'sk23_oni_ult' }
  };
  try {
    const _origIcon = window.skillIconFor;
    window.skillIconFor = function (charId, key, sk) {
      if (SK23[charId] && SK23[charId][key]) return 'assets/' + SK23[charId][key] + '.png';
      return _origIcon ? _origIcon.apply(this, arguments) : 'assets/sk_el_slash.png';
    };
    try { skillIconFor = window.skillIconFor; } catch (e) { }
    Object.keys(SK23).forEach(id => {
      const c = (typeof CHARS !== 'undefined') ? CHARS[id] : null; if (!c || !c.kit) return;
      Object.keys(SK23[id]).forEach(k => { if (c.kit[k]) c.kit[k].icon = 'assets/' + SK23[id][k] + '.png'; });
    });
    const art = V23.battleUI && V23.battleUI.medalArt;
    if (art) Object.keys(SK23).forEach(id => { if (!art[id]) art[id] = {}; Object.keys(SK23[id]).forEach(k => { art[id][k] = SK23[id][k]; }); });
  } catch (e) { console.warn('v23k skill icons', e); }

  /* ---------------- 1.5 전투 적 3D 모델 등록 (v2.6: 24인 v2 모델로 통일) ---------------- */
  /* 24종에 없는 순수 몹 + 흑세이메이 계열 + 마을 코하쿠만 기존 e_*.glb 유지 */
  const ENEMY_GLB = {
    e_karasu: 'assets/e_karasu.glb', e_kijo: 'assets/e_kijo.glb', e_yasha: 'assets/e_yasha.glb',
    e_higan: 'assets/e_higan.glb', e_orochi: 'assets/e_orochi.glb',
    kohaku_npc: 'assets/kohaku_npc.glb'
  };
  const ENEMY_MODEL_KEY = {
    /* v2.6 — 24인에 대응하는 적은 옛 e_*.glb 대신 새 v2 3D 모델 */
    e_oni: 'oni', e_ubume: 'ubume', e_aoandon: 'aoandon', e_hone: 'hone_onna', e_kuro: 'kuro_mujo',
    /* 24종에 없는 순수 몹은 기존 e_*.glb 유지 */
    e_karasu: 'e_karasu', e_kijo: 'e_kijo', e_yasha: 'e_yasha', e_higan: 'e_higan', e_orochi: 'e_orochi',
    /* 원작 챕터 보스 별칭 — 같은 모습의 24인 v2 모델(또는 기존 순수 몹)로 */
    e_nekomata: 'e_kijo', e_zashiki_b: 'zashiki', e_shotengu: 'e_karasu', e_uwo: 'ubume', e_aodokke: 'e_yasha',
    e_mugosa: 'hone_onna', e_yoho: 'aoandon', e_momoka: 'momo', e_manpa: 'mengpo', e_ibaraki_b: 'akatsuki',
    e_momiji: 'e_kijo', e_kuroseimei: 'kuro_mujo', e_yumiboss: 'ubume', e_butterfly: 'e_karasu', e_jiangshi: 'hone_onna',
    e_musou: 'kuro_mujo', e_yaobikuni: 'e_higan', e_final: 'kuro_mujo'
  };
  try { V23.enemyModelKey = function (ref) { return ENEMY_MODEL_KEY[ref] || null; }; } catch (e) { }
  try {
    if (typeof B3D_MODELS !== 'undefined') {
      Object.keys(ENEMY_GLB).forEach(k => { if (!B3D_MODELS[k]) B3D_MODELS[k] = { url: ENEMY_GLB[k], tint: 0xffffff }; });
    }
    if (typeof B3D_PERSONA !== 'undefined') {
      Object.keys(ENEMY_GLB).forEach(k => {
        if (!B3D_PERSONA[k]) B3D_PERSONA[k] = { move: 'walk', speed: 140, anim: 'walk', animScale: 0.9, stepPx: 60, hover: k === 'e_aoandon' ? 0.05 : 0, bobAmp: k === 'kohaku_npc' ? 0.025 : 0.052, bobFreq: k === 'kohaku_npc' ? 1.5 : 1.1, sway: 0.045, yawSway: 0.06, lean: 0.05, leanBreath: 0.02, rollBreath: 0.02, size: (k === 'e_orochi' ? 1.06 : k === 'kohaku_npc' ? 0.62 : 0.98) };
      });
    }
    const BT = window.Battle3D;
    if (BT && typeof BT.prepareModel === 'function' && !BT.__v23kDummyClip) {
      BT.__v23kDummyClip = true;
      const _prep = BT.prepareModel;
      BT.prepareModel = function (k, gltf) {
        const r = _prep.apply(this, arguments);
        try {
          const t = this.tpl && this.tpl[k];
          if (t && (!t.clips || !Object.keys(t.clips).length)) {
            t.clips = t.clips || {};
            t.clips.Walking = new THREE.AnimationClip('Walking', 1.0, []);
            t.clips.Walking._v23kDummy = true;   /* 실제 걷기 클립 없음 — 절차적 흔들림만 */
            t.idleT = 0;
          }
        } catch (e) { }
        return r;
      };
    }
    if (BT && typeof BT.keyFor === 'function' && !BT.__v23kKeyFor) {
      BT.__v23kKeyFor = true;
      const _keyFor = BT.keyFor;
      BT.keyFor = function (u) {
        try {
          if (u && u.side === 'enemy') {
            const ref = u.ref || '';
            const k = ENEMY_MODEL_KEY[ref];
            if (k && this.tpl && this.tpl[k]) return k;
            return null;
          }
        } catch (e) { }
        return _keyFor.apply(this, arguments);
      };
    }
  } catch (e) { console.warn('v23k enemy 3d register', e); }

  /* ---------------- 2. 마을 글자 라벨 제거 · 등불/표지판 그림 ---------------- */
  const HS = {
    hsExplore: { img: 'v23k_lant_explore.png', label: '탐험', ja: '探索' },
    hsSummon:  { img: 'v23k_lant_summon.png',  label: '소환', ja: '召喚' },
    hsVillage: { img: 'v23k_sign_village.png', label: '마을', ja: '村' }
  };
  function paintHotspots() {
    let ja = false; try { ja = !!(typeof state !== 'undefined' && state && state.lang === 'ja'); } catch (e) { }
    Object.keys(HS).forEach(id => {
      const b = document.getElementById(id); if (!b) return;
      b.classList.add('v23k-hs');
      if (b.dataset.v23art !== HS[id].img) {
        b.dataset.v23art = HS[id].img;
        b.innerHTML = '<img class="hs-art" src="assets/' + HS[id].img + '" alt="" draggable="false">';
      }
      const lb = ja ? HS[id].ja : HS[id].label;
      if (b.getAttribute('aria-label') !== lb) b.setAttribute('aria-label', lb);
      b.title = lb;
    });
  }
  function clearVillageLabels() {
    paintHotspots();
    try {
      const hint = document.getElementById('cySwipeHint'); if (hint) hint.textContent = '';
      const loc = document.getElementById('cyLoc'); if (loc) loc.textContent = '';
    } catch (e) { }
  }
  try { clearVillageLabels(); document.addEventListener('DOMContentLoaded', clearVillageLabels); setInterval(clearVillageLabels, 1500); } catch (e) { }
  try { document.addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('.v22-lang-opt') : null; if (b) setTimeout(paintHotspots, 150); }, true); } catch (e) { }

  /* ---------------- 3. Village3D — 마을 식신·코하쿠 3D ---------------- */
  const B3 = window.Battle3D;
  const V3D = {
    ready: false, active: false, renderer: null, scene: null, camera: null, canvas: null,
    actors: [], dolls: [], raf: 0, lastT: 0, texSoft: null, sig: '', built: 0,
    err: '', tplFail: [], lastFade: null
  };
  V23.village3d = V3D;

  function v3dSupported() {
    try { return !!(window.THREE && THREE.WebGLRenderer && B3); } catch (e) { return false; }
  }
  function v3dSoftTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  function v3dEnsure() {
    if (V3D.renderer) return true;
    if (!v3dSupported()) return false;
    try {
      const world = document.getElementById('cyWorld'); if (!world) return false;
      let c = document.getElementById('cy3dCanvas');
      if (!c) {
        c = document.createElement('canvas'); c.id = 'cy3dCanvas'; c.className = 'cy3d'; c.width = W; c.height = H;
        const cast = document.getElementById('cyCast');
        world.insertBefore(c, cast || null);
      }
      V3D.canvas = c;
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(W, H, false); r.setClearColor(0x000000, 0);
      r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.NoToneMapping;
      V3D.renderer = r;
      V3D.scene = new THREE.Scene();
      /* 3/4 사선 카메라 — 마을 길을 비스듬히 내려다보며 서 있는 원근감 */
      const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 120);
      cam.position.set(W / 2, 8.2, 15.2); cam.lookAt(W / 2, 1.25, -0.4);
      cam.updateMatrixWorld();
      V3D.camera = cam;
      V3D.texSoft = v3dSoftTex();
      const amb = new THREE.AmbientLight(0xffffff, 0.86); V3D.scene.add(amb);
      const dl = new THREE.DirectionalLight(0xfff1dc, 0.62); dl.position.set(-4, 9, 8); V3D.scene.add(dl);
      const rim = new THREE.DirectionalLight(0x9fd0ff, 0.28); rim.position.set(6, 4, -6); V3D.scene.add(rim);
      return true;
    } catch (e) { V3D.err = String(e && e.message || e); console.warn('village3d init', e); return false; }
  }
  function v3dProject(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(V3D.camera);
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
  }
  function v3dGround(sx, sy) {
    const v = new THREE.Vector3((sx / W) * 2 - 1, -((sy / H) * 2 - 1), 0.5).unproject(V3D.camera);
    const dir = v.sub(V3D.camera.position).normalize();
    const t = -V3D.camera.position.y / (dir.y || -1);
    return { x: V3D.camera.position.x + dir.x * t, z: V3D.camera.position.z + dir.z * t };
  }

  const YAW = {
    hero: Math.PI,
    hiromasa: -0.42, kagura: -0.55, sira: -0.35,
    feat: [-0.28, 0.30, -0.36], rest: [0.28, -0.30, 0.34, -0.26]
  };
  function figList() {
    const box = document.getElementById('cyCast'); if (!box) return [];
    const out = [];
    box.querySelectorAll('.cast-fig[data-cid]').forEach((el, i) => {
      const cid = el.dataset.cid || '';
      const wx = parseFloat(el.style.left) || 0;
      const wy = H - (parseFloat(el.style.bottom) || 0);
      const h = parseFloat(el.style.height) || 160;
      const kind = el.classList.contains('hero') ? 'hero' : el.classList.contains('side') ? 'side' : el.classList.contains('feat') ? 'feat' : 'rest';
      out.push({ el: el, key: cid, cid: cid, wx: wx, wy: wy, h: h, kind: kind, idx: i });
    });
    const koh = box.querySelector('.cy-kohaku');
    if (koh) {
      out.push({ el: koh, key: 'kohaku_npc', cid: 'kohaku', wx: parseFloat(koh.style.left) || 0, wy: H - (parseFloat(koh.style.bottom) || 0), h: parseFloat(koh.style.height) || 100, kind: 'npc', idx: 99 });
    }
    return out;
  }
  function yawFor(f, i, n) {
    if (f.kind === 'hero') return YAW.hero;
    if (f.kind === 'side') return (YAW[f.cid] != null) ? YAW[f.cid] : -0.4;
    if (f.kind === 'feat') return YAW.feat[i % YAW.feat.length] || -0.3;
    if (f.kind === 'rest') return YAW.rest[i % YAW.rest.length] || 0.28;
    if (f.kind === 'npc') return 0.0;
    return 0;
  }
  function disposeGroup(a) {
    try { if (a.root && a.root.parent) a.root.parent.remove(a.root); } catch (e) { }
    try { (a.mats || []).forEach(m => m.dispose && m.dispose()); (a.geos || []).forEach(g => g.dispose && g.dispose()); } catch (e) { }
  }
  function buildActors() {
    if (!V3D.scene) return;
    /* clear old */
    V3D.actors.forEach(disposeGroup); V3D.actors = [];
    const figs = figList();
    const B = B3; if (!B || !B.tpl) return;
    figs.forEach((f, i) => {
      const tpl = B.tpl[f.key];
      if (!tpl || !tpl.root) { V3D.tplFail.push(f.key); return; }
      const cfg = (typeof B3D_MODELS !== 'undefined' && B3D_MODELS[f.key]) ? B3D_MODELS[f.key] : { tint: 0xffffff };
      const model = b3dCloneSkinned(tpl.root);
      const mats = [], geos = [];
      model.traverse(o => {
        if (o.isMesh || o.isSkinnedMesh) {
          o.material = o.material.clone();
          o.material.color.setHex(cfg.tint || 0xffffff);
          o.material.toneMapped = false; o.material.skinning = true; o.frustumCulled = false; o.renderOrder = 2;
          mats.push(o.material);
        }
      });
      const root = new THREE.Group(); root.add(model); root.rotation.order = 'YXZ';
      const mixer = new THREE.AnimationMixer(model);
      const walkClip = tpl.clips.Walking || tpl.clips.Running || tpl.clips.mage_soell_cast || null;
      const runClip = tpl.clips.Running || null;
      const hasWalk = !!walkClip && !walkClip._v23kDummy;   /* 진짜 걷기 애니메이션이 있는 모델만 재생 */
      /* v2.6 — AnimationMixer 크로스페이드(대기 ↔ 걷기 ↔ 뛰기):
         · idle  : 걷기 클립의 다리 교차 프레임(idleT)에 멈춰 세워 둔 대기 자세(미세 호흡은 time 미세 진동)
         · walk  : Walking 클립 루프
         · run   : Running 클립 루프 */
      const acts = { idle: null, walk: null, run: null };
      if (hasWalk) {
        /* 같은 클립을 여러 action으로 쓸 때는 clipAction이 캐시로 같은 action을 돌려주므로 idle용은 클립을 복제한다 */
        const idleClip = (walkClip.clone ? walkClip.clone() : walkClip);
        acts.idle = mixer.clipAction(idleClip);
        acts.idle.setLoop(THREE.LoopRepeat, Infinity); acts.idle.play(); acts.idle.paused = true; acts.idle.time = tpl.idleT || 0;
        acts.idle.setEffectiveWeight(1);
        acts.walk = mixer.clipAction(walkClip);
        acts.walk.setLoop(THREE.LoopRepeat, Infinity); acts.walk.setEffectiveWeight(0); acts.walk.enabled = true;
        if (runClip && !runClip._v23kDummy) {
          const runC = (runClip === walkClip && runClip.clone) ? runClip.clone() : runClip;
          acts.run = mixer.clipAction(runC);
          acts.run.setLoop(THREE.LoopRepeat, Infinity); acts.run.setEffectiveWeight(0); acts.run.enabled = true;
        }
      } else {
        /* 정적 모델 — 클립 없이 절차적 호흡·둥실·스웨이 */
        const dummy = tpl.clips.Walking || walkClip;
        if (dummy) { acts.idle = mixer.clipAction(dummy); }
      }
      const action = acts.idle;
      /* 접지 그림자 + 달빛 드리운 그림자 */
      const shGeo = new THREE.PlaneGeometry(1, 1); geos.push(shGeo);
      const shMat = new THREE.MeshBasicMaterial({ map: V3D.texSoft, color: 0x1b1846, transparent: true, opacity: 0.46, depthWrite: false, toneMapped: false });
      const contact = new THREE.Mesh(shGeo, shMat); contact.rotation.x = -Math.PI / 2; contact.position.y = 0.012; contact.scale.set(1.22, 0.74, 1); root.add(contact); mats.push(shMat);
      const shMat2 = new THREE.MeshBasicMaterial({ map: V3D.texSoft, color: 0x1b1846, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
      const castSh = new THREE.Mesh(shGeo, shMat2); castSh.rotation.x = -Math.PI / 2; castSh.position.set(0.42, 0.008, -0.18); castSh.scale.set(1.75, 1.15, 1); root.add(castSh); mats.push(shMat2);
      V3D.scene.add(root);
      const a = {
        kind: f.kind, key: f.key, cid: f.cid, el: f.el, root: root, model: model, mats: mats, geos: geos,
        mixer: mixer, action: action, acts: acts, clip: walkClip, hasWalk: hasWalk, idleT: tpl.idleT || 0, time: tpl.idleT || 0,
        wx: f.wx, wy: f.wy, rx: null, ry: null, h: f.h, baseYaw: yawFor(f, i, figs.length), phase: i * 1.37 + 0.4, walking: false, facing: 1,
        slotYaw: (f.kind === 'side' ? -0.4 : 0), yawCur: null, yawT: 0, yawOff: 0, depth: 1, dirX: 0, dirY: -1, prevX: null, prevY: null, walkYaw: null,
        animState: 'idle', animSpeed: 0, animScale: 1, spd: 0, fadeCount: 0, crossFadeDur: 0.30, isStatic: !hasWalk
      };
      V3D.actors.push(a);
      try { f.el.classList.add('v23-3d'); } catch (e) { }
      /* 자유 배회 상태 이어받기(캐스트가 바뀌어도 위치 유지) */
      try { const st0 = roamInit(a, performance.now()); a.wx = st0.x; a.wy = st0.y; } catch (e) { }
      a.rx = a.wx; a.ry = a.wy; a.prevX = a.wx; a.prevY = a.wy;
    });
    /* 3D 모델이 없는 피규어는 2D 유지 */
    figs.forEach(f => { if (!V3D.actors.some(a => a.el === f.el)) { try { f.el.classList.remove('v23-3d'); } catch (e) { } } });
    V3D.built = V3D.actors.length;
    window.__v23kVillage3D = { actors: V3D.actors.map(a => ({ key: a.key, kind: a.kind, wx: Math.round(a.wx), wy: Math.round(a.wy), h: a.h })), built: V3D.built, at: Date.now() };
  }

  /* ---------- 3D 종이 인형 도우미 (우편·초밥·복주머니) ---------- */
  const DOLL_POS = { mail: { x: 1024 + CX0, y: 678 }, sushi: { x: 1074 + CX0, y: 678 }, gift: { x: 810 + CX0, y: 678 } };
  function makeMat(color) { return new THREE.MeshLambertMaterial({ color: color }); }
  function buildDoll(kind) {
    const G = new THREE.Group();
    const mats = [], geos = [];
    const M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); G.add(m); geos.push(geo); if (mats.indexOf(mat) < 0) mats.push(mat); return m; };
    const white = makeMat(0xfbf6ea), cream = makeMat(0xe7d5b2), red = makeMat(0xc8402e), gold = makeMat(0xeab54a), dark = makeMat(0x2a1c12), pink = makeMat(0xf2a0a0);
    const orange = makeMat(0xf08a4a), nori = makeMat(0x22302a);
    const bodyG = new THREE.ConeGeometry(0.30, 0.62, 16, 1); bodyG.translate(0, 0.31, 0);
    M(bodyG, white, 0, 0.02, 0).scale.set(1, 1, 0.82);
    /* collar (red V) */
    const colG = new THREE.ConeGeometry(0.15, 0.17, 12); M(colG, red, 0, 0.585, 0.03).scale.set(1, 1, 0.7);
    /* head */
    const headG = new THREE.SphereGeometry(0.19, 18, 14); const head = M(headG, white, 0, 0.76, 0); head.scale.set(1, 0.94, 0.95);
    /* red paper hat */
    const hatG = new THREE.ConeGeometry(0.15, 0.2, 12); M(hatG, red, 0, 0.99, -0.01);
    const knobG = new THREE.SphereGeometry(0.025, 8, 8); M(knobG, gold, 0, 1.1, -0.01);
    /* eyes + cheeks */
    const eyeG = new THREE.SphereGeometry(0.023, 8, 8); M(eyeG, dark, -0.065, 0.78, 0.172); M(eyeG, dark, 0.065, 0.78, 0.172);
    const chG = new THREE.SphereGeometry(0.02, 8, 8); M(chG, pink, -0.115, 0.72, 0.152); M(chG, pink, 0.115, 0.72, 0.152);
    /* arms */
    const armG = new THREE.CylinderGeometry(0.036, 0.042, 0.24, 8);
    const armL = M(armG, cream, -0.21, 0.47, 0.06); armL.rotation.z = 0.9; armL.rotation.x = 0.25;
    const armR = M(armG, cream, 0.21, 0.45, 0.1); armR.rotation.z = -0.75; armR.rotation.x = -0.45;
    /* item held in front */
    if (kind === 'mail') {
      const boxG = new THREE.BoxGeometry(0.30, 0.2, 0.035); const env = M(boxG, cream, 0, 0.42, 0.34); env.rotation.x = -0.22;
      const sealG = new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14); const seal = M(sealG, red, 0, 0.42, 0.365); seal.rotation.x = Math.PI / 2 - 0.22;
      const lineG = new THREE.BoxGeometry(0.22, 0.02, 0.01); const ln = M(lineG, red, 0, 0.36, 0.352); ln.rotation.x = -0.22;
    } else if (kind === 'sushi') {
      const riceG = new THREE.BoxGeometry(0.30, 0.12, 0.17); const rice = M(riceG, white, 0, 0.43, 0.35); rice.rotation.x = -0.14;
      const salG = new THREE.BoxGeometry(0.31, 0.045, 0.18); const sal = M(salG, orange, 0, 0.505, 0.35); sal.rotation.x = -0.14;
      const norG = new THREE.BoxGeometry(0.075, 0.17, 0.185); const nor = M(norG, nori, 0, 0.455, 0.35); nor.rotation.x = -0.14;
    } else {
      const bagG = new THREE.SphereGeometry(0.185, 18, 14); const bag = M(bagG, red, 0, 0.44, 0.36); bag.scale.set(1.1, 1.06, 0.86);
      const bandG = new THREE.TorusGeometry(0.175, 0.028, 8, 22); const band = M(bandG, gold, 0, 0.47, 0.36); band.rotation.x = Math.PI / 2 - 0.12;
      const tieG = new THREE.SphereGeometry(0.055, 10, 8); M(tieG, gold, 0, 0.64, 0.36);
    }
    /* halo + shadow */
    const haloG = new THREE.PlaneGeometry(0.9, 0.34); const haloM = new THREE.MeshBasicMaterial({ map: V3D.texSoft, color: 0xffdf9a, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const halo = new THREE.Mesh(haloG, haloM); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.015; G.add(halo); geos.push(haloG); mats.push(haloM);
    const shG = new THREE.PlaneGeometry(1, 1); const shM = new THREE.MeshBasicMaterial({ map: V3D.texSoft, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    const sh = new THREE.Mesh(shG, shM); sh.rotation.x = -Math.PI / 2; sh.position.set(0.22, 0.006, -0.1); sh.scale.set(0.95, 0.62, 1); G.add(sh); geos.push(shG); mats.push(shM);
    return { root: G, mats: mats, geos: geos, kind: kind, hop: 0 };
  }
  function buildDolls() {
    V3D.dolls.forEach(d => disposeGroup(d)); V3D.dolls = [];
    if (!V3D.scene) return;
    Object.keys(DOLL_POS).forEach((kind, i) => {
      const d = buildDoll(kind); d.wx = DOLL_POS[kind].x; d.wy = DOLL_POS[kind].y; d.h = 66; d.phase = i * 1.9;
      d.root.rotation.y = -0.18 + i * 0.18;
      V3D.scene.add(d.root); V3D.dolls.push(d);
    });
    $$('#cyCast .cy-doll').forEach(b => { b.classList.add('v23-3d'); b.addEventListener('click', () => { const d = V3D.dolls.find(x => x.kind === b.dataset.doll); if (d) d.hop = 0.62; }); });
  }

  /* ---------------- 3.3 마을 3D 자유 배회 (v2.3) -------------
     · 배경 courtyard_sakura_v2.jpg(3840×720, v2.3w 2배 광폭)에서 연못·다리·지붕·툇마루 건물 안·화면 밖을 뺀
       돌길·마당만 걷는다. ROAM_POLY = 발 좌표가 놓일 수 있는 안전 영역(월드 px)
     · X(좌우) + Y(안쪽↔바깥쪽) 자유 이동 · 위쪽(도리이·다리 쪽)일수록 작게(0.72),
       아래쪽(화면 앞)일수록 크게(1.07) · Z(깊이)는 지면 좌표에서 자동으로 정렬돼 앞 캐릭터가 뒤를 가린다
     · 도착 후 2~5초 쉬기(좌우 살피기) → 다음 안전 좌표 · 서로 겹치지 않게 최소 간격(separation)
     · 세이메이(hero): 사용자 탭 목적지 우선 → 6초 입력 없으면 자유 배회 복귀
     · 카구라: 툇마루·계단 안전 소범위만 소폭 · 종이 인형 3종: 제자리 좁은 범위만 살금
     ---------------------------------------------------------------- */
  /* v2.3w: 3840 월드 기준 — 왼쪽 윙(연못 오른편 돌광장~등나무·정자 산책로) + 기존 중앙 정원(+960)
     + 오른쪽 윙(신사 계단 아래~오마모리 흙길~대나무 숲 앞 돌길)까지 이어지는 자유 배회 영역 */
  const ROAM_POLY = [
    /* 왼쪽 확장 윙: 큰 석등 오른편 돌광장 → 등나무·정자 앞 산책로 */
    [740, 712], [744, 672], [806, 654], [806, 600], [806, 562], [812, 530], [832, 508], [862, 498],
    [880, 520], [900, 560], [940, 596], [1000, 628], [1060, 648], [1120, 654], [1180, 654], [1240, 652],
    /* 가운데 기존 정원(기존 1920 폴리곤 +960) */
    [1262, 660], [1332, 622], [1430, 590], [1550, 570], [1660, 552], [1760, 544], [1840, 539],
    [1900, 512], [1950, 480], [2000, 456], [2055, 452], [2070, 488], [2140, 508], [2200, 524],
    [2260, 548], [2300, 570], [2390, 580], [2470, 586], [2520, 602], [2552, 632],
    /* 오른쪽 확장 윙: 신관 모서리 앞 → 신사 계단 아래 → 오마모리 흙길 → 대나무 숲 앞 돌길 */
    [2560, 668], [2700, 668], [2830, 672], [2950, 670], [2975, 662], [3080, 660], [3200, 656], [3380, 656],
    [3466, 568], [3602, 572], [3608, 622], [3700, 624], [3806, 628], [3828, 664], [3814, 706],
    /* 아래쪽(화면 앞) 돌길 — 오른쪽에서 왼쪽으로 */
    [3750, 712], [3500, 712], [3200, 710], [2960, 708], [2700, 706], [2516, 704], [2300, 706],
    [2000, 708], [1600, 710], [1200, 712], [900, 712]
  ];
  const ROAM_KAGURA = [[1503 + CX0, 524], [1526 + CX0, 521], [1530 + CX0, 531], [1505 + CX0, 536]];   /* 계단·툇마루 앞 안전 소범위 */
  const ROAM_DOLLS = { mail: [994 + CX0, 670, 1052 + CX0, 688], sushi: [1046 + CX0, 667, 1100 + CX0, 686], gift: [780 + CX0, 670, 842 + CX0, 688] };
  const ROAM_FIRST_PAUSE = 10000;   /* 마을 입장 직후 첫 배회까지 여유(탭 이동·카메라 추종 방해 금지) */
  const ROAM_RESUME = 6000;         /* 사용자 탭 이동 종료 후 자유 배회 복귀까지 */
  const ROAM_HERO_SPEED = 235;      /* v21 탭 걷기와 같은 속도(px/s) — y 따라가기용 */
  const ROAM_LOOK = 0.24;           /* 쉬는 동안 좌우 살피기 진폭(rad) */

  function roamDepth(wy) {          /* 원근 깊이감: y 430(도리이·다리)=0.72 → y 705(화면 앞)=1.07 */
    const k = 0.72 + (wy - 430) * (1.07 - 0.72) / (705 - 430);
    return Math.max(0.70, Math.min(1.08, k));
  }
  function ptInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function polySeg(poly, x) {
    let lo = 1e9, hi = -1e9;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const x1 = poly[j][0], y1 = poly[j][1], x2 = poly[i][0], y2 = poly[i][1];
      if ((x1 <= x && x <= x2) || (x2 <= x && x <= x1)) {
        if (Math.abs(x2 - x1) < 1e-6) { lo = Math.min(lo, y1, y2); hi = Math.max(hi, y1, y2); }
        else { const y = y1 + (y2 - y1) * (x - x1) / (x2 - x1); if (y < lo) lo = y; if (y > hi) hi = y; }
      }
    }
    return lo <= hi ? { lo: lo, hi: hi } : null;
  }
  function polyXRange(poly) { let a = 1e9, b = -1e9; for (let i = 0; i < poly.length; i++) { const px = poly[i][0]; if (px < a) a = px; if (px > b) b = px; } return [a, b]; }
  function polyClampX(poly, x, pad) { const r = polyXRange(poly); return Math.max(r[0] + pad, Math.min(r[1] - pad, x)); }
  function safeY(poly, x, y, pad) {
    const s = polySeg(poly, x); if (!s) return y;
    const lo = s.lo + pad, hi = s.hi - pad;
    return lo <= hi ? Math.max(lo, Math.min(hi, y)) : (s.lo + s.hi) / 2;
  }
  function segInside(poly, ax, ay, bx, by) {
    for (let i = 1; i < 12; i++) { const k = i / 12; if (!ptInPoly(ax + (bx - ax) * k, ay + (by - ay) * k, poly)) return false; }
    return true;
  }
  function randomSafePoint(poly, cx, cy, minR, maxR, pad) {
    const xr = polyXRange(poly);
    for (let i = 0; i < 40; i++) {
      const x = xr[0] + pad + Math.random() * (xr[1] - xr[0] - pad * 2);
      const s = polySeg(poly, x); if (!s) continue;
      const y = s.lo + pad + Math.random() * Math.max(1, (s.hi - s.lo - pad * 2));
      if (!ptInPoly(x, y, poly)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < minR || d > maxR) continue;
      if (!segInside(poly, cx, cy, x, y)) continue;
      return [x, y];
    }
    return null;
  }
  function nearestSafe(poly, x, y) {
    if (ptInPoly(x, y, poly)) return [x, y];
    for (let r = 10; r <= 520; r += 12) {
      for (let k = 0; k < 16; k++) {
        const a = k * 0.3927;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.8;
        if (ptInPoly(px, py, poly)) return [px, py];
      }
    }
    return randomSafePoint(poly, 930 + CX0, 650, 0, 4000, 14) || [936 + CX0, 660];
  }

  const ROAM = { states: {}, dolls: {}, heroTapY: null };
  function roamKey(a) { return a.kind + ':' + a.key; }
  function roamBlocked(self, nx, ny, extra) {
    const rh = self.h * 0.19 + (extra || 0);
    for (let i = 0; i < V3D.actors.length; i++) {
      const o = V3D.actors[i]; if (o === self) continue;
      const os = ROAM.states[roamKey(o)]; if (!os) continue;
      if (Math.abs(ny - os.y) < 27 && Math.abs(nx - os.x) < Math.max(44, rh + o.h * 0.19)) return true;
    }
    return false;
  }
  function roamInit(a, now) {
    const k = roamKey(a);
    let st = ROAM.states[k];
    if (st) { a.wx = st.x; a.wy = st.y; return st; }
    const isHero = a.kind === 'hero';
    const hero = (window.V14World && V14World.cyHero) ? V14World.cyHero : null;
    st = { key: k, x: a.wx, y: a.wy, tx: a.wx, ty: a.wy, mode: 'rest',
      restUntil: now + 1400 + Math.random() * 3200, walking: false, dirX: 0, dirY: -1,
      home: [a.wx, a.wy], roamMove: false, userTy: null, blocked: 0, kagura: false };
    if (isHero) {
      st.x = hero ? hero.x : a.wx;
      st.y = (hero && isFinite(hero._ry)) ? hero._ry : 660;
      st.restUntil = now + ROAM_FIRST_PAUSE;
    } else if (a.kind === 'npc') {
      const p = nearestSafe(ROAM_POLY, a.wx, a.wy); st.x = p[0]; st.y = p[1];
    } else if (a.key === 'kagura') {
      const cx = polyClampX(ROAM_KAGURA, a.wx, 3);
      st.x = cx; st.y = safeY(ROAM_KAGURA, cx, a.wy, 2); st.kagura = true;
    } else {
      const p = nearestSafe(ROAM_POLY, a.wx, a.wy); st.x = p[0]; st.y = p[1];
    }
    st.tx = st.x; st.ty = st.y; st.home = [st.x, st.y];
    if (!isHero && !st.kagura) {
      for (let i = 0; i < 10 && roamBlocked(a, st.x, st.y, 6); i++) {
        const q = randomSafePoint(ROAM_POLY, st.x, st.y, 60, 520, 14);
        if (q) { st.x = q[0]; st.y = q[1]; st.tx = st.x; st.ty = st.y; st.home = [st.x, st.y]; }
      }
    }
    ROAM.states[k] = st;
    a.wx = st.x; a.wy = st.y;
    return st;
  }

  function roamStep(now, dt, t) {
    const hero = (window.V14World && V14World.cyHero) ? V14World.cyHero : null;
    const actors = V3D.actors;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const st = roamInit(a, now);
      if (a.kind === 'hero' && hero) {
        if (!isFinite(hero._ry)) hero._ry = st.y;
        /* 마을 재진입(세이메이 x=936+960 리셋) 감지 → 자리·카메라 초기 상태로 복원하고 잠시 대기 */
        if (!hero.walk && Math.abs(hero.x - (936 + CX0)) < 0.5 && Math.abs(st.x - (936 + CX0)) > 2) {
          st.x = 936 + CX0; st.y = 660; hero._ry = 660; st.tx = 936 + CX0; st.ty = 660;
          st.mode = 'rest'; st.roamMove = false; st.walking = false; st.restUntil = now + ROAM_FIRST_PAUSE;
        }
        if (st.mode === 'user') {
          /* v21 탭/키 이동: x는 v21 엔진이, y는 여기서 목적지까지 따라간다 */
          const ty = (st.userTy != null) ? st.userTy : st.y;
          const dy = ty - hero._ry, spy = ROAM_HERO_SPEED * dt;
          if (Math.abs(dy) <= spy) hero._ry = ty; else hero._ry += Math.sign(dy) * spy;
          st.x = hero.x; st.y = hero._ry; st.tx = hero.tx; st.ty = ty; st.walking = !!hero.walk;
          if (!hero.walk) { st.mode = 'rest'; st.restUntil = now + ROAM_RESUME; st.tx = st.x; st.ty = st.y; st.walking = false; }
        } else if (st.mode === 'roam') {
          if (hero.walk && Math.abs(hero.tx - st.tx) > 1.5) {
            /* 배회 중 사용자가 탭 → 목적지 우선 */
            st.mode = 'user'; st.roamMove = false;
            st.userTy = (ROAM.heroTapY != null) ? safeY(ROAM_POLY, hero.tx, ROAM.heroTapY, 10) : st.y;
            ROAM.heroTapY = null; st.tx = hero.tx; st.ty = st.userTy;
          } else if (!hero.walk) {
            hero.x = st.tx; hero._ry = st.ty; st.x = hero.x; st.y = hero._ry;
            st.mode = 'rest'; st.restUntil = now + 2000 + Math.random() * 3000; st.walking = false; st.roamMove = false;
          } else {
            const sp = 66 * dt;   /* 천천히 거니는 마을 산책 속도 */
            const dx = st.tx - hero.x, dy = st.ty - hero._ry; const d = Math.hypot(dx, dy);
            if (d <= sp) { hero.x = st.tx; hero._ry = st.ty; }
            else { hero.x += dx / d * sp; hero._ry += dy / d * sp; }
            if (Math.abs(dx) > 2) hero.facing = dx < 0 ? -1 : 1;
            st.x = hero.x; st.y = hero._ry; st.dirX = dx; st.dirY = dy; st.walking = true;
          }
        } else {   /* rest */
          if (hero.walk) {
            /* 사용자 탭/키 이동 시작 */
            st.mode = 'user'; st.roamMove = false;
            st.userTy = (ROAM.heroTapY != null) ? safeY(ROAM_POLY, hero.tx, ROAM.heroTapY, 10) : st.y;
            ROAM.heroTapY = null; st.tx = hero.tx; st.ty = st.userTy; st.walking = true;
          } else {
            st.x = hero.x; st.y = hero._ry; st.walking = false;
            if (now >= st.restUntil) {
              let pick = null;
              for (let k = 0; k < 14 && !pick; k++) {
                const cand = randomSafePoint(ROAM_POLY, st.x, st.y, 70, 230, 14);
                if (!cand) continue;
                if (cand[0] < 80 || cand[0] > W - 80) continue;
                if (Math.abs(cand[0] - st.x) > 240) continue;
                if (roamBlocked(a, cand[0], cand[1], 6)) continue;
                pick = cand;
              }
              if (pick) {
                st.tx = pick[0]; st.ty = pick[1]; st.dirX = st.tx - st.x; st.dirY = st.ty - st.y;
                st.mode = 'roam'; st.roamMove = true; st.walking = true;
                hero.tx = st.tx; hero.walk = true; hero.facing = st.tx < hero.x ? -1 : 1;
              } else st.restUntil = now + 1200;
            }
          }
        }
        a.facing = hero.facing || 1;
        a.wx = st.x; a.wy = st.y; a.walking = !!st.walking;
        a.dirX = st.dirX; a.dirY = st.dirY;
        continue;
      }
      /* ---- 일반 식신·코하쿠 / 카구라(안전 소범위) ---- */
      const isKag = st.kagura;
      const sp = isKag ? 12 : (a.kind === 'npc' ? 86 : 58 + (a.phase % 1) * 14);
      if (st.mode === 'walk') {
        const dx = st.tx - st.x, dy = st.ty - st.y; const d = Math.hypot(dx, dy);
        const step = sp * dt;
        if (d <= step) {
          st.x = st.tx; st.y = st.ty; st.mode = 'rest'; st.blocked = 0; st.walking = false;
          st.restUntil = now + (isKag ? 5000 + Math.random() * 6000 : 2000 + Math.random() * 3000);
        } else {
          const nx = st.x + dx / d * step, ny = st.y + dy / d * step;
          const okP = isKag ? ptInPoly(nx, ny, ROAM_KAGURA) : ptInPoly(nx, ny, ROAM_POLY);
          if (!okP || (!isKag && roamBlocked(a, nx, ny, 0))) {
            st.blocked += dt;
            if (st.blocked > 0.45) { st.mode = 'rest'; st.restUntil = now + 700 + Math.random() * 900; st.walking = false; st.blocked = 0; }
          } else {
            st.blocked = 0; st.x = nx; st.y = ny; st.walking = true;
          }
        }
      } else {
        st.walking = false;
        if (now >= st.restUntil) {
          let pick = null;
          if (isKag) {
            const xr = polyXRange(ROAM_KAGURA);
            for (let k = 0; k < 16 && !pick; k++) {
              const x = xr[0] + 2 + Math.random() * (xr[1] - xr[0] - 4);
              const y = safeY(ROAM_KAGURA, x, st.y, 2);
              if (Math.hypot(x - st.x, y - st.y) <= 20) pick = [x, y];
            }
          } else {
            const maxR = (a.kind === 'npc') ? 340 : 320;
            for (let k = 0; k < 16 && !pick; k++) {
              const c = randomSafePoint(ROAM_POLY, st.x, st.y, 90, maxR, 16);
              if (c && !roamBlocked(a, c[0], c[1], 10)) pick = c;
            }
            if (!pick) { const c2 = randomSafePoint(ROAM_POLY, st.x, st.y, 40, 220, 16); if (c2) pick = c2; }
          }
          if (pick) {
            st.dirX = pick[0] - st.x; st.dirY = pick[1] - st.y;
            st.tx = pick[0]; st.ty = pick[1]; st.mode = 'walk'; st.blocked = 0; st.walking = true;
          } else st.restUntil = now + 900;
        }
      }
      a.wx = st.x; a.wy = st.y; a.walking = !!st.walking;
      a.dirX = st.dirX; a.dirY = st.dirY;
    }
    /* ---- 종이 인형 3종: 좁은 범위만 살금살금 ---- */
    for (let i = 0; i < V3D.dolls.length; i++) {
      const d = V3D.dolls[i]; const R = ROAM_DOLLS[d.kind]; if (!R) continue;
      let ds = ROAM.dolls[d.kind];
      if (!ds) {
        const sx = Math.max(R[0], Math.min(R[2], d.wx)), sy = Math.max(R[1], Math.min(R[3], d.wy));
        ds = ROAM.dolls[d.kind] = { x: sx, y: sy, tx: sx, ty: sy, mode: 'rest', restUntil: now + 700 + i * 600 + Math.random() * 1200 };
      }
      if (ds.mode === 'walk') {
        const dx = ds.tx - ds.x, dy = ds.ty - ds.y, dd = Math.hypot(dx, dy), sp = 34 * dt;
        if (dd <= sp) { ds.x = ds.tx; ds.y = ds.ty; ds.mode = 'rest'; ds.restUntil = now + 1500 + Math.random() * 2200; }
        else { ds.x += dx / dd * sp; ds.y += dy / dd * sp; }
      } else if (now >= ds.restUntil) {
        ds.tx = R[0] + Math.random() * (R[2] - R[0]); ds.ty = R[1] + Math.random() * (R[3] - R[1]); ds.mode = 'walk';
      }
      d.wx = ds.x; d.wy = ds.y; d.moving = ds.mode === 'walk';
    }
  }
  /* 말풍선(?·…·!)도 배회하는 3D 캐릭터 머리 위를 따라간다 */
  function roamBubbles() {
    const box = document.getElementById('bubbles'); if (!box) return;
    box.querySelectorAll('.bubble').forEach(b => {
      let key = null, offX = 40;
      if (b.dataset.b === 'kohaku') { key = 'npc:kohaku_npc'; offX = 34; }
      else if (b.dataset.b === 'side' && b.dataset.cid) { key = 'side:' + b.dataset.cid; }
      if (!key) return;
      const st = ROAM.states[key]; if (!st) return;
      let hh = 140;
      for (let i = 0; i < V3D.actors.length; i++) { const a = V3D.actors[i]; if (roamKey(a) === key) { hh = a.h * roamDepth(st.y); break; } }
      b.style.left = (st.x + offX).toFixed(1) + 'px';
      b.style.top = (st.y - hh - 12).toFixed(1) + 'px';
    });
  }
  /* 사용자 탭 지점의 Y(깊이) — v21 걷기 엔진이 받은 목적지 X와 같은 곳 */
  try {
    const gEl = document.getElementById('v21Ground');
    if (gEl) gEl.addEventListener('pointerup', function (e) {
      try {
        if (curScreen !== 'courtyard') return;
        const hero = window.V14World && V14World.cyHero; if (!hero || !hero.walk) return;
        const r = document.getElementById('cyPan').getBoundingClientRect();
        const sc = (window.V21 && V21.worldScale) ? V21.worldScale() : 1;
        const wx = (e.clientX - r.left) / sc - pan.x, wy = (e.clientY - r.top) / sc;
        if (Math.abs(wx - hero.tx) < 80) ROAM.heroTapY = wy;   /* 탭 지점의 y → 깊이 따라가기 */
      } catch (err) { }
    });
    window.addEventListener('keydown', function (e) {
      if (curScreen !== 'courtyard') return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ROAM.heroTapY = null;   /* 키 이동은 같은 높이 유지 */
    });
  } catch (e) { }
  V23.villageRoam = { poly: ROAM_POLY, kagura: ROAM_KAGURA, dolls: ROAM_DOLLS, states: ROAM.states, depth: roamDepth, ptInPoly: ptInPoly };

  function v3dStep(now) {
    if (!V3D.active) return;
    if (typeof curScreen !== 'undefined' && curScreen !== 'courtyard') { V3D.active = false; V3D.raf = 0; if (V3D.canvas) V3D.canvas.classList.add('idle'); return; }
    V3D.raf = requestAnimationFrame(v3dStep);
    const dt = Math.min(0.05, Math.max(0.001, (now - V3D.lastT) / 1000)); V3D.lastT = now;
    const t = now / 1000;
    try { roamStep(now, dt, t); } catch (e) { V3D.err = String(e && e.stack || e); }
    for (let i = 0; i < V3D.actors.length; i++) {
      const a = V3D.actors[i];
      /* ---- v2.6: 렌더 위치(rx, ry)가 논리 위치(wx, wy)를 지수 감쇠로 따라가 출발 가속 · 도착 감속(ease-in/out)을 만든다 ---- */
      if (a.rx == null) { a.rx = a.wx; a.ry = a.wy; }
      const followK = 1 - Math.exp(-dt * 10.5);
      a.rx += (a.wx - a.rx) * followK; a.ry += (a.wy - a.ry) * followK;
      if (Math.abs(a.wx - a.rx) < 0.015) a.rx = a.wx;
      if (Math.abs(a.wy - a.ry) < 0.015) a.ry = a.wy;
      const g = v3dGround(a.rx, a.ry);
      const p0 = v3dProject(g.x, 0, g.z), p1 = v3dProject(g.x, 1.9, g.z);
      const depth = roamDepth(a.ry);      /* 위(안쪽)일수록 작게 · 아래(앞)일수록 크게 */
      a.depth = depth;
      const scale = a.h * depth / Math.max(8, (p0.y - p1.y));
      /* ---- 렌더 이동 벡터 → 실제 이동 속도(px/s) → 부드러운 속도 감쇠 ---- */
      if (a.prevX == null) { a.prevX = a.rx; a.prevY = a.ry; }
      const mdx = a.rx - a.prevX, mdy = a.ry - a.prevY;
      a.prevX = a.rx; a.prevY = a.ry;
      const msp = Math.hypot(mdx, mdy);
      a.mvx = mdx; a.mvy = mdy;
      const instSpd = msp / dt;
      a.spd += (instSpd - a.spd) * Math.min(1, dt * 13);
      if (a.spd < 0.4) a.spd = 0;
      /* ---- 걷는 동안은 실제 이동 벡터(화면 +x 오른쪽 · +y 아래=카메라 쪽)를 바라본다 ----
         모델 정면 = 로컬 +Z (Battle3D와 같은 규약: rotation.y=yaw 일 때 정면 = (sin yaw, cos yaw))
         · 오른쪽(+x)으로 걸으면 yaw=+π/2 → 오른쪽 옆모습 · 왼쪽(-x) → yaw=-π/2 → 왼쪽 옆모습
         · 아래(카메라 쪽 +y) → yaw≈0 정면 · 위(안쪽 -y) → yaw≈π 등 뒤 */
      let yawT;
      if (a.walking && msp > 0.02) {
        yawT = Math.atan2(mdx, mdy);
        a.walkYaw = yawT;                 /* 마지막으로 걸은 방향(디버그·검증용) */
      } else if ((a.walking || a.spd > 6) && a.walkYaw != null) {
        yawT = a.walkYaw;                 /* 프레임 간 이동이 아주 작거나 멈추는 감속 구간: 직전 이동 방향 유지 */
      } else {
        /* 멈추고 쉴 때: 천천히 정면(카메라) 쪽 3/4로 살짝 풀어 주며 좌우를 살핀다 */
        if (a.kind === 'hero') yawT = 0.22 + Math.sin(t * 0.55 + a.phase) * 0.24;
        else yawT = a.baseYaw + Math.sin(t * 0.62 + a.phase) * ROAM_LOOK;
      }
      a.yawT = yawT;
      if (a.yawCur == null) a.yawCur = yawT;
      else {
        const dyaw = Math.atan2(Math.sin(yawT - a.yawCur), Math.cos(yawT - a.yawCur));
        a.yawCur += dyaw * Math.min(1, 1 - Math.exp(-dt * 7.5));   /* v2.6: 최단각 감쇠 보간(스냅 없이 부드럽게 회전) */
      }
      const yaw = a.yawCur;
      /* ---- v2.6: AnimationMixer 상태 전환 — idle ↔ walk ↔ run 크로스페이드(0.30s) + 속도 비례 재생 속도 ---- */
      let bobY = 0, rollZ = 0, squashY = 1, yawSwayAmp = 0.016;
      if (a.hasWalk) {
        const want = a.spd < 9 ? 'idle' : (a.spd >= 150 ? 'run' : 'walk');
        const cur = a.animState;
        if (want !== cur) {
          const prev = a.acts ? a.acts[cur] : null, next = a.acts ? a.acts[want] : null;
          if (next && next !== prev) {
            if (want !== 'idle') {
              next.reset(); next.enabled = true; next.paused = false;
              next.setLoop(THREE.LoopRepeat, Infinity); next.setEffectiveTimeScale(1); next.play();
            }
            if (prev) prev.crossFadeTo(next, a.crossFadeDur, true);   /* 부드러운 크로스페이드 0.30s */
            else next.setEffectiveWeight(1);
            a.animState = want; a.fadeCount++;
            V3D.lastFade = { key: a.key, from: cur, to: want, at: now, dur: a.crossFadeDur };
          }
        }
        const act = a.acts ? a.acts[a.animState] : null;
        if (a.animState === 'idle') {
          if (act) {
            const cd = (act.getClip && act.getClip()) ? act.getClip().duration : 1;
            act.time = ((a.idleT + Math.sin(t * 0.85 + a.phase) * 0.045 + Math.sin(t * 1.9 + a.phase) * 0.012) % cd + cd) % cd;
          }
          a.animSpeed = 0; a.animScale = 1;
          bobY = Math.sin(t * 1.15 + a.phase) * 0.006;
        } else if (act) {
          /* 발 미끄러짐(문워크) 방지: 실제 이동 속도에 비례해 timeScale 연동 — 정지 직전 서서히 감속 */
          const ref = a.animState === 'run' ? 210 : 92;
          const ts = Math.max(0.28, Math.min(2.4, a.spd / ref));
          act.setEffectiveTimeScale(ts);
          a.animSpeed = a.spd; a.animScale = ts;
          bobY = a.animState === 'run' ? Math.abs(Math.sin(t * 11.5 + a.phase)) * 0.012 : Math.abs(Math.sin(t * 8.2 + a.phase)) * 0.006;
        }
        yawSwayAmp = a.spd > 9 ? 0.006 : 0.016;
        rollZ = a.spd > 9 ? Math.sin(t * (a.animState === 'run' ? 11.2 : 8.0) + a.phase) * (a.animState === 'run' ? 0.028 : 0.018)
                          : Math.sin(t * 0.95 + a.phase * 1.7) * 0.012;
      } else {
        /* 정적 GLB 5종(코하쿠·산토끼·맹파·시시오·염라) — 클립 대신 절차적 호흡·둥실·미세 기울기·스웨이 */
        const S = (typeof B3D_STATIC !== 'undefined' && B3D_STATIC[a.key]) || { breathe: 0.026, freq: 1.3, float: 0.018, roll: 0.02, yaw: 0.05, squash: 0.012 };
        const bt = Math.sin(t * S.freq * 6.283 * 0.24 + a.phase);
        const bt2 = Math.sin(t * 0.62 + a.phase * 1.37);
        bobY = bt * S.breathe + S.float + (a.spd > 4 ? Math.abs(Math.sin(t * (a.spd > 120 ? 10.5 : 7.4) + a.phase)) * 0.022 : 0);
        rollZ = bt2 * S.roll + (a.spd > 4 ? Math.sin(t * 7.2 + a.phase) * 0.018 : 0);
        squashY = 1 + bt * S.squash;
        yawSwayAmp = S.yaw;
        a.animSpeed = a.spd; a.animScale = 0;
      }
      const sway = Math.sin(t * 0.8 + a.phase) * yawSwayAmp;
      a.root.position.set(g.x, bobY, g.z);
      a.root.scale.set(scale, scale * squashY, scale);
      a.root.rotation.set(0, yaw + sway, rollZ);
      if (a.mixer) a.mixer.update(dt);
      a.root.visible = true;
    }
    for (let i = 0; i < V3D.dolls.length; i++) {
      const d = V3D.dolls[i];
      const g = v3dGround(d.wx, d.wy);
      const p0 = v3dProject(g.x, 0, g.z), p1 = v3dProject(g.x, 0.95, g.z);
      const scale = d.h * roamDepth(d.wy) / Math.max(6, (p0.y - p1.y));
      let hopY = 0;
      if (d.hop > 0) { d.hop = Math.max(0, d.hop - dt); const k = 1 - d.hop / 0.62; hopY = Math.sin(k * Math.PI) * 0.28; }
      d.root.position.set(g.x, hopY, g.z);
      d.root.scale.setScalar(scale);
      d.root.rotation.z = Math.sin(t * 2.1 + d.phase) * 0.06;
      d.root.rotation.y = (-0.16 + i * 0.12) + Math.sin(t * 1.2 + d.phase) * 0.08;
      d.root.position.y = hopY + Math.abs(Math.sin(t * 2.2 + d.phase)) * 0.016;
    }
    try { roamBubbles(); } catch (e) { }
    try { V3D.renderer.render(V3D.scene, V3D.camera); } catch (e) { V3D.err = String(e); }
  }

  function sigOf(figs) {
    return figs.map(f => [f.key, f.kind, Math.round(f.wx), Math.round(f.wy), f.h].join(':')).filter((x, i) => {
      /* hero 위치 변화는 서명에서 제외 */
      return figs[i].kind !== 'hero';
    }).join('|') + '|' + figs.filter(f => f.kind === 'hero').map(f => f.h).join(',');
  }
  function v3dSync() {
    try {
      if (typeof curScreen === 'undefined' || curScreen !== 'courtyard') return;
      if (!B3 || !B3.ready) { try { B3 && B3.load && B3.load(); } catch (e) { } return; }
      const figs = figList(); if (!figs.length) return;
      if (!v3dEnsure()) return;
      const with3d = figs.filter(f => B3.tpl && B3.tpl[f.key]).length;
      if (!with3d) return;
      const sig = sigOf(figs);
      if (sig !== V3D.sig) { V3D.sig = sig; V3D.tplFail = []; buildActors(); buildDolls(); }
      if (V3D.canvas) V3D.canvas.classList.remove('idle');
      if (!V3D.active) { V3D.active = true; V3D.lastT = performance.now(); V3D.raf = requestAnimationFrame(v3dStep); }
    } catch (e) { V3D.err = String(e && e.stack || e); }
  }
  /* 주기적 동기화 — 마을 진입·식신 교체·리사이즈 자동 반영 */
  try { setInterval(v3dSync, 500); } catch (e) { }
  try {
    /* v2.3w: hero 의 style.left(걷기 매 프레임 갱신)·class(walking) 변화마다 액터를 재구성하면
       걷는 동안 0.5초마다 yaw 가 초기화된다 → 구성(키·종류·키높이)이 실제로 바뀔 때만 재구성 */
    const figSigOf = () => { try { return figList().map(f => f.key + ':' + f.kind + ':' + f.h).join('|'); } catch (e) { return ''; } };
    V3D.figSig = figSigOf();
    const mo = new MutationObserver(() => {
      try {
        const s2 = figSigOf();
        if (s2 !== V3D.figSig) { V3D.figSig = s2; V3D.sig = ''; }
      } catch (e) { }
    });
    const cast = document.getElementById('cyCast'); if (cast) mo.observe(cast, { childList: true, subtree: false, attributes: true, attributeFilter: ['style', 'class'] });
  } catch (e) { }

  V23.village3dInfo = function () {
    return {
      supported: v3dSupported(), ready: !!(B3 && B3.ready), active: V3D.active, actors: V3D.actors.length, dolls: V3D.dolls.length,
      built: V3D.built, tplFail: V3D.tplFail.slice(), err: V3D.err,
      list: V3D.actors.map(a => ({ key: a.key, kind: a.kind, wx: Math.round(a.wx), wy: Math.round(a.wy), rx: +(a.rx == null ? a.wx : a.rx).toFixed(1), ry: +(a.ry == null ? a.wy : a.ry).toFixed(1), h: a.h, depth: +(a.depth || 1).toFixed(3), scale: +(a.root ? a.root.scale.x : 1).toFixed(4), walking: !!a.walking, yaw: +(((a.root && a.root.rotation.y) || 0)).toFixed(3), yawT: +((a.yawT || 0)).toFixed(3), mvx: +(a.mvx || 0).toFixed(2), mvy: +(a.mvy || 0).toFixed(2), animState: a.animState || 'idle', animSpeed: +(a.animSpeed || 0).toFixed(1), animScale: +(a.animScale || 0).toFixed(3), spd: +(a.spd || 0).toFixed(1), fades: a.fadeCount || 0, isStatic: !!a.isStatic, crossFadeDur: a.crossFadeDur || 0.3 })),
      lastFade: V3D.lastFade,
      roam: {
        poly: ROAM_POLY,
        states: Object.keys(ROAM.states).map(k => { const s = ROAM.states[k]; return { key: k, x: +s.x.toFixed(1), y: +s.y.toFixed(1), mode: s.mode, walking: !!s.walking, kagura: !!s.kagura }; }),
        dolls: Object.keys(ROAM.dolls).map(k => ({ kind: k, x: +ROAM.dolls[k].x.toFixed(1), y: +ROAM.dolls[k].y.toFixed(1), mode: ROAM.dolls[k].mode }))
      },
      icons: SK23
    };
  };
})();

/* =====================================================================
   도담록 v2.3 — 자목동자(akatsuki) 보라 오라 다듬기
   · 온몸을 덮던 큰 보랏빛 후광(halo)은 끄고, 손(뻗은 왼팔) 주변에만 작고 또렷한 포커스 글로우
   · 몸 근처는 아주 은은한 보랏빛 기운 + 작게 떠오르는 보라 불씨 몇 개만
   ===================================================================== */
(function v23AkatsukiAura() {
  'use strict';
  const B3 = window.Battle3D;
  if (!B3 || !window.THREE || !B3.tex || !B3.tex.soft) return;
  function tune(a) {
    if (!a || !a.unit || a.unit.charId !== 'akatsuki' || !a.v22Aura) return;
    const au = a.v22Aura;
    if (au.halo) au.halo.visible = false;          /* 온몸 덮개용 큰 후광 제거 */
    if (au.hand) return;
    try {
      /* 손(왼팔) 주변에만 응축되는 작은 보랏빛 글로우 */
      const gg = new THREE.PlaneGeometry(0.56, 0.56);
      const gm = new THREE.MeshBasicMaterial({ map: B3.tex.soft, color: 0xa877ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
      const glow = new THREE.Mesh(gg, gm); glow.position.set(0.30, 1.44, 0.30); a.root.add(glow);
      const core = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: B3.tex.soft, color: 0xe2ccff, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
      core.position.set(0.30, 1.44, 0.31); a.root.add(core);
      /* 몸 근처 은은한 불씨 몇 개 */
      const embers = [];
      const eg = new THREE.SphereGeometry(0.02, 6, 4);
      for (let i = 0; i < 5; i++) {
        const em = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: (i % 2 ? 0xc9a8ff : 0x9a6cff), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        em.userData = { ox: (Math.random() - 0.5) * 0.34, oz: 0.05 + (Math.random() - 0.5) * 0.18, ph: Math.random() * 6.28, sp: 0.34 + Math.random() * 0.34 };
        a.root.add(em); embers.push(em);
      }
      au.hand = { glow: glow, core: core, embers: embers };
    } catch (e) { }
  }
  const _attach = B3.attach;
  B3.attach = function () { const r = _attach.apply(this, arguments); try { (this.actors || []).forEach(tune); } catch (e) { } return r; };
  const _loop = B3.loop;
  B3.loop = function (t) {
    const r = _loop.apply(this, arguments);
    try {
      const sec = (t || 0) * 0.001, cam = B3.camera;
      (this.actors || []).forEach(a => {
        const au = a.v22Aura; if (!au || !au.hand) return;
        const vis = !a.dead && !a.ko;
        const h = au.hand;
        h.glow.visible = vis; h.core.visible = vis;
        if (cam) { h.glow.lookAt(cam.position); h.core.lookAt(cam.position); }
        h.glow.material.opacity = 0.5 + Math.sin(sec * 3.1 + a.phase) * 0.13;
        h.glow.scale.setScalar(0.92 + Math.sin(sec * 2.4 + a.phase) * 0.08);
        h.core.material.opacity = 0.5 + Math.sin(sec * 4.3 + a.phase) * 0.16;
        for (let i = 0; i < h.embers.length; i++) {
          const em = h.embers[i], u = em.userData;
          em.visible = vis;
          const k = (sec * u.sp + u.ph) % 1;
          em.position.set(u.ox + Math.sin(sec * 1.3 + u.ph) * 0.05, 0.42 + k * 0.92, u.oz + Math.cos(sec * 1.1 + u.ph) * 0.04);
          em.material.opacity = (1 - k) * 0.55 * (0.65 + 0.35 * Math.sin(sec * 5 + u.ph));
          em.scale.setScalar(1 - k * 0.45);
        }
      });
    } catch (e) { }
    return r;
  };
})();

/* =====================================================================
   도담록 v2.3 — 전투 왼쪽 상단 '예비 식신(관전석)' 2마리
   · 출전하지 않은 state.spectators(예비 식신) 2마리를 전투 화면 왼쪽 상단
     나무 아래·돌바닥 가장자리에 작은 스케일(약 0.62~0.66)로 앉아 구경하게 배치
   · 접지 그림자 + 은은한 대기 호흡. 3D 모델에 앉기 클립이 없으므로
     앉은 자세는 낮춘 높이 + scaleY 압축(기울인 대기 자세)로 표현(한계)
   ===================================================================== */
(function v23BattleSpectators() {
  'use strict';
  const V23 = window.V23 = window.V23 || {};
  const SPEC_SLOTS = [
    { x: 112, y: 314, h: 108 },   /* 왼쪽 큰 나무 아래 */
    { x: 218, y: 334, h: 114 }    /* 돌바닥 가장자리 */
  ];
  let layer = null, sig = '';
  function specIds() {
    const out = [];
    try {
      const party = (state.party || []).slice();
      const specs = (state.spectators || []).filter(id => id && CHARS[id] && state.chars[id] && party.indexOf(id) < 0);
      specs.forEach(id => { if (out.length < 2 && out.indexOf(id) < 0) out.push(id); });
      if (out.length < 2) {
        const pool = ['sira', 'kagura', 'hiromasa'].concat(Object.keys(CHARS));
        for (let i = 0; i < pool.length && out.length < 2; i++) {
          const id = pool[i];
          if (!CHARS[id] || !CHARS[id].img || !state.chars[id]) continue;
          if (party.indexOf(id) >= 0 || out.indexOf(id) >= 0) continue;
          out.push(id);
        }
      }
    } catch (e) { }
    return out;
  }
  function ensureLayer() {
    const scr = document.getElementById('scr-battle'); if (!scr) return null;
    if (!layer || layer.parentNode !== scr) {
      layer = document.getElementById('v23Specs');
      if (!layer) {
        layer = document.createElement('div'); layer.id = 'v23Specs'; layer.className = 'v23-specs'; layer.setAttribute('aria-hidden', 'true');
        scr.appendChild(layer);
      }
    }
    return layer;
  }
  function paint() {
    try {
      if (typeof curScreen === 'undefined' || curScreen !== 'battle') return;
      const L = ensureLayer(); if (!L) return;
      const ids = specIds();
      const s = ids.join(',');
      if (s === sig) return;
      sig = s;
      L.innerHTML = ids.map((id, i) => {
        const def = CHARS[id]; const p = SPEC_SLOTS[i] || SPEC_SLOTS[1];
        return `<div class="v23-spec sitting" data-cid="${id}" style="left:${p.x}px;top:${p.y - p.h}px;height:${p.h}px">
          <i class="v23-spec-sh"></i>
          <img src="${def.img}" alt="${esc(def.name || '')}" draggable="false">
        </div>`;
      }).join('');
      window.__v23Spectators = { ids: ids, slots: SPEC_SLOTS.slice(0, ids.length), sitting: true, at: Date.now() };
    } catch (e) { console.warn('v23 spectators', e); }
  }
  try {
    const B3 = window.Battle3D;
    if (B3 && B3.attach) {
      const _att = B3.attach;
      B3.attach = function () { const r = _att.apply(this, arguments); sig = ''; try { paint(); } catch (e) { } return r; };
    }
    const _ss = window.showScreen;
    if (typeof _ss === 'function') {
      window.showScreen = function (n) { const r = _ss.apply(this, arguments); if (n === 'battle') { sig = ''; setTimeout(paint, 60); setTimeout(paint, 420); } return r; };
      try { if (typeof showScreen === 'function') showScreen = window.showScreen; } catch (e) { }
    }
    setInterval(paint, 900);
  } catch (e) { }
  V23.spectators = { slots: SPEC_SLOTS, paint: function () { sig = ''; paint(); return window.__v23Spectators || null; }, info: function () { return window.__v23Spectators || null; } };
})();
