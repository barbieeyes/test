/* ===== 기후행동 실천모임 에코쌤즈 · 따로 또 같이 광합성 지도 ===== */
const { useState, useEffect, useRef, useMemo, useCallback } = React;
/* htm → React: HTML식 속성(class, stroke-width, onInput)을 React 속성으로 바꿔 줌 */
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function h(type, props, ...children) {
  if (props) {
    const p = {};
    for (const k in props) {
      const v = props[k];
      if (k === "class") p.className = v;
      else if (k === "for") p.htmlFor = v;
      else if (k === "onInput" && (type === "input" || type === "textarea")) p.onChange = v;
      else if (k.includes("-") && !k.startsWith("aria-") && !k.startsWith("data-") && !k.startsWith("--")) p[camel(k)] = v;
      else p[k] = v;
    }
    props = p;
  }
  return React.createElement(type, props, ...children);
}
const html = htm.bind(h);
const M = window.PSModel;
const EM = window.EcoMedia;
const EH = window.EcoHwpx;

/* ---------- 상수 ---------- */
/* 연구원 색: 붉은 잎 → 노란 잎 → 연두 잎 → 진초록 잎 */
const RESEARCHERS = [
  { name: "이정연", color: "#DC4B31" },
  { name: "신민화", color: "#EDB000" },
  { name: "이귀리", color: "#86BF2F" },
  { name: "정종화", color: "#1F7A3E" },
];
/* 따로(개인) 탐구의 기본 위치 = 각자의 우리 동네.
   개인정보 보호를 위해 코드에는 '동' 수준의 이름·좌표만 둬요.
   정확한 위치는 각자 '따로' 탭에서 '지금 위치로 바꾸기'를 누르면 그 휴대폰에만 저장돼요. */
const HOME_DEFAULT = {
  "이정연": { label: "위례동", lat: 37.4855, lng: 127.1470 },
  "신민화": { label: "대치동", lat: 37.5000, lng: 127.0560 },
  "이귀리": { label: "둔촌동", lat: 37.5270, lng: 127.1390 },
  "정종화": { label: "구의역", lat: 37.5371, lng: 127.0859 },
};
/** 따로: 네 동네의 탐구 주제 — 동네마다 다른 도시 생태를 비교한다 */
const THEMES = {
  "이정연": { tag: "신도시 × 산자락", place: "위례 신도시", icon: "Building2",
    q: "새로 만든 도시에는 어떤 식물이 자리 잡을까?",
    about: "남한산성 자락과 새로 조성된 신도시 조경이 맞닿은 곳. 일부러 심은 조경수와 산자락에서 저절로 들어온 식물을 비교해요.",
    habitats: ["신도시 조경", "남한산성 자락", "공원·산책로", "아파트 화단", "빈터·공사장 가장자리"] },
  "신민화": { tag: "강남 도심 한복판", place: "대치동", icon: "Landmark",
    q: "빌딩 숲 사이에서 살아남는 식물은?",
    about: "아스팔트와 빌딩이 가득한 강남 한복판. 가로수·화단·보도블록 틈처럼 좁고 뜨거운 자리에서 버티는 식물을 찾아요.",
    habitats: ["가로수", "아파트·상가 화단", "보도 틈새", "학원가 옥상·화분", "근린공원"] },
  "이귀리": { tag: "텃밭 작물", place: "둔촌동 텃밭", icon: "Sprout",
    q: "우리가 심고 가꾸는 작물은 얼마나 광합성할까?",
    about: "사람이 심고 가꾸는 텃밭. 채소·허브 같은 작물과 그 사이에 저절로 나는 잡초를 함께 기록해요.",
    habitats: ["잎채소", "뿌리·줄기채소", "열매채소", "허브·향신", "텃밭 잡초"] },
  "정종화": { key: "commute", tag: "서울시민의 출퇴근길", place: "구의역", icon: "TrainFront", lat: 37.5371, lng: 127.0859,
    q: "매일 지나치는 출퇴근길, 우리는 어떤 식물과 함께 걷고 있을까?",
    about: "2호선 구의역을 오가는 서울시민의 출퇴근길. 바쁘게 지나치느라 못 보던 가로수, 역 앞 화단, 길가에 저절로 난 식물을 하루하루 기록해요.",
    habitats: ["역 앞 광장·화단", "가로수길", "버스정류장 주변", "아파트·상가 조경", "길가 틈새"] },
};
/** 한 사람이 동네를 둘 이상 탐구할 때: 첫째가 기본(새 기록), legacy는 spot 없는 옛 기록의 동네 */
const EXTRA_SPOTS = {
  "정종화": { legacy: "daemo", list: [{ key: "daemo", tag: "서울 도심 속 산", place: "대모산", icon: "Mountain", lat: 37.4766, lng: 127.0786,
    q: "서울 한가운데 산에는 어떤 식물이 살까?",
    about: "큰 도시에 둘러싸인 대모산. 숲 바닥·등산로·계곡에서 도시 숲만의 식물과 그 변화를 살펴요.",
    habitats: ["숲 바닥", "등산로 가장자리", "계곡·물가", "능선·바위", "숲 가장자리"] }] },
};
/** 그 사람의 탐구 동네 목록 (첫째 = 기본) */
const spotsOf = (name) => THEMES[name] ? [{ key: THEMES[name].key || "main", ...THEMES[name] }, ...((EXTRA_SPOTS[name] || {}).list || [])] : [];
/** 동네 하나 찾기: spot 없으면 옛 기록 동네(legacy), 그것도 없으면 기본 */
const themeOf = (name, spot) => { const l = spotsOf(name); if (!l.length) return null;
  const k = spot || (EXTRA_SPOTS[name] || {}).legacy; return l.find((t) => t.key === k) || l[0]; };
const recTheme = (r) => r && r.mode === "solo" ? themeOf(r.researcher, r.spot) : null;
/** 식재·자생 처음 분류 (2026-11-02 당시 기록, 사진·장소로 판단 — 고치기에서 바꿀 수 있음) */
const ORIGIN_SEED = { mvqlrnqlwrnos: "planted", mvqmcp3swc0a8: "planted", mvqmdzhf40whs: "wild", mvruy87e3j2aw: "planted", mvrv2tikitm97: "planted",
  mvrviz6fdn00f: "planted", mvrvnzinlwo03: "planted", mvrvs2akxmrrp: "wild", mvs246wvmsch1: "wild", mvs2a16v61l41: "planted", mvt14b5vgymu8: "planted",
  mvw31jvp0ukln: "planted", mvw32ayvohn0y: "planted", mvw337o8pl4az: "wild", mvw33tegnkshz: "planted", mvw37qme7yyxe: "planted", mvw3agd9brj23: "planted",
  mvw3d19w7he19: "planted", mvw3i724v15t4: "planted", mvw3jd9m5oqhi: "planted", mvw3k4jpxc3ms: "wild", mvw3ks85izjq5: "planted", mvw3ng069xvf3: "wild",
  mvw3owljhmmej: "wild", mvw3q2azt124h: "wild", mvw3rdf1t8swl: "wild", mvw3ucbnjgcmc: "planted", mvw3wem8oz0wd: "planted", mvw515vquhjsm: "planted",
  mvw521hlvqpt0: "planted", mvw55qur5gmav: "planted" };
const ORIGINS = [["planted", "심은 식물"], ["wild", "저절로 자란 식물"], ["", "잘 모르겠음"]];
const FRAME_V = 2; // 프레임 디자인 판 (바뀌면 예전 사진을 새 테두리로 다시 찍는다)
const TEAM_HABITATS = ["화단", "운동장 가장자리", "담장·울타리", "텃밭·생태정원", "교정 나무", "틈새"];
/** 목록 정렬: 나중에 올린(저장한) 기록이 위로. 예전 기록은 찍은 시각으로 */
const upKey = (r) => r.savedAt || r.ts || 0;
const STUDENT = { name: "송그린", color: "#E8A33D", pin: "0707" }; // 학생 입장: '같이(학교)' 기록만 보고 올려요
const TEAM_PIN = "2144"; // 팀 공용 입장 비밀번호 (화면 잠금용이며 보안 장치는 아님)
const MODES = EM.MODE_INFO; // solo = 따로(우리 동네), team = 같이(학교)
const FORM_LIST = ["목본", "초본", "양치식물", "이끼류"];
// '같이'는 넷이 함께 모은 기록이라 사람별 색 대신 군락별 초록 계열로 표시해요
const TEAM_GREEN = { "목본": "#1F6B3A", "초본": "#43A047", "양치식물": "#2A9D8F", "이끼류": "#9BBF3B" };
// 광합성 잠재력: 찍은 순간 날씨 대신 '맑은 날 한낮'(일사 800W/m², 22℃, 습도 55%) 같은 조건으로 다시 계산 → 식물·구역끼리 공정하게 비교
const POT_REF = { sw: 800, temp: 22, rh: 55 };
const potOf = (r) => { try { return M.estimate({ ...POT_REF, psType: r.psType || "C3", growthForm: r.growthForm || "초본", lai: r.lai }).gco2; } catch (e) { return 0; } };
/** GIS 격자 분석: 기록을 size m 칸으로 묶어 칸마다 종 수·저절로 자란 수·평균 잠재력. 기록 사이 빈 칸은 '조사 안 됨' */
function gridCells(recs, size = 15) {
  const pts = recs.filter((r) => isFinite(r.lat) && isFinite(r.lng)); if (!pts.length) return { cells: [], empty: [] };
  const lat0 = pts.reduce((a, r) => a + r.lat, 0) / pts.length, dLat = size / 111320, dLng = size / (111320 * Math.cos(lat0 * Math.PI / 180));
  const key = (r) => `${Math.floor(r.lat / dLat)}|${Math.floor(r.lng / dLng)}`, m = new Map();
  for (const r of pts) { const k = key(r); const o = m.get(k) || { k, rs: [] }; o.rs.push(r); m.set(k, o); }
  const cells = [...m.values()].map((o) => { const [i, j] = o.k.split("|").map(Number); const sp = new Set(o.rs.map((r) => r.koreanName).filter(Boolean)).size;
    return { k: o.k, i, j, b: [[i * dLat, j * dLng], [(i + 1) * dLat, (j + 1) * dLng]], n: o.rs.length, sp, wild: o.rs.filter((r) => r.origin === "wild").length, pot: o.rs.reduce((a, r) => a + potOf(r), 0) / o.rs.length }; });
  const is = cells.map((c) => c.i), js = cells.map((c) => c.j), empty = [];
  const [i0, i1, j0, j1] = [Math.min(...is), Math.max(...is), Math.min(...js), Math.max(...js)];
  if ((i1 - i0 + 1) * (j1 - j0 + 1) <= 900) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (!m.has(`${i}|${j}`)) empty.push({ k: `${i}|${j}`, b: [[i * dLat, j * dLng], [(i + 1) * dLat, (j + 1) * dLng]] });
  return { cells, empty };
}
const pinColor = (r) => r.mode === "team" ? (TEAM_GREEN[r.growthForm] || "#6BAF5B") : rColor(r.researcher);
const PS_LIST = ["C3", "C4", "CAM"];
const DEFAULT_CENTER = [37.4775, 127.1420];
const DEFAULT_MODEL = "claude-sonnet-5-5";
const LS_SET = "ecossam.v1.settings";
const LS_AUTH = "ecossam.v2.auth"; // 한 번 입장하면 그 기기에서는 로그아웃 전까지 자동 입장
const LS_OLD = "ecossam.v1.records";
const LS_HOME = "ecossam.v2.home";
const ACT_COLOR = { high: "#16A34A", mid: "#65A30D", low: "#D98E04" };
const TABS = [
  { id: "today", label: "오늘", icon: "Sun" },
  { id: "solo", label: "따로", icon: "House" },
  { id: "team", label: "같이", icon: "School" },
  { id: "air", label: "CO₂", icon: "Wind" },
  { id: "rx", label: "진단", icon: "Stethoscope" },
  { id: "map", label: "지도", icon: "Map" },
  { id: "archive", label: "아카이브", icon: "Film" },
];

const rColor = (n) => n === STUDENT.name ? STUDENT.color : (RESEARCHERS.find((r) => r.name === n) || {}).color || "#94A3B8";
const whoLabel = (r) => r.group ? `${r.researcher}·${r.group}` : r.researcher;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtDate = (ts) => new Date(ts).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
const fmtDay = (ts) => new Date(ts).toLocaleDateString("ko-KR", { year: "numeric", month: "numeric", day: "numeric" });
const fix = (v, d = 1) => (typeof v === "number" && isFinite(v) ? v.toFixed(d) : "–");
const speciesKey = (r) => (r.scientificName || r.koreanName || "").trim().toLowerCase();

/* ---------- 저장소: 설정은 LocalStorage, 기록·사진은 IndexedDB ---------- */
const store = {
  get(k, d) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const session = {
  get(k) { try { const s = sessionStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
};
const getHome = (name) => { const base = HOME_DEFAULT[name] || { label: "우리 동네", lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };
  const mine = (store.get(LS_HOME, {}) || {})[name]; return mine ? { ...base, lat: mine.lat, lng: mine.lng, custom: true } : base; };
const setHome = (name, v) => { const all = store.get(LS_HOME, {}) || {}; all[name] = v; store.set(LS_HOME, all); };
/** 약속이 너무 오래 걸리면 대신 값(fallback)으로 끝내기 — 휴대폰에서 저장이 멈춰 보이지 않게 */
const withTimeout = (pr, ms, fallback) => new Promise((res) => { let done = false;
  const t = setTimeout(() => { if (!done) { done = true; res(typeof fallback === "function" ? fallback() : fallback); } }, ms);
  Promise.resolve(pr).then((v) => { if (!done) { done = true; clearTimeout(t); res(v); } }, () => { if (!done) { done = true; clearTimeout(t); res(typeof fallback === "function" ? fallback() : fallback); } }); });
const db = {
  _p: null, mem: new Map(),
  open() {
    if (this._p) return this._p;
    this._p = new Promise((res) => {
      try {
        const rq = indexedDB.open("ecossam", 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore("records", { keyPath: "id" });
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return this._p;
  },
  async all() {
    // 읽기에는 시간 제한을 두지 않아요: 오래 걸린다고 빈 목록을 돌려주면 기록이 사라진 것처럼 보여요
    const d = await this.open();
    const list = !d ? [] : await new Promise((res) => { try { const rq = d.transaction("records").objectStore("records").getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); } catch (e) { this._p = null; res([]); } });
    if (!this.mem.size) return list;
    const m = new Map(list.map((x) => [x.id, x])); this.mem.forEach((v, k) => m.set(k, v)); return [...m.values()];
  },
  async put(r) {
    const d = await withTimeout(this.open(), 5000, null);
    if (!d) { this.mem.set(r.id, r); return true; }
    // 아이폰 사파리에서 가끔 저장소가 응답하지 않아요: 6초 넘으면 연결을 새로 열고, 기록은 메모리에 잡아 두었다가 팀 저장소로 올려요
    const ok = await withTimeout(new Promise((res) => { try { const t = d.transaction("records", "readwrite"); t.objectStore("records").put(r); t.oncomplete = () => res(true); t.onerror = () => res(false); t.onabort = () => res(false); } catch (e) { res(false); } }), 6000, false);
    if (ok) this.mem.delete(r.id); else { this.mem.set(r.id, r); this._p = null; }
    return true;
  },
  async del(id) {
    const d = await this.open(); if (!d) { this.mem.delete(id); return; }
    return new Promise((res) => { const t = d.transaction("records", "readwrite"); t.objectStore("records").delete(id); t.oncomplete = () => res(); t.onerror = () => res(); });
  },
};

/* ---------- 예시 데이터 ---------- */
function sampleRecords() {
  const base = Date.now() - 86400000;
  const mk = (i, o) => {
    const est = M.estimate({ sw: o.w.sw, temp: o.w.temp, rh: o.w.rh, psType: o.psType, growthForm: o.growthForm });
    const ppfd = M.ppfdFromSW(o.w.sw);
    return { id: "sample" + i, sample: true, ts: base + i * 3600000, photo: null, notes: "예시 기록입니다. 아카이브 탭에서 ‘예시 지우기’로 정리하세요.",
      accuracy: null, source: "map", ai: null, lai: est.lai, ...o, weather: { ...o.w, ppfd: Math.round(ppfd), par: M.parIndex(ppfd) }, model: est };
  };
  const hm = HOME_DEFAULT["정종화"];
  return [
    mk(1, { mode: "team", place: "학교 화단", researcher: "이정연", lat: 37.4783, lng: 127.1490, koreanName: "갈대", scientificName: "Phragmites australis", confidence: 90,
      growthForm: "초본", psType: "C3", w: { temp: 24, rh: 55, cloud: 10, sw: 720 } }),
    mk(2, { mode: "team", place: "운동장 가장자리", researcher: "신민화", lat: 37.4771, lng: 127.1452, koreanName: "강아지풀", scientificName: "Setaria viridis", confidence: 85,
      growthForm: "초본", psType: "C4", w: { temp: 27, rh: 48, cloud: 5, sw: 810 } }),
    mk(3, { mode: "solo", place: hm.label, researcher: "정종화", lat: hm.lat + 0.0008, lng: hm.lng - 0.0006, koreanName: "신갈나무", scientificName: "Quercus mongolica", confidence: 80,
      growthForm: "목본", psType: "C3", w: { temp: 19, rh: 70, cloud: 80, sw: 140 } }),
  ];
}

/* ---------- 사진 ---------- */
const HEIC_LIB = "https://cdnjs.cloudflare.com/ajax/libs/heic2any/0.0.4/heic2any.min.js";
const loadScript = (src) => new Promise((res, rej) => { const el = document.createElement("script"); el.src = src; el.onload = res; el.onerror = () => rej(new Error("변환 도구를 불러오지 못했어요")); document.head.appendChild(el); });
/** 사진(파일/Blob)을 maxDim 이하 JPEG dataURL로. 큰 사진도 메모리를 덜 쓰게 objectURL·ImageBitmap으로 읽는다 */
async function decodeScaled(blob, maxDim, q) {
  const draw = (src, w0, h0) => {
    const s = Math.min(1, maxDim / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * s)), hh = Math.max(1, Math.round(h0 * s));
    const c = document.createElement("canvas"); c.width = w; c.height = hh; c.getContext("2d").drawImage(src, 0, 0, w, hh);
    return c.toDataURL("image/jpeg", q);
  };
  if (window.createImageBitmap) {
    try { const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" }); const out = draw(bmp, bmp.width, bmp.height); bmp.close && bmp.close(); return out; } catch (e) {}
  }
  const u = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("decode")); i.src = u; });
    return draw(img, img.naturalWidth, img.naturalHeight);
  } finally { URL.revokeObjectURL(u); }
}
/** 앨범 사진 읽기: 일반 JPG/PNG는 바로, 갤럭시·아이폰 HEIC(고효율) 사진은 JPG로 바꿔서 */
async function resizeImage(file, maxDim, q) {
  const heic = /hei[cf]/i.test(file.type || "") || /\.hei[cf]$/i.test(file.name || "");
  if (!heic) { try { return await decodeScaled(file, maxDim, q); } catch (e) { if (file.type && !/octet|^$/.test(file.type)) throw e; } }
  if (!window.heic2any) await loadScript(HEIC_LIB);
  const out = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
  return decodeScaled(Array.isArray(out) ? out[0] : out, maxDim, q);
}

/* ---------- 팀 공용 저장소 (Supabase) ----------
 * 기록은 이 휴대폰(IndexedDB)에 먼저 저장 → 서버(eco_items 표)로 올리고, 다른 선생님 기록을 내려받아 합친다.
 * 사진은 eco-photos 보관함에 올리고 주소만 기록에 남긴다(보관함이 안 되면 사진을 기록 안에 그대로 넣는다). */
const SB_URL = "https://hcvaaxxwqqrbpnloyjzr.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhjdmFheHh3cXFyYnBubG95anpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYwMjI1MTgsImV4cCI6MjEwMTU5ODUxOH0.8TKT8aExXiyazDY313G9BHTvZCSu2yrTdxlgwxpNCB8";
const LS_SINCE = "ecossam.v3.sync.since", LS_DELQ = "ecossam.v3.sync.deletes";
const sbH = (extra) => ({ apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "x-team-pin": TEAM_PIN, ...(extra || {}) });
const PHOTO_KEYS = ["photo", "raw"];
const isData = (v) => typeof v === "string" && v.startsWith("data:");
const cloud = {
  storageOk: true,
  async pull(since) {
    const q = `${SB_URL}/rest/v1/eco_items?select=id,kind,data,deleted,updated_at&order=updated_at.asc&limit=500` + (since ? `&updated_at=gt.${encodeURIComponent(since)}` : "");
    const r = await fetch(q, { headers: sbH(), cache: "no-store" });
    if (!r.ok) throw new Error("pull " + r.status + " " + (await r.text()).slice(0, 120));
    return r.json();
  },
  async upsert(rows) {
    if (!rows.length) return;
    const r = await fetch(`${SB_URL}/rest/v1/eco_items?on_conflict=id`, { method: "POST",
      headers: sbH({ "content-type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }), body: JSON.stringify(rows) });
    if (!r.ok) throw new Error("push " + r.status + " " + (await r.text()).slice(0, 160));
  },
  async upload(path, dataUrl) {
    if (!this.storageOk) return null;
    const f = dataUrlToFile(dataUrl, path.split("/").pop());
    const r = await fetch(`${SB_URL}/storage/v1/object/eco-photos/${path}`, { method: "POST", headers: sbH({ "content-type": f.type || "image/jpeg" }), body: f });
    if (!r.ok) { if (r.status === 400 || r.status === 403 || r.status === 404) this.storageOk = false; return null; }
    return `${SB_URL}/storage/v1/object/public/eco-photos/${path}`;
  },
};
const rnd = () => Math.random().toString(36).slice(2, 8);
/** 기록 속 사진(dataURL)을 보관함에 올리고 주소로 바꾼 사본 */
async function toCloudItem(it) {
  const o = { ...it }; delete o._dirty; delete o._synced;
  const kind = o.kind || "plant";
  for (const k of PHOTO_KEYS) if (isData(o[k])) { const u = await cloud.upload(`${kind}/${o.id}/${k}-${rnd()}.jpg`, o[k]).catch(() => null); if (u) o[k] = u; }
  if (Array.isArray(o.photos)) {
    o.photos = await Promise.all(o.photos.map(async (ph, i) => { const q = { ...ph };
      for (const k of PHOTO_KEYS) if (isData(q[k])) { const u = await cloud.upload(`${kind}/${o.id}/${i}-${k}-${rnd()}.jpg`, q[k]).catch(() => null); if (u) q[k] = u; }
      return q; }));
  }
  return o;
}
/** 사진 주소든 dataURL이든 바이트로 */
async function photoBytes(u) {
  if (isData(u)) return dataUrlBytes(u);
  const r = await fetch(u); return new Uint8Array(await r.arrayBuffer());
}
async function photoDataUrl(u) {
  if (!u || isData(u)) return u;
  const b = await (await fetch(u)).blob();
  return new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = rej; rd.readAsDataURL(b); });
}

/* ---------- 기상 (Open-Meteo) ---------- */
async function fetchWeather(lat, lng) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
    `&current=temperature_2m,relative_humidity_2m,cloud_cover,shortwave_radiation,is_day&timezone=Asia%2FSeoul`;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error("기상 서버 응답 " + r.status);
    const d = await r.json(); const c = d.current;
    if (!c) throw new Error("기상 데이터 형식이 달라요");
    const ppfd = M.ppfdFromSW(c.shortwave_radiation);
    return { temp: c.temperature_2m, rh: c.relative_humidity_2m, cloud: c.cloud_cover, sw: c.shortwave_radiation,
      isDay: c.is_day, ppfd: Math.round(ppfd), par: M.parIndex(ppfd), lat, lng, fetchedAt: Date.now() };
  } finally { clearTimeout(t); }
}

/** 지난 시각의 기상값 (앨범 사진용): 최근 3개월은 예보 API, 그 전은 과거 기록 API */
async function fetchWeatherAt(lat, lng, ts) {
  const d = new Date(ts), p2 = (n) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const recent = Date.now() - ts < 85 * 864e5;
  const base = recent ? "https://api.open-meteo.com/v1/forecast" : "https://archive-api.open-meteo.com/v1/archive";
  const url = `${base}?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&start_date=${day}&end_date=${day}` +
    `&hourly=temperature_2m,relative_humidity_2m,cloud_cover,shortwave_radiation,is_day&timezone=Asia%2FSeoul`;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error("기상 기록 서버 응답 " + r.status);
    const j = await r.json(), h = j.hourly;
    if (!h || !h.time || !h.time.length) throw new Error("그날 기상 기록이 없어요");
    // 정시 값 중 촬영 시각과 가장 가까운 것 (일사량은 앞 1시간 평균이라 다음 정시를 우선)
    const want = d.getHours() + d.getMinutes() / 60 + 0.5;
    let k = Math.min(h.time.length - 1, Math.max(0, Math.round(want)));
    const sw = h.shortwave_radiation[k];
    if (sw == null && h.temperature_2m[k] == null) throw new Error("그 시각 기상 기록이 없어요");
    const ppfd = M.ppfdFromSW(sw || 0);
    return { temp: h.temperature_2m[k], rh: h.relative_humidity_2m[k], cloud: h.cloud_cover[k], sw: sw || 0, isDay: h.is_day ? h.is_day[k] : null,
      ppfd: Math.round(ppfd), par: M.parIndex(ppfd), lat, lng, at: ts, fetchedAt: Date.now(), past: true };
  } finally { clearTimeout(t); }
}

/* ---------- Claude 비전 분석 ---------- */
function buildPrompt(w, lat, lng, mode, pn, ctx, inat) {
  const hasInat = inat && Object.keys(inat).length > 0;
  const inatOf = (sci) => { const x = hasInat && inat[sp2(sci)]; return x ? ` · iNaturalist 관찰: 이 근처 ${INAT_R_KM}km ${x.near}건, 한국 전체 ${x.kr}건${x.ko ? ` (국명 ${x.ko})` : ""}` : ""; };
  const pnText = pn && pn.length ? `
[사진 비교 데이터베이스 Pl@ntNet이 비슷한 사진들과 비교해 뽑은 후보 (점수 = 사진 유사도)]
${pn.map((c, i) => `${i + 1}. ${c.sci}${c.family ? ` (${c.family})` : ""} ${c.score}%${c.common.length ? ` · 영어 이름 ${c.common.join(", ")}` : ""}${inatOf(c.sci)}`).join("\n")}
이 후보들과 사진을 함께 보고 가장 맞는 종을 고르세요. 점수가 낮거나 사진과 안 맞으면 후보 밖에서 직접 판단해도 됩니다.
candidates에는 위 후보들 중 고른 것을 뺀 나머지를 (국명을 붙여) 넣고, confidence는 Pl@ntNet 점수를 참고해 정하세요.${hasInat ? `
iNaturalist 관찰 수는 시민과학자들이 실제로 찍고 여러 사람이 동정에 동의한 '연구등급' 기록 수입니다. 근처에 기록이 많은 종일수록 가능성이 높습니다.
다만 화단·화분의 원예종은 기록이 적을 수 있으니 기록 수만으로 정하지 말고 사진 속 특징과 함께 판단하세요. 한국 전체에도 기록이 거의 없는 종을 고를 때는 신뢰도를 낮추세요.` : ""}` : "";
  const where = ctx && ctx.theme ? `${ctx.theme.place}(${ctx.theme.tag})${ctx.habitat ? ` · ${ctx.habitat}` : ""}` : mode === "solo" ? "주택가·동네" : `학교 교정${ctx && ctx.habitat ? ` · ${ctx.habitat}` : ""}`;
  const crop = ctx && ctx.theme && ctx.theme.tag === "텃밭 작물" ? "\n- 텃밭에서 기르는 작물일 가능성이 높아요. 채소는 품종(예: 적상추, 청경채)까지 알 수 있으면 국명에 쓰세요." : "";
  return `한국 ${where}(위도 ${lat.toFixed(3)}, 경도 ${lng.toFixed(3)})에서 찍은 식물 사진입니다. 사진 속 식물의 종을 알려 주세요.${crop}${pnText}
- 한국에서 실제로 볼 수 있는 종 기준. 원예 품종이면 대표 종명을 쓰세요.
- 사진에 이름표·안내판 글씨가 보이면 참고하되, 실제 모습과 맞는지 확인하세요.
- 확실하지 않으면 신뢰도를 낮추고, 비슷한 후보를 함께 주세요.
아래 형식의 JSON 하나만 출력하세요. 다른 말, 마크다운, 코드펜스 금지. 문자열 안에 큰따옴표(")를 쓰지 마세요.
{"koreanName":"국명","scientificName":"학명(속명 종소명)","family":"과 이름(예: 국화과)","confidence":0~100 정수,
 "candidates":[{"koreanName":"다른 후보 국명","scientificName":"학명","confidence":정수}],
 "growthForm":"목본|초본|양치식물|이끼류","photosynthesisType":"C3|C4|CAM","laiEstimate":0.5~8 숫자,
 "climateIndicator":true 또는 false,
 "origin":"식재|자생|모름 (사진 속 화분·화단 테두리·줄 맞춘 배치·원예 품종이면 식재, 틈새·빈터·풀숲에 저절로 난 것이면 자생)",
 "note":"알아본 근거나 더 정확히 찍을 부위를 한 문장으로"}
candidates는 최대 3개, 없으면 [].`;
}
/** AI 답에서 JSON 꺼내기 (코드펜스·앞뒤 말·끝 쉼표 정도는 고쳐서 읽는다) */
function pickJSON(text) {
  let t = (text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s < 0) throw new Error("no json");
  t = e > s ? t.slice(s, e + 1) : t.slice(s);
  try { return JSON.parse(t); } catch (e1) {}
  const fixed = t.replace(/[“”]/g, "'").replace(/,\s*([}\]])/g, "$1").replace(/:\s*(\d+)\s*%/g, ": $1");
  try { return JSON.parse(fixed); } catch (e2) {}
  // 끝이 잘렸으면 열린 괄호를 닫아 본다
  let open = [], inStr = false, esc = false;
  for (const ch of fixed) { if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true; else if (ch === "{" || ch === "[") open.push(ch); else if (ch === "}" || ch === "]") open.pop(); }
  const closed = (inStr ? fixed + '"' : fixed).replace(/,\s*$/, "") + open.reverse().map((c) => (c === "{" ? "}" : "]")).join("");
  return JSON.parse(closed);
}
function parseAI(text) {
  const o = pickJSON(text);
  if (!PS_LIST.includes(o.photosynthesisType)) o.photosynthesisType = "C3";
  if (!FORM_LIST.includes(o.growthForm)) o.growthForm = "초본";
  o.confidence = M.clamp(Math.round(Number(String(o.confidence).replace(/[^\d.]/g, "")) || 0), 0, 100);
  o.candidates = Array.isArray(o.candidates) ? o.candidates.filter((c) => c && c.koreanName).slice(0, 3) : [];
  o.origin = /식재|planted|심은/.test(String(o.origin || "")) ? "planted" : /자생|wild|저절로/.test(String(o.origin || "")) ? "wild" : "";
  // 예전 화면과 맞추기
  if (!o.taxonomy) o.taxonomy = { family: o.family || "" };
  if (!o.carbonFixationEst) o.carbonFixationEst = { laiEstimate: o.laiEstimate, comment: "" };
  if (!o.ecologicalInsight) o.ecologicalInsight = { climateIndicator: !!o.climateIndicator, note: o.note || "", classroom: "" };
  return o;
}

/** Claude 부르기: 이 기기에 키가 있으면 직접, 없으면 팀 공용 서버(/api/ai)로 */
const TEAM_AI = "/api/ai";
const aiReady = (st) => !!(st && (st.apiKey || st.team));
async function callClaude(st, { max_tokens = 1400, system, content }) {
  const body = { model: (st && st.model) || DEFAULT_MODEL, max_tokens, system, messages: [{ role: "user", content }] };
  const direct = !!(st && st.apiKey);
  const r = await fetch(direct ? "https://api.anthropic.com/v1/messages" : TEAM_AI, {
    method: "POST",
    headers: direct
      ? { "content-type": "application/json", "x-api-key": st.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }
      : { "content-type": "application/json", "x-team-pin": TEAM_PIN },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    let msg = ""; try { const j = await r.json(); msg = (j.error && (j.error.message || j.error)) || ""; } catch (e) {}
    if (!direct && r.status === 503) throw new Error("팀 공용 AI 키가 아직 연결되지 않았어요. 설정에서 이 기기용 키를 넣거나 관리자에게 알려 주세요.");
    if (r.status === 401) throw new Error(direct ? "API 키가 올바르지 않아요. 설정에서 키를 다시 확인하세요." : "팀 공용 AI 키가 올바르지 않아요. 관리자에게 알려 주세요.");
    if (r.status === 404) throw new Error(`모델 '${body.model}'을 찾을 수 없어요. 설정에서 모델 이름을 바꿔 보세요.`);
    if (r.status === 429) throw new Error("요청이 많아 잠시 막혔어요. 1분 뒤 다시 시도하세요.");
    if (r.status === 400 && /credit|balance/i.test(String(msg))) throw new Error("API 크레딧이 부족해요. console.anthropic.com에서 충전해 주세요.");
    throw new Error(`AI 요청 실패 (${r.status}) ${msg}`.trim());
  }
  const d = await r.json();
  const text = (d.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
  if (d.stop_reason === "max_tokens" && !/\}\s*$/.test(text.trim())) throw new Error("AI 답이 너무 길어 중간에 끊겼어요. 한 번 더 눌러 주세요.");
  return text;
}
/** Pl@ntNet: 전 세계 식물 사진 데이터와 비교해 후보 뽑기 (키는 사이트 주소로 잠겨 있어 브라우저에서 바로 부름) */
async function plantnetIdentify(key, dataUrl) {
  const fd = new FormData();
  fd.append("images", dataUrlToFile(dataUrl, "plant.jpg")); fd.append("organs", "auto");
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(`https://my-api.plantnet.org/v2/identify/all?api-key=${encodeURIComponent(key)}&nb-results=5`, { method: "POST", body: fd, signal: ctrl.signal });
    if (r.status === 404) return { list: [], notPlant: true };
    if (!r.ok) throw new Error("Pl@ntNet " + r.status);
    const j = await r.json();
    return { list: (j.results || []).map((x) => ({ sci: x.species.scientificNameWithoutAuthor, family: x.species.family && x.species.family.scientificNameWithoutAuthor,
      common: (x.species.commonNames || []).slice(0, 2), score: Math.round((x.score || 0) * 100) })), left: j.remainingIdentificationRequests };
  } finally { clearTimeout(t); }
}
/* ---------- iNaturalist: 전 세계 시민과학 관찰 기록으로 후보 교차 검증 ----------
   키 없이 브라우저에서 바로 부르는 공개 API. '연구등급' = 여러 사람이 동정에 동의한 관찰.
   한 번 동정할 때 2~4번만 부른다 (iNaturalist 권장 한도: 분당 60회 이하). */
const INAT = "https://api.inaturalist.org/v1";
const INAT_R_KM = 3;
const KR_BOX = "swlat=33&swlng=124.5&nelat=38.7&nelng=131.9"; // 한국 전체(대략적인 사각형)
const sp2 = (x) => String(x || "").replace(/[×x]\s/g, "").trim().split(/\s+/).slice(0, 2).join(" ").toLowerCase();
const isBinomial = (x) => /^[a-z]+ [a-z-]+$/.test(sp2(x));
const _inatCache = new Map();
async function inatCounts(names, where) {
  const url = `${INAT}/observations/species_counts?taxon_name=${encodeURIComponent(names.join(","))}&${where}&quality_grade=research&locale=ko&per_page=50`;
  if (_inatCache.has(url)) return _inatCache.get(url);
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error("iNaturalist " + r.status);
    const j = await r.json(), m = new Map();
    (j.results || []).forEach((x) => {
      const tx = x.taxon || {}, k = sp2(tx.name), ph = tx.default_photo || {};
      const prev = m.get(k); // 아종·변종 기록은 종으로 합친다
      m.set(k, { count: (prev ? prev.count : 0) + (x.count || 0), id: (prev && prev.id) || tx.id, ko: (prev && prev.ko) || tx.preferred_common_name || "",
        photo: (prev && prev.photo) || ph.square_url || "", attr: (prev && prev.attr) || ph.attribution || "" });
    });
    _inatCache.set(url, m);
    return m;
  } finally { clearTimeout(t); }
}
/** 학명 목록 → { 학명: { near: 반경 3km 연구등급 관찰 수, kr: 한국 전체 관찰 수, id, ko, photo, attr } } */
async function inatCheck(names, lat, lng) {
  const uniq = [...new Map(names.filter(isBinomial).map((n) => [sp2(n), n])).values()].slice(0, 8);
  if (!uniq.length) return {};
  const [near, kr] = await Promise.all([
    inatCounts(uniq, `lat=${lat.toFixed(3)}&lng=${lng.toFixed(3)}&radius=${INAT_R_KM}`),
    inatCounts(uniq, KR_BOX)]);
  const out = {};
  uniq.forEach((n) => { const k = sp2(n), a = near.get(k), b = kr.get(k), i = b || a || {};
    out[k] = { near: a ? a.count : 0, kr: b ? b.count : 0, id: i.id || null, ko: i.ko || "", photo: i.photo || "", attr: i.attr || "" }; });
  return out;
}
const inatUrl = (x) => x && x.id ? `https://www.inaturalist.org/taxa/${x.id}` : "";
const aiSourceLabel = (s) => {
  s = String(s || "");
  const parts = [s.startsWith("plantnet") ? "Pl@ntNet 사진 비교" : s.includes("실패") ? "Pl@ntNet 연결 실패" : "", "Claude 판단", s.includes("inat") ? "iNaturalist 관찰 기록 교차 검증" : ""].filter(Boolean);
  return parts.join(" + ");
};
/** AI 결과 아래: iNaturalist 관찰 기록으로 본 교차 검증 (답 + 다른 후보 비교 사진) */
function InatCheck({ ai }) {
  if (!ai || (!ai.inat && !(ai.candidates || []).some((c) => c.inat))) {
    return ai && ai.inatErr ? html`<p class="inat-note">iNaturalist 교차 검증에 연결하지 못했어요 (AI 판단만 표시).</p>` : null;
  }
  const r = (ai.inatAt && ai.inatAt.r) || INAT_R_KM;
  const rows = [{ name: ai.koreanName, sci: ai.scientificName, x: ai.inat, main: true },
    ...(ai.candidates || []).map((c) => ({ name: c.koreanName, sci: c.scientificName, x: c.inat }))]
    .filter((y, i, a) => y.x && a.findIndex((z) => sp2(z.sci) === sp2(y.sci)) === i);
  const tone = (x) => x.near > 0 ? "ok" : x.kr > 0 ? "mid" : "no";
  return html`<div class="inat">
    <div class="inat-h"><b>iNaturalist 교차 검증</b><small>전 세계 시민과학 관찰 중 '연구등급' 기록 수</small></div>
    ${ai.inatWarn ? html`<p class="inat-warn">${ai.inatWarn}</p>` : null}
    <div class="inat-rows">${rows.map((y) => html`<a key=${y.sci} class=${"inat-row " + tone(y.x)} href=${inatUrl(y.x) || null} target="_blank" rel="noopener"
        title=${y.x.attr ? `사진: ${y.x.attr}` : ""}>
      ${y.x.photo ? html`<img src=${y.x.photo} alt=${`${y.name} iNaturalist 참고 사진`} loading="lazy" />` : html`<span class="inat-noimg"></span>`}
      <span class="inat-t"><b>${y.name}${y.main ? html` <i>AI 답</i>` : null}</b><small class="italic">${y.sci}</small></span>
      <span class="inat-n near"><b class="mono">${y.x.near}</b><small>근처 ${r}km</small></span>
      <span class="inat-n"><b class="mono">${y.x.kr}</b><small>한국</small></span></a>`)}</div>
    <p class="inat-note">사진을 누르면 iNaturalist에서 실제 관찰 사진과 비교할 수 있어요. 원예종은 기록이 적을 수 있어요.</p>
  </div>`;
}

async function analyzePlant({ settings, dataUrl, weather, lat, lng, mode, ctx }) {
  const b64 = dataUrl.split(",")[1];
  let pn = null, pnErr = "";
  if (settings && settings.plantnet) { try { pn = await plantnetIdentify(settings.plantnet, dataUrl); } catch (e) { pnErr = e.message || String(e); } }
  // 1차 교차 검증: 사진 비교 후보들이 이 근처·한국에서 실제로 관찰되는 종인지
  let inat = {}, inatOk = true;
  if (pn && pn.list.length) { try { inat = await inatCheck(pn.list.map((c) => c.sci), lat, lng); } catch (e) { inatOk = false; } }
  const text = await callClaude(settings, { max_tokens: 6000, system: "당신은 한국 식물 동정 도우미입니다. 응답은 반드시 유효한 JSON 객체 하나여야 합니다.",
    content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } }, { type: "text", text: buildPrompt(weather, lat, lng, mode, pn && pn.list, ctx, inat) }] });
  let o;
  try { o = parseAI(text); } catch (e) { try { console.warn("AI 응답", text); } catch (x) {} throw new Error("AI 응답을 해석하지 못했어요. 한 번 더 눌러 주세요."); }
  // Pl@ntNet 점수를 후보·답에 붙이기
  if (pn && pn.list.length) {
    const norm = (x) => String(x || "").toLowerCase().split(" ").slice(0, 2).join(" ");
    const scoreOf = (sci) => { const m = pn.list.find((c) => norm(c.sci) === norm(sci)); return m ? m.score : null; };
    o.pnScore = scoreOf(o.scientificName);
    o.candidates = o.candidates.map((c) => ({ ...c, pnScore: scoreOf(c.scientificName) }));
    o.plantnet = pn.list; o.source = "plantnet+claude";
  } else o.source = pnErr ? "claude (Pl@ntNet 실패)" : "claude";
  // 2차 교차 검증: AI가 고른 답과 다른 후보까지 iNaturalist 관찰 기록을 붙인다
  if (inatOk) {
    try {
      const need = [o.scientificName, ...o.candidates.map((c) => c.scientificName)].filter((n) => isBinomial(n) && !inat[sp2(n)]);
      if (need.length) Object.assign(inat, await inatCheck(need, lat, lng));
      const at = (sci) => inat[sp2(sci)] || null;
      o.inat = at(o.scientificName);
      o.candidates = o.candidates.map((c) => ({ ...c, inat: at(c.scientificName) }));
      o.inatAt = { lat: +lat.toFixed(3), lng: +lng.toFixed(3), r: INAT_R_KM, ts: Date.now() };
      // 한국 관찰 기록이 없는 답인데, 근처에서 관찰되는 다른 후보가 있으면 알려 준다
      if (o.inat && o.inat.kr === 0) {
        const alt = o.candidates.filter((c) => c.inat && c.inat.near > 0).sort((a, b) => b.inat.near - a.inat.near)[0];
        o.inatWarn = `iNaturalist에서 한국 연구등급 관찰 기록을 찾지 못한 종이에요${alt ? `. 근처에서 ${alt.inat.near}건 관찰된 '${alt.koreanName}'도 확인해 보세요` : ". 원예종이 아니라면 다시 확인해 주세요"}.`;
      }
      o.source += "+inat";
    } catch (e) { o.inatErr = true; }
  } else o.inatErr = true;
  return o;
}

/* ---------- 협의회 녹음 정리 ---------- */
function minutesPrompt({ transcript, when, place, people, title, content }) {
  return `당신은 학교 교사 연구 모임 '기후행동 실천모임 에코쌤즈'의 협의회 서기입니다. 아래는 휴대폰 음성 인식으로 받아 적은 회의 원문입니다.
음성 인식이라 띄어쓰기·맞춤법 오류, 잘린 문장, 같은 말 반복, 잡담이 섞여 있습니다. 문맥으로 바로잡되, 원문에 없는 사실·숫자·이름·날짜는 절대 지어내지 마세요.
회의 정보: 일시 ${when}, 장소 ${place || "미기재"}, 참석 ${people.join(", ") || "미기재"}${title ? `, 기존 안건 "${title}"` : ""}.
${content ? `이미 적혀 있던 메모(함께 반영):\n${content}\n` : ""}
학교 협의록에 바로 옮겨 적을 수 있게 공문체(~함, ~하기로 함)로 간결하게 정리하고, 아래 JSON 하나만 출력하세요. 마크다운·코드펜스 금지.
{
 "title": "안건을 한 줄로 (25자 이내)",
 "content": "협의 내용. 주제별로 '1. 소주제' 다음 줄에 '- 핵심 내용' 형식, 줄바꿈은 \\n",
 "decisions": "결정 사항. '- ' 로 시작하는 줄들, 없으면 빈 문자열",
 "todos": [{"what": "할 일", "who": "참석자 이름 중 담당(모르면 빈 문자열)", "when": "기한(말한 경우만)"}]
}

[회의 원문]
${transcript}`;
}
function parseMinutes(text) {
  const t = (text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  const o = JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t);
  return { title: String(o.title || "").trim(), content: String(o.content || "").trim(), decisions: String(o.decisions || "").trim(),
    todos: Array.isArray(o.todos) ? o.todos.filter((x) => x && x.what).map((x) => ({ what: String(x.what), who: String(x.who || ""), when: String(x.when || "") })) : [] };
}
async function summarizeMeeting(settings, info) {
  const text = await callClaude(settings, { max_tokens: 10000, system: "응답은 반드시 유효한 JSON 객체 하나여야 합니다.", content: [{ type: "text", text: minutesPrompt(info) }] });
  try { return parseMinutes(text); } catch (e) { throw new Error("AI 정리 결과를 해석하지 못했어요. 다시 눌러 보세요."); }
}
const todosToText = (todos) => (todos || []).map((t) => `- ${t.what}${t.who ? ` (담당: ${t.who})` : ""}${t.when ? ` · ${t.when}` : ""}`).join("\n");
const textToTodos = (s) => String(s || "").split("\n").map((l) => l.replace(/^\s*[-•·*]\s*/, "").trim()).filter(Boolean).map((l) => {
  const m = l.match(/^(.*?)(?:\s*\(담당:\s*([^)]*)\))?(?:\s*·\s*(.+))?$/); return { what: (m && m[1]) || l, who: (m && m[2]) || "", when: (m && m[3]) || "" }; });

/* ---------- 내보내기 ---------- */
function saveFile(name, blobOrText, type) {
  const blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type });
  const u = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
async function shareFile(name, blob) {
  try {
    const f = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; }
  } catch (e) { if (e && e.name === "AbortError") return true; }
  return false;
}
/** dataURL → File (동기: 아이폰은 버튼을 누른 그 순간에 공유 창을 열어야 해서 기다림 없이 만든다) */
function dataUrlToFile(url, name) {
  const i = url.indexOf(","), mime = (url.slice(5, i).split(";")[0]) || "image/jpeg", b = atob(url.slice(i + 1)), a = new Uint8Array(b.length);
  for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k);
  return new File([a], name, { type: mime });
}
const IN_APP = typeof navigator !== "undefined" && /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|BAND\//i.test(navigator.userAgent || "");
const IS_IOS = typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
/** 어디서든 사진을 앨범에 저장하는 창 열기 */
const openSaver = (items, title) => window.dispatchEvent(new CustomEvent("eco-save", { detail: { items, title } }));

/** 앨범에 저장: 공유 창(아이폰 '이미지 저장', 안드로이드 '갤러리'), 안 되면 길게 눌러 저장 */
function PhotoSaver({ items: given, title, onClose }) {
  const [msg, setMsg] = useState(""), [done, setDone] = useState({});
  // 서버에 있는 사진은 미리 받아 둔다 (아이폰은 버튼을 누른 순간 바로 공유 창을 열어야 해서)
  const [items, setItems] = useState(() => (given.every((it) => isData(it.url)) ? given : null));
  useEffect(() => { if (items) return; let live = true;
    Promise.all(given.map(async (it) => ({ ...it, url: await photoDataUrl(it.url).catch(() => it.url) }))).then((x) => { if (live) setItems(x); });
    return () => { live = false; }; }, []);
  if (!items) return html`<div class="modal-bg" onClick=${onClose}><div class="modal max-w-md text-center py-8" onClick=${(e) => e.stopPropagation()}>
    <${Icon} name="Loader2" size=${24} className="animate-spin text-photon" /><p class="mt-2 text-[14px]">사진 ${given.length}장 준비하는 중…</p></div></div>`;
  const CH = 10; // 한 번에 공유할 장수 (아이폰은 너무 많으면 실패)
  const chunks = []; for (let i = 0; i < items.length; i += CH) chunks.push(items.slice(i, i + CH));
  const canShareFiles = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [dataUrlToFile(items[0].url, items[0].name)] })); } catch (e) { return false; } })();
  const shareChunk = (ci) => {
    setMsg("");
    try {
      const files = chunks[ci].map((it) => dataUrlToFile(it.url, it.name));
      navigator.share({ files }).then(() => setDone((d) => ({ ...d, [ci]: true })), (e) => {
        if (e && e.name === "AbortError") return;
        setMsg("저장 창을 열지 못했어요. 아래 사진을 길게 눌러 '사진 앱에 저장(이미지 저장)'을 눌러 주세요.");
      });
    } catch (e) { setMsg("저장 창을 열지 못했어요. 아래 사진을 길게 눌러 저장해 주세요."); }
  };
  const download = () => chunks.flat().forEach((it, i) => setTimeout(() => saveFile(it.name, dataUrlToFile(it.url, it.name)), i * 350));
  return html`<div class="modal-bg" onClick=${onClose}>
    <div class="modal max-w-md" role="dialog" aria-modal="true" aria-label="앨범에 저장" onClick=${(e) => e.stopPropagation()}>
      <div class="flex items-center gap-2 mb-2"><${Icon} name="ImageDown" size=${20} className="text-photon" />
        <h2 class="font-display text-[20px] text-snow">${title || "앨범에 저장"}</h2>
        <button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button></div>
      ${IN_APP && html`<div class="err mb-3">카카오톡·네이버 같은 앱 안에서 열려 있어 저장이 막힐 수 있어요. 오른쪽 위(또는 아래) <b>⋯ 메뉴 → 다른 브라우저로 열기</b>(사파리·크롬)로 열면 바로 저장돼요.</div>`}
      ${canShareFiles
        ? html`<div class="grid gap-2">${chunks.map((c, ci) => html`<button key=${ci} type="button" class="btn-save" onClick=${() => shareChunk(ci)}>
            <${Icon} name=${done[ci] ? "Check" : "ImageDown"} size=${18} />${chunks.length > 1 ? `${ci * CH + 1}~${ci * CH + c.length}번째 ` : ""}사진 ${c.length}장 앨범에 저장${done[ci] ? " ✓" : ""}</button>`)}
            <p class="text-[12px] text-mist leading-relaxed">${IS_IOS ? "열리는 창에서 <이미지 저장> 또는 <N개의 이미지 저장>을 누르세요." : "열리는 창에서 갤러리(사진) 또는 '기기에 저장'을 고르세요."}</p></div>`
        : html`<button type="button" class="btn-save" onClick=${download}><${Icon} name="Download" size=${18} />사진 ${items.length}장 내려받기</button>
            <p class="text-[12px] text-mist mt-2 leading-relaxed">내려받은 사진은 '다운로드' 폴더에 들어가요. 갤러리 앱에서 '다운로드' 앨범을 보세요.</p>`}
      ${msg && html`<div class="err mt-2">${msg}</div>`}
      <p class="text-[12.5px] text-snow font-semibold mt-3 mb-1.5">또는 사진을 <b>길게 눌러</b> 저장</p>
      <div class="saver-grid">${items.slice(0, 60).map((it, i) => html`<img key=${i} src=${it.url} alt=${it.name} />`)}</div>
      ${items.length > 60 && html`<p class="text-[12px] text-mist mt-1">… 외 ${items.length - 60}장</p>`}
    </div>
  </div>`;
}
const today = () => new Date().toISOString().slice(0, 10);
function toGeoJSON(recs) {
  return JSON.stringify({ type: "FeatureCollection", name: "에코쌤즈_따로또같이_광합성지도", features: recs.map((r) => ({
    type: "Feature", geometry: { type: "Point", coordinates: [r.lng, r.lat] },
    properties: { id: r.id, mode: MODES[r.mode] ? MODES[r.mode].label : "", place: r.place || "", datetime: new Date(r.ts).toISOString(),
      researcher: r.researcher, koreanName: r.koreanName, scientificName: r.scientificName, confidence: r.confidence, growthForm: r.growthForm,
      photosynthesisType: r.psType, family: r.ai && r.ai.taxonomy ? r.ai.taxonomy.family : "", temp_c: r.weather.temp, rh_pct: r.weather.rh,
      cloud_pct: r.weather.cloud, sw_wm2: r.weather.sw, ppfd: r.weather.ppfd, par_index: r.weather.par, activity: M.activity(r.weather.ppfd).label,
      a_leaf_umol: r.model.aLeaf, lai: r.model.lai, gco2_h_m2: r.model.gco2, gps_accuracy_m: r.accuracy, location_source: r.source || "", sample: !!r.sample, notes: r.notes || "" } })) }, null, 2);
}
function toCSV(recs) {
  const head = ["일시", "따로/같이", "탐구 주제", "식재/자생", "서식지", "장소", "연구원", "위도", "경도", "위치 기준", "GPS정확도(m)", "국명", "학명", "신뢰도(%)", "과", "생활형", "광합성유형",
    "기온(℃)", "습도(%)", "운량(%)", "일사량(W/m²)", "PPFD(µmol/m²/s)", "PAR지수", "광합성활성", "잎 순광합성(µmol/m²/s)",
    "LAI", "탄소고정(gCO₂/h·m²)", "기후지표종", "메모", "AI 광합성 해설", "AI 기후지표 근거", "AI 수업 연계 조언", "예시"];
  const src = { gps: "GPS", map: "지도 지정", home: "우리 동네 기본 위치", photo: "사진 위치정보", default: "임시 위치" };
  const rows = recs.map((r) => [new Date(r.ts).toLocaleString("ko-KR"), MODES[r.mode] ? MODES[r.mode].label : "",
    recTheme(r) ? recTheme(r).tag : "학교", r.origin === "planted" ? "식재" : r.origin === "wild" ? "자생" : "", r.habitat || "", r.place || "", whoLabel(r), r.lat, r.lng, src[r.source] || "", r.accuracy ?? "",
    r.koreanName, r.scientificName, r.confidence ?? "", r.ai && r.ai.taxonomy ? r.ai.taxonomy.family : "", r.growthForm, r.psType,
    r.weather.temp, r.weather.rh, r.weather.cloud, r.weather.sw, r.weather.ppfd, r.weather.par, M.activity(r.weather.ppfd).label,
    r.model.aLeaf, r.model.lai, r.model.gco2, r.ai && r.ai.ecologicalInsight && r.ai.ecologicalInsight.climateIndicator ? "O" : "",
    (r.notes || "").replace(/\n/g, " "), (r.ai && r.ai.carbonFixationEst && r.ai.carbonFixationEst.comment) || "",
    (r.ai && r.ai.ecologicalInsight && r.ai.ecologicalInsight.note) || "", (r.ai && r.ai.ecologicalInsight && r.ai.ecologicalInsight.classroom) || "", r.sample ? "O" : ""]
    .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
  return "﻿" + head.join(",") + "\n" + rows.join("\n");
}

/* ---------- 아이콘 (Lucide) ---------- */
function Icon({ name, size = 18, className = "", stroke = 2 }) {
  const lib = window.lucide && window.lucide.icons;
  const ALIAS = { Loader2: "LoaderCircle", LoaderCircle: "Loader2", Table2: "Table", Settings2: "Settings", House: "Home", Home: "House", TrainFront: "Train", BarChart3: "ChartColumn", ChartColumn: "BarChart3" };
  let node = lib && (lib[name] || lib[ALIAS[name]]);
  if (!node) return html`<span style=${{ width: size, height: size, display: "inline-block" }}></span>`;
  if (node[0] === "svg") node = node[2] || [];
  return html`<svg xmlns="http://www.w3.org/2000/svg" width=${size} height=${size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width=${stroke} stroke-linecap="round" stroke-linejoin="round" class=${"shrink-0 " + className}
    aria-hidden="true">${node.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))}</svg>`;
}

/* ---------- 작은 컴포넌트 ---------- */
const Dot = ({ color, size = 8 }) => html`<span class="inline-block rounded-full shrink-0" style=${{ width: size, height: size, background: color }}></span>`;
const Chip = ({ on, onClick, children, color }) => html`<button type="button" onClick=${onClick}
  class=${"chip " + (on ? "chip-on" : "")} style=${on && color ? { borderColor: color, background: color } : null}>${children}</button>`;
const Label = ({ children }) => html`<div class="lbl">${children}</div>`;
const ModeTag = ({ mode, small }) => { const m = MODES[mode] || MODES.team;
  return html`<span class=${"mode-tag" + (small ? " mode-tag-s" : "")} style=${{ color: m.color, borderColor: m.color }}>${m.label}</span>`; };

function ParGauge({ par, ppfd, size = 132 }) {
  const r = 52, c = Math.PI * r, v = M.clamp(par || 0, 0, 100);
  const act = M.activity(ppfd);
  return html`<svg viewBox="0 0 128 76" width=${size} height=${size * 76 / 128} role="img" aria-label=${`PAR 지수 ${v}`}>
    <defs><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="#F5B70B"/><stop offset=".45" stop-color="#84CC16"/><stop offset="1" stop-color="#16A34A"/></linearGradient></defs>
    <path d="M12 68 A52 52 0 0 1 116 68" fill="none" stroke="#E6EFDC" stroke-width="10" stroke-linecap="round"/>
    <path d="M12 68 A52 52 0 0 1 116 68" fill="none" stroke="url(#pg)" stroke-width="10" stroke-linecap="round"
      stroke-dasharray=${`${(c * v) / 100} ${c}`} style=${{ transition: "stroke-dasharray .8s ease" }}/>
    <text x="64" y="58" text-anchor="middle" class="mono" font-size="24" font-weight="700" fill="#1D3B2A">${v}</text>
    <text x="64" y="72" text-anchor="middle" font-size="9" fill=${ACT_COLOR[act.key]}>${act.label}</text>
  </svg>`;
}

/* ---------- 포스터식 머리 그림 ---------- */
const ART = (() => {
  const sprig = (x, y, k, c, flip) => {
    const d = flip ? -1 : 1; let o = `<path d="M${x} ${y} Q${x + d * 22 * k} ${y - 85 * k} ${x + d * 10 * k} ${y - 170 * k}" fill="none" stroke="${c}" stroke-width="${5 * k}" stroke-linecap="round"/>`;
    for (let i = 0; i < 7; i++) {
      const t = (i + 1) / 8, px = x + d * 18 * k * Math.sin(t * 3), py = y - t * 165 * k, side = i % 2 ? 1 : -1;
      const lx = px + side * 15 * k, rot = side * d * 38;
      o += `<ellipse cx="${lx.toFixed(1)}" cy="${py.toFixed(1)}" rx="${(17 - i) * k}" ry="${7 * k}" transform="rotate(${rot} ${lx.toFixed(1)} ${py.toFixed(1)})" fill="${c}"/>`;
    }
    return o;
  };
  const eye = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r * 0.78}" ry="${r}" fill="#fff" stroke="#1D3B2A" stroke-width="2"/><ellipse cx="${x + r * 0.12}" cy="${y + r * 0.15}" rx="${r * 0.42}" ry="${r * 0.55}" fill="#1D3B2A"/><circle cx="${x - r * 0.05}" cy="${y - r * 0.2}" r="${r * 0.16}" fill="#fff"/>`;
  return `
  <path d="M0 300 L0 205 Q130 150 270 192 Q390 228 480 186 Q610 136 735 186 Q860 232 1000 172 L1000 300 Z" fill="#C6DE3A"/>
  <g fill="#2E8B4E"><circle cx="330" cy="200" r="62"/><circle cx="420" cy="150" r="58"/><circle cx="585" cy="140" r="58"/><circle cx="690" cy="196" r="66"/></g>
  ${sprig(150, 290, 1.05, "#3E9E3A", false)}${sprig(205, 295, 0.7, "#5DB548", true)}${sprig(850, 292, 1.05, "#A6D93C", true)}${sprig(800, 296, 0.68, "#7CC242", false)}
  <g>
    <rect x="300" y="128" width="84" height="175" rx="12" fill="#F6EBDD" stroke="#1D3B2A" stroke-width="2"/>
    <rect x="292" y="104" width="100" height="32" rx="8" fill="#3B8FD1" stroke="#1D3B2A" stroke-width="2"/>
    <circle cx="308" cy="118" r="5" fill="#9FD3F5"/>
    <rect x="296" y="158" width="92" height="56" rx="8" fill="#3B8FD1" stroke="#1D3B2A" stroke-width="2"/>
    ${eye(329, 184, 12)}${eye(355, 184, 12)}
    <path d="M332 203 Q342 210 352 203" fill="none" stroke="#1D3B2A" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="292" cy="250" r="15" fill="#3B8FD1" stroke="#1D3B2A" stroke-width="2"/>
  </g>
  <g>
    <circle cx="500" cy="196" r="92" fill="#4FB7E8" stroke="#1D3B2A" stroke-width="2.5"/>
    <path d="M430 150 Q455 128 482 142 Q500 160 480 178 Q462 196 474 214 Q470 240 444 236 Q420 214 424 186 Q418 166 430 150 Z" fill="#5CB85C"/>
    <path d="M540 128 Q570 136 576 160 Q588 190 566 206 Q544 214 538 194 Q534 174 520 166 Q514 144 540 128 Z" fill="#5CB85C"/>
    <path d="M512 248 Q540 240 556 256 Q540 280 512 276 Q500 262 512 248 Z" fill="#5CB85C"/>
    ${eye(482, 192, 15)}${eye(516, 192, 15)}
    <path d="M490 222 L499 230 L508 222" fill="none" stroke="#1D3B2A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g>
    <path d="M668 170 L760 162 L770 300 L676 300 Z" fill="#3B8FD1" stroke="#1D3B2A" stroke-width="2"/>
    <path d="M612 182 Q612 112 650 112 Q688 112 688 182" fill="none" stroke="#F2D94E" stroke-width="12" stroke-linecap="round"/>
    <path d="M592 176 L712 176 L726 304 L578 304 Z" fill="#F2D94E" stroke="#1D3B2A" stroke-width="2.2" stroke-linejoin="round"/>
    ${eye(636, 222, 13)}${eye(664, 222, 13)}
    <path d="M638 246 Q650 256 662 246" fill="none" stroke="#1D3B2A" stroke-width="2.5" stroke-linecap="round"/>
    <g stroke="#fff" stroke-width="3.5" stroke-linecap="round"><path d="M690 196 L704 184"/><path d="M694 212 L712 206"/><path d="M684 186 L692 170"/></g>
    <circle cx="722" cy="256" r="15" fill="#3B8FD1" stroke="#1D3B2A" stroke-width="2"/>
  </g>
  <path d="M0 300 L0 246 Q170 214 340 252 Q510 288 660 250 Q830 210 1000 242 L1000 300 Z" fill="#8CC63F"/>
  <path d="M0 300 L0 284 Q500 258 1000 284 L1000 300 Z" fill="#F6FAF2"/>`;
})();

function Hero({ children }) {
  return html`<header class="hero">
    <div class="hero-in">
      ${children}
      <h1 class="hero-title"><span class="y">기후행동 실천모임</span> <span class="w">에코쌤즈</span></h1>
      <div class="hero-sub">함께 배우고, 함께 실천하는 기후행동!</div>
      <div class="hero-motto"><span class="m-solo">따로</span><span class="m-amp">기록하고,</span><span class="m-team">함께</span><span class="m-amp">바꾸다</span><span class="m-rest">각자의 관찰이 모여, 학교의 변화를 만들다</span></div>
    </div>
    <svg class="hero-art" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" role="img"
      aria-label="텀블러, 지구, 장바구니 캐릭터가 언덕과 풀잎 사이에서 웃고 있는 그림" dangerouslySetInnerHTML=${{ __html: ART }}></svg>
  </header>`;
}

/** 언제나 위에 있는 이동 막대: 뒤로 · 처음(로고) · 멤버 전환 · 설정 · 나가기 */
function NavBar({ tab, name, canBack, onBack, onHome, onSwitch, onSettings, onLogout, hasKey }) {
  const t = TABS.find((x) => x.id === tab) || TABS[0];
  const sub = { solo: "각자 우리 동네에서", team: "학교에서 다 같이", air: "식물과 이산화탄소 · 실험과 장소 비교", rx: "따로 기록하고, 함께 바꾸다 · 진단과 처방", map: "따로 또 같이, 한 장의 지도", activity: "우리가 함께한 순간", archive: "사진·영상·데이터로 남기기", today: "따로 기록하고, 함께 바꾸다" }[tab];
  return html`<div class="strip">
    <div class="strip-in">
      <button type="button" class="nav-btn" onClick=${onBack} aria-label=${canBack ? "뒤로 가기" : "처음 화면으로"} disabled=${!canBack && tab === "today"}>
        <${Icon} name="ChevronLeft" size=${22} /><span class="nav-lbl">뒤로</span></button>
      <button type="button" class="nav-logo" onClick=${onHome} aria-label="처음 화면(오늘)으로">
        <span class="strip-team">기후행동 실천모임 <b>에코쌤즈</b></span>
        <span class="strip-title"><${Icon} name=${t.icon} size=${18} />${t.label}<small>${sub}</small></span>
      </button>
      <div class="flex items-center gap-1.5 shrink-0 ml-auto">
        ${VIEW ? html`<span class="nav-me"><${Icon} name="Eye" size=${14} /><span>보기</span></span>` : html`<button type="button" class="nav-me" onClick=${onSwitch} aria-label="멤버 전환">
          <${Dot} color=${rColor(name)} size=${10} /><span>${name}</span><${Icon} name="Repeat" size=${14} /></button>
        <button type="button" class=${"strip-btn" + (hasKey ? " on" : "")} onClick=${onSettings} aria-label="AI 분석 설정"><${Icon} name="Settings2" size=${17} /></button>`}
        <button type="button" class="nav-out" onClick=${onLogout}><${Icon} name="LogOut" size=${16} /><span class="nav-lbl">나가기</span></button>
      </div>
    </div>
  </div>`;
}

function SwitchModal({ me, onPick, onClose }) {
  return html`<div class="modal-bg" onClick=${onClose}>
    <div class="modal max-w-sm" role="dialog" aria-modal="true" aria-label="멤버 전환" onClick=${(e) => e.stopPropagation()}>
      <div class="flex items-center gap-2 mb-3"><${Icon} name="Repeat" size=${19} className="text-photon" />
        <h2 class="font-display text-[20px] text-snow">멤버 전환</h2>
        <button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button></div>
      <p class="text-[13px] text-mist mb-3">이 휴대폰에서 기록할 사람을 바꿔요. 이미 팀 비밀번호로 열린 기기라 다시 묻지 않아요.</p>
      <div class="who-grid">${RESEARCHERS.map((r) => html`<button key=${r.name} type="button" class=${"who-b" + (me === r.name ? " who-on" : "")} onClick=${() => onPick(r.name)}>
        <${Dot} color=${r.color} size=${10} /><span class="grid text-left leading-tight">${r.name}<small>${HOME_DEFAULT[r.name].label}${me === r.name ? " · 지금" : ""}</small></span></button>`)}</div>
    </div>
  </div>`;
}

function TabBar({ tab, setTab, counts }) {
  return html`<nav class="tabbar" aria-label="화면 이동">
    ${TABS.map((t) => html`<button key=${t.id} type="button" class=${"tab" + (tab === t.id ? " tab-on" : "") + " tab-" + t.id}
      onClick=${() => setTab(t.id)} aria-current=${tab === t.id ? "page" : null}>
      <span class="tab-ic"><${Icon} name=${t.icon} size=${21} />${counts[t.id] ? html`<i>${counts[t.id]}</i>` : null}</span>${t.label}</button>`)}
  </nav>`;
}

/* ===== 학교 환경 진단 · 실천 처방전 =====
 * 조사(식물 기록 + CO₂ 측정) → 진단(구역·장소별) → 처방(환기 규칙 · 녹지 처방전 · 자생식물 이름표) */
const APP_URL = "https://ecossam-map.vercel.app";
// 구역별로 학교에 심기 알맞은 우리 자생식물 (제안 출발점: 학교 여건에 맞게 고르기)
const NATIVE_RX = {
  "화단": ["구절초", "벌개미취", "비비추", "원추리", "붓꽃", "섬초롱꽃", "쑥부쟁이"],
  "운동장 가장자리": ["수크령", "억새", "패랭이꽃", "기린초", "띠"],
  "담장·울타리": ["담쟁이덩굴", "인동덩굴", "으아리"],
  "텃밭·생태정원": ["참취", "곰취", "두메부추", "꽃창포", "미나리"],
  "교정 나무": ["산딸나무", "팥배나무", "때죽나무", "화살나무", "조팝나무"],
  "틈새": ["기린초", "돌나물", "제비꽃"],
};
const RX_STATUS = [["plan", "제안", "#94A3B8"], ["sent", "학교에 전달", "#E8A33D"], ["done", "실행 완료", "#2FA463"]];
const VENT_PRESETS = ["쉬는 시간마다 창문 2곳 열기", "CO₂ 1,000ppm 알림이 오면 5분 환기", "점심시간에 앞뒤 창문 모두 열기", "수업 시작 전 3분 맞바람 환기"];

/** 측정(시작~종료) 구간마다 보드 1분 평균 값을 묶기 (CO₂ 탭과 같은 방식) */
function airSessionsOf(airs) {
  const groups = groupAirs(airs), fix = airCfg.get().fix !== false;
  return airs.filter((a) => a.kind === "air_sess").map((s) => {
    const e = s.end || Date.now(), m = new Map();
    for (const g of groups) if (g.dev === s.dev) for (const p of itemPts(g)) if (p.ts >= s.start - 60000 && p.ts <= e) m.set(p.ts, p);
    const raw = [...m.values()].sort((a, b) => a.ts - b.ts);
    return { ...s, pts: fix ? airClean(raw) : raw };
  }).sort((a, b) => b.start - a.start);
}
/** 점 묶음의 CO₂ 요약: 평균·최고·기준 넘은 분 */
function co2Sum(pts, thr) {
  if (!pts.length) return null;
  let s = 0, mx = -Infinity, over = 0; for (const p of pts) { s += p.co2; if (p.co2 > mx) mx = p.co2; if (p.co2 >= thr) over++; }
  return { avg: s / pts.length, mx, over, n: pts.length, share: over / pts.length };
}
const pct = (v) => `${Math.round(v * 100)}%`;
const dayTxt = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };

/** 이름표 인쇄 창: QR → 공개 식물 카드(?p=기록 id) */
function printTags(list) {
  const qrSvg = (url) => { try { const q = window.qrcode(0, "M"); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return `<small>${url}</small>`; } };
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cards = list.map((r) => { const o = EM.ORIGIN_INFO[r.origin];
    return `<div class="tag" style="--c:${o ? o.color : "#5F7A68"}"><div class="t"><span class="o">${o ? esc(o.label) : "식물"}</span><b>${esc(r.koreanName)}</b><i>${esc(r.scientificName)}</i>
      <p>${esc(plantRole(r))}</p><small>에코쌤즈 × 송그린 · 학교 식물 이름표</small></div><div class="q">${qrSvg(`${APP_URL}/?p=${encodeURIComponent(r.id)}`)}<small>찍어서 더 보기</small></div></div>`; }).join("");
  const w = window.open("", "_blank"); if (!w) return false;
  w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>자생식물 이름표</title>
<link href="https://fonts.googleapis.com/css2?family=Jua&family=IBM+Plex+Sans+KR:wght@400;600&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:10mm}body{margin:0;font-family:"IBM Plex Sans KR",sans-serif;word-break:keep-all}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:5mm}.tag{border:1.2mm solid var(--c);border-radius:5mm;padding:4mm;display:grid;grid-template-columns:1fr 30mm;gap:3mm;break-inside:avoid;height:58mm;box-sizing:border-box}
.o{display:inline-block;background:var(--c);color:#fff;border-radius:99px;padding:.6mm 3mm;font-size:9pt;font-weight:600}
b{display:block;font-family:Jua,sans-serif;font-weight:400;font-size:22pt;line-height:1.1;margin:1.5mm 0 .5mm;color:#14301F}i{font-size:9.5pt;color:#5F7A68}
p{font-size:9.5pt;line-height:1.45;margin:2mm 0 0;color:#22302A}.t small{display:block;font-size:7.5pt;color:#8A9A90;margin-top:1.5mm}
.q{text-align:center;align-self:center}.q svg{width:30mm;height:30mm;display:block}.q small{font-size:7.5pt;color:#5F7A68}
.bar{padding:6mm 0;text-align:center}button{font-size:14pt;padding:3mm 8mm;border-radius:3mm;border:0;background:#1F7A3E;color:#fff}@media print{.bar{display:none}}</style></head>
<body><div class="bar"><button onclick="print()">인쇄하기</button></div><div class="grid">${cards}</div></body></html>`);
  w.document.close(); return true;
}
/** 이름표에 쓰는 '하는 일' 한 줄 */
function plantRole(r) {
  const tree = r.growthForm === "목본", wild = r.origin === "wild";
  if (wild) return tree ? "우리 땅에서 저절로 자란 나무. 그늘을 만들고 새와 곤충의 집이 돼요." : "우리 땅에서 저절로 자란 풀. 흙을 붙잡고 곤충의 먹이와 쉼터가 돼요.";
  return tree ? "사람이 심어 가꾸는 나무. 교정에 그늘을 만들고 광합성으로 탄소를 붙잡아요." : "사람이 심어 가꾸는 꽃·풀. 교정을 꾸미고 광합성으로 탄소를 붙잡아요.";
}

/** QR로 들어온 사람을 위한 식물 카드 (로그인 없이 보기) */
function PlantPage({ id }) {
  const [r, setR] = useState(null), [err, setErr] = useState("");
  useEffect(() => { (async () => {
    try { const q = await fetch(`${SB_URL}/rest/v1/eco_items?id=eq.${encodeURIComponent(id)}&select=data,deleted`, { headers: sbH(), cache: "no-store" });
      const rows = await q.json(); if (!rows.length || rows[0].deleted) throw new Error("없음"); setR(rows[0].data); }
    catch (e) { setErr("이 식물 기록을 찾지 못했어요."); } })(); }, []);
  const o = r && EM.ORIGIN_INFO[r.origin];
  return html`<div class="pp">
    <div class="pp-top"><small style=${{ color: "#5F7A68", fontSize: "13px" }}>기후행동 실천모임 에코쌤즈 × 송그린</small><b class="font-display">학교 식물 이름표</b></div>
    ${!r ? html`<div class="boot" style=${{ minHeight: "40vh" }}>${err || "불러오는 중…"}</div>`
      : html`<article class="pp-card" style=${{ "--c": o ? o.color : "#5F7A68" }}>
        ${r.photo && html`<img src=${r.photo} alt=${r.koreanName} />`}
        <div class="pp-body">
          ${o && html`<span class="pp-o">${o.label} · ${o.long}</span>`}
          <h1 class="font-display">${r.koreanName || "이름 모름"}</h1>
          <i>${r.scientificName}</i>${r.ai && r.ai.family ? html` <span class="text-mist text-[13px]">· ${r.ai.family}</span>` : null}
          <p class="pp-role">${plantRole(r)}</p>
          <dl class="pp-dl">
            <dt>자라는 곳</dt><dd>${r.habitat || r.place || "학교"}</dd>
            <dt>생김새</dt><dd>${r.growthForm || "-"} · 광합성 ${r.psType || "-"}</dd>
            ${r.ai && r.ai.note ? html`<dt>알아본 근거</dt><dd>${r.ai.note}</dd>` : null}
            <dt>기록</dt><dd>${fmtDate(r.ts)} · ${r.researcher}</dd>
          </dl>
          <p class="text-[12px] text-mist mt-3">AI로 이름을 찾은 탐사 기록이에요. 틀린 곳이 보이면 선생님께 알려 주세요.</p>
        </div></article>`}
    <a class="pp-go" href=${APP_URL}>에코쌤즈 광합성 지도 열기</a>
  </div>`;
}

/** 성과 공유: 로그인 없이 보는 결과 페이지 (?share=1) — 학교 식물 지도 + 진단 + 처방전 실행 현황 */
function SharePage() {
  const [data, setData] = useState(null), [err, setErr] = useState("");
  useEffect(() => { (async () => {
    try { let since = "", rows = [];
      for (let g = 0; g < 40; g++) { const r = await cloud.pull(since); rows = rows.concat(r); if (r.length < 500) break; since = r[r.length - 1].updated_at; }
      const live = new Map(); for (const r of rows) { if (r.deleted) live.delete(r.id); else if (r.data && r.data.id) live.set(r.id, { ...r.data, kind: r.data.kind || (r.kind === "plant" ? undefined : r.kind) }); }
      const all = [...live.values()];
      setData({ records: all.filter((x) => !x.kind && !x.sample), airs: all.filter((x) => x.kind === "air" || x.kind === "air_cfg" || x.kind === "air_sess"), rxs: all.filter((x) => x.kind === "rx") }); }
    catch (e) { setErr("결과를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요."); } })(); }, []);
  const school = data ? data.records.filter((r) => r.mode === "team") : [];
  const nSp = new Set((data ? data.records : []).map((r) => r.koreanName).filter(Boolean)).size;
  return html`<div class="app tab-is-rx">
    <div class="strip"><div class="strip-in"><span class="nav-logo"><span class="strip-team">기후행동 실천모임 <b>에코쌤즈</b> · 성과 공유</span>
      <span class="strip-title"><${Icon} name="Sprout" size=${18} />따로 기록하고, 함께 바꾸다<small>각자의 관찰이 모여, 학교의 변화를 만들다</small></span></span></div></div>
    <main class="wrap pb-12 pt-3 grid gap-4">
      ${!data ? html`<div class="boot" style=${{ minHeight: "40vh" }}>${err || "결과를 불러오는 중…"}</div>` : html`
      <section class="glass p-4">
        <p class="text-[14px] leading-relaxed">교사 네 명이 각자 사는 서울 동네에서 따로 식물을 기록하며 문제를 발견하고, 학생들과 우리 학교의 식물과 공기를 같이 진단해 세 가지 실천(환기 규칙 · 녹지 처방전 · 자생식물 이름표)으로 이어 가고 있어요.</p>
        <div class="grid grid-cols-3 gap-2 text-center mt-3">
          <div class="stat"><div class="lbl">식물 기록</div><b class="mono text-[20px]">${data.records.length}</b></div>
          <div class="stat"><div class="lbl">종</div><b class="mono text-[20px]">${nSp}</b></div>
          <div class="stat"><div class="lbl">학교 기록</div><b class="mono text-[20px]">${school.length}</b></div></div>
      </section>
      <section class="grid gap-2"><h2 class="pill-h"><${Icon} name="Map" size=${18} />우리 학교 식물 지도</h2>
        <${MapPanel} records=${school} homes=${[]} selectedId=${null} onSelect=${(id) => { location.href = `${APP_URL}/?p=${encodeURIComponent(id)}`; }} onMapPick=${() => {}} gpsPos=${null} follow=${false} setFollow=${() => {}} mode="team" />
        <small class="text-mist text-[12px]">네모를 누르면 그 식물의 사진과 정보가 열려요. 동네 기록은 지도에 싣지 않아요.</small></section>
      <${DiagView} me="" records=${data.records} airs=${data.airs} rxs=${data.rxs} onSaveRx=${() => {}} onDelRx=${() => {}} onOpen=${() => {}} say=${() => {}} readOnly=${true} />`}
      <a class="pp-go" href=${APP_URL}>에코쌤즈 광합성 지도 (팀 입장)</a>
    </main></div>`;
}

/* ---------- iNaturalist 일괄 이름 검증 ----------
   저장된 모든 식물 기록의 학명·국명을 iNaturalist 분류 기준(현재 인정 학명·한국어 이름)과 대조하고,
   고칠 목록을 보여 준 뒤 선생님이 고른 것만 고친다. 사진 속 식물이 맞는지는 판단하지 않는다(사진 확인은 사람). */
const RANKS = ["var.", "subsp.", "ssp.", "f.", "forma", "cv."];
function cleanSci(s) {
  const t = String(s || "").replace(/[“”"']/g, "").replace(/\s+/g, " ").trim().split(" ");
  const out = [];
  for (let i = 0; i < t.length; i++) {
    const w = t[i];
    if (!out.length) { if (/^[A-Z][a-z-]+$/.test(w)) out.push(w); else if (out.length === 0 && /^[A-Z]/.test(w)) break; continue; }
    if (w === "×" || w === "x") { out.push("×"); continue; }
    if (RANKS.includes(w) && t[i + 1] && /^[a-z-]+$/.test(t[i + 1])) { out.push(w === "ssp." ? "subsp." : w === "forma" ? "f." : w, t[i + 1]); i++; continue; }
    if (/^[a-z-]+$/.test(w) && (out.length === 1 || out[out.length - 1] === "×")) { out.push(w); continue; }
    break; // 저자명(대문자·괄호·&)부터는 버린다
  }
  return out.length >= 2 ? out.join(" ") : "";
}
const koBase = (s) => String(s || "").replace(/\(.*?\)/g, "").replace(/\s+/g, "").trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function inatGet(path) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 12000);
  try { const r = await fetch(`${INAT}${path}`, { signal: ctrl.signal }); if (r.status === 429) { await wait(5000); throw new Error("429"); } if (!r.ok) throw new Error("iNaturalist " + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
/** 이름 하나 → iNaturalist 분류군 (학명으로, 안 되면 국명으로) */
async function inatResolve(sci, ko) {
  const pick = (res, q, byKo) => {
    const plants = (res || []).filter((x) => x.iconic_taxon_name === "Plantae" && x.is_active !== false);
    const lq = q.toLowerCase();
    return plants.find((x) => String(x.matched_term || "").toLowerCase() === lq || String(x.name).toLowerCase() === lq)
      || (byKo ? plants.find((x) => koBase(x.preferred_common_name) === koBase(q)) : null);
  };
  if (sci) { const j = await inatGet(`/taxa/autocomplete?q=${encodeURIComponent(sci)}&locale=ko&per_page=10`); const x = pick(j.results, sci, false); if (x) return { x, by: "sci" }; }
  if (koBase(ko)) { const q = String(ko).replace(/\(.*?\)/g, "").trim(); const j = await inatGet(`/taxa/autocomplete?q=${encodeURIComponent(q)}&locale=ko&per_page=10`); const x = pick(j.results, q, true); if (x) return { x, by: "ko" }; }
  return null;
}
const LS_INAT = "eco_inat_audit_v1";
/* 검증 진행 상황은 화면 밖(모듈)에 둔다: 창을 닫거나 기록을 열어도 계속 돌고, 결과는 이 기기에 14일 동안 남는다 */
const AUDIT = (() => { const c = store.get(LS_INAT, null); const fresh = c && Date.now() - (c.at || 0) < 14 * 864e5;
  return { res: fresh ? c.res || {} : {}, phase: "idle", stop: false, subs: new Set() }; })();
const auditEmit = () => AUDIT.subs.forEach((f) => { try { f(); } catch (e) {} });
const auditSave = () => store.set(LS_INAT, { at: Date.now(), res: AUDIT.res });
const slimX = (x) => ({ id: x.id, name: x.name, rank: x.rank, preferred_common_name: x.preferred_common_name || "" });
async function auditRun(groups) {
  if (AUDIT.phase === "run") return;
  AUDIT.phase = "run"; AUDIT.stop = false; auditEmit();
  try {
    const todo = groups.filter((g) => !AUDIT.res[g.key] || AUDIT.res[g.key].err);
    let n = 0;
    for (const g of todo) {
      if (AUDIT.stop) break;
      let v = { err: true };
      for (let tries = 0; tries < 2; tries++) {
        try { const r = await inatResolve(g.sci, g.ko); v = r ? { x: slimX(r.x), by: r.by } : { none: true }; break; }
        catch (e) { await wait(2000); }
      }
      AUDIT.res[g.key] = v; n++;
      if (n % 3 === 0 || n === todo.length) { auditSave(); auditEmit(); }
      await wait(1100); // iNaturalist 권장: 분당 60회 이하
    }
    // 한국 연구등급 관찰 수 (30종씩 묶어서)
    const need = Object.values(AUDIT.res).filter((v) => v.x && v.kr == null);
    const ids = [...new Set(need.map((v) => v.x.id))];
    for (let i = 0; i < ids.length && !AUDIT.stop; i += 30) {
      const part = ids.slice(i, i + 30), kr = {};
      try {
        const j = await inatGet(`/observations/species_counts?taxon_id=${part.join(",")}&${KR_BOX}&quality_grade=research&per_page=500`);
        (j.results || []).forEach((y) => { const tx = y.taxon || {}; const anc = [tx.id, ...(tx.ancestor_ids || [])]; part.forEach((id) => { if (anc.includes(id)) kr[id] = (kr[id] || 0) + (y.count || 0); }); });
        need.forEach((v) => { if (part.includes(v.x.id)) v.kr = kr[v.x.id] || 0; });
      } catch (e) {}
      auditSave(); auditEmit();
      await wait(1100);
    }
  } finally { AUDIT.phase = AUDIT.stop ? "stopped" : "done"; auditSave(); auditEmit(); }
}
class AuditGuard extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) { try { console.error("iNaturalist 검증 오류", err); } catch (e) {} }
  render() {
    if (!this.state.err) return this.props.children;
    return html`<div class="modal-bg"><div class="modal max-w-md"><b>검증 화면에 문제가 생겼어요</b>
      <p class="text-[13px] text-mist mt-2">오류: ${String((this.state.err && this.state.err.message) || this.state.err).slice(0, 200)}</p>
      <p class="text-[12px] text-mist mt-1">이 문장을 캡처해서 알려 주세요. 앱의 다른 기능은 그대로예요.</p>
      <button type="button" class="btn-primary w-full mt-3" onClick=${this.props.onClose}>닫기</button></div></div>`;
  }
}
function InatAudit({ me, records, onApply, onOpen, onClose }) {
  const recs = useMemo(() => records.filter((r) => !r.sample && (r.scientificName || r.koreanName)), [records]);
  const groups = useMemo(() => {
    const m = new Map();
    recs.forEach((r) => { const s = cleanSci(r.scientificName), k = s ? "s:" + s.toLowerCase() : "k:" + koBase(r.koreanName);
      if (!m.has(k)) m.set(k, { key: k, sci: s, ko: r.koreanName, recs: [] }); m.get(k).recs.push(r); });
    return [...m.values()];
  }, [recs]);
  const [, setTick] = useState(0);
  useEffect(() => { const f = () => setTick((t) => t + 1); AUDIT.subs.add(f); return () => { AUDIT.subs.delete(f); }; }, []);
  const res = AUDIT.res;
  const nDone = groups.filter((g) => res[g.key] && !res[g.key].err).length;
  const ready = groups.length > 0 && nDone === groups.length && AUDIT.phase !== "run";
  const st = { phase: AUDIT.phase === "run" ? "run" : nDone ? "done" : "idle", done: nDone };
  const [sel, setSel] = useState(null); // recId → true (null = 아직 기본 선택 전)
  const [view, setView] = useState("fix");
  const [more, setMore] = useState(40);
  const run = () => { auditRun(groups); };
  // 다 끝나면 기본 선택: 학명·국명을 iNaturalist 기준으로 바꾸는 것 (사진 확인이 필요한 것은 빼고)
  useEffect(() => {
    if (!ready || sel) return;
    const s0 = {};
    groups.forEach((g) => g.recs.forEach((r) => { const p = propose(r, res[g.key]); if (p && p.kind === "fix") s0[r.id] = true; }));
    setSel(s0);
  }, [ready]);
  // 다른 종의 국명으로 쓰이는지 (예: 화살나무 학명인데 국명이 '남천')
  const koOwner = useMemo(() => {
    const m = new Map();
    groups.forEach((g) => { const v = res[g.key]; if (v && v.x && v.x.preferred_common_name) m.set(koBase(v.x.preferred_common_name), v.x.name); });
    return m;
  }, [groups, res]);
  function propose(r, v, owners = koOwner) {
    if (!v) return null;
    if (v.err) return { kind: "err" };
    if (v.none) return { kind: "none" };
    const x = v.x, inKo = x.preferred_common_name || "", curSci = String(r.scientificName || "").trim(), curKo = String(r.koreanName || "").trim();
    if (!["species", "subspecies", "variety", "form", "hybrid", "infrahybrid"].includes(x.rank)) return { kind: "coarse", x, kr: v.kr };
    const sciChange = curSci !== x.name, koChange = !!inKo && koBase(curKo) !== koBase(inKo);
    const owner = koBase(curKo) ? owners.get(koBase(curKo)) : null;
    if (v.by === "sci" && koChange && curKo && owner && owner !== x.name) return { kind: "clash", sci: x.name, ko: inKo, other: owner, x, kr: v.kr };
    if (!sciChange && !koChange) return { kind: "ok", x, kr: v.kr };
    return { kind: "fix", sci: x.name, ko: koChange ? inKo : curKo, sciChange, koChange, synonym: v.by === "sci" && cleanSci(curSci).toLowerCase() !== x.name.toLowerCase(), byKo: v.by === "ko", x, kr: v.kr };
  }
  const rows = useMemo(() => groups.flatMap((g) => g.recs.map((r) => ({ r, g, p: propose(r, res[g.key]) }))), [groups, res, koOwner]);
  const by = (k) => rows.filter((y) => y.p && (k === "fix" ? y.p.kind === "fix" : k === "check" ? ["clash", "none", "err", "coarse"].includes(y.p.kind) : y.p.kind === "ok"));
  const shown = by(view);
  const sl = sel || {};
  const nSel = rows.filter((y) => sl[y.r.id] && y.p && (y.p.kind === "fix" || y.p.kind === "clash")).length;
  const apply = async () => {
    const list = rows.filter((y) => sl[y.r.id] && y.p && (y.p.kind === "fix" || y.p.kind === "clash")).map(({ r, p }) => ({ ...r,
      scientificName: p.sci, koreanName: p.ko,
      inatTaxon: { id: p.x.id, name: p.x.name, ko: p.x.preferred_common_name || "", rank: p.x.rank, kr: p.kr ?? null, at: Date.now() },
      nameHistory: [...(r.nameHistory || []), { at: Date.now(), by: me, src: "iNaturalist", from: { ko: r.koreanName || "", sci: r.scientificName || "" }, to: { ko: p.ko, sci: p.sci } }] }));
    if (!list.length) return;
    await onApply(list);
    setSel({});
  };
  const pct = groups.length ? Math.round((st.done / groups.length) * 100) : 0;
  const shownCut = shown.slice(0, more);
  const line = (y) => {
    const { r, p } = y, x = p && p.x;
    const tag = !p ? null : p.kind === "fix" ? (p.byKo ? (cleanSci(r.scientificName) ? "국명으로 찾음" : "학명 채움") : p.synonym ? "인정 학명으로" : p.sciChange && p.koChange ? "학명·국명" : p.sciChange ? "학명 표기" : "국명")
      : p.kind === "clash" ? "사진 확인 필요" : p.kind === "coarse" ? "종까지 못 찾음" : p.kind === "none" ? "iNaturalist에 없음" : p.kind === "err" ? "조회 실패" : "맞음";
    const can = p && (p.kind === "fix" || p.kind === "clash");
    return html`<div key=${r.id} class=${"ia-row " + (p ? p.kind : "")}>
      ${can ? html`<input type="checkbox" checked=${!!sl[r.id]} onChange=${(e) => setSel((s) => ({ ...s, [r.id]: e.target.checked }))} aria-label=${`${r.koreanName} 고치기 선택`} />` : html`<span class="ia-sp"></span>`}
      <button type="button" class="ia-ph" onClick=${() => onOpen(r.id)} aria-label=${`${r.koreanName || "기록"} 열기`}>${r.photo ? html`<img src=${r.photo} alt="" loading="lazy" />` : null}</button>
      <div class="ia-t">
        <div class="ia-now"><b>${r.koreanName || "이름 없음"}</b> <i>${r.scientificName || "학명 없음"}</i></div>
        ${p && (p.kind === "fix" || p.kind === "clash") ? html`<div class="ia-to">→ <b>${p.ko}</b> <i>${p.sci}</i></div>` : null}
        ${p && p.kind === "clash" ? html`<small class="ia-why">국명 '${r.koreanName}'은 iNaturalist에서 다른 종(${p.other})의 이름이에요. 사진을 열어 어느 쪽이 맞는지 확인하세요. 체크하면 학명 기준으로 국명을 바꿔요.</small>` : null}
        ${p && p.kind === "coarse" ? html`<small class="ia-why">iNaturalist에서 종이 아니라 '${x.name}'(${x.rank === "genus" ? "속" : x.rank}) 수준으로만 찾았어요. 원예 품종일 수 있어요. 기록을 열어 정확한 종을 정해 주세요.</small>` : null}
        ${p && p.kind === "none" ? html`<small class="ia-why">iNaturalist에서 이 학명·국명을 찾지 못했어요. 원예 교잡종이거나 오타일 수 있어요. 기록을 열어 고쳐 주세요.</small>` : null}
        <small class="ia-meta">${tag ? html`<span class=${"ia-tag " + (p ? p.kind : "")}>${tag}</span>` : null}${x ? html` 한국 관찰 <b class="mono">${p.kr ?? "-"}</b>건${p.kr === 0 ? "(원예·작물이면 그럴 수 있어요)" : ""} · <a href=${`https://www.inaturalist.org/taxa/${x.id}`} target="_blank" rel="noopener">iNaturalist</a>` : null} · ${r.researcher || ""}</small>
      </div></div>`;
  };
  return html`<div class="modal-bg">
    <div class="modal" role="dialog" aria-modal="true" aria-label="iNaturalist 이름 검증" onClick=${(e) => e.stopPropagation()}>
      <div class="flex items-center gap-2 mb-2"><${Icon} name="BadgeCheck" size=${19} className="text-photon" />
        <h2 class="font-display text-[20px] text-snow">iNaturalist 이름 검증</h2>
        <button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button></div>
      <p class="text-[13px] text-mist leading-relaxed">기록 ${recs.length}건(${groups.length}가지 이름)의 학명·국명을 iNaturalist 분류 기준(현재 인정 학명, 한국어 이름)과 대조해요. 사진 속 식물이 맞는지는 판단하지 않으니, '사진 확인 필요'는 기록을 열어 직접 봐 주세요.</p>
      ${st.phase !== "run" && !ready ? html`<button type="button" class="btn-primary w-full mt-3" onClick=${run}><${Icon} name="ScanSearch" size=${18} />${nDone ? `이어서 검증 (남은 ${groups.length - nDone}가지)` : `검증 시작 (약 ${Math.ceil(groups.length * 1.3 / 60)}분)`}</button>` : null}
      ${ready ? html`<div class="flex items-center gap-2 mt-2 text-[12px] text-mist"><span>이 기기에 저장된 검증 결과예요.</span>
        <button type="button" class="mini-btn ml-auto" onClick=${() => { AUDIT.res = {}; auditSave(); setSel(null); auditRun(groups); }}>처음부터 다시 검증</button></div>` : null}
      ${st.phase === "run" ? html`<div class="mt-3"><div class="bar"><i style=${{ width: pct + "%" }}></i></div>
        <div class="flex items-center gap-2 mt-1 text-[12.5px] text-mist"><span>${st.done} / ${groups.length} 조회 중… 천천히 해요. 창을 닫거나 기록을 열어도 계속 검증해요</span>
        <button type="button" class="mini-btn ml-auto" onClick=${() => { AUDIT.stop = true; }}>멈추기</button></div></div>` : null}
      ${st.phase !== "idle" ? html`<div class="seg3 mt-3">
        ${[["fix", "고칠 것"], ["check", "확인 필요"], ["ok", "맞음"]].map(([k, l]) => html`<button key=${k} type="button" class=${"seg3-b" + (view === k ? " on" : "")} onClick=${() => setView(k)}>${l} ${by(k).length}</button>`)}</div>
        <div class="ia-list">${shown.length ? shownCut.map((y) => line(y)) : html`<p class="text-[13px] text-mist text-center py-6">${st.phase === "run" ? "조회하는 대로 여기에 나와요" : "없어요"}</p>`}</div>
        ${shown.length > more ? html`<button type="button" class="mini-btn w-full mt-2 justify-center" onClick=${() => setMore((m) => m + 40)}>더 보기 (${shown.length - more}건 더)</button>` : null}
        ${st.phase !== "run" ? html`<div class="flex items-center gap-2 mt-3 flex-wrap">
          <button type="button" class="mini-btn" onClick=${() => { const s = { ...sl }; shown.forEach((y) => { if (y.p && (y.p.kind === "fix" || y.p.kind === "clash")) s[y.r.id] = true; }); setSel(s); }}>이 목록 모두 선택</button>
          <button type="button" class="mini-btn" onClick=${() => setSel({})}>선택 해제</button>
          <button type="button" class="btn-primary ml-auto" disabled=${!nSel} onClick=${apply}><${Icon} name="Check" size=${17} />선택한 ${nSel}건 고치기</button></div>
          <p class="text-[11.5px] text-mist mt-2">고친 기록에는 바꾸기 전 이름과 고친 사람·날짜가 함께 남아요.</p>` : null}` : null}
    </div></div>`;
}

function DiagView({ me, records, airs, rxs, onSaveRx, onDelRx, onOpen, say, readOnly, onUpdateMany }) {
  const [audit, setAudit] = useState(false);
  const [doneF, setDoneF] = useState(null), [sf, setSf] = useState(null);
  const saveDone = async (g) => { await onSaveRx({ ...g, status: "done", plantedAt: doneF.date || Date.now(), photo: doneF.photo || g.photo || null, doneNote: (doneF.note || "").trim() }); setDoneF(null); say("실행 기록을 남겼어요"); };
  const pickDonePhoto = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; try { setDoneF((d) => ({ ...d, busy: true })); const u = await resizeImage(f, 1280, 0.85); setDoneF((d) => ({ ...d, photo: u, busy: false })); } catch (er) { setDoneF((d) => ({ ...d, busy: false })); say("사진을 읽지 못했어요"); } };
  const shareUrl = `${APP_URL}/?share=1`;
  const [showShare, setShowShare] = useState(false);
  const shareQr = useMemo(() => { try { const q = window.qrcode(0, "M"); q.addData(shareUrl); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { return ""; } }, []);
  const thr = airCfg.get().thr || 1000;
  const team = useMemo(() => records.filter((r) => r.mode === "team" && !r.sample), [records]);
  const allReal = useMemo(() => records.filter((r) => !r.sample), [records]);
  const sessions = useMemo(() => airSessionsOf(airs), [airs]);
  const placeSess = sessions.filter((s) => s.type !== "exp");
  const exps = sessions.filter((s) => s.type === "exp");
  // 녹지 진단: 구역별
  const zones = useMemo(() => TEAM_HABITATS.map((h) => {
    const rs = team.filter((r) => r.habitat === h), wild = rs.filter((r) => r.origin === "wild").length, sp = new Set(rs.map((r) => r.koreanName)).size;
    const pot = rs.length ? rs.reduce((a, r) => a + potOf(r), 0) / rs.length : 0;
    return { h, n: rs.length, wild, sp, pot };
  }).map((z, _, all) => { const ps = all.filter((x) => x.n > 3).map((x) => x.pot).sort((a, b) => a - b), med = ps.length ? ps[Math.floor(ps.length / 2)] : 0;
    const why = z.n <= 3 ? "기록이 적어요 · 조사를 더 하거나 녹지가 비어 있는 곳" : z.sp <= 2 ? `${z.n}건인데 ${z.sp}종뿐 · 획일적이에요` : med && z.pot < med * 0.7 ? "광합성 잠재력이 다른 구역보다 낮아요" : z.wild === 0 ? "저절로 자란 식물이 하나도 없어요" : "";
    return { ...z, why }; }), [team]);
  const noZone = team.filter((r) => !r.habitat).length;
  const vAll = allReal.filter((r) => r.verified), vOk = vAll.filter((r) => r.verified.ok).length;
  const tWild = team.filter((r) => r.origin === "wild").length, tPl = team.filter((r) => r.origin === "planted").length;
  const tPot = team.length ? team.reduce((a, r) => a + potOf(r), 0) / team.length : 0;
  const spCount = useMemo(() => { const m = new Map(); team.forEach((r) => m.set(r.koreanName, (m.get(r.koreanName) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [team]);
  const nSp = spCount.length;
  // 공기 진단: 장소별
  const places = useMemo(() => { const m = new Map();
    for (const s of placeSess) { const k = (s.place || "").trim(); if (!k) continue; const o = m.get(k) || { place: k, pts: [], n: 0 }; o.pts.push(...s.pts); o.n++; m.set(k, o); }
    return [...m.values()].map((o) => ({ ...o, st: co2Sum(o.pts, thr) })).filter((o) => o.st).sort((a, b) => b.st.avg - a.st.avg); }, [placeSess, thr]);
  const ventNeed = places.filter((p) => p.st.avg >= thr || p.st.share >= 0.2);
  const expBy = (c) => { const rs = exps.filter((x) => x.cond === c).map((x) => co2Slope(x.pts)).filter(Boolean); return rs.length ? rs.reduce((a, b) => a + b.rate, 0) / rs.length : null; };
  const eL = expBy("light"), eD = expBy("dark"), eE = expBy("empty");
  // 처방
  const vents = rxs.filter((x) => x.type === "vent").sort((a, b) => b.ts - a.ts);
  const greens = rxs.filter((x) => x.type === "green").sort((a, b) => b.ts - a.ts);
  const seeds = rxs.filter((x) => x.type === "seed").sort((a, b) => b.ts - a.ts);
  const tagsDone = rxs.filter((x) => x.type === "tag");
  const taggedIds = new Set(tagsDone.flatMap((x) => x.ids || []));
  // 따로: 동네(탐구 지역)별 비교 — 도심에서 산까지 이어지는 서울 생활권 기준선
  const hoods = useMemo(() => { const m = new Map();
    for (const r of allReal) { if (r.mode !== "solo") continue; const t = recTheme(r); if (!t) continue; const k = r.researcher + "/" + t.key;
      const o = m.get(k) || { k, who: r.researcher, place: t.place, tag: t.tag, rs: [] }; o.rs.push(r); m.set(k, o); }
    return [...m.values()].map((o) => { const wild = o.rs.filter((r) => r.origin === "wild"), planted = o.rs.filter((r) => r.origin === "planted").length, sp = new Set(o.rs.map((r) => r.koreanName)).size;
      // 비율은 심은/저절로 판정이 된 기록만으로 계산(판정 불가 기록은 분모에서 뺌)
      return { ...o, n: o.rs.length, sp, wild: wild.length, planted, unk: o.rs.length - wild.length - planted, share: (wild.length + planted) ? wild.length / (wild.length + planted) : 0, pot: o.rs.reduce((a, r) => a + potOf(r), 0) / o.rs.length, natives: [...new Set(wild.map((r) => r.koreanName).filter(Boolean))] }; })
      .filter((o) => o.n >= 3).sort((a, b) => a.share - b.share); }, [allReal]);
  const schoolShare = team.length ? tWild / team.length : null;
  // 여러 동네에서 똑같이 심겨 있던 조경수 (도시 조경의 획일화)
  const sameTrees = useMemo(() => { const m = new Map();
    for (const h of hoods) for (const r of h.rs) if (r.origin === "planted" && r.koreanName) { const o = m.get(r.koreanName) || new Set(); o.add(h.place); m.set(r.koreanName, o); }
    const school = new Set(team.filter((r) => r.origin === "planted").map((r) => r.koreanName));
    return [...m.entries()].filter(([, w]) => w.size >= 2).map(([name, w]) => ({ name, n: w.size, inSchool: school.has(name) })).sort((a, b) => b.n - a.n).slice(0, 8); }, [hoods, team]);
  const finds = [];
  if (hoods.length >= 2) finds.push(`저절로 자란 식물 비율이 ${hoods[0].place} ${pct(hoods[0].share)}에서 ${hoods[hoods.length - 1].place} ${pct(hoods[hoods.length - 1].share)}까지 벌어져요. 도심일수록 녹지가 사람이 심은 식물로만 채워져요.`);
  if (sameTrees.length) finds.push(`${sameTrees.slice(0, 4).map((t) => t.name).join(", ")}처럼 동네가 달라도 똑같은 조경수가 심겨 있어요.`);
  // 동네에서 직접 찾은 자생식물 → 학교 녹지 처방의 재료 (어디서 찾았는지 함께)
  const nativesSeen = useMemo(() => { const m = new Map();
    for (const r of allReal) { if (r.origin !== "wild" || !r.koreanName) continue; const t = recTheme(r); const where = t ? t.place : "학교";
      const o = m.get(r.koreanName) || new Set(); o.add(where); m.set(r.koreanName, o); }
    return [...m.entries()].map(([name, w]) => ({ name, where: [...w] })).sort((a, b) => b.where.length - a.where.length).slice(0, 40); }, [allReal]);
  const flagged = zones.filter((z) => z.why);
  // 통합 해석 문장
  const insights = [];
  if (team.length) insights.push(`교정 식물 ${team.length}건·${nSp}종 중 저절로 자란 식물은 ${pct(tWild / Math.max(1, team.length))}, 평균 광합성 잠재력은 ${tPot.toFixed(2)} g/h·m²예요. ${tPl > tWild ? "교정은 사람이 심은 조경 식물 위주예요." : ""}`);
  if (spCount.length && spCount[0][1] >= 3) insights.push(`가장 많이 기록된 식물은 ${spCount.slice(0, 3).map(([k, v]) => `${k}(${v})`).join(", ")}예요. 같은 조경수가 반복되면 생물다양성이 낮아져요.`);
  if (schoolShare != null && hoods.length) { const same = sameTrees.filter((t) => t.inSchool).map((t) => t.name);
    insights.push(`동네에서 발견한 문제가 학교에도 있어요: 교정의 저절로 자란 식물 비율 ${pct(schoolShare)}${same.length ? `, 동네마다 반복되던 ${same.slice(0, 3).join("·")}도 교정에 심겨 있어요` : ""}.`); }
  if (flagged.length) insights.push(`탄소흡수 빈 구역 후보: ${flagged.map((z) => z.h).join(", ")}. 녹지 처방전과 탄소 모종으로 채울 곳이에요.`);
  if (places.length) insights.push(`CO₂를 잰 ${places.length}곳 중 ${ventNeed.length}곳이 기준(${thr.toLocaleString()}ppm)을 자주 넘어요${ventNeed.length ? `: ${ventNeed.map((p) => p.place).join(", ")}` : ""}. ${ventNeed.length ? "사람이 모인 실내는 화분보다 환기가 먼저예요." : ""}`);
  if (eL != null || eD != null) insights.push(`밀폐 실험: 빛 있음 ${eL != null ? `${eL.toFixed(1)}ppm/분` : "-"}, 어둡게 ${eD != null ? `${eD > 0 ? "+" : ""}${eD.toFixed(1)}ppm/분` : "-"}${eE != null ? `, 빈 용기 ${eE.toFixed(1)}ppm/분` : ""}. ${eL != null && eL < 0 && eD != null && eD > 0 ? "빛에서 줄고 어둠에서 늘어 광합성과 호흡이 확인됐어요." : ""}`);
  // 폼 상태
  const [vf, setVf] = useState(null), [gf, setGf] = useState(null), [pick, setPick] = useState(() => new Set());
  const saveVent = async () => { if (!vf.place.trim() || !vf.rule.trim()) { say("장소와 규칙을 적어 주세요"); return; }
    await onSaveRx({ id: "rx_" + uid(), kind: "rx", type: "vent", place: vf.place.trim(), rule: vf.rule.trim(), start: vf.start || Date.now(), ts: Date.now(), researcher: me, status: "done" }); setVf(null); say("환기 규칙을 만들었어요"); };
  const saveGreen = async () => { if (!gf.zone || !gf.plants.length) { say("구역과 심을 식물을 골라 주세요"); return; }
    const z = zones.find((x) => x.h === gf.zone);
    await onSaveRx({ id: "rx_" + uid(), kind: "rx", type: "green", zone: gf.zone, plants: gf.plants, memo: gf.memo.trim(), basis: z ? `기록 ${z.n}건 · 자생 ${z.wild}건${z.why ? " · " + z.why : ""}` : "", status: "plan", ts: Date.now(), researcher: me }); setGf(null); say("녹지 처방을 추가했어요"); };
  const tagList = useMemo(() => { const m = new Map(); for (const r of team) { const k = r.koreanName; if (!k) continue; const o = m.get(k); if (!o || (r.photo && !o.photo)) m.set(k, r); }
    return [...m.values()].sort((a, b) => (b.origin === "wild") - (a.origin === "wild") || a.koreanName.localeCompare(b.koreanName, "ko")); }, [team]);
  const doPrint = async () => { const list = tagList.filter((r) => pick.has(r.id)); if (!list.length) { say("이름표로 만들 식물을 골라 주세요"); return; }
    if (!printTags(list)) { say("새 창이 막혔어요. 팝업을 허용해 주세요"); return; }
    await onSaveRx({ id: "rx_" + uid(), kind: "rx", type: "tag", ids: list.map((r) => r.id), names: list.map((r) => r.koreanName), ts: Date.now(), researcher: me, status: "done" }); setPick(new Set()); };
  const steps = [
    ["01", "따로 · 발견", `${hoods.length}개 동네 탐사`, hoods.length > 0],
    ["02", "데이터 수집", `식물 ${allReal.length}건 · CO₂ ${sessions.length}회`, allReal.length > 0],
    ["03", "같이 · 진단", `빈 구역 후보 ${flagged.length}`, team.length > 0],
    ["04", "기후행동", `처방 ${greens.length} · 모종 ${seeds.reduce((a, x) => a + (x.count || 0), 0)} · 이름표 ${taggedIds.size}`, greens.length + seeds.length + tagsDone.length > 0],
    ["05", "공유", "지도 · 전시 · 보고서", false],
  ];
  return html`<div class="grid gap-4">
    <section class="glass p-4">
      <b class="font-display text-[17px]" style=${{ color: "var(--grass-deep)" }}>각자의 관찰이 모여, 학교의 변화를 만들다</b>
      <p class="text-[13px] text-mist mt-1">생활권 녹지는 탄소흡수원이에요. 무엇으로 얼마나 광합성하는지 따로·같이 조사해 '탄소흡수 빈 구역'을 찾고, 직접 늘려요.</p>
      <ol class="dg-steps mt-3">${steps.map(([n, t, s, ok]) => html`<li key=${n} class=${ok ? "ok" : ""}><span>${n}</span><b>${t}</b><small>${s}</small></li>`)}</ol>
      ${!readOnly && html`<button type="button" class="mini-btn mt-3" onClick=${() => setShowShare(!showShare)}><${Icon} name="Share2" size=${13} />성과 공유 페이지 (로그인 없이 보기)</button>
        ${showShare && html`<div class="dg-share mt-2"><div class="dg-share-qr" dangerouslySetInnerHTML=${{ __html: shareQr }}></div>
          <div class="grid gap-1.5 min-w-0"><small class="text-mist">전시·보고서에 QR이나 링크로 넣으면 누구나 결과를 볼 수 있어요. 학교 식물 지도, 진단, 처방전 실행 현황이 보여요. (동네 기록은 동네 이름까지만)</small>
            <code class="text-[12px] break-all">${shareUrl}</code>
            <div class="flex gap-1.5 flex-wrap"><a class="mini-btn" href=${shareUrl} target="_blank" rel="noopener">열어 보기</a>
              <button type="button" class="mini-btn" onClick=${async () => { try { await navigator.clipboard.writeText(shareUrl); say("링크를 복사했어요"); } catch (e) { say(shareUrl); } }}>링크 복사</button></div></div></div>`}`}
    </section>

    <section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="House" size=${18} />따로: 동네에서 발견한 문제</h2>
        <span class="text-[12.5px] text-mist">초록 = 저절로 자란 식물 · 주황 = 심은 식물</span></div>
      <p class="text-[12.5px] text-mist mb-2">네 선생님이 각자 사는 서울 동네를 걸으며 같은 방법(사진 → AI 동정 → 심은/저절로 자란 구분 → 광합성 잠재력)으로 모은 기록이에요.</p>
      ${!hoods.length ? html`<p class="text-[14px] text-mist py-3 text-center">'따로' 기록이 3건 이상인 동네가 생기면 여기서 비교돼요.</p>` : html`
      <div class="grid gap-2.5">${hoods.map((h) => html`<div key=${h.k} class="grid gap-1">
          <div class="flex items-baseline gap-2"><${Dot} color=${rColor(h.who)} size=${9} /><b class="text-[14.5px] truncate">${h.place}</b><small class="text-mist truncate flex-1 min-w-0">${h.tag}</small>
            <b class="mono">${pct(h.share)}</b><small class="text-mist">저절로</small></div>
          <div class="dg-bar" style=${{ display: "flex" }}><i style=${{ width: (h.share * 100) + "%", background: EM.ORIGIN_INFO.wild.color }}></i><i style=${{ width: ((1 - h.share) * 100) + "%", background: EM.ORIGIN_INFO.planted.color, opacity: 0.55, borderRadius: 0 }}></i></div>
          <small class="text-mist text-[12px]">${h.n}건 · ${h.sp}종 · 저절로 ${h.wild} · 심은 ${h.planted}${h.unk ? " · 판정 불가 " + h.unk : ""} · 잠재력 평균 ${h.pot.toFixed(2)}${h.natives.length ? " · 저절로: " + h.natives.slice(0, 4).join(", ") : ""}</small></div>`)}</div>
      ${finds.length > 0 && html`<div class="dg-find"><b>발견</b><ul>${finds.map((t, i) => html`<li key=${i}>${t}</li>`)}</ul></div>`}
      ${sameTrees.length > 0 && html`<div class="flex gap-1.5 flex-wrap mt-2">${sameTrees.map((t) => html`<span key=${t.name} class="dg-same">${t.name} <small>${t.n}곳</small></span>`)}</div>`}
      <p class="text-[12px] text-mist mt-2">동네별 조사일이 달라 '경향'으로 봐요.</p>`}
    </section>
    <div class="dg-bridge"><${Icon} name="ArrowDown" size=${18} />그럼 우리 학교는?</div>

    <section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="Sprout" size=${18} />같이: 우리 학교 녹지</h2>
        <span class="text-[12.5px] text-mist">'같이' 기록 · 교정 구역별</span></div>
      ${!team.length ? html`<p class="text-[14px] text-mist py-4 text-center">아직 학교 식물 기록이 없어요. '같이' 탭에서 교정 식물을 기록해 주세요.</p>` : html`
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="stat"><div class="lbl">기록 · 종</div><b class="mono text-[18px]">${team.length}</b><small class="text-mist"> · ${nSp}종</small></div>
        <div class="stat"><div class="lbl">심은 · 저절로</div><b class="mono text-[16px]"><span style=${{ color: EM.ORIGIN_INFO.planted.color }}>${pct(tPl / team.length)}</span> · <span style=${{ color: EM.ORIGIN_INFO.wild.color }}>${pct(tWild / team.length)}</span></b></div>
        <div class="stat"><div class="lbl">광합성 잠재력</div><b class="mono text-[18px]">${tPot.toFixed(2)}</b><small class="text-mist"> g/h·m²</small></div></div>
      <div class="grid gap-2.5 mt-3">${zones.map((z) => html`<div key=${z.h} class="grid gap-1">
        <div class="flex items-baseline gap-2"><b class="text-[14.5px] flex-1 min-w-0 truncate">${z.h}</b>
          ${z.why ? html`<span class="dg-flag">빈 구역 후보</span>` : null}<small class="text-mist">${z.n}건 · ${z.sp}종 · 잠재력 ${z.pot.toFixed(2)}</small></div>
        <div class="dg-bar"><i style=${{ width: (z.n ? (z.n - z.wild) / Math.max(...zones.map((x) => x.n), 1) * 100 : 0) + "%", background: EM.ORIGIN_INFO.planted.color }}></i><i style=${{ width: (z.wild / Math.max(...zones.map((x) => x.n), 1) * 100) + "%", background: EM.ORIGIN_INFO.wild.color }}></i></div>
        ${z.why ? html`<small class="text-[12px]" style=${{ color: "#B8651A" }}>${z.why}</small>` : null}</div>`)}</div>
      <div class="dg-exp mt-3"><b>AI 동정 사람 확인</b><span>확인 <b class="mono">${vAll.length}</b>건</span>${vAll.length ? html`<span>정확도 <b class="mono" style=${{ color: "#1F7A3E" }}>${Math.round((vOk / vAll.length) * 100)}%</b></span>` : html`<small>기록 상세에서 '맞아요/틀렸어요'를 눌러 확인해요 (20건 이상 권장)</small>`}</div>
      ${!readOnly && onUpdateMany ? html`<div class="dg-exp mt-2"><b>iNaturalist 이름 검증</b>
        <span>검증됨 <b class="mono">${allReal.filter((r) => r.inatTaxon).length}</b>/${allReal.length}건</span>
        <button type="button" class="mini-btn ml-auto" onClick=${() => setAudit(true)}><${Icon} name=${AUDIT.phase === "run" ? "Loader2" : "BadgeCheck"} size=${13} className=${AUDIT.phase === "run" ? "animate-spin" : ""} />${AUDIT.phase === "run" ? "검증 중 · 열기" : "전체 기록 검증하기"}</button></div>` : null}
      ${audit ? html`<${AuditGuard} onClose=${() => setAudit(false)}><${InatAudit} me=${me} records=${records} onOpen=${(id) => { setAudit(false); onOpen(id); }} onClose=${() => setAudit(false)}
        onApply=${async (list) => { await onUpdateMany(list); }} /></${AuditGuard}>` : null}
      ${noZone ? html`<p class="text-[12px] text-mist mt-2">구역을 안 고른 기록 ${noZone}건은 빠져 있어요. 기록 상세의 '고치기'에서 구역을 정하면 진단이 더 정확해져요.</p>` : null}
      <p class="text-[12px] text-mist mt-2">광합성 잠재력은 '맑은 날 한낮' 같은 조건으로 계산한 비교용 추정값이에요. 지도 탭 → 같이 → <b>격자 분석</b>에서 15m 칸별로 빈 구역을 볼 수 있어요. 기록이 적은 곳은 '비어 있음'일 수도 '조사 안 됨'일 수도 있어요.</p>`}
    </section>

    <section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="Wind" size=${18} />CO₂ 실측: 광합성 검증 · 교실 비교</h2>
        <span class="text-[12.5px] text-mist">CO₂ 센서</span></div>
      <p class="text-[12.5px] text-mist mb-2">밀폐 실험으로 식물이 실제로 CO₂를 줄이는지 재서 광합성 계산을 확인하고, 교실 측정과 견줘 '탄소 흡수는 교정 녹지에서 키워야 한다'는 근거로 써요.</p>
      ${!places.length ? html`<p class="text-[14px] text-mist py-4 text-center">아직 장소 측정이 없어요. CO₂ 탭에서 교실·복도·운동장을 재 주세요.</p>`
        : html`<div class="grid gap-2.5">${places.map((p) => html`<div key=${p.place} class="grid gap-1">
          <div class="flex items-baseline gap-2"><b class="text-[14.5px] flex-1 min-w-0 truncate">${p.place}</b>
            ${ventNeed.includes(p) ? html`<span class="dg-flag">환기 필요</span>` : null}
            <b class="mono">${Math.round(p.st.avg).toLocaleString()}</b><small class="text-mist">ppm 평균</small></div>
          <div class="dg-bar"><i style=${{ width: Math.min(100, p.st.avg / (thr * 2) * 100) + "%", background: airLv(p.st.avg)[2] }}></i></div>
          <small class="text-mist text-[12px]">최고 ${Math.round(p.st.mx).toLocaleString()} · 기준 넘은 시간 ${p.st.over}분 (${pct(p.st.share)}) · ${p.n}번 측정</small></div>`)}</div>`}
      ${(eL != null || eD != null) && html`<div class="dg-exp mt-3"><b>밀폐 실험</b>
        <span>빛 있음 <b class="mono" style=${{ color: "#2FA463" }}>${eL != null ? eL.toFixed(1) : "-"}</b></span>
        <span>어둡게 <b class="mono" style=${{ color: "#C0620A" }}>${eD != null ? (eD > 0 ? "+" : "") + eD.toFixed(1) : "-"}</b></span>
        ${eE != null ? html`<span>빈 용기 <b class="mono">${eE.toFixed(1)}</b></span>` : null}<small>ppm/분</small></div>`}
      <p class="text-[12px] text-mist mt-2">ppm은 그 공간 공기 속 CO₂ '농도'예요. 배출량이 아니에요. 사람이 모인 교실은 화분 몇 개로 CO₂를 줄이기 어려워요. 그래서 탄소 흡수는 교정 녹지 전체의 질로 키워야 해요.</p>
    </section>

    ${insights.length > 0 && html`<section class="dg-insight"><b class="font-display text-[17px]">통합 해석</b>
      <ul>${insights.map((t, i) => html`<li key=${i}>${t}</li>`)}</ul>
      <small>광합성 값은 종류·조건으로 계산한 비교용 추정값이고, 밀폐 실험으로 확인해요. 기록 건수로 학교 전체 탄소 흡수량을 말하지 않아요.</small></section>`}

    <h2 class="dg-h"><${Icon} name="ClipboardCheck" size=${20} />기후행동 · 탄소흡수원 늘리기</h2>

    <section class="glass p-4 dg-rx">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-2"><h3 class="pill-h"><span class="dg-n">1</span>교정 녹지 처방전</h3>
        ${!gf && !readOnly && html`<button type="button" class="mini-btn" onClick=${() => setGf({ zone: (flagged[0] || zones[0] || {}).h || TEAM_HABITATS[0], plants: [], memo: "" })}><${Icon} name="Plus" size=${13} />처방 추가</button>`}</div>
      <p class="text-[12.5px] text-mist">진단에서 탄소흡수 빈 구역으로 나온 곳에, 다양하고 광합성 잠재력 높은 토종 식물을 심자고 학교에 제안해요.</p>
      ${gf && html`<div class="dg-form">
        <div class="flex gap-1.5 flex-wrap">${TEAM_HABITATS.map((h) => { const z = zones.find((x) => x.h === h); return html`<${Chip} key=${h} on=${gf.zone === h} onClick=${() => setGf({ ...gf, zone: h, plants: [] })}>${h}${z && z.why ? " ⚑" : ""}</${Chip}>`; })}</div>
        ${(() => { const z = zones.find((x) => x.h === gf.zone); return z ? html`<small class="text-[12.5px]" style=${{ color: "#B8651A" }}>근거: 기록 ${z.n}건 · 자생 ${z.wild}건${z.why ? " · " + z.why : ""}</small>` : null; })()}
        <div class="lbl">이 구역에 맞는 토종 식물</div>
        <div class="flex gap-1.5 flex-wrap">${(NATIVE_RX[gf.zone] || []).map((p) => html`<${Chip} key=${p} on=${gf.plants.includes(p)} color="#2E8B57" onClick=${() => setGf({ ...gf, plants: gf.plants.includes(p) ? gf.plants.filter((x) => x !== p) : [...gf.plants, p] })}>${p}</${Chip}>`)}</div>
        ${nativesSeen.length > 0 && html`<div class="lbl">우리가 동네와 학교에서 직접 찾은 자생식물</div>
          <div class="flex gap-1.5 flex-wrap">${nativesSeen.map(({ name: p, where }) => html`<${Chip} key=${p} on=${gf.plants.includes(p)} color="#2E8B57" onClick=${() => setGf({ ...gf, plants: gf.plants.includes(p) ? gf.plants.filter((x) => x !== p) : [...gf.plants, p] })}>${p}<small class="opacity-70"> · ${where.join("·")}</small></${Chip}>`)}</div>`}
        <label class="fld"><span class="lbl">메모 (어디에, 어떻게)</span><input type="text" maxlength="100" value=${gf.memo} onInput=${(e) => setGf({ ...gf, memo: e.target.value })} placeholder="예: 본관 앞 화단 가장자리 2m, 봄에 모종으로" /></label>
        <div class="flex gap-2"><button type="button" class="btn-save flex-1" onClick=${saveGreen}>저장</button><button type="button" class="btn-ghost" onClick=${() => setGf(null)}>취소</button></div></div>`}
      <div class="grid gap-2 mt-3">${greens.map((g) => { const st = RX_STATUS.find((s) => s[0] === g.status) || RX_STATUS[0];
        return html`<div key=${g.id} class="dg-card">
          <div class="flex items-start gap-2"><div class="flex-1 min-w-0"><b>${g.zone}</b> <span class="dg-st" style=${{ background: st[2] }}>${st[1]}</span>
            <p class="text-[14px] mt-1">${g.plants.join(" · ")}</p>${g.memo ? html`<p class="text-[13px] text-mist">${g.memo}</p>` : null}
            <small class="text-mist">${g.basis ? g.basis + " · " : ""}${dayTxt(g.ts)} · ${g.researcher}</small></div>
            ${!readOnly && html`<button type="button" class="icon-btn" aria-label="지우기" onClick=${() => onDelRx(g)}><${Icon} name="Trash2" size=${15} /></button>`}</div>
          ${g.status === "done" && (g.photo || g.plantedAt) ? html`<div class="dg-done">${g.photo ? html`<img src=${g.photo} alt="심은 모습" />` : null}
            <div class="min-w-0"><b>실행 기록</b><small>${g.plantedAt ? fmtDay(g.plantedAt) + "에 심음" : ""}</small>${g.doneNote ? html`<p>${g.doneNote}</p>` : null}</div></div>` : null}
          ${!readOnly && html`<div class="flex gap-1.5 mt-2 flex-wrap">${RX_STATUS.map(([k, l]) => html`<${Chip} key=${k} on=${g.status === k} onClick=${() => { if (k === "done") setDoneF({ id: g.id, date: g.plantedAt || Date.now(), note: g.doneNote || "", photo: null }); else onSaveRx({ ...g, status: k }); }}>${l}</${Chip}>`)}</div>`}
          ${doneF && doneF.id === g.id && html`<div class="dg-form">
            <b class="text-[14px]">실행 기록 남기기 · 심은 날과 모습</b>
            <label class="fld"><span class="lbl">심은 날</span><input type="date" value=${new Date(doneF.date - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)} onInput=${(e) => { const t = new Date(e.target.value + "T12:00").getTime(); if (t) setDoneF({ ...doneF, date: t }); }} /></label>
            <label class="mini-btn" style=${{ justifySelf: "start", cursor: "pointer" }}><${Icon} name="Camera" size=${13} />${doneF.busy ? "읽는 중…" : doneF.photo ? "사진 바꾸기" : "심은 모습 사진"}<input type="file" accept="image/*" style=${{ display: "none" }} onChange=${pickDonePhoto} /></label>
            ${doneF.photo && html`<img src=${doneF.photo} alt="" style=${{ maxHeight: 160, borderRadius: 10, objectFit: "cover" }} />`}
            <label class="fld"><span class="lbl">메모 (몇 포기, 누구와, 무엇이 달라졌나)</span><input type="text" maxlength="120" value=${doneF.note} onInput=${(e) => setDoneF({ ...doneF, note: e.target.value })} placeholder="예: 송그린 학생 6명과 구절초 12포기, 화단 가장자리" /></label>
            <div class="flex gap-2"><button type="button" class="btn-save flex-1" disabled=${doneF.busy} onClick=${() => saveDone(g)}>실행 완료로 저장</button><button type="button" class="btn-ghost" onClick=${() => setDoneF(null)}>취소</button></div></div>`}</div>`; })}</div>
    </section>

    <section class="glass p-4 dg-rx">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-2"><h3 class="pill-h"><span class="dg-n">2</span>탄소 모종 키우기</h3>
        ${!sf && !readOnly && html`<button type="button" class="mini-btn" onClick=${() => setSf({ plant: (greens[0] && greens[0].plants[0]) || "", count: 10, memo: "" })}><${Icon} name="Plus" size=${13} />모종 시작</button>`}</div>
      <p class="text-[12.5px] text-mist">처방전에서 고른 토종 식물을 겨울 동안 교실에서 씨앗·모종으로 키워, 봄에 빈 구역에 직접 심어요. 탄소흡수원을 우리 손으로 늘리는 일이에요.</p>
      ${sf && html`<div class="dg-form">
        <div class="lbl">키울 식물 (처방전 · 토종 식물)</div>
        <div class="flex gap-1.5 flex-wrap">${[...new Set(greens.flatMap((g) => g.plants).concat(Object.values(NATIVE_RX).flat()))].slice(0, 24).map((p) => html`<${Chip} key=${p} on=${sf.plant === p} color="#2E8B57" onClick=${() => setSf({ ...sf, plant: p })}>${p}</${Chip}>`)}</div>
        <label class="fld"><span class="lbl">식물 이름</span><input type="text" maxlength="30" value=${sf.plant} onInput=${(e) => setSf({ ...sf, plant: e.target.value })} /></label>
        <label class="fld"><span class="lbl">처음 심은 씨앗·모종 수</span><input type="number" min="1" max="999" value=${sf.count} onInput=${(e) => setSf({ ...sf, count: Math.max(1, +e.target.value || 1) })} /></label>
        <label class="fld"><span class="lbl">메모 (어디서, 누가)</span><input type="text" maxlength="100" value=${sf.memo} onInput=${(e) => setSf({ ...sf, memo: e.target.value })} placeholder="예: 과학실 창가, 송그린 학생 담당" /></label>
        <div class="flex gap-2"><button type="button" class="btn-save flex-1" onClick=${async () => { if (!sf.plant.trim()) { say("식물 이름을 적어 주세요"); return; }
          await onSaveRx({ id: "rx_" + uid(), kind: "rx", type: "seed", plant: sf.plant.trim(), count: sf.count, alive: sf.count, memo: sf.memo.trim(), status: "grow", start: Date.now(), ts: Date.now(), researcher: me }); setSf(null); say("탄소 모종을 시작했어요"); }}>저장</button>
          <button type="button" class="btn-ghost" onClick=${() => setSf(null)}>취소</button></div></div>`}
      ${seeds.length > 0 && html`<div class="dg-exp mt-3"><b>모종</b><span>키우는 중 <b class="mono">${seeds.filter((x) => x.status !== "planted").reduce((a, x) => a + (x.alive || 0), 0)}</b></span><span>심음 <b class="mono" style=${{ color: "#2FA463" }}>${seeds.filter((x) => x.status === "planted").reduce((a, x) => a + (x.alive || 0), 0)}</b></span><small>그루</small></div>`}
      <div class="grid gap-2 mt-3">${seeds.map((x) => html`<div key=${x.id} class="dg-card">
        <div class="flex items-start gap-2"><div class="flex-1 min-w-0"><b>${x.plant}</b> <span class="dg-st" style=${{ background: x.status === "planted" ? "#2FA463" : "#E8A33D" }}>${x.status === "planted" ? "심음" : "키우는 중"}</span>
          <p class="text-[13.5px] mt-1">처음 ${x.count} → 살아 있는 <b>${x.alive}</b> (${Math.round((x.alive / Math.max(1, x.count)) * 100)}%)</p>
          ${x.memo ? html`<p class="text-[13px] text-mist">${x.memo}</p>` : null}
          <small class="text-mist">${dayTxt(x.start)} 시작${x.plantedAt ? ` · ${dayTxt(x.plantedAt)} 심음${x.where ? " · " + x.where : ""}` : ""} · ${x.researcher}</small></div>
          ${!readOnly && html`<button type="button" class="icon-btn" aria-label="지우기" onClick=${() => onDelRx(x)}><${Icon} name="Trash2" size=${15} /></button>`}</div>
        ${!readOnly && x.status !== "planted" && html`<div class="flex gap-1.5 mt-2 flex-wrap items-center">
          <button type="button" class="mini-btn" onClick=${() => onSaveRx({ ...x, alive: Math.max(0, (x.alive || 0) - 1) })}>−1</button>
          <button type="button" class="mini-btn" onClick=${() => onSaveRx({ ...x, alive: Math.min(x.count, (x.alive || 0) + 1) })}>+1</button>
          <span class="text-[12px] text-mist">살아 있는 수 고치기</span>
          <button type="button" class="mini-btn ml-auto" onClick=${() => { const where = (typeof prompt === "function" ? prompt("어디에 심었나요? (예: 본관 앞 화단)", (greens[0] && greens[0].zone) || "") : "") || ""; onSaveRx({ ...x, status: "planted", plantedAt: Date.now(), where: where.trim() }); }}><${Icon} name="Shovel" size=${13} />심었어요</button></div>`}</div>`)}</div>
    </section>

    <section class="glass p-4 dg-rx">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-2"><h3 class="pill-h"><span class="dg-n">3</span>QR 이름표</h3>
        <span class="text-[12.5px] text-mist">만든 이름표 ${taggedIds.size}종</span></div>
      <p class="text-[12.5px] text-mist">교정 식물을 골라 QR 이름표를 인쇄해요. QR을 찍으면 로그인 없이 그 식물의 사진과 정보가 열려요.</p>
      ${readOnly ? html`<p class="text-[14px] mt-2">교정 식물 <b>${taggedIds.size}</b>종에 QR 이름표를 달았어요. 이름표 QR을 찍으면 그 식물의 사진과 정보가 열려요.</p>`
      : !tagList.length ? html`<p class="text-[14px] text-mist py-3 text-center">학교 식물 기록이 생기면 여기서 고를 수 있어요.</p>` : html`
      <div class="flex gap-1.5 flex-wrap mt-2">
        <button type="button" class="mini-btn" onClick=${() => setPick(new Set(tagList.filter((r) => r.origin === "wild").map((r) => r.id)))}>저절로 자란 식물 모두</button>
        <button type="button" class="mini-btn" onClick=${() => setPick(new Set())}>선택 해제</button></div>
      <div class="dg-tags mt-2">${tagList.map((r) => { const on = pick.has(r.id), o = EM.ORIGIN_INFO[r.origin];
        return html`<button key=${r.id} type="button" class=${"dg-tag" + (on ? " on" : "")} onClick=${() => { const s = new Set(pick); on ? s.delete(r.id) : s.add(r.id); setPick(s); }}>
          ${r.photo ? html`<img src=${r.photo} alt="" loading="lazy" />` : html`<span class="dg-noimg"><${Icon} name="Leaf" size=${18} /></span>`}
          <b>${r.koreanName}</b><small style=${{ color: o ? o.color : "#5F7A68" }}>${o ? o.label : "모름"}${taggedIds.has(r.id) ? " · 만듦" : ""}</small></button>`; })}</div>
      <button type="button" class="btn-save w-full mt-3" onClick=${doPrint}><${Icon} name="Printer" size=${16} />이름표 ${pick.size ? pick.size + "장 " : ""}인쇄하기</button>`}
    </section>
    <section class="glass p-4 dg-rx">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-2"><h3 class="pill-h"><span class="dg-n" style=${{ background: "#94A3B8" }}>+</span>덤 · 교실 환기 규칙</h3>
        ${!vf && !readOnly && html`<button type="button" class="mini-btn" onClick=${() => setVf({ place: (ventNeed[0] || places[0] || {}).place || "", rule: VENT_PRESETS[0], start: Date.now() })}><${Icon} name="Plus" size=${13} />규칙 만들기</button>`}</div>
      <p class="text-[12.5px] text-mist">교실 CO₂ 측정에서 나온 생활 실천이에요. 규칙을 정한 날 전후로 같은 교실의 CO₂를 비교해요.</p>
      ${vf && html`<div class="dg-form">
        <label class="fld"><span class="lbl">장소</span><input type="text" maxlength="30" value=${vf.place} list="dgPlaces" onInput=${(e) => setVf({ ...vf, place: e.target.value })} placeholder="예: 3학년 1반 교실" />
          <datalist id="dgPlaces">${places.map((p) => html`<option key=${p.place} value=${p.place} />`)}</datalist></label>
        <div class="flex gap-1.5 flex-wrap">${VENT_PRESETS.map((t) => html`<${Chip} key=${t} on=${vf.rule === t} onClick=${() => setVf({ ...vf, rule: t })}>${t}</${Chip}>`)}</div>
        <label class="fld"><span class="lbl">우리 반 규칙</span><input type="text" maxlength="80" value=${vf.rule} onInput=${(e) => setVf({ ...vf, rule: e.target.value })} /></label>
        <label class="fld"><span class="lbl">시작한 날</span><input type="date" value=${new Date(vf.start - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)} onInput=${(e) => { const t = new Date(e.target.value + "T00:00").getTime(); if (t) setVf({ ...vf, start: t }); }} /></label>
        <div class="flex gap-2"><button type="button" class="btn-save flex-1" onClick=${saveVent}>저장</button><button type="button" class="btn-ghost" onClick=${() => setVf(null)}>취소</button></div></div>`}
      <div class="grid gap-2 mt-3">${vents.map((v) => { const ss = placeSess.filter((s) => (s.place || "").trim() === v.place);
        const before = co2Sum(ss.filter((s) => s.start < v.start).flatMap((s) => s.pts), thr), after = co2Sum(ss.filter((s) => s.start >= v.start).flatMap((s) => s.pts), thr);
        return html`<div key=${v.id} class="dg-card">
          <div class="flex items-start gap-2"><div class="flex-1 min-w-0"><b>${v.place}</b><p class="text-[13.5px]">${v.rule}</p><small class="text-mist">${dayTxt(v.start)}부터 · ${v.researcher}</small></div>
            ${!readOnly && html`<button type="button" class="icon-btn" aria-label="지우기" onClick=${() => onDelRx(v)}><${Icon} name="Trash2" size=${15} /></button>`}</div>
          <div class="dg-ba"><div><small>규칙 전</small>${before ? html`<b class="mono">${pct(before.share)}</b><small>기준 초과 · 평균 ${Math.round(before.avg)}</small>` : html`<small class="text-mist">측정 없음</small>`}</div>
            <${Icon} name="ArrowRight" size=${18} />
            <div><small>규칙 후</small>${after ? html`<b class="mono" style=${{ color: before && after.share < before.share ? "#2FA463" : "inherit" }}>${pct(after.share)}</b><small>기준 초과 · 평균 ${Math.round(after.avg)}</small>` : html`<small class="text-mist">규칙 후에 같은 장소를 재 주세요</small>`}</div></div>
          ${before && after ? html`<small class="text-[12.5px]" style=${{ color: after.share < before.share ? "#2FA463" : "#C0620A" }}>${after.share < before.share ? `기준 넘는 시간이 ${pct(before.share)} → ${pct(after.share)}로 줄었어요` : "아직 줄지 않았어요. 규칙을 다시 살펴봐요"}</small>` : null}</div>`; })}</div>
    </section>

  </div>`;
}

/* ---------- 입장 (연구원별 로그인) ---------- */
function Gate({ onLogin }) {
  const [name, setName] = useState(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (!name) { setErr("이름을 먼저 골라 주세요."); return; }
    const isStu = name === STUDENT.name;
    if (pin !== (isStu ? STUDENT.pin : TEAM_PIN)) { setErr("비밀번호가 맞지 않아요. 다시 입력해 주세요."); setPin(""); setShake(false); requestAnimationFrame(() => setShake(true)); return; }
    onLogin(name);
  };
  return html`<div class="gate">
    <${Hero} />
    <div class="wrap pb-12">
      <form class=${"gate-card grid gap-4" + (shake ? " shake" : "")} onSubmit=${submit} onAnimationEnd=${() => setShake(false)}>
        <div class="text-center"><span class="pill-h">연구원 입장</span>
          <a class="view-link" href="/?view=1"><${Icon} name="Eye" size=${15} />비밀번호 없이 둘러보기</a>
          <p class="text-[13px] text-mist mt-2">내 이름을 고르고 팀 비밀번호를 입력하세요.</p></div>
        <div class="who-grid" role="radiogroup" aria-label="연구원 이름">
          ${RESEARCHERS.map((r) => html`<button key=${r.name} type="button" role="radio" aria-checked=${name === r.name}
            class=${"who-b" + (name === r.name ? " who-on" : "")} onClick=${() => { setName(r.name); setErr(""); }}>
            <${Dot} color=${r.color} size=${10} /><span class="grid text-left leading-tight">${r.name}<small>${HOME_DEFAULT[r.name].label}</small></span></button>`)}
        </div>
        <button type="button" role="radio" aria-checked=${name === STUDENT.name} class=${"who-b" + (name === STUDENT.name ? " who-on" : "")}
          onClick=${() => { setName(STUDENT.name); setErr(""); }}>
          <${Dot} color=${STUDENT.color} size=${10} /><span class="grid text-left leading-tight">${STUDENT.name}<small>학생은 여기 · 학교 식물 같이 모으기</small></span></button>
        <label class="fld"><span>${name === STUDENT.name ? "학생 입장 코드" : "비밀번호"}</span>
          <input id="pinIn" class="pin-in" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"
            value=${pin} onInput=${(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 4)); setErr(""); }} /></label>
        ${err && html`<div class="err" role="alert">${err}</div>`}
        <button type="submit" class="gate-go">${name === STUDENT.name ? "송그린, 탐사 시작" : name ? `${name} 님, 탐사 시작` : "탐사 시작"}</button>
      </form>
    </div>
  </div>`;
}

/* ---------- 프레임 사진 (기록 카드 공용) ---------- */
function Print({ rec, onOpen, tilt }) {
  const m = MODES[rec.mode] || MODES.team;
  return html`<button type="button" class="print" style=${{ "--tilt": `${tilt || 0}deg` }} onClick=${() => onOpen(rec.id)}
    aria-label=${`${rec.koreanName || "식물"} 기록 열기`}>
    ${rec.photo ? html`<img src=${rec.photo} alt="" loading="lazy" />`
      : html`<span class="print-empty"><span class="print-ph"><${Icon} name="Leaf" size=${30} /></span>
          <b>${rec.koreanName || "이름 모를 식물"}</b><small>${m.label} · ${rec.researcher}</small>
          <em class="mono">${EM.stampDate(rec.ts)}</em></span>`}
    ${rec.sample && html`<span class="print-sample">예시</span>`}
  </button>`;
}

/* ---------- 오늘 ---------- */
function WeatherCard({ w, state, err, onRefresh, gps }) {
  const act = w ? M.activity(w.ppfd) : null;
  return html`<section class="glass p-4 grid gap-3">
    <div class="flex items-center gap-2 flex-wrap"><h2 class="pill-h"><${Icon} name="Sun" size=${17} />오늘의 빛</h2>
      <span class="text-[12px] text-mist">${gps ? "내 위치 기준" : "기본 위치 기준"}${w ? ` · ${new Date(w.fetchedAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })} 갱신` : ""}</span>
      <button type="button" class="link-btn ml-auto" onClick=${onRefresh}><${Icon} name="RefreshCw" size=${13} />새로 고침</button></div>
    <div class="flex items-center gap-4 flex-wrap">
      <${ParGauge} par=${w ? w.par : 0} ppfd=${w ? w.ppfd : 0} />
      <div class="grid grid-cols-2 gap-2 flex-1 min-w-[200px]">
        ${[["Sun", "일사량", w && fix(w.sw, 0), "W/m²"], ["Thermometer", "기온", w && fix(w.temp), "℃"],
           ["Droplets", "습도", w && fix(w.rh, 0), "%"], ["Cloud", "운량", w && fix(w.cloud, 0), "%"]].map(([ic, k, v, u]) => html`
          <div key=${k} class="stat"><div class="flex items-center gap-1.5 text-mist text-[12px]"><${Icon} name=${ic} size=${13} />${k}</div>
            <div class="mono text-[19px] text-snow leading-tight mt-0.5">${v || "–"}<span class="text-[11px] text-mist ml-1">${u}</span></div></div>`)}
      </div>
    </div>
    <div class="text-[13px]" style=${{ color: act ? ACT_COLOR[act.key] : "#5F7A68" }}>
      ${state === "loading" ? "빛 정보를 불러오는 중…" : state === "error" ? err
        : w ? `지금 광합성 활성은 ‘${act.label}’ (PPFD ${w.ppfd} µmol/m²/s). ${act.key === "high" ? "잎이 가장 바쁘게 일하는 시간이에요." : act.key === "mid" ? "기록하기 좋은 빛이에요." : "그늘·저녁 빛이에요. 음지 식물을 찾아보세요."}` : ""}</div>
  </section>`;
}

/** 어디서든 눈에 띄는 협의회 바로가기 */
function MeetBar({ meetings = [], onAdd, onList }) {
  const last = meetings[0];
  return html`<div class="meet-bar">
    <button type="button" class="meet-bar-main" onClick=${onAdd}>
      <span class="meet-bar-ic"><${Icon} name="Mic" size=${24} /></span>
      <span class="flex-1 min-w-0"><b>협의회 기록하기</b><small>녹음 → 정리하기 한 번이면 협의록 완성</small></span>
      <${Icon} name="ChevronRight" size=${20} /></button>
    <button type="button" class="meet-bar-list" onClick=${onList}>
      <b class="mono">${meetings.length}</b><small>${last ? `최근 ${new Date(last.ts).getMonth() + 1}/${new Date(last.ts).getDate()}` : "협의록"}</small></button>
  </div>`;
}

/** 메인 화면 '우리가 찾은 문제'의 근거 숫자 */
function problemFacts(records, airs) {
  const real = records.filter((r) => !r.sample), team = real.filter((r) => r.mode === "team");
  const hood = new Map();
  for (const r of real) { if (r.mode !== "solo") continue; const t = recTheme(r); if (!t) continue; const k = r.researcher + t.key;
    const o = hood.get(k) || { place: t.place, n: 0, wild: 0, planted: new Set() }; o.n++; if (r.origin === "wild") o.wild++; if (r.origin === "planted" && r.koreanName) o.planted.add(r.koreanName); hood.set(k, o); }
  const hs = [...hood.values()].filter((h) => h.n >= 3).map((h) => ({ ...h, share: h.wild / h.n })).sort((a, b) => a.share - b.share);
  const cnt = new Map(); hs.forEach((h) => h.planted.forEach((n) => cnt.set(n, (cnt.get(n) || 0) + 1)));
  const same = [...cnt.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).map(([n]) => n).slice(0, 3);
  const thr = airCfg.get().thr || 1000, by = new Map();
  for (const x of airSessionsOf(airs)) { if (x.type === "exp" || !x.pts.length) continue; const k = (x.place || "").trim(); const o = by.get(k) || []; o.push(...x.pts); by.set(k, o); }
  const places = [...by.entries()].map(([place, pts]) => ({ place, st: co2Sum(pts, thr) })).filter((p) => p.st).sort((a, b) => b.st.share - a.st.share);
  const g = gridCells(team), topP = Math.max(...g.cells.map((c) => c.pot), 0.01), lowCells = g.cells.filter((c) => c.sp <= 1 || c.pot < topP / 3).length;
  return { cells: g.cells.length, lowCells, schoolPot: team.length ? team.reduce((a, r) => a + potOf(r), 0) / team.length : null, team: team.length, schoolWild: team.length ? team.filter((r) => r.origin === "wild").length / team.length : null, low: hs[0], high: hs[hs.length - 1], same, worst: places[0], thr };
}

function TodayView({ me, records, meetings = [], airs = [], rxs = [], weather, wState, wErr, gps, onRefresh, onAdd, onOpen, goTab, onAddMeeting, onMeetings }) {
  const solo = records.filter((r) => r.mode === "solo"), team = records.filter((r) => r.mode === "team");
  const mineToday = solo.filter((r) => r.researcher === me && fmtDay(r.ts) === fmtDay(Date.now())).length;
  const teamToday = team.filter((r) => fmtDay(r.ts) === fmtDay(Date.now())).length;
  const recent = records.slice(0, 6);
  const sp = (a) => new Set(a.map(speciesKey).filter(Boolean)).size;
  const hoodsN = new Set(solo.map((r) => { const t = recTheme(r); return t ? r.researcher + t.key : null; }).filter(Boolean)).size;
  const sessN = airs.filter((a) => a.kind === "air_sess").length;
  const rxN = (t) => rxs.filter((x) => x.type === t).length;
  const flow = [
    ["solo", "1", "따로 · 생활권 탐사", `${hoodsN}개 동네 · ${solo.length}건`, "House"],
    ["team", "2", "같이 · 학교 탐사", `식물 ${team.length}건 · CO₂ ${sessN}회`, "School"],
    ["rx", "3", "학교 환경 진단", "녹지 · 공기", "Stethoscope"],
    ["rx", "4", "세 가지 실천", `환기 ${rxN("vent")} · 녹지 ${rxN("green")} · 이름표 ${new Set(rxs.filter((x) => x.type === "tag").flatMap((x) => x.ids || [])).size}`, "ClipboardCheck"],
  ];
  return html`<div class="grid gap-4">
    ${(() => { const f = problemFacts(records, airs); const P = (v) => `${Math.round(v * 100)}%`;
      const nSp = new Set(records.filter((r) => !r.sample).map((r) => r.koreanName).filter(Boolean)).size;
      return html`<section class="mission">
      <div class="st-step s1"><span class="st-k">STEP 01 · 문제 발견</span>
        <b class="st-h">우리 동네와 학교의 녹지는 같은 나무만 반복되고, 식물이 빈약한 곳이 많아요</b>
        <small class="text-mist text-[12.5px]">녹지는 이산화탄소를 흡수하는 곳인데, 무엇이 얼마나 자라는지 아무도 기록하지 않았어요.</small>
        <div class="prob-list">
          <button type="button" class="prob p-eco" onClick=${() => goTab("rx")}>
            <b>동네: 도심일수록 사람이 심은 나무뿐이에요</b>
            <small>${[f.low && f.high && f.low !== f.high ? `저절로 자란 식물이 ${f.low.place}은 ${P(f.low.share)}, ${f.high.place}은 ${P(f.high.share)}` : null, f.same.length ? `어느 동네에나 ${f.same.join("·")}` : null].filter(Boolean).join(" · ") || "동네 기록이 쌓이면 근거가 나와요"}</small></button>
          <button type="button" class="prob p-eco2" onClick=${() => goTab("map")}>
            <b>학교: 교정의 절반 가까이가 식물이 빈약해요</b>
            <small>${f.team ? `교정을 15m 칸으로 나눠 보니 ${f.cells}칸 중 ${f.lowCells}칸은 한 종뿐이거나 광합성이 약한 식물만 있어요 · 지도에서 보기 →` : "학교 기록이 쌓이면 근거가 나와요"}</small></button>
        </div></div>
      <div class="st-arrow">↓</div>
      <div class="st-data">
        <button type="button" class="sd sd-eco" onClick=${() => goTab("team")}><span>DATA 01</span><b>식물 다양성 · 광합성</b><small>사진 · AI 동정 · 잠재력 · GIS</small><i>${records.filter((r) => !r.sample).length}건 · ${nSp}종</i><small>생활권(따로) + 학교(같이)</small></button>
        <button type="button" class="sd sd-air" onClick=${() => goTab("air")}><span>DATA 02</span><b>CO₂ 실측</b><small>밀폐 실험 · 교실 비교</small><i>측정 ${airs.filter((a) => a.kind === "air_sess").length}회</i><small>광합성 계산 검증</small></button>
      </div>
      <div class="st-arrow">↓</div>
      <button type="button" class="st-step s3" onClick=${() => goTab("rx")}><span class="st-k">STEP 03 · 진단</span><b class="st-h sm">GIS 격자로 '탄소흡수 빈 구역' 찾기</b></button>
      <div class="st-arrow">↓</div>
      <div class="st-step s4"><span class="st-k">STEP 04 · 기후행동 · 탄소흡수원 늘리기</span>
        <div class="st-acts">${[["Map", "교정 녹지 처방전", `처방 ${rxs.filter((x) => x.type === "green").length}`], ["Sprout", "탄소 모종 키우기", `${rxs.filter((x) => x.type === "seed").reduce((a, x) => a + (x.alive || 0), 0)}그루`], ["QrCode", "QR 이름표", `${new Set(rxs.filter((x) => x.type === "tag").flatMap((x) => x.ids || [])).size}종`]].map(([ic, t, n]) => html`<button key=${t} type="button" onClick=${() => goTab("rx")}><${Icon} name=${ic} size=${18} /><b>${t}</b><small>${n}</small></button>`)}</div></div>
      <div class="st-arrow">↓</div>
      <a class="st-step s5" href="/?share=1" target="_blank" rel="noopener"><span class="st-k">STEP 05 · 성과 공유</span><b class="st-h sm">데이터가 행동이 되고, 행동이 학교의 변화가 되다</b><small>성과 공유 페이지 열기 →</small></a>
    </section>`; })()}
    <div class="duo">
      <button type="button" class="duo-b duo-solo" onClick=${() => onAdd("solo")}>
        <span class="duo-k">따로</span><b>우리 동네 식물 기록</b><small>${getHome(me).label} 주변 · 오늘 ${mineToday}건</small>
        <span class="duo-go"><${Icon} name="Camera" size=${20} /></span></button>
      <button type="button" class="duo-b duo-team" onClick=${() => onAdd("team")}>
        <span class="duo-k">같이</span><b>학교 식물 수집</b><small>교정에서 다 함께 · 오늘 ${teamToday}건</small>
        <span class="duo-go"><${Icon} name="Camera" size=${20} /></span></button>
    </div>
    <${MeetBar} meetings=${meetings} onAdd=${onAddMeeting} onList=${onMeetings} />
    <${WeatherCard} w=${weather} state=${wState} err=${wErr} onRefresh=${onRefresh} gps=${gps} />
    <section class="glass p-4 grid gap-3">
      <h2 class="pill-h justify-self-start"><${Icon} name="Sprout" size=${17} />우리가 모은 초록</h2>
      <div class="tally">
        <button type="button" onClick=${() => goTab("solo")}><span style=${{ color: MODES.solo.color }}>따로</span><b class="mono">${solo.length}</b><small>${sp(solo)}종</small></button>
        <span class="tally-amp" aria-hidden="true">+</span>
        <button type="button" onClick=${() => goTab("team")}><span style=${{ color: MODES.team.color }}>같이</span><b class="mono">${team.length}</b><small>${sp(team)}종</small></button>
        <span class="tally-amp" aria-hidden="true">=</span>
        <button type="button" onClick=${() => goTab("map")}><span>모두</span><b class="mono">${records.length}</b><small>${sp(records)}종</small></button>
      </div>
      ${recent.length ? html`<div class="strip-prints">${recent.map((r, i) => html`<${Print} key=${r.id} rec=${r} onOpen=${onOpen} tilt=${i % 2 ? 2 : -2} />`)}</div>`
        : html`<p class="text-[13px] text-mist">아직 기록이 없어요. 위의 ‘따로’ 또는 ‘같이’를 눌러 첫 식물을 찍어 보세요.</p>`}
    </section>
  </div>`;
}

/* ---------- 따로: 각자 우리 동네 ---------- */
function SoloView({ me, records, gps, onAdd, onOpen, say }) {
  const [who, setWho] = useState(me);
  const [, bump] = useState(0);
  const [spotSel, setSpotSel] = useState("");
  const spots = spotsOf(who), th = spots.find((t) => t.key === spotSel) || spots[0] || null;
  const solo = records.filter((r) => r.mode === "solo");
  const allMine = solo.filter((r) => r.researcher === who);
  const mine = spots.length > 1 && th ? allMine.filter((r) => recTheme(r) && recTheme(r).key === th.key) : allMine;
  const home0 = getHome(who);
  const home = th && spots.length > 1 && th.key !== spots[0].key ? { label: th.place, lat: th.lat, lng: th.lng } : home0;
  const useGpsAsHome = () => {
    if (!gps) { say("GPS 위치를 아직 못 잡았어요. 위치 권한을 허용해 주세요."); return; }
    setHome(me, { lat: +gps.lat.toFixed(6), lng: +gps.lng.toFixed(6) }); bump((x) => x + 1); say("지금 위치를 우리 동네 기본 위치로 저장했어요 (이 휴대폰에만)");
  };
  return html`<div class="grid gap-4">
    <div class="lanes">
      ${RESEARCHERS.map((r) => { const list = solo.filter((x) => x.researcher === r.name);
        return html`<button key=${r.name} type="button" class=${"lane" + (who === r.name ? " lane-on" : "")} style=${{ "--c": r.color }} onClick=${() => { setWho(r.name); setSpotSel(""); }}>
          <span class="lane-top"><${Dot} color=${r.color} size=${9} /><b>${r.name}</b>${r.name === me && !VIEW ? html`<em>나</em>` : null}</span>
          <span class="lane-home"><${Icon} name="MapPin" size=${11} />${THEMES[r.name] ? spotsOf(r.name).map((t) => t.place).join(" · ") : getHome(r.name).label}</span>
          ${spotsOf(r.name).map((t) => html`<span key=${t.key} class="lane-tag"><${Icon} name=${t.icon} size=${12} />${t.tag}</span>`)}
          <span class="lane-n mono">${list.length}<small>건 · ${new Set(list.map(speciesKey).filter(Boolean)).size}종</small></span>
          <span class="lane-thumbs">${list.slice(0, 3).map((x) => x.photo ? html`<img key=${x.id} src=${x.photo} alt="" />` : html`<i key=${x.id}><${Icon} name="Leaf" size=${12} /></i>`)}</span>
        </button>`; })}
    </div>
    <section class="glass p-4 grid gap-3">
      <div class="flex items-center gap-2 flex-wrap">
        <h2 class="pill-h pill-solo"><${Icon} name="House" size=${17} />${who === me ? "나의 동네 도감" : `${who} 님의 동네 도감`}</h2>
        <span class="text-[12px] text-mist">${mine.length}건</span>
        ${who === me && html`<button type="button" class="btn-add ml-auto" style=${{ "--c": MODES.solo.color }} onClick=${() => onAdd("solo", th && th.key)}><${Icon} name="Plus" size=${17} />따로 기록</button>`}
      </div>
      ${spots.length > 1 && html`<div class="flex flex-wrap gap-1.5">${spots.map((t) => html`<${Chip} key=${t.key} on=${th.key === t.key} color=${rColor(who)} onClick=${() => setSpotSel(t.key)}>${t.place} · ${t.tag} ${allMine.filter((r) => recTheme(r) && recTheme(r).key === t.key).length}</${Chip}>`)}</div>`}
      ${th && html`<div class="theme-card" style=${{ "--c": rColor(who) }}>
        <span class="theme-ic"><${Icon} name=${th.icon} size=${22} /></span>
        <span class="flex-1 min-w-0"><small>${th.place} · ${th.tag}</small><b>${th.q}</b><em>${th.about}</em>
          ${mine.length ? html`<span class="theme-origin"><i style=${{ background: EM.ORIGIN_INFO.planted.color }}>식재 ${mine.filter((r) => r.origin === "planted").length}</i><i style=${{ background: EM.ORIGIN_INFO.wild.color }}>자생 ${mine.filter((r) => r.origin === "wild").length}</i>${mine.some((r) => !r.origin) ? html`<i class="u">모름 ${mine.filter((r) => !r.origin).length}</i>` : null}</span>` : null}
          ${mine.length ? html`<span class="theme-hab">${th.habitats.map((h) => { const n = mine.filter((r) => r.habitat === h).length; return html`<i key=${h} class=${n ? "on" : ""}>${h}${n ? ` ${n}` : ""}</i>`; })}</span>` : null}</span>
      </div>`}
      <div class="home-line"><${Icon} name="MapPin" size=${14} /><span>탐구 기본 위치 <b>${home.label}</b>${who === me ? html` <span class="text-mist">${home.custom ? "· 내가 정한 정확한 위치 (이 휴대폰에만 저장)" : "· 동 중심"}</span>` : null}</span>
        ${who === me && html`<button type="button" class="link-btn ml-auto" onClick=${useGpsAsHome}><${Icon} name="LocateFixed" size=${13} />지금 위치로 바꾸기</button>`}</div>
      ${mine.length ? html`<div class="prints">${mine.map((r, i) => html`<${Print} key=${r.id} rec=${r} onOpen=${onOpen} tilt=${[-2, 1.5, -1, 2][i % 4]} />`)}</div>`
        : html`<div class="empty-note">${who === me ? `${home.label} 주변의 화단, 산책로, 가로수… 우리 동네 식물을 하나 찍어 첫 칸을 채워 보세요.` : `${who} 님은 아직 동네 기록이 없어요.`}</div>`}
    </section>
  </div>`;
}

/* ---------- 같이: 학교 식물 표본함 ---------- */
function TeamView({ records, meetings, sub, setSub, onAdd, onOpen, onAddMeeting, onOpenMeeting, onExportMinutes, student }) {
  const seg = html`<div class="seg3" role="tablist" aria-label="같이 보기">
    <button type="button" role="tab" aria-selected=${sub === "plants"} class=${"seg3-b" + (sub === "plants" ? " on" : "")} onClick=${() => setSub("plants")}>학교 식물 표본함</button>
    <button type="button" role="tab" aria-selected=${sub === "meetings"} class=${"seg3-b" + (sub === "meetings" ? " on s-meeting" : "")} onClick=${() => setSub("meetings")}>협의회 기록 ${meetings.length}</button>
  </div>`;
  const total = records.filter((r) => r.mode === "team");
  const groups = useMemo(() => {
    const m = new Map();
    total.slice().sort((a, b) => a.ts - b.ts).forEach((r) => { const k = speciesKey(r) || "미동정-" + r.id; if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
    // 표본 번호는 처음 모은 순서대로, 화면에는 가장 최근에 올린 표본이 맨 위
    const g = [...m.values()].map((list, i) => { list.no = i + 1; return list; });
    const latest = (list) => Math.max(...list.map(upKey));
    return g.sort((a, b) => latest(b) - latest(a));
  }, [records]);
  if (sub === "meetings" && !student) return html`<div class="grid gap-4">${seg}<${MeetingList} meetings=${meetings} onAdd=${onAddMeeting} onOpen=${onOpenMeeting} onExport=${onExportMinutes} /></div>`;
  return html`<div class="grid gap-4">
    ${!student && seg}
    ${!student && html`<${MeetBar} meetings=${meetings} onAdd=${onAddMeeting} onList=${() => setSub("meetings")} />`}
    <section class="glass p-4 grid gap-3">
      <div class="flex items-center gap-2 flex-wrap">
        <h2 class="pill-h"><${Icon} name="School" size=${17} />학교 식물 표본함</h2>
        <span class="text-[12px] text-mist">${groups.length}종 · ${total.length}건 · ${student ? "선생님들과 함께 모은 교정 식물" : "넷이 함께 모은 교정 식물"}</span>
        <button type="button" class="btn-add ml-auto" style=${{ "--c": MODES.team.color }} onClick=${() => onAdd("team")}><${Icon} name="Plus" size=${17} />같이 수집</button>
      </div>
      <div class="contrib">${RESEARCHERS.map((r) => { const n = total.filter((x) => x.researcher === r.name).length;
        return html`<span key=${r.name} style=${{ "--c": r.color, flexGrow: Math.max(n, 0.5) }} title=${`${r.name} ${n}건`}><b>${r.name}</b>${n}</span>`; })}
        ${(() => { const n = total.filter((x) => x.researcher === STUDENT.name).length; return n || student ? html`<span style=${{ "--c": STUDENT.color, flexGrow: Math.max(n, 0.5) }} title=${`${STUDENT.name} ${n}건`}><b>송그린</b>${n}</span>` : null; })()}</div>
    </section>
    ${groups.length ? html`<div class="herb-grid">${groups.map((g, i) => { const r = g[0], last = g[g.length - 1];
      const who = [...new Set(g.map(whoLabel))];
      return html`<article key=${r.id} class="herb" style=${{ "--tilt": `${[-0.6, 0.5, -0.3, 0.7][i % 4]}deg` }}>
        <span class="tape" aria-hidden="true"></span>
        <button type="button" class="herb-photo" onClick=${() => onOpen(last.id)} aria-label=${`${r.koreanName || "식물"} 열기`}>
          ${last.photo ? html`<img src=${last.photo} alt="" loading="lazy" />` : html`<span><${Icon} name="Leaf" size=${34} /></span>`}</button>
        <div class="herb-label">
          <div class="herb-no mono">에코쌤즈 학교표본 No.${String(g.no || i + 1).padStart(3, "0")}</div>
          <div class="herb-name">${r.koreanName || "미동정"}${r.sample ? html` <span class="badge text-amber">예시</span>` : null}</div>
          <div class="herb-sci">${r.scientificName || "학명 미상"}</div>
          <dl>
            <dt>과</dt><dd>${(r.ai && r.ai.taxonomy && r.ai.taxonomy.family) || "–"}</dd>
            <dt>유형</dt><dd>${M.PS_TYPES[r.psType].label} · ${r.growthForm}</dd>
            ${r.origin && EM.ORIGIN_INFO[r.origin] ? html`<dt>구분</dt><dd style=${{ color: EM.ORIGIN_INFO[r.origin].color, fontWeight: 700 }}>${EM.ORIGIN_INFO[r.origin].label} · ${EM.ORIGIN_INFO[r.origin].long}</dd>` : null}
            <dt>채집</dt><dd>${fmtDay(r.ts)}${g.length > 1 ? ` 외 ${g.length - 1}회` : ""}</dd>
            <dt>채집자</dt><dd>${who.map((n) => html`<span key=${n} class="inline-flex items-center gap-1 mr-1.5"><${Dot} color=${rColor(n.split("·")[0])} size=${7} />${n}</span>`)}</dd>
            <dt>탄소</dt><dd class="mono">${fix(r.model.gco2, 2)} g/h·m²</dd>
          </dl>
        </div>
      </article>`; })}</div>`
      : html`<div class="empty-note">학교 화단, 운동장 가장자리, 담장 밑… 교정의 식물을 같이 모아 표본함을 채워요.</div>`}
  </div>`;
}

/* ---------- 지도 바탕: 위성사진(기본) · 지명 · 일반 지도 ---------- */
const ESRI_SAT = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const OSM_STD = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_SOFT = "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png";
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> 기여자';
const MAX_Z = 21;      // 21단계: 1칸 ≈ 0.06m (원본 타일은 19단계까지, 그 위는 확대만)
const PICK_Z = 17;     // 위치 고를 때 처음 보이는 단계: 동네 블록 몇 개가 한눈에
const LS_BASE = "ecossam.v2.base";
/** 바탕 지도: 기본은 부드러운 일반 지도, 오른쪽 위 버튼 하나로 위성사진과 바꾸기 (마지막 선택을 기억) */
function addBaseLayers(map, togglePos = "topright") {
  const layers = {
    map: L.tileLayer(OSM_SOFT, { subdomains: "abc", maxNativeZoom: 19, maxZoom: MAX_Z, attribution: OSM_ATTR }),
    sat: L.tileLayer(ESRI_SAT, { maxNativeZoom: 19, maxZoom: MAX_Z, className: "sat-tiles", attribution: "위성사진 &copy; Esri, Maxar, Earthstar Geographics" }),
  };
  // 부드러운 지도 서버가 막히면 OSM 기본 지도로
  let fellBack = false;
  layers.map.on("tileerror", () => { if (fellBack) return; fellBack = true; const std = L.tileLayer(OSM_STD, { maxNativeZoom: 19, maxZoom: MAX_Z, attribution: OSM_ATTR });
    const on = map.hasLayer(layers.map); if (on) map.removeLayer(layers.map); layers.map = std; if (on) std.addTo(map); });
  let cur = store.get(LS_BASE, "map") === "sat" ? "sat" : "map";
  layers[cur].addTo(map);
  const Ctl = L.Control.extend({
    onAdd() {
      const b = L.DomUtil.create("button", "base-tog");
      b.type = "button";
      const paint = () => { b.innerHTML = cur === "map" ? "<span>🛰️</span>위성" : "<span>🗺️</span>지도"; b.setAttribute("aria-label", cur === "map" ? "위성사진으로 보기" : "일반 지도로 보기"); };
      paint();
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, "click", (e) => { L.DomEvent.stop(e); map.removeLayer(layers[cur]); cur = cur === "map" ? "sat" : "map"; layers[cur].addTo(map); store.set(LS_BASE, cur); paint(); });
      return b;
    },
  });
  new Ctl({ position: togglePos }).addTo(map);
  L.control.scale({ metric: true, imperial: false, maxWidth: 110 }).addTo(map);
}
const mPerPx = (lat, z) => 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z);

/** 지도 위에 콕 찍어 위치 정하기 (핀 끌기·지도 누르기) */
function LocPicker({ pos, onPick, color }) {
  const elRef = useRef(null), mapRef = useRef(null), pinRef = useRef(null), accRef = useRef(null), cbRef = useRef(onPick);
  const [z, setZ] = useState(PICK_Z);
  cbRef.current = onPick;
  const start = pos || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };
  useEffect(() => {
    if (!window.L || !elRef.current) return;
    const map = L.map(elRef.current, { zoomControl: true, maxZoom: MAX_Z, tap: true }).setView([start.lat, start.lng], pos ? PICK_Z : 16);
    addBaseLayers(map);
    const icon = L.divIcon({ className: "", iconSize: [34, 44], iconAnchor: [17, 42], html: `<span class="pick-pin" style="--c:${color || "#DC4B31"}"><i></i></span>` });
    const pin = L.marker([start.lat, start.lng], { draggable: true, icon, autoPan: true }).addTo(map);
    const send = (ll) => cbRef.current({ lat: +ll.lat.toFixed(7), lng: +ll.lng.toFixed(7), accuracy: null, source: "map" });
    pin.on("dragend", () => send(pin.getLatLng()));
    map.on("click", (e) => { pin.setLatLng(e.latlng); send(e.latlng); });
    map.on("zoomend", () => setZ(map.getZoom()));
    mapRef.current = map; pinRef.current = pin; setZ(map.getZoom());
    setTimeout(() => map.invalidateSize(), 150);
    return () => map.remove();
  }, []);
  useEffect(() => {
    const map = mapRef.current, pin = pinRef.current; if (!map || !pin || !pos) return;
    const cur = pin.getLatLng();
    if (Math.abs(cur.lat - pos.lat) > 1e-8 || Math.abs(cur.lng - pos.lng) > 1e-8) { pin.setLatLng([pos.lat, pos.lng]); map.setView([pos.lat, pos.lng], Math.max(map.getZoom(), PICK_Z)); }
    if (accRef.current) { accRef.current.remove(); accRef.current = null; }
    if (pos.source === "gps" && pos.accuracy) accRef.current = L.circle([pos.lat, pos.lng], { radius: pos.accuracy, color: "#2B9BD6", weight: 1.5, fillOpacity: 0.12, interactive: false }).addTo(map);
  }, [pos && pos.lat, pos && pos.lng, pos && pos.source]);
  const res = mPerPx(start.lat, z);
  return html`<div class="pickwrap">
    <div ref=${elRef} class="pickmap" role="application" aria-label="위치 고르기 지도. 지도를 누르거나 핀을 끌어 위치를 정해요."></div>
    <div class="pick-read mono">확대 ${z} · 1칸 ≈ ${res < 1 ? (res * 100).toFixed(0) + "cm" : res.toFixed(1) + "m"}${z < 19 ? " · 정확히: 두 손가락으로 확대" : ""}</div>
  </div>`;
}

/* ---------- 지도 ---------- */
function MapPanel({ records, homes, selectedId, onSelect, onMapPick, gpsPos, follow, setFollow, mode, grid }) {
  const gridRef = useRef(null);
  const elRef = useRef(null), mapRef = useRef(null), layerRef = useRef(null), meRef = useRef(null), pickRef = useRef(onMapPick);
  const [ok, setOk] = useState(true);
  pickRef.current = onMapPick;
  const fit = () => {
    const map = mapRef.current; if (!map) return;
    const pts = records.map((r) => [r.lat, r.lng]).concat(homes.map((x) => [x.lat, x.lng]));
    if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 17 });
  };
  useEffect(() => {
    if (!window.L || !elRef.current) { setOk(false); return; }
    const map = L.map(elRef.current, { zoomControl: true, maxZoom: MAX_Z }).setView(DEFAULT_CENTER, 13);
    addBaseLayers(map, "bottomright");
    gridRef.current = L.layerGroup().addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    map.on("click", (e) => pickRef.current(e.latlng.lat, e.latlng.lng));
    mapRef.current = map; setTimeout(() => { map.invalidateSize(); fit(); }, 200);
    return () => map.remove();
  }, []);
  useEffect(() => {
    const map = mapRef.current, layer = layerRef.current; if (!map || !layer) return;
    layer.clearLayers();
    homes.forEach((x) => {
      L.marker([x.lat, x.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [0, 0], iconAnchor: [0, 0],
        html: `<span class="home-pin" style="--c:${rColor(x.name)}"><i>⌂</i>${x.name} · ${x.label}</span>` }) }).addTo(layer);
    });
    records.forEach((r) => {
      const act = M.activity(r.weather.ppfd), sel = r.id === selectedId;
      const icon = L.divIcon({ className: "", iconSize: [30, 30], iconAnchor: [15, 15],
        html: `<span class="pin pin-${act.key} pin-${r.mode}${sel ? " pin-sel" : ""}${r.sample ? " pin-sample" : ""}" style="--rc:${pinColor(r)}"><i></i><b></b></span>` });
      const m = L.marker([r.lat, r.lng], { icon, title: `${MODES[r.mode].label} · ${r.koreanName || "미동정"} · ${act.label}` });
      m.on("click", (e) => { L.DomEvent.stopPropagation(e); onSelect(r.id); });
      m.addTo(layer);
    });
  }, [records, homes, selectedId, onSelect]);
  useEffect(() => { fit(); }, [records.length, homes.length]);
  useEffect(() => {
    const g = gridRef.current; if (!g) return; g.clearLayers(); if (!grid) return;
    const top = Math.max(...grid.cells.map((c) => c.pot), 0.01);
    grid.empty.forEach((c) => L.rectangle(c.b, { color: "#94A3B8", weight: 0.6, dashArray: "3 3", fill: false, interactive: false }).addTo(g));
    grid.cells.forEach((c) => { const t = grid.by === "sp" ? Math.min(1, c.sp / 5) : c.pot / top;
      const col = t < 0.34 ? "#E8A33D" : t < 0.67 ? "#9BCB5B" : "#1F7A3E";
      L.rectangle(c.b, { color: col, weight: 1, fillColor: col, fillOpacity: 0.38 }).bindTooltip(`${c.n}건 · ${c.sp}종 · 저절로 자란 ${c.wild} · 잠재력 ${c.pot.toFixed(2)}`).addTo(g); });
  }, [grid]);
  useEffect(() => {
    const map = mapRef.current; if (!map || !gpsPos) return;
    const ll = [gpsPos.lat, gpsPos.lng];
    if (!meRef.current) { meRef.current = L.marker(ll, { interactive: false, icon: L.divIcon({ className: "", iconSize: [22, 22], iconAnchor: [11, 11], html: '<span class="me"><i></i></span>' }) }).addTo(map); }
    else meRef.current.setLatLng(ll);
    if (follow) map.panTo(ll, { animate: true });
  }, [gpsPos, follow]);
  const goMe = () => { const map = mapRef.current; if (map && gpsPos) map.setView([gpsPos.lat, gpsPos.lng], 18); setFollow(!follow); };
  return html`<div class="relative">
    <div ref=${elRef} class="mapbox" role="application" aria-label="광합성 지도. 지도를 누르면 그 자리에 새 기록을 만들어요."></div>
    ${!ok && html`<div class="absolute inset-0 grid place-items-center text-mist text-sm p-6 text-center">지도를 불러오지 못했어요. 인터넷 연결을 확인하세요.</div>`}
    <div class="map-tools">
      <button type="button" class=${"tool " + (follow ? "tool-on" : "")} onClick=${goMe} aria-pressed=${follow}><${Icon} name="LocateFixed" size=${16} /><span>${follow ? "따라가는 중" : "내 위치"}</span></button>
      <button type="button" class="tool" onClick=${fit}><${Icon} name="Maximize2" size=${16} /><span>전체 보기</span></button>
    </div>
    <div class="legend">
      ${grid ? html`<span class="flex items-center gap-1"><i style=${{ width: 10, height: 10, background: "#1F7A3E", display: "inline-block", opacity: .7 }}></i>높음</span><span class="flex items-center gap-1"><i style=${{ width: 10, height: 10, background: "#9BCB5B", display: "inline-block", opacity: .7 }}></i>보통</span><span class="flex items-center gap-1"><i style=${{ width: 10, height: 10, background: "#E8A33D", display: "inline-block", opacity: .7 }}></i>낮음(빈 구역 후보)</span><span class="text-mist">점선 칸 = 조사 안 됨 · ${grid.by === "sp" ? "15m 칸별 종 수" : "15m 칸별 광합성 잠재력"}</span>` : null}
      ${grid ? null : mode === "team"
        ? html`${FORM_LIST.map((g) => html`<span key=${g} class="flex items-center gap-1"><span style=${{ width: 10, height: 10, borderRadius: 2, background: TEAM_GREEN[g], display: "inline-block" }}></span>${g}</span>`)}
          <span class="text-mist">■ 같이 · 넷이 함께 모은 학교 식물 · 빨리 깜빡일수록 광합성 활발</span>`
        : html`${RESEARCHERS.map((r) => html`<span key=${r.name} class="flex items-center gap-1"><${Dot} color=${r.color} size=${10} />${r.name}</span>`)}
          <span class="text-mist">● 따로(사람별 색) ${mode === "all" ? "■ 같이(초록 · 군락별)" : ""} · 빨리 깜빡일수록 광합성 활발</span>`}
    </div>
  </div>`;
}

function MapView({ records, gps, follow, setFollow, onMapPick, onOpen, openId }) {
  const [fMode, setFMode] = useState("all"), [fWho, setFWho] = useState("all"), [fForm, setFForm] = useState("all"), [sort, setSort] = useState("carbon");
  const [gridBy, setGridBy] = useState("");
  const filtered = useMemo(() => {
    const a = records.filter((r) => (fMode === "all" || r.mode === fMode) && (fWho === "all" || r.researcher === fWho) && (fForm === "all" || r.growthForm === fForm));
    return [...a].sort(sort === "carbon" ? (x, y) => (y.model.gco2 || 0) - (x.model.gco2 || 0) : (x, y) => y.ts - x.ts);
  }, [records, fMode, fWho, fForm, sort]);
  const homes = useMemo(() => fMode === "team" ? [] : RESEARCHERS.filter((r) => fWho === "all" || r.name === fWho).map((r) => ({ name: r.name, ...getHome(r.name) })), [fMode, fWho]);
  return html`<div class="grid gap-3">
    <div class="glass p-3 grid gap-2">
      <div class="seg3" role="group" aria-label="따로 또 같이 보기">
        ${[["all", "모두"], ["solo", "따로 · 우리 동네"], ["team", "같이 · 학교"]].map(([k, l]) => html`<button key=${k} type="button"
          class=${"seg3-b" + (fMode === k ? " on" : "") + " s-" + k} onClick=${() => { setFMode(k); if (k === "team") setFWho("all"); }}>${l}</button>`)}
      </div>
      ${fMode !== "team" && html`<div class="flex flex-wrap gap-1.5 items-center"><span class="lbl mr-1 mb-0">연구원</span>
        <${Chip} on=${fWho === "all"} onClick=${() => setFWho("all")}>전체</${Chip}>
        ${RESEARCHERS.map((r) => html`<${Chip} key=${r.name} on=${fWho === r.name} color=${r.color} onClick=${() => setFWho(r.name)}><${Dot} color=${fWho === r.name ? "#fff" : r.color} size=${6} />${r.name}</${Chip}>`)}</div>`}
      ${fMode === "team" && html`<div class="flex flex-wrap gap-1.5 items-center"><span class="lbl mr-1 mb-0">격자 분석</span>
        ${[["", "끄기"], ["pot", "광합성 잠재력"], ["sp", "종 다양성"]].map(([k, l]) => html`<${Chip} key=${k || "off"} on=${gridBy === k} onClick=${() => setGridBy(k)}>${l}</${Chip}>`)}</div>`}
      <div class="flex flex-wrap gap-1.5 items-center"><span class="lbl mr-1 mb-0">군락</span>
        <${Chip} on=${fForm === "all"} onClick=${() => setFForm("all")}>전체</${Chip}>
        ${FORM_LIST.map((g) => html`<${Chip} key=${g} on=${fForm === g} color=${fMode === "team" ? TEAM_GREEN[g] : undefined} onClick=${() => setFForm(g)}>${fMode === "team" ? html`<span style=${{ width: 8, height: 8, borderRadius: 2, background: fForm === g ? "#fff" : TEAM_GREEN[g], display: "inline-block", marginRight: 4 }}></span>` : null}${g}</${Chip}>`)}</div>
    </div>
    <${MapPanel} records=${filtered} homes=${homes} selectedId=${openId} onSelect=${onOpen} onMapPick=${onMapPick} gpsPos=${gps} follow=${follow} setFollow=${setFollow} mode=${fMode}
      grid=${useMemo(() => fMode === "team" && gridBy ? { ...gridCells(filtered.filter((r) => !r.sample)), by: gridBy } : null, [fMode, gridBy, filtered])} />
    <p class="text-[12px] text-mist -mt-1">⌂는 각자의 우리 동네, 동그라미는 따로·네모는 같이 기록이에요. 왼쪽 위 겹 버튼으로 위성사진·일반 지도를 바꿀 수 있고, 지도를 누르면 그 자리에 새 기록을 만들어요.</p>
    <section class="glass p-3 grid gap-2">
      <div class="flex items-center gap-2 flex-wrap">
        <span class="font-display text-[17px] text-snow">${filtered.length}곳 <small class="text-mist text-[12px]">· 오른쪽 숫자는 찍은 순간 날씨로 계산한 광합성 추정값(g/h·m²)이라 더하지 않아요</small></span>
        <button type="button" class="link-btn ml-auto" onClick=${() => setSort(sort === "carbon" ? "recent" : "carbon")}>
          <${Icon} name="ArrowDownWideNarrow" size=${14} />${sort === "carbon" ? "추정값 높은 순" : "최신 순"}</button>
      </div>
      <div class="rank">
        ${filtered.slice(0, 40).map((r, i) => { const act = M.activity(r.weather.ppfd); return html`<button key=${r.id} type="button" class="rank-row" onClick=${() => onOpen(r.id)}>
          <span class="mono rank-i">${i + 1}</span>
          ${r.photo ? html`<img src=${r.photo} alt="" />` : html`<span class="rank-ph"><${Icon} name="Leaf" size=${16} /></span>`}
          <span class="min-w-0 flex-1 text-left"><b>${r.koreanName || "미동정"}</b><small><${ModeTag} mode=${r.mode} small=${true} /> ${r.mode === "team" ? (r.habitat || "교정") : r.researcher} · ${r.place || MODES[r.mode].place}</small></span>
          <span class="text-right"><b class="mono">${fix(r.model.gco2, 2)}</b><small style=${{ color: ACT_COLOR[act.key] }}>PAR ${r.weather.par}</small></span>
        </button>`; })}
        ${!filtered.length && html`<div class="empty-note">조건에 맞는 기록이 없어요.</div>`}
      </div>
    </section>
  </div>`;
}

/* ---------- 아카이브 ---------- */
function VideoMaker({ records, onClose }) {
  const withPhoto = records.filter((r) => r.photo);
  const [scope, setScope] = useState("all");
  const [per, setPer] = useState(2.2);
  const [state, setState] = useState("idle"), [prog, setProg] = useState(0), [err, setErr] = useState("");
  const [out, setOut] = useState(null);
  const group = (r) => r.kind === "activity" || r.kind === "meeting";
  const inScope = (r, k) => k === "all" || (k === "activity" ? group(r) : !group(r) && r.mode === k);
  const list = withPhoto.filter((r) => inScope(r, scope)).slice().sort((a, b) => a.ts - b.ts);
  const secs = Math.round(2.6 + list.length * per + 3.6);
  useEffect(() => () => { if (out) URL.revokeObjectURL(out.url); }, [out]);
  const run = async () => {
    setState("rec"); setErr(""); setProg(0); if (out) { URL.revokeObjectURL(out.url); setOut(null); }
    try {
      const title = scope === "solo" ? "따로 · 우리 동네" : scope === "team" ? "같이 · 학교 식물" : scope === "activity" ? "우리의 활동" : "따로 또 같이";
      const r = await EM.makeVideo(list.map((x) => ({ ...x })), { per, title, onProgress: setProg });
      setOut({ ...r, url: URL.createObjectURL(r.blob), name: `에코쌤즈_${title.replace(/[ ·]+/g, "_")}_${today()}.${r.ext}` }); setState("done");
    } catch (e) { setErr(e.message || String(e)); setState("error"); }
  };
  return html`<div class="modal-bg" onClick=${state === "rec" ? null : onClose}>
    <div class="modal max-w-lg" role="dialog" aria-modal="true" aria-label="아카이브 영상 만들기" onClick=${(e) => e.stopPropagation()}>
      <div class="flex items-center gap-2 mb-3"><${Icon} name="Clapperboard" size=${20} className="text-photon" />
        <h2 class="font-display text-[20px] text-snow">한 번에 영상 만들기</h2>
        ${state !== "rec" && html`<button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button>`}</div>
      ${state !== "done" ? html`<div class="grid gap-3">
        <div class="seg3">${[["all", "모두"], ["solo", "따로"], ["team", "같이"], ["activity", "활동·협의"]].map(([k, l]) => html`<button key=${k} type="button" disabled=${state === "rec"}
          class=${"seg3-b" + (scope === k ? " on" : "") + " s-" + k} onClick=${() => setScope(k)}>${l} ${withPhoto.filter((r) => inScope(r, k)).length}</button>`)}</div>
        <label class="fld"><span>사진 한 장당 ${per.toFixed(1)}초</span>
          <input id="perIn" type="range" min="1.2" max="4" step="0.2" value=${per} disabled=${state === "rec"} onInput=${(e) => setPer(Number(e.target.value))} /></label>
        <p class="text-[13px] text-mist">세로 영상(720×1280)으로 만들어요. 여는 장면 → 사진 ${list.length}장 → 우리 기록 요약 순서이고, 약 ${secs}초 걸려요. 만드는 동안 이 화면을 켜 두세요.</p>
        ${state === "rec" && html`<div class="grid gap-1.5"><div class="bar"><i style=${{ width: Math.round(prog * 100) + "%" }}></i></div>
          <span class="text-[12px] text-mist mono">${Math.round(prog * 100)}% · 녹화 중</span></div>`}
        ${state === "error" && html`<div class="err">${err}</div>`}
        <button type="button" class="btn-save" disabled=${!list.length || state === "rec"} onClick=${run}>
          <${Icon} name=${state === "rec" ? "Loader2" : "Film"} size=${18} className=${state === "rec" ? "animate-spin" : ""} />
          ${state === "rec" ? "영상 만드는 중…" : list.length ? `사진 ${list.length}장으로 영상 만들기` : "사진이 있는 기록이 필요해요"}</button>
      </div>` : html`<div class="grid gap-3">
        <video src=${out.url} controls playsInline class="w-full rounded-xl border-2 border-[#2FA463] bg-black max-h-[60vh]"></video>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" class="btn-save" onClick=${() => { const f = new File([out.blob], out.name, { type: out.blob.type });
            if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch((e) => { if (!e || e.name !== "AbortError") saveFile(out.name, out.blob); }); else saveFile(out.name, out.blob); }}>
            <${Icon} name="Download" size=${17} />앨범에 저장</button>
          <button type="button" class="btn-primary" onClick=${async () => { if (!(await shareFile(out.name, out.blob))) saveFile(out.name, out.blob); }}><${Icon} name="Share2" size=${17} />공유</button>
        </div>
        <p class="text-[12px] text-mist">${out.ext === "webm" ? "WebM 형식이에요. 카카오톡·유튜브에는 그대로 올라가요. 한글·PPT에 넣으려면 MP4로 변환하세요." : "MP4 형식이라 휴대폰·PPT에서 바로 열려요."} · ${out.seconds}초</p>
        <button type="button" class="btn-ghost justify-center" onClick=${() => setState("idle")}>다시 만들기</button>
      </div>`}
    </div>
  </div>`;
}

function SyncCard({ sync, onSync }) {
  const st = sync.state;
  const label = st === "ok" ? "팀 공용 저장소와 맞춰졌어요" : st === "syncing" ? "맞추는 중…" : st === "offline" ? "인터넷이 끊겨 있어요 · 이 휴대폰에 먼저 저장돼요" : st === "error" ? "저장소 연결이 잠시 안 돼요 · 이 휴대폰에 먼저 저장돼요" : "준비 중";
  return html`<div class=${"sync-card s-" + st}>
    <${Icon} name=${st === "ok" ? "Cloud" : st === "syncing" ? "RefreshCw" : "CloudOff"} size=${18} className=${st === "syncing" ? "animate-spin" : ""} />
    <span class="flex-1 min-w-0"><b>${label}</b><small>${sync.at ? `마지막 확인 ${fmtDate(sync.at)}` : ""}${st === "ok" && (sync.up || sync.got) ? ` · 올림 ${sync.up || 0} · 받음 ${sync.got || 0}` : ""}${sync.msg ? ` · ${sync.msg}` : ""}</small></span>
    <button type="button" class="mini-btn" onClick=${onSync} disabled=${st === "syncing"}><${Icon} name="RefreshCw" size=${13} />지금 맞추기</button>
  </div>`;
}
function ArchiveView({ records, acts, meetings, onOpen, onOpenAct, onOpenMeeting, onClearSamples, onImport, sync, onSync }) {
  const [video, setVideo] = useState(false);
  const [zipState, setZipState] = useState(""), [zipErr, setZipErr] = useState("");
  const fileRef = useRef(null);
  const real = records.filter((r) => !r.sample);
  const nPhotos = real.filter((r) => r.photo).length + acts.filter((a) => a.photo).length + meetings.reduce((k, m) => k + (m.photos || []).length, 0);
  const getAll = async () => {
    setZipErr(""); setZipState("사진 모으는 중…");
    try { const blob = await buildAllZip({ records, acts, meetings }, setZipState); saveFile(`에코쌤즈_자료묶음_${today()}.zip`, blob); setZipState(""); }
    catch (e) { setZipState(""); setZipErr(e.message || "자료 묶음을 만들지 못했어요."); }
  };
  const all = useMemo(() => records.concat(acts, meetingPhotos(meetings)).sort((a, b) => b.ts - a.ts), [records, acts, meetings]);
  const photos = all.filter((r) => r.photo);
  const byDay = useMemo(() => {
    const m = new Map(); all.forEach((r) => { const d = fmtDay(r.ts); if (!m.has(d)) m.set(d, []); m.get(d).push(r); });
    return [...m.entries()];
  }, [all]);
  const samples = records.length - real.length;
  return html`<div class="grid gap-4">
    <button type="button" class="reel" onClick=${() => setVideo(true)}>
      <span class="reel-holes" aria-hidden="true"></span>
      <span class="reel-body"><${Icon} name="Clapperboard" size=${30} /><span class="flex-1 min-w-0"><b>한 번에 영상 만들기</b><small>식물·활동·협의회 사진 ${photos.length}장을 팀 프레임 그대로 세로 영상으로</small></span>
        <${Icon} name="ChevronRight" size=${22} /></span>
      <span class="reel-holes" aria-hidden="true"></span>
    </button>
    <section class="glass p-4 grid gap-3">
      <div class="flex items-center gap-2 flex-wrap"><h2 class="pill-h"><${Icon} name="Images" size=${17} />날짜별 사진첩</h2>
        <span class="text-[12px] text-mist">모든 사진에 팀 이름·날짜 도장이 찍혀 있어요</span></div>
      ${byDay.length ? byDay.map(([d, list]) => html`<div key=${d} class="grid gap-2">
          <div class="day-h"><span class="mono">${d}</span><small>따로 ${list.filter((r) => r.mode === "solo").length} · 같이 ${list.filter((r) => r.mode === "team").length} · 활동 ${list.filter((r) => r.kind === "activity").length} · 협의 ${list.filter((r) => r.kind === "meeting").length}</small></div>
          <div class="prints prints-s">${list.map((r, i) => (r.kind === "activity" || r.kind === "meeting")
            ? html`<button key=${r.id} type="button" class="print" style=${{ "--tilt": `${i % 2 ? 1.5 : -1.5}deg` }} onClick=${() => r.kind === "meeting" ? onOpenMeeting(r._meeting) : onOpenAct(r)} aria-label=${`${r.title || "활동"} 사진 열기`}><img src=${r.photo} alt="" loading="lazy" /></button>`
            : html`<${Print} key=${r.id} rec=${r} onOpen=${onOpen} tilt=${i % 2 ? 1.5 : -1.5} />`)}</div>
        </div>`) : html`<div class="empty-note">아직 사진이 없어요.</div>`}
    </section>
    <section class="glass p-4 grid gap-3">
      <h2 class="pill-h justify-self-start"><${Icon} name="Download" size=${17} />보고서용 데이터</h2>
      ${sync && html`<${SyncCard} sync=${sync} onSync=${onSync} />`}
      <button type="button" class="all-in-one" onClick=${getAll} disabled=${!!zipState || (!real.length && !acts.length && !meetings.length)}>
        <span class="aio-ic"><${Icon} name=${zipState ? "Loader2" : "PackageOpen"} size=${28} className=${zipState ? "animate-spin" : ""} /></span>
        <span class="flex-1 min-w-0"><b>${zipState || "자료 한 번에 받기 (ZIP)"}</b>
          <small>사진 ${nPhotos}장(선생님별·같이·활동·협의회 폴더) + 메모·AI 조언 기록표 + 한글 협의록 + 지도 데이터 + 백업</small></span>
      </button>
      ${zipErr && html`<div class="err">${zipErr}</div>`}
      <button type="button" class="exp" disabled=${!photos.length} onClick=${() => openSaver(photos.map((r) => ({ url: r.photo,
          name: `에코쌤즈_${ymd(r.ts)}_${hm(r.ts)}_${safeName(r.kind === "meeting" ? "협의회" : r.kind === "activity" ? (r.title || "활동") : (r.koreanName || "식물"))}.jpg` })), "사진 전체 앨범에 저장")}>
        <${Icon} name="ImageDown" size=${20} className="text-photon" /><span><b>사진 ${photos.length}장 휴대폰 앨범에 저장</b><small>프레임·날짜 도장 그대로 · 10장씩 나눠 저장</small></span></button>
      <p class="text-[12px] text-mist leading-relaxed">네 선생님 기록이 팀 공용 저장소로 모여 있어서, 누구 휴대폰에서 눌러도 팀 전체 자료가 묶여요.</p>
      <div class="grid sm:grid-cols-2 gap-2">
        <button type="button" class="exp" disabled=${!real.length} onClick=${() => saveFile(`에코쌤즈_광합성지도_${today()}.csv`, toCSV(real), "text/csv;charset=utf-8")}>
          <${Icon} name="FileSpreadsheet" size=${20} className="text-photon" /><span><b>CSV</b><small>엑셀 분석 · 실천모임 결과 보고서</small></span></button>
        <button type="button" class="exp" disabled=${!meetings.length} onClick=${() => saveFile(`에코쌤즈_협의회록_${today()}.csv`, meetingsCSV(meetings), "text/csv;charset=utf-8")}>
          <${Icon} name="NotebookPen" size=${20} className="text-photon" /><span><b>협의회록 (CSV)</b><small>날짜·장소·멤버·협의 내용·결정 사항</small></span></button>
        <button type="button" class="exp" disabled=${!real.length} onClick=${() => saveFile(`에코쌤즈_광합성지도_${today()}.geojson`, toGeoJSON(real), "application/geo+json")}>
          <${Icon} name="Globe" size=${20} className="text-photon" /><span><b>GeoJSON</b><small>QGIS · 구글 어스용 좌표</small></span></button>
        <button type="button" class="exp" disabled=${!real.length && !acts.length && !meetings.length} onClick=${() => saveFile(`에코쌤즈_백업_${today()}.json`, JSON.stringify(real.map(({ raw, ...r }) => r).concat(acts.map(({ raw, ...a }) => a), meetings.map((m) => ({ ...m, photos: (m.photos || []).map((ph) => ({ photo: ph.photo })) })))), "application/json")}>
          <${Icon} name="HardDriveDownload" size=${20} className="text-photon" /><span><b>내 기록 보내기 (JSON)</b><small>식물 기록 + 활동 사진 + 협의록 · 팀원에게 공유</small></span></button>
        <button type="button" class="exp" onClick=${() => fileRef.current.click()}>
          <${Icon} name="Merge" size=${20} className="text-photon" /><span><b>팀원 기록 합치기</b><small>받은 JSON을 넣으면 내 지도에 합쳐져요</small></span></button>
        <input ref=${fileRef} id="impIn" type="file" accept=".json,application/json" class="hidden" onChange=${(e) => { const f = e.target.files && e.target.files[0]; if (f) onImport(f); e.target.value = ""; }} />
      </div>
      <p class="text-[12px] text-mist">기록은 이 휴대폰에 저장돼요. 모임 날 각자 ‘내 기록 보내기’를 단톡방에 올리고, 한 사람이 ‘합치기’하면 팀 전체 지도·영상이 완성돼요.</p>
      ${samples > 0 && html`<button type="button" class="link-btn text-amber justify-self-start" onClick=${onClearSamples}><${Icon} name="Eraser" size=${14} />예시 ${samples}건 지우기</button>`}
    </section>
    ${video && html`<${VideoMaker} records=${all} onClose=${() => setVideo(false)} />`}
  </div>`;
}

/* ---------- 분석 인포그래픽 카드 ---------- */
function AnalysisCard({ rec }) {
  const ai = rec.ai, est = rec.model, w = rec.weather, act = M.activity(w.ppfd), P = M.PS_TYPES[rec.psType] || M.PS_TYPES.C3;
  const tax = ai && ai.taxonomy, morph = ai && ai.morphology, eco = ai && ai.ecologicalInsight;
  const maxG = rec.psType === "C4" ? 4 : 3;
  return html`<div class="grid gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2 flex-wrap">
        <h3 class="text-[22px] font-display text-snow leading-tight">${rec.koreanName || "미동정 식물"}</h3>
        <${ModeTag} mode=${rec.mode} />
        <span class="badge" style=${{ color: "#fff", background: "#2FA463", borderColor: "#2FA463" }}>${P.label}</span>
        <span class="badge">${rec.growthForm}</span>
        ${rec.sample && html`<span class="badge text-amber" style=${{ borderColor: "#D98E04" }}>예시</span>`}
      </div>
      ${rec.scientificName && html`<div class="italic text-mist mt-0.5">${rec.scientificName}</div>`}
      ${rec.confidence != null && html`<div class="mt-2 flex items-center gap-2 text-[12px] text-mist">
        <span>동정 신뢰도</span><div class="bar flex-1 max-w-[180px]"><i style=${{ width: rec.confidence + "%" }}></i></div>
        <span class="mono text-snow">${rec.confidence}%</span></div>`}
      ${rec.ai && (rec.ai.inat || (rec.ai.candidates || []).some((c) => c.inat)) ? html`<${InatCheck} ai=${rec.ai} />` : null}
    </div>
    ${tax && html`<div class="flex flex-wrap items-center gap-1 text-[12px]">
      ${[["계", tax.kingdom], ["문", tax.phylum], ["강", tax.class], ["목", tax.order], ["과", tax.family], ["속", tax.genus]]
        .filter(([, v]) => v).map(([k, v], i, a) => html`<span key=${k} class="flex items-center gap-1">
          <span class="tax"><b>${k}</b>${v}</span>${i < a.length - 1 && html`<${Icon} name="ChevronRight" size=${12} className="text-mist" />`}</span>`)}
    </div>`}
    <div class="carbon">
      <div class="flex items-center gap-2 text-[12px] text-mist"><${Icon} name="Atom" size=${14} />탄소 고정 잠재량 (모델 추정)</div>
      <div class="flex items-end gap-2 mt-1 flex-wrap">
        <span class="mono text-[34px] leading-none text-photon">${fix(est.gco2, 2)}</span>
        <span class="text-mist text-[13px] pb-1">g CO₂ / h·m² (지면)</span>
      </div>
      <div class="bar mt-3"><i style=${{ width: Math.min(100, (est.gco2 / maxG) * 100) + "%" }}></i></div>
      <div class="flex items-baseline gap-2 mt-2 text-[12.5px] flex-wrap"><span class="text-mist">광합성 잠재력 (맑은 날 한낮 기준)</span><b class="mono text-snow">${fix(potOf(rec), 2)}</b><small class="text-mist">g CO₂/h·m² · 식물·구역끼리 비교할 때 쓰는 값</small></div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-[12px]">
        <div><div class="text-mist">잎 순광합성</div><div class="mono text-snow">${fix(est.aLeaf, 1)} <small class="text-mist">µmol/m²/s</small></div></div>
        <div><div class="text-mist">PPFD</div><div class="mono text-snow">${w.ppfd} <small class="text-mist">· ${act.label}</small></div></div>
        <div><div class="text-mist">엽면적지수 LAI</div><div class="mono text-snow">${fix(est.lai, 1)}</div></div>
        <div><div class="text-mist">온도·건조 보정</div><div class="mono text-snow">×${fix(est.fT, 2)} · ×${fix(est.fVPD, 2)}</div></div>
      </div>
      ${ai && ai.carbonFixationEst && ai.carbonFixationEst.comment && html`<p class="text-[13px] text-snow/90 mt-3 leading-relaxed">${ai.carbonFixationEst.comment}</p>`}
      <details class="mt-2 text-[12px] text-mist"><summary class="cursor-pointer">계산식 보기</summary>
        <div class="mono leading-relaxed mt-2">PPFD = 일사량 ${fix(w.sw, 0)} × 0.45 × 4.57 = ${w.ppfd}<br/>
        A = αI·Amax/(αI+Amax) × f(T) × f(VPD) − Rd<br/>  (${P.label}: α ${P.alpha}, Amax ${est.amax}, 최적 ${P.topt}℃, VPD ${fix(est.vpd, 2)} kPa)<br/>
        군락 = A × (1−e^(−0.5·LAI))/0.5 = ${fix(est.aCanopy, 2)} µmol/m²/s<br/>g CO₂/h·m² = 군락 A × 0.1584</div>
        <p class="mt-2">대표 계수를 쓴 추정치예요. 수업에서는 ‘조건 비교’ 용도로 쓰세요.</p>
      </details>
    </div>
    ${morph && html`<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      ${[["엽서", morph.phyllotaxy, "Network"], ["엽맥", morph.venation, "GitBranch"], ["큐티클", morph.cuticle, "Shield"], ["기공", morph.stomata, "ScanLine"]]
        .filter(([, v]) => v).map(([k, v, ic]) => html`<div key=${k} class="stat">
          <div class="flex items-center gap-1.5 text-[12px] text-mist"><${Icon} name=${ic} size=${13} />${k}</div>
          <div class="text-[13px] text-snow mt-1 leading-snug">${v}</div></div>`)}
    </div>`}
    ${eco && html`<div class="insight">
      <div class="flex items-center gap-2 text-[12px]"><${Icon} name="Thermometer" size=${14} className=${eco.climateIndicator ? "text-amber" : "text-mist"} />
        <span class=${eco.climateIndicator ? "text-amber" : "text-mist"}>${eco.climateIndicator ? "기후변화 지표종" : "기후변화 지표종 아님"}</span></div>
      ${eco.note && html`<p class="text-[13px] text-snow mt-1.5 leading-relaxed">${eco.note}</p>`}
      ${eco.classroom && html`<p class="text-[13px] text-photon mt-1.5 leading-relaxed"><b class="font-semibold">수업 연계 · </b>${eco.classroom}</p>`}
    </div>`}
  </div>`;
}

/* ---------- 새 기록 ---------- */
function startPos(mode, me, gps, picked) {
  if (picked) return picked;
  if (mode === "solo") { const hm = getHome(me); return { lat: hm.lat, lng: hm.lng, accuracy: null, source: "home" }; }
  return gps ? { lat: gps.lat, lng: gps.lng, accuracy: gps.accuracy, source: "gps" } : null;
}
function RecordModal({ draft, researcher, weather, settings, gps, onClose, onSave, onOpenSettings, student }) {
  const [mode, setModeS] = useState(draft.mode || "team");
  const [pos, setPos] = useState(() => startPos(draft.mode || "team", researcher, gps, draft.pos));
  const [raw, setRaw] = useState(null);
  const [framed, setFramed] = useState(null);
  const [ai, setAi] = useState(null), [aiState, setAiState] = useState("idle"), [aiErr, setAiErr] = useState("");
  const [saving, setSaving] = useState(false);
  const spots = spotsOf(researcher);
  const [spot, setSpot] = useState(() => (spots.find((t) => t.key === draft.spot) || spots[0] || {}).key);
  const th = mode === "solo" ? (spots.find((t) => t.key === spot) || spots[0] || null) : null;
  const home0 = getHome(researcher);
  const spotHome = (k) => { const t = spots.find((x) => x.key === k); return t && spots.length > 1 && k !== spots[0].key ? { label: t.place, lat: t.lat, lng: t.lng } : home0; };
  const home = spotHome(spot);
  const [f, setF] = useState({ origin: "", habitat: "", koreanName: "", scientificName: "", growthForm: "초본", psType: "C3", lai: "", notes: "", place: (draft.mode === "solo") ? home.label : "" });
  const camRef = useRef(null), galRef = useRef(null);
  const [shotTs, setShotTs] = useState(Date.now());
  const [pastWx, setPastWx] = useState(null), [album, setAlbum] = useState(null);
  const [reading, setReading] = useState(false), [photoErr, setPhotoErr] = useState(""); // album: {ts, gps:bool, wx:"loading"|"ok"|"fail"|"now"}
  const w = pastWx || weather || { temp: null, rh: null, cloud: null, sw: 0, ppfd: 0, par: 0 };
  const m = MODES[mode];
  const est = useMemo(() => M.estimate({ sw: w.sw, temp: w.temp, rh: w.rh, psType: f.psType, growthForm: f.growthForm,
    lai: f.lai === "" ? undefined : Number(f.lai) }), [w, f.psType, f.growthForm, f.lai]);
  const meta = { origin: f.origin, mode, researcher, ts: shotTs, name: f.koreanName.trim(), sci: f.scientificName.trim(), place: f.place.trim() || m.place };
  const setMode = (k) => {
    setModeS(k);
    if (!draft.pos) setPos(startPos(k, researcher, gps, null));
    setF((q) => ({ ...q, place: k === "solo" ? (q.place && q.place !== "" && q.place !== MODES.team.place ? q.place : home.label) : (q.place === home.label ? "" : q.place) }));
  };
  useEffect(() => { if (!pos && gps && mode === "team") setPos({ lat: gps.lat, lng: gps.lng, accuracy: gps.accuracy, source: "gps" }); }, [gps]);
  useEffect(() => {
    if (!raw) { setFramed(null); return; }
    let live = true; const t = setTimeout(() => { EM.composeFrame(raw, meta).then((d) => { if (live) setFramed(d); }, () => {}); }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [raw, mode, meta.name, meta.sci, meta.place, shotTs, f.origin]);

  const onFile = async (e, fromAlbum) => {
    const file = e.target.files && e.target.files[0]; e.target.value = ""; if (!file) return;
    try {
      setAi(null); setAiState("idle"); setPastWx(null); setAlbum(null); setPhotoErr(""); setReading(true);
      if (!fromAlbum) { setShotTs(Date.now()); setRaw(await resizeImage(file, 1280, 0.86)); setReading(false); return; }
      // 앨범 사진: 찍은 시각·위치를 사진에서 읽고, 그때 날씨로 계산
      const info = await EM.exifInfo(file);
      const ts = info.ts || file.lastModified || Date.now();
      setShotTs(ts);
      const hasGps = info.lat != null;
      let at = pos;
      if (hasGps) { at = { lat: info.lat, lng: info.lng, accuracy: null, source: "photo" }; setPos(at); }
      setRaw(await resizeImage(file, 1280, 0.86)); setReading(false);
      setAlbum({ ts, gps: hasGps, exif: !!info.ts });
    } catch (er) { setReading(false); setPhotoErr(`이 사진을 읽지 못했어요 (${(file.type || file.name || "알 수 없는 형식").slice(0, 30)}). 다른 사진을 고르거나 '촬영'으로 찍어 주세요. 카카오톡 안에서 열었다면 ⋯ → 다른 브라우저로 열어 보세요.`); }
  };
  // 관찰 시각이 지난 시각이면(앨범 사진·날짜 고침) 그 자리·그 시각 날씨로 계산
  const [wxState, setWxState] = useState("now"); // now | loading | ok | fail
  useEffect(() => {
    const old = Date.now() - shotTs > 30 * 60 * 1000;
    if (!old) { setPastWx(null); setWxState("now"); return; }
    const q = pos || (gps ? { lat: gps.lat, lng: gps.lng } : { lat: home.lat, lng: home.lng });
    let live = true; setWxState("loading");
    const t = setTimeout(() => fetchWeatherAt(q.lat, q.lng, shotTs).then((x) => { if (live) { setPastWx(x); setWxState("ok"); } },
      () => { if (live) { setPastWx(null); setWxState("fail"); } }), 400);
    return () => { live = false; clearTimeout(t); };
  }, [shotTs, pos && Math.round(pos.lat * 100), pos && Math.round(pos.lng * 100)]);
  const p = pos || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1], source: "default", accuracy: null };
  const runAI = async () => {
    if (!aiReady(settings)) { onOpenSettings(); return; }
    setAiState("loading"); setAiErr("");
    try {
      const o = await analyzePlant({ settings, dataUrl: raw, weather: w, lat: p.lat, lng: p.lng, mode, ctx: { theme: th, habitat: f.habitat } });
      setAi(o); setAiState("ok");
      setF((q) => ({ ...q, origin: q.origin || o.origin || "", koreanName: o.koreanName || q.koreanName, scientificName: o.scientificName || q.scientificName, growthForm: o.growthForm, psType: o.photosynthesisType,
        lai: o.carbonFixationEst && Number(o.carbonFixationEst.laiEstimate) > 0 ? String(M.clamp(Number(o.carbonFixationEst.laiEstimate), 0.1, 10)) : q.lai }));
    } catch (er) { setAiState("error"); setAiErr(er.message || String(er)); }
  };
  const preview = { id: "draft", ts: shotTs, mode, researcher, lat: p.lat, lng: p.lng, ai, weather: w, model: est,
    koreanName: f.koreanName, scientificName: f.scientificName, confidence: ai ? ai.confidence : null, growthForm: f.growthForm, psType: f.psType };
  const needZone = mode === "team" && !f.habitat; // 같이(학교) 기록은 구역을 꼭 골라야 진단에 들어가요
  const canSave = !!(f.koreanName.trim() || raw) && !saving && !needZone;
  const save = async () => {
    setSaving(true);
    let photo = null;
    if (raw) photo = await withTimeout(EM.composeFrame(raw, meta), 12000, () => framed || raw);
    onSave({ ...preview, id: uid(), savedAt: Date.now(), origin: f.origin || "", frameV: FRAME_V, photo, raw: raw || undefined, habitat: f.habitat || undefined, ...(mode === "solo" && th && spots.length > 1 ? { spot: th.key } : {}), place: meta.place, accuracy: p.accuracy ?? null, source: p.source, lai: est.lai, notes: f.notes.trim(),
      weather: { temp: w.temp, rh: w.rh, cloud: w.cloud, sw: w.sw, ppfd: w.ppfd, par: w.par, ...(pastWx ? { past: true } : {}) }, ...(album ? { fromAlbum: true } : {}) });
  };
  const srcLabel = { gps: `내 위치(GPS) ±${Math.round(p.accuracy || 0)}m`, map: "지도에서 콕 찍은 자리", photo: "사진에 담긴 촬영 위치", home: `우리 동네 기본 위치 · ${home.label}`, default: "지도를 눌러 위치를 찍어 주세요" }[p.source];

  return html`<div class="modal-bg" onClick=${onClose}>
    <div class="modal" role="dialog" aria-modal="true" aria-label="새 식물 기록" onClick=${(e) => e.stopPropagation()} style=${{ borderColor: m.color }}>
      <div class="flex items-center gap-2 mb-3">
        <div class="seg3 flex-1">
          ${(student ? ["team"] : ["solo", "team"]).map((k) => html`<button key=${k} type="button" class=${"seg3-b" + (mode === k ? " on" : "") + " s-" + k} onClick=${() => setMode(k)}>
            ${MODES[k].label} · ${k === "solo" ? "우리 동네" : "학교"}</button>`)}
        </div>
        <button type="button" class="icon-btn" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button>
      </div>
      <div class="grid gap-2">
        <${Label}>발견 위치 · 지도를 누르거나 핀을 끌어 콕 찍어요</${Label}>
        <${LocPicker} pos=${pos} onPick=${setPos} color=${rColor(researcher)} />
        <div class="loc-row">
          <span class="flex items-center gap-1.5 min-w-0 flex-wrap"><${Icon} name="MapPin" size=${15} /><span>${srcLabel}</span>
            <span class="mono text-mist text-[11px]">${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}</span></span>
          <span class="flex gap-1.5 shrink-0">
            ${gps && html`<button type="button" class="mini-btn" onClick=${() => setPos({ lat: gps.lat, lng: gps.lng, accuracy: gps.accuracy, source: "gps" })}><${Icon} name="LocateFixed" size=${13} />내 위치</button>`}
            ${mode === "solo" && html`<button type="button" class="mini-btn" onClick=${() => setPos({ lat: home.lat, lng: home.lng, accuracy: null, source: "home" })}><${Icon} name="House" size=${13} />우리 동네</button>`}
          </span>
        </div>
        ${p.source === "gps" && p.accuracy > 8 && html`<p class="text-[12px] text-mist">GPS 오차가 약 ${Math.round(p.accuracy)}m예요. 지도를 크게 확대(위성으로 바꾸면 나무까지 보여요)해서 실제 자리를 다시 콕 찍으면 더 정확해요.</p>`}
      </div>
      <div class="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-mist mb-4 mt-2">
        <span class="flex items-center gap-1"><${Dot} color=${rColor(researcher)} size=${8} />${researcher}</span>
        <span class="mono">${(pastWx || weather) ? `${pastWx ? "촬영 당시 " : ""}${fix(w.temp)}℃ · ${fix(w.sw, 0)} W/m² · PAR ${w.par}` : "기상 정보 없음"}</span>
      </div>
      <div class="grid gap-4">
        <div>
          ${raw ? html`<div class="frame-prev">
              ${framed ? html`<img src=${framed} alt="팀 프레임이 입혀진 사진 미리보기" />` : html`<div class="frame-wait">프레임 입히는 중…</div>`}
              <button type="button" class="icon-btn absolute top-2 right-2" onClick=${() => { setRaw(null); setAi(null); setAiState("idle"); }} aria-label="사진 지우기"><${Icon} name="Trash2" size=${16} /></button>
            </div>
            <p class="text-[12px] text-mist mt-1.5 text-center">저장하면 이 프레임 그대로 사진첩·영상에 남아요.</p>`
          : html`<div class="grid grid-cols-2 gap-2">
              <button type="button" class="drop" onClick=${() => camRef.current.click()} disabled=${reading}><${Icon} name="Camera" size=${24} />촬영</button>
              <button type="button" class="drop" onClick=${() => galRef.current.click()} disabled=${reading}><${Icon} name=${reading ? "Loader2" : "ImagePlus"} size=${24} className=${reading ? "animate-spin" : ""} />${reading ? "사진 읽는 중…" : "앨범에서 선택"}</button>
            </div>
            ${photoErr && html`<div class="err mt-2">${photoErr}</div>`}`}
          <input ref=${camRef} id="camIn" type="file" accept="image/*" capture="environment" class="hidden" onChange=${(e) => onFile(e, false)} />
          <input ref=${galRef} id="galIn" type="file" accept="image/*" class="hidden" onChange=${(e) => onFile(e, true)} />
          ${album && html`<div class="album-note">
            <${Icon} name="Images" size=${16} />
            <span><b>앨범 사진 · ${fmtDate(album.ts)} ${album.exif ? "촬영" : "(파일 날짜)"}</b>
              <small>${album.gps ? "사진에 담긴 위치로 핀을 옮겼어요." : "사진에 위치 정보가 없어요. 지도에서 찍은 자리를 콕 눌러 주세요."}
              ${wxState === "loading" ? " 그날 그 시각 날씨를 불러오는 중…" : wxState === "ok" ? " 빛·기온은 그날 그 시각 기록으로 계산해요." : wxState === "fail" ? " 그날 날씨 기록을 못 찾아 지금 날씨로 계산해요." : ""}</small></span>
          </div>`}
          ${raw && html`<label class="fld mt-3"><span>관찰 날짜·시각 · 틀리면 고쳐 주세요</span>
            <input id="fWhen" type="datetime-local" value=${toLocalInput(shotTs)} max=${toLocalInput(Date.now())}
              onInput=${(e) => { const v = fromLocalInput(e.target.value); if (v && v <= Date.now() + 60000) setShotTs(v); }} />
            ${!album && wxState !== "now" && html`<small class="text-[12px] text-mist">${wxState === "loading" ? "그 시각 날씨를 불러오는 중…" : wxState === "ok" ? "빛·기온을 그날 그 시각 기록으로 다시 계산했어요." : "그 시각 날씨 기록을 못 찾아 지금 날씨로 계산해요."}</small>`}
          </label>`}
          ${raw && html`<button type="button" class="btn-primary w-full mt-2" onClick=${runAI} disabled=${aiState === "loading"}>
            <${Icon} name=${aiState === "loading" ? "Loader2" : "ScanSearch"} size=${18} className=${aiState === "loading" ? "animate-spin" : ""} />
            ${aiState === "loading" ? "사진 속 식물 찾는 중…" : aiReady(settings) ? `AI로 종 찾기 (사진 + ${pastWx ? "그때" : "지금"} 빛)` : "AI 분석하려면 API 키 설정"}</button>`}
          ${aiState === "error" && html`<div class="err mt-2">${aiErr}</div>`}
          ${ai && aiState === "ok" && html`<div class="ai-pick">
            <div class="flex items-center gap-2 flex-wrap"><${Icon} name="Sparkles" size=${15} /><b>${ai.koreanName || "?"}</b>
              <span class="mono text-[12px]">${ai.confidence}%</span>${ai.family && html`<span class="text-[12px]">· ${ai.family}</span>`}
              ${ai.pnScore != null && html`<span class="pn-badge" title="Pl@ntNet 사진 유사도">사진 비교 ${ai.pnScore}%</span>`}</div>
            ${ai.note && html`<p class="text-[12.5px] leading-relaxed mt-1">${ai.note}</p>`}
            ${ai.candidates && ai.candidates.length ? html`<div class="mt-2 flex flex-wrap gap-1.5 items-center"><span class="text-[12px]">다른 후보:</span>
              ${ai.candidates.map((c) => html`<button key=${c.koreanName} type="button" class="cand" onClick=${() => setF((q) => ({ ...q, koreanName: c.koreanName, scientificName: c.scientificName || "" }))}>
                ${c.koreanName}${c.pnScore != null ? html` <small class="mono">사진 ${c.pnScore}%</small>` : c.confidence != null ? html` <small class="mono">${c.confidence}%</small>` : null}</button>`)}</div>` : null}
            <${InatCheck} ai=${ai} />
            <p class="text-[11px] mt-2 opacity-80">${aiSourceLabel(ai.source)}</p>
          </div>`}
        </div>
        <div class="grid sm:grid-cols-2 gap-3">
          <label class="fld"><span>국명</span><input id="fKor" value=${f.koreanName} onInput=${(e) => setF({ ...f, koreanName: e.target.value })} placeholder="예: 강아지풀" /></label>
          <label class="fld"><span>학명</span><input id="fSci" class="italic" value=${f.scientificName} onInput=${(e) => setF({ ...f, scientificName: e.target.value })} placeholder="예: Setaria viridis" /></label>
          <div class="sm:col-span-2"><${Label}>심은 식물? 저절로 자란 식물? · 사진 테두리 색이 달라져요</${Label}>
            <div class="flex flex-wrap gap-1.5">${ORIGINS.map(([k, l]) => html`<${Chip} key=${k || "none"} on=${f.origin === k} color=${k ? EM.ORIGIN_INFO[k].color : "#5F7A68"}
              onClick=${() => setF({ ...f, origin: k })}>${l}</${Chip}>`)}</div></div>
          ${mode === "solo" && spots.length > 1 && html`<div class="sm:col-span-2"><${Label}>어느 동네?</${Label}>
            <div class="flex flex-wrap gap-1.5">${spots.map((t) => html`<${Chip} key=${t.key} on=${spot === t.key} color=${m.color}
              onClick=${() => { if (t.key === spot) return; const oh = home, nh = spotHome(t.key); setSpot(t.key);
                setF((q) => ({ ...q, habitat: "", place: !q.place || q.place === oh.label ? nh.label : q.place }));
                if (!draft.pos && pos && pos.source === "home") setPos({ lat: nh.lat, lng: nh.lng, accuracy: null, source: "home" }); }}>${t.place} · ${t.tag}</${Chip}>`)}</div></div>`}
          <div class="sm:col-span-2"><${Label}>${th ? `서식지 · ${th.tag}` : html`교정 어디에서 <b style=${{ color: "#C0620A" }}>*꼭 골라요</b>`}</${Label}>
            <div class="flex flex-wrap gap-1.5">${(th ? th.habitats : TEAM_HABITATS).map((h) => html`<${Chip} key=${h} on=${f.habitat === h} color=${m.color}
              onClick=${() => setF({ ...f, habitat: f.habitat === h ? "" : h })}>${h}</${Chip}>`)}</div></div>
          <label class="fld sm:col-span-2"><span>장소 이름</span><input id="fPlace" value=${f.place} onInput=${(e) => setF({ ...f, place: e.target.value })}
            placeholder=${mode === "solo" ? `예: ${home.label} 앞 화단` : "예: 학교 정문 화단, 운동장 가장자리"} /></label>
        </div>
        <div class="grid sm:grid-cols-[1fr_1fr_110px] gap-3">
          <div><${Label}>생활형</${Label}><div class="flex flex-wrap gap-1.5">${FORM_LIST.map((g) => html`<${Chip} key=${g} on=${f.growthForm === g} onClick=${() => setF({ ...f, growthForm: g })}>${g}</${Chip}>`)}</div></div>
          <div><${Label}>광합성 유형</${Label}><div class="flex flex-wrap gap-1.5">${PS_LIST.map((q) => html`<${Chip} key=${q} on=${f.psType === q} onClick=${() => setF({ ...f, psType: q })}>${M.PS_TYPES[q].label}</${Chip}>`)}</div></div>
          <label class="fld"><span>LAI</span><input id="fLai" type="number" step="0.1" min="0.1" max="10" inputmode="decimal" value=${f.lai}
            placeholder=${String(M.FORMS[f.growthForm].lai)} onInput=${(e) => setF({ ...f, lai: e.target.value })} /></label>
        </div>
        <div class="glass-2 p-4"><${AnalysisCard} rec=${preview} /></div>
        <label class="fld"><span>현장 메모</span><textarea id="fNote" rows="2" value=${f.notes} onInput=${(e) => setF({ ...f, notes: e.target.value })} placeholder="군락 크기, 그늘 여부, 함께 본 생물 등"></textarea></label>
        <button type="button" class="btn-save" onClick=${save} disabled=${!canSave} style=${{ background: m.color, borderColor: m.deep, boxShadow: `0 4px 0 ${m.deep}` }}>
          <${Icon} name="Save" size=${18} />${saving ? "프레임 입혀 저장하는 중…" : `${m.label} 기록 저장`}</button>
        ${!canSave && !saving && html`<p class="text-[12px] -mt-2 text-center" style=${{ color: needZone && (f.koreanName.trim() || raw) ? "#C0620A" : undefined }}>${needZone && (f.koreanName.trim() || raw) ? "'교정 어디에서'를 골라야 저장돼요. 학교 진단 지도에 쓰여요." : "사진을 넣거나 국명을 적으면 저장할 수 있어요."}</p>`}
      </div>
    </div>
  </div>`;
}

/* ---------- 상세 ---------- */
function DetailModal({ rec, me, settings, onClose, onDelete, onUpdate, onOpenSettings, student, group }) {
  const mineStu = !student || rec.researcher === me; // 학생은 자기 모둠 기록만 고치고 지워요
  const [ask, setAsk] = useState(false);
  // 이름·생활형 고치기 + 저장된 사진으로 AI 다시 찾기 (팀원 누구나)
  const [ed, setEd] = useState(null); // {koreanName, scientificName, growthForm, psType, place, notes}
  const [ai, setAi] = useState(null), [aiState, setAiState] = useState("idle"), [aiErr, setAiErr] = useState("");
  const openEdit = () => { setEd({ origin: rec.origin || "", habitat: rec.habitat || "", spot: recTheme(rec) ? recTheme(rec).key : "", koreanName: rec.koreanName || "", scientificName: rec.scientificName || "", growthForm: rec.growthForm || "초본", psType: rec.psType || "C3",
    place: rec.place || "", notes: rec.notes || "" }); setAi(null); setAiState("idle"); };
  const runAI = async () => {
    if (!aiReady(settings)) { onOpenSettings && onOpenSettings(); return; }
    const src = rec.raw || rec.photo; if (!src) { setAiErr("사진이 없어 AI로 찾을 수 없어요."); setAiState("error"); return; }
    setAiState("loading"); setAiErr("");
    try {
      const dataUrl = await photoDataUrl(src);
      const o = await analyzePlant({ settings, dataUrl, weather: rec.weather, lat: rec.lat, lng: rec.lng, mode: rec.mode, ctx: { theme: rec.mode === "solo" ? themeOf(rec.researcher, ed && ed.spot) : null, habitat: ed && ed.habitat } });
      setAi(o); setAiState("ok");
      setEd((q) => ({ ...q, origin: q.origin || o.origin || "", koreanName: o.koreanName || q.koreanName, scientificName: o.scientificName || q.scientificName, growthForm: o.growthForm, psType: o.photosynthesisType }));
    } catch (e) { setAiState("error"); setAiErr(e.message || String(e)); }
  };
  const saveEdit = async () => {
    setBusy(true); setErr("");
    try {
      const lai = ai && ai.carbonFixationEst && Number(ai.carbonFixationEst.laiEstimate) > 0 ? M.clamp(Number(ai.carbonFixationEst.laiEstimate), 0.1, 10) : rec.lai;
      const model = M.estimate({ sw: rec.weather.sw, temp: rec.weather.temp, rh: rec.weather.rh, psType: ed.psType, growthForm: ed.growthForm, lai });
      let photo = rec.photo;
      if (rec.raw) { try { photo = await EM.composeFrame(rec.raw, { origin: ed.origin, mode: rec.mode, researcher: rec.researcher, ts: rec.ts, name: ed.koreanName.trim(), sci: ed.scientificName.trim(), place: ed.place.trim() || MODES[rec.mode].place }); } catch (e) {} }
      await onUpdate({ ...rec, origin: ed.origin || "", frameV: rec.raw ? FRAME_V : rec.frameV, habitat: ed.habitat || undefined, ...(rec.mode === "solo" && spotsOf(rec.researcher).length > 1 && ed.spot ? { spot: ed.spot } : {}), koreanName: ed.koreanName.trim(), scientificName: ed.scientificName.trim(), growthForm: ed.growthForm, psType: ed.psType,
        place: ed.place.trim(), notes: ed.notes.trim(), lai, model, photo, ...(ai ? { ai, confidence: ai.confidence } : {}), editedBy: me, editedAt: Date.now() },
        `${ed.koreanName.trim() || "식물"}(으)로 고쳤어요${rec.raw ? "" : " · 사진 속 이름은 예전 그대로예요"}`);
      setEd(null);
    } catch (e) { setErr("저장하지 못했어요."); }
    setBusy(false);
  };
  const [editWhen, setEditWhen] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const mine = rec.researcher === me || rec.sample;
  const saveWhen = async () => {
    const ts = fromLocalInput(editWhen); if (!ts || ts > Date.now() + 60000) { setErr("날짜를 다시 확인해 주세요."); return; }
    setBusy(true); setErr("");
    try {
      let weather = rec.weather, model = rec.model, note = "";
      try {
        const x = await fetchWeatherAt(rec.lat, rec.lng, ts);
        weather = { temp: x.temp, rh: x.rh, cloud: x.cloud, sw: x.sw, ppfd: x.ppfd, par: x.par, past: true };
        model = M.estimate({ sw: x.sw, temp: x.temp, rh: x.rh, psType: rec.psType, growthForm: rec.growthForm, lai: rec.lai });
      } catch (e) { note = " (그 시각 날씨 기록이 없어 빛·기온은 그대로)"; }
      let photo = rec.photo;
      if (rec.raw) { try { photo = await EM.composeFrame(rec.raw, { origin: rec.origin, mode: rec.mode, researcher: rec.researcher, ts, name: rec.koreanName || "", sci: rec.scientificName || "", place: rec.place || MODES[rec.mode].place }); } catch (e) {} }
      await onUpdate({ ...rec, ts, weather, model, photo }, `날짜를 고쳤어요${note}${rec.raw || !rec.photo ? "" : " · 사진 속 날짜 도장은 예전 그대로예요"}`);
      setEditWhen(null);
    } catch (e) { setErr("저장하지 못했어요."); }
    setBusy(false);
  };
  return html`<div class="modal-bg" onClick=${onClose}>
    <div class="modal" role="dialog" aria-modal="true" aria-label="기록 상세" onClick=${(e) => e.stopPropagation()}>
      <div class="flex items-center gap-2 mb-3 text-[12px] text-mist flex-wrap">
        <${ModeTag} mode=${rec.mode} /><${Dot} color=${rColor(rec.researcher)} size=${8} /><span>${rec.researcher}</span><span>· ${fmtDate(rec.ts)}</span>${rec.origin && EM.ORIGIN_INFO[rec.origin] ? html`<span class="hab-chip" style=${{ background: EM.ORIGIN_INFO[rec.origin].color, color: "#fff" }}>${EM.ORIGIN_INFO[rec.origin].label}</span>` : null}${rec.habitat ? html`<span class="hab-chip">${rec.habitat}</span>` : null}
        ${!ed && mineStu && html`<button type="button" class="link-btn" onClick=${openEdit}><${Icon} name="PencilLine" size=${13} />이름·종 고치기</button>`}
        ${mine && editWhen == null && html`<button type="button" class="link-btn" onClick=${() => setEditWhen(toLocalInput(rec.ts))}><${Icon} name="CalendarClock" size=${13} />날짜 고치기</button>`}<span>· ${rec.place || MODES[rec.mode].place}</span>
        <button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button>
      </div>
      ${editWhen != null && html`<div class="when-edit">
        <label class="fld flex-1"><span>관찰 날짜·시각</span><input id="dWhen" type="datetime-local" value=${editWhen} max=${toLocalInput(Date.now())} onInput=${(e) => setEditWhen(e.target.value)} /></label>
        <div class="flex gap-2 items-end"><button type="button" class="btn-ghost" onClick=${() => { setEditWhen(null); setErr(""); }} disabled=${busy}>취소</button>
          <button type="button" class="btn-save" onClick=${saveWhen} disabled=${busy}><${Icon} name=${busy ? "Loader2" : "Check"} size=${16} className=${busy ? "animate-spin" : ""} />${busy ? "다시 계산 중…" : "저장"}</button></div>
        <p class="text-[12px] text-mist w-full">저장하면 그 시각 날씨로 빛·탄소 고정을 다시 계산하고, 사진 날짜 도장도 새로 찍어요.</p>
        ${err && html`<div class="err w-full">${err}</div>`}
      </div>`}
      ${ed && html`<div class="when-edit grid-edit">
        <button type="button" class="btn-primary w-full" onClick=${runAI} disabled=${aiState === "loading" || busy}>
          <${Icon} name=${aiState === "loading" ? "Loader2" : "ScanSearch"} size=${18} className=${aiState === "loading" ? "animate-spin" : ""} />
          ${aiState === "loading" ? "사진 속 식물 찾는 중…" : aiReady(settings) ? "저장된 사진으로 AI 종 찾기" : "AI 쓰려면 설정"}</button>
        ${aiState === "error" && html`<div class="err w-full">${aiErr}</div>`}
        ${ai && aiState === "ok" && html`<div class="ai-pick w-full">
          <div class="flex items-center gap-2 flex-wrap"><${Icon} name="Sparkles" size=${15} /><b>${ai.koreanName || "?"}</b>
            <span class="mono text-[12px]">${ai.confidence}%</span>${ai.family && html`<span class="text-[12px]">· ${ai.family}</span>`}
            ${ai.pnScore != null && html`<span class="pn-badge">사진 비교 ${ai.pnScore}%</span>`}</div>
          ${ai.note && html`<p class="text-[12.5px] leading-relaxed mt-1">${ai.note}</p>`}
          ${ai.candidates && ai.candidates.length ? html`<div class="mt-2 flex flex-wrap gap-1.5 items-center"><span class="text-[12px]">다른 후보:</span>
            ${ai.candidates.map((c) => html`<button key=${c.koreanName} type="button" class="cand" onClick=${() => setEd((q) => ({ ...q, koreanName: c.koreanName, scientificName: c.scientificName || "" }))}>${c.koreanName}</button>`)}</div>` : null}
          <${InatCheck} ai=${ai} />
          <p class="text-[11px] mt-2 opacity-80">${aiSourceLabel(ai.source)}</p>
        </div>`}
        <div class="grid grid-cols-2 gap-2 w-full">
          <label class="fld"><span>국명</span><input id="eKor" value=${ed.koreanName} onInput=${(e) => setEd({ ...ed, koreanName: e.target.value })} placeholder="예: 마름" /></label>
          <label class="fld"><span>학명</span><input id="eSci" class="italic" value=${ed.scientificName} onInput=${(e) => setEd({ ...ed, scientificName: e.target.value })} placeholder="예: Trapa japonica" /></label>
        </div>
        <div class="w-full"><${Label}>심은 · 저절로 자란</${Label}><div class="flex flex-wrap gap-1.5">${ORIGINS.map(([k, l]) => html`<${Chip} key=${k || "none"} on=${ed.origin === k} color=${k ? EM.ORIGIN_INFO[k].color : "#5F7A68"} onClick=${() => setEd({ ...ed, origin: k })}>${l}</${Chip}>`)}</div></div>
        ${rec.mode === "solo" && spotsOf(rec.researcher).length > 1 && html`<div class="w-full"><${Label}>어느 동네?</${Label}><div class="flex flex-wrap gap-1.5">${spotsOf(rec.researcher).map((t) => html`<${Chip} key=${t.key} on=${ed.spot === t.key} onClick=${() => setEd({ ...ed, spot: t.key, habitat: ed.spot === t.key ? ed.habitat : "" })}>${t.place} · ${t.tag}</${Chip}>`)}</div></div>`}
        <div class="w-full"><${Label}>서식지</${Label}><div class="flex flex-wrap gap-1.5">${(rec.mode === "solo" && themeOf(rec.researcher, ed.spot) ? themeOf(rec.researcher, ed.spot).habitats : TEAM_HABITATS).map((h) => html`<${Chip} key=${h} on=${ed.habitat === h} onClick=${() => setEd({ ...ed, habitat: ed.habitat === h ? "" : h })}>${h}</${Chip}>`)}</div></div>
        <div class="w-full"><${Label}>생활형</${Label}><div class="flex flex-wrap gap-1.5">${FORM_LIST.map((g) => html`<${Chip} key=${g} on=${ed.growthForm === g} onClick=${() => setEd({ ...ed, growthForm: g })}>${g}</${Chip}>`)}</div></div>
        <div class="w-full"><${Label}>광합성 유형</${Label}><div class="flex flex-wrap gap-1.5">${PS_LIST.map((g) => html`<${Chip} key=${g} on=${ed.psType === g} onClick=${() => setEd({ ...ed, psType: g })}>${M.PS_TYPES[g].label}</${Chip}>`)}</div></div>
        <label class="fld w-full"><span>장소 이름</span><input id="ePlace" value=${ed.place} onInput=${(e) => setEd({ ...ed, place: e.target.value })} /></label>
        <label class="fld w-full"><span>메모</span><textarea id="eNote" rows="2" value=${ed.notes} onInput=${(e) => setEd({ ...ed, notes: e.target.value })}></textarea></label>
        <div class="flex gap-2 w-full justify-end"><button type="button" class="btn-ghost" onClick=${() => setEd(null)} disabled=${busy}>취소</button>
          <button type="button" class="btn-save" onClick=${saveEdit} disabled=${busy || aiState === "loading"}><${Icon} name=${busy ? "Loader2" : "Check"} size=${16} className=${busy ? "animate-spin" : ""} />${busy ? "저장 중…" : "고친 내용 저장"}</button></div>
        ${err && html`<div class="err w-full">${err}</div>`}
      </div>`}
      ${rec.photo && html`<img src=${rec.photo} alt=${rec.koreanName || "식물 사진"} class="detail-photo" />`}
      ${rec.photo && html`<div class="flex justify-end -mt-1 mb-3"><button type="button" class="link-btn" onClick=${() => openSaver([{ url: rec.photo, name: `에코쌤즈_${rec.koreanName || "식물"}_${ymd(rec.ts)}.jpg` }], "프레임 사진 앨범에 저장")}>
        <${Icon} name="ImageDown" size=${14} />앨범에 저장</button></div>`}
      ${!rec.sample && !student && html`<div class="vchk">
        <span class="text-[13px]"><b>사람 확인</b> · AI가 찾은 이름이 맞나요?</span>
        ${rec.verified ? html`<span class=${"vchk-st " + (rec.verified.ok ? "ok" : "no")}>${rec.verified.ok ? "✓ 맞아요" : "✗ 틀렸어요 (고침)"} · ${rec.verified.by}</span>` : null}
        <div class="flex gap-1.5 ml-auto">
          <button type="button" class=${"mini-btn" + (rec.verified && rec.verified.ok ? " on" : "")} onClick=${() => onUpdate({ ...rec, verified: { ok: true, by: me, at: Date.now(), name: rec.koreanName } })}>맞아요</button>
          <button type="button" class=${"mini-btn" + (rec.verified && !rec.verified.ok ? " on" : "")} onClick=${() => { onUpdate({ ...rec, verified: { ok: false, by: me, at: Date.now(), name: rec.koreanName } }); openEdit(); }}>틀렸어요 → 고치기</button></div></div>`}
      <${AnalysisCard} rec=${rec} />
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 text-[12px]">
        ${[["기온", fix(rec.weather.temp) + "℃"], ["습도", fix(rec.weather.rh, 0) + "%"], ["운량", fix(rec.weather.cloud, 0) + "%"], ["일사량", fix(rec.weather.sw, 0) + " W/m²"]]
          .map(([k, v]) => html`<div key=${k} class="stat"><div class="text-mist">${k}</div><div class="mono text-snow">${v}</div></div>`)}
      </div>
      ${rec.notes && html`<p class="text-[13px] text-snow mt-3 leading-relaxed">${rec.notes}</p>`}
      <div class="flex gap-2 mt-4 flex-wrap">
        <a class="btn-ghost" href=${`https://www.google.com/maps?q=${rec.lat},${rec.lng}`} target="_blank" rel="noopener"><${Icon} name="ExternalLink" size=${15} />구글 지도</a>
        ${((rec.researcher === me && mineStu) || (rec.sample && !student)) && (!ask ? html`<button type="button" class="btn-ghost ml-auto text-rose-600" onClick=${() => setAsk(true)}><${Icon} name="Trash2" size=${15} />삭제</button>`
          : html`<div class="ml-auto flex items-center gap-2"><span class="text-[13px] text-rose-700">이 기록을 지울까요?</span>
              <button type="button" class="btn-ghost" onClick=${() => setAsk(false)}>취소</button>
              <button type="button" class="btn-danger" onClick=${() => onDelete(rec.id)}>삭제</button></div>`)}
      </div>
    </div>
  </div>`;
}

/* ---------- 설정 ---------- */
function SettingsModal({ settings, onSave, onClose }) {
  const [key, setKey] = useState(settings.apiKey || "");
  const [model, setModel] = useState(settings.model || DEFAULT_MODEL);
  const [show, setShow] = useState(false);
  return html`<div class="modal-bg" onClick=${onClose}>
    <div class="modal max-w-md" role="dialog" aria-modal="true" aria-label="AI 분석 설정" onClick=${(e) => e.stopPropagation()}>
      <div class="flex items-center gap-2 mb-2"><${Icon} name="KeyRound" size=${19} className="text-photon" />
        <h2 class="font-display text-[20px] text-snow">AI 분석 설정</h2>
        <button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기"><${Icon} name="X" size=${18} /></button></div>
      <div class=${"team-ai" + (settings.team ? " on" : "")}><${Icon} name=${settings.team ? "CircleCheck" : "CircleAlert"} size=${17} />
        <span>${settings.team ? html`<b>팀 공용 AI 연결됨</b><small>키를 넣지 않아도 식물 동정·협의회 정리가 돼요.</small>`
          : html`<b>팀 공용 AI 키 없음</b><small>관리자가 Vercel에 ANTHROPIC_API_KEY를 넣으면 네 분 모두 바로 쓸 수 있어요.</small>`}</span></div>
      <div class=${"team-ai" + (settings.plantnet ? " on" : "")}><${Icon} name=${settings.plantnet ? "CircleCheck" : "CircleDashed"} size=${17} />
        <span>${settings.plantnet ? html`<b>Pl@ntNet 사진 비교 연결됨</b><small>종 찾기 때 전 세계 식물 사진과 먼저 비교해 후보를 뽑아요.</small>`
          : html`<b>Pl@ntNet 사진 비교 꺼짐</b><small>관리자가 PLANTNET_API_KEY를 넣으면 사진 비교 후보가 함께 나와요.</small>`}</span></div>
      <div class="team-ai on"><${Icon} name="CircleCheck" size=${17} />
        <span><b>iNaturalist 관찰 기록 교차 검증</b><small>AI가 고른 종과 후보가 촬영 위치 근처 ${INAT_R_KM}km·한국에서 실제로 관찰된 종인지 시민과학 연구등급 기록으로 확인해요. 키가 필요 없어요.</small></span></div>
      <p class="text-[13px] text-mist leading-relaxed mb-4">이 기기에서만 따로 쓰려면 Anthropic API 키를 넣으세요. 넣으면 팀 공용 대신 이 키를 쓰고, 키는 <b class="text-snow">이 휴대폰에만</b> 저장돼요. (Claude 구독과 API 크레딧은 별개예요)</p>
      <label class="fld"><span>API 키</span>
        <div class="flex gap-2"><input id="apiKey" type=${show ? "text" : "password"} autocomplete="off" value=${key} onInput=${(e) => setKey(e.target.value)} placeholder="sk-ant-..." class="flex-1" />
          <button type="button" class="icon-btn" onClick=${() => setShow(!show)} aria-label=${show ? "키 숨기기" : "키 보기"}><${Icon} name=${show ? "EyeOff" : "Eye"} size=${17} /></button></div></label>
      <a class="text-[12px] text-photon underline underline-offset-2" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">Anthropic Console에서 키 발급 ↗</a>
      <label class="fld mt-3"><span>모델</span><input id="aiModel" class="mono" value=${model} onInput=${(e) => setModel(e.target.value)} /></label>
      <div class="flex gap-2 mt-4">
        <button type="button" class="btn-save flex-1" onClick=${() => onSave({ ...settings, apiKey: key.trim(), model: model.trim() || DEFAULT_MODEL })}><${Icon} name="Check" size=${17} />저장</button>
        ${settings.apiKey && html`<button type="button" class="btn-ghost text-rose-600" onClick=${() => { setKey(""); onSave({ ...settings, apiKey: "", model }); }}>키 삭제</button>`}
      </div>
    </div>
  </div>`;
}

/* ---------- 활동 사진 ---------- */
const toLocalInput = (ts) => { const d = new Date(ts), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const fromLocalInput = (s) => { const t = new Date(s).getTime(); return isNaN(t) ? null : t; };

function ActivityView({ me, acts, onAdd, onOpen }) {
  const byDay = useMemo(() => {
    const m = new Map(); acts.forEach((a) => { const d = fmtDay(a.ts); if (!m.has(d)) m.set(d, []); m.get(d).push(a); });
    return [...m.entries()];
  }, [acts]);
  return html`<div class="grid gap-4">
    <button type="button" class="act-hero" onClick=${onAdd}>
      <span class="act-hero-ic"><${Icon} name="ImagePlus" size=${28} /></span>
      <span class="flex-1 min-w-0"><b>활동 사진 올리기</b><small>모임·현장 탐사·캠페인 사진을 여러 장 한 번에. 찍은 날짜가 자동으로 찍히고, 나중에 고칠 수 있어요.</small></span>
    </button>
    <section class="glass p-4 grid gap-3">
      <div class="flex items-center gap-2 flex-wrap"><h2 class="pill-h pill-act"><${Icon} name="Users" size=${17} />우리의 활동 기록</h2>
        <span class="text-[12px] text-mist">${acts.length}장 · ${byDay.length}일</span></div>
      ${byDay.length ? html`<div class="act-timeline">${byDay.map(([d, list]) => html`<div key=${d} class="act-day">
          <div class="act-date"><span class="mono">${d}</span><small>${[...new Set(list.map((a) => a.title).filter(Boolean))].join(" · ")}</small></div>
          <div class="prints prints-s">${list.map((a, i) => html`<button key=${a.id} type="button" class="print" style=${{ "--tilt": `${i % 2 ? 1.5 : -1.5}deg` }}
            onClick=${() => onOpen(a)} aria-label=${`${a.title || "활동"} 사진 열기`}><img src=${a.photo} alt="" loading="lazy" /></button>`)}</div>
        </div>`)}</div>`
        : html`<div class="empty-note">첫 모임, 학교 탐사, 캠페인… 우리가 함께한 순간을 올려 두면 마지막에 영상으로 한 번에 묶을 수 있어요.</div>`}
    </section>
  </div>`;
}

function ActivityModal({ me, item, onClose, onSave, onDelete }) {
  const isNew = !item;
  const [files, setFiles] = useState([]); // [{raw, ts}]
  const [title, setTitle] = useState(item ? item.title || "" : "");
  const [place, setPlace] = useState(item ? item.place || "" : "");
  const [people, setPeople] = useState(item ? item.people || [] : [me]);
  const [notes, setNotes] = useState(item ? item.notes || "" : "");
  const [when, setWhen] = useState(item ? toLocalInput(item.ts) : "");
  const [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState("");
  const [prev, setPrev] = useState(item ? item.photo : null);
  const inRef = useRef(null), camRef = useRef(null);
  const first = isNew ? files[0] : (item.raw ? { raw: item.raw, ts: item.ts } : null);
  const metaFor = (ts) => ({ mode: "activity", researcher: me, ts, name: title.trim() || "우리의 활동", place: place.trim(), people });
  useEffect(() => {
    if (!first) { if (isNew) setPrev(null); return; }
    const ts = fromLocalInput(when) || first.ts;
    let live = true; const t = setTimeout(() => { EM.composeFrame(first.raw, metaFor(ts)).then((d) => { if (live) setPrev(d); }, () => {}); }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [first && first.raw, when, title, place, people.join(",")]);

  const pick = async (e) => {
    const list = [...(e.target.files || [])]; e.target.value = ""; if (!list.length) return;
    setBusy(true); setErr("");
    try {
      const out = [];
      for (const f of list.slice(0, 30)) {
        const ts = (await EM.exifDate(f)) || f.lastModified || Date.now();
        out.push({ raw: await resizeImage(f, 1280, 0.85), ts });
      }
      out.sort((a, b) => a.ts - b.ts);
      setFiles(out); setWhen(toLocalInput(out[0].ts));
    } catch (er) { setErr("사진을 읽지 못했어요. 다른 사진으로 시도하세요."); }
    setBusy(false);
  };
  const togglePerson = (n) => setPeople((ps) => ps.includes(n) ? ps.filter((x) => x !== n) : RESEARCHERS.map((r) => r.name).filter((x) => ps.includes(x) || x === n));
  const save = async () => {
    setBusy(true);
    try {
      const edited = fromLocalInput(when);
      if (isNew) {
        // 첫 장 날짜를 고치면 나머지도 같은 만큼 옮겨서 순서를 지켜요
        const shift = edited && files.length ? edited - files[0].ts : 0;
        const list = [];
        for (const f of files) {
          const ts = f.ts + shift;
          list.push({ id: uid(), kind: "activity", ts, title: title.trim(), place: place.trim(), people, notes: notes.trim(), researcher: me, raw: f.raw,
            photo: await EM.composeFrame(f.raw, metaFor(ts)) });
        }
        onSave(list);
      } else {
        const ts = edited || item.ts;
        const raw = item.raw || item.photo;
        onSave([{ ...item, ts, title: title.trim(), place: place.trim(), people, notes: notes.trim(), raw,
          photo: item.raw ? await EM.composeFrame(raw, metaFor(ts)) : item.photo }]);
      }
    } catch (e) { setErr("저장하지 못했어요. 다시 시도해 주세요."); setBusy(false); }
  };
  return html`<div class="modal-bg" onClick=${busy ? null : onClose}>
    <div class="modal" role="dialog" aria-modal="true" aria-label="활동 사진" onClick=${(e) => e.stopPropagation()} style=${{ borderColor: MODES.activity.color }}>
      <div class="flex items-center gap-2 mb-3"><${Icon} name="Users" size=${20} className="text-amber" />
        <h2 class="font-display text-[20px] text-snow">${isNew ? "활동 사진 올리기" : "활동 사진 고치기"}</h2>
        <button type="button" class="icon-btn ml-auto" onClick=${onClose} aria-label="닫기" disabled=${busy}><${Icon} name="X" size=${18} /></button></div>
      <div class="grid gap-4">
        ${isNew && !files.length ? html`<div class="grid grid-cols-2 gap-2">
            <button type="button" class="drop drop-act" onClick=${() => camRef.current.click()} disabled=${busy}><${Icon} name="Camera" size=${24} />지금 찍기</button>
            <button type="button" class="drop drop-act" onClick=${() => inRef.current.click()} disabled=${busy}><${Icon} name="Images" size=${24} />앨범에서 여러 장</button>
          </div>` : null}
        <input ref=${inRef} id="actIn" type="file" accept="image/*" multiple class="hidden" onChange=${pick} />
        <input ref=${camRef} id="actCam" type="file" accept="image/*" capture="environment" class="hidden" onChange=${pick} />
        ${busy && !prev ? html`<div class="frame-wait p-6 text-center">사진을 읽고 날짜를 찾는 중…</div>` : null}
        ${prev && html`<div class="grid gap-1.5">
          <div class="frame-prev">${html`<img src=${prev} alt="날짜 도장이 찍힌 활동 사진 미리보기" />`}</div>
          ${isNew && files.length > 1 && html`<div class="act-thumbs">${files.map((f, i) => html`<img key=${i} src=${f.raw} alt="" />`)}</div>`}
          <p class="text-[12px] text-mist text-center">${isNew && files.length > 1 ? `${files.length}장 모두 같은 제목으로, 각자 찍은 시각이 도장으로 찍혀요.` : "날짜를 고치면 도장도 바로 바뀌어요."}</p>
        </div>`}
        <label class="fld"><span>날짜와 시각 ${isNew && files.length ? "(사진에서 자동으로 읽었어요)" : ""}</span>
          <input id="actWhen" type="datetime-local" value=${when} onInput=${(e) => setWhen(e.target.value)} /></label>
        ${isNew && files.length > 1 && html`<p class="text-[12px] text-mist -mt-3">첫 장 날짜를 고치면 나머지 사진도 같은 만큼 함께 옮겨져요.</p>`}
        <label class="fld"><span>활동 이름</span><input id="actTitle" value=${title} onInput=${(e) => setTitle(e.target.value)} placeholder="예: 1차 정기 모임, 학교 화단 탐사, 하천 생태 산책" /></label>
        <label class="fld"><span>장소</span><input id="actPlace" value=${place} onInput=${(e) => setPlace(e.target.value)} placeholder="예: 송례중 과학실, 장지천" /></label>
        <div><${Label}>함께한 사람</${Label}><div class="flex flex-wrap gap-1.5">${RESEARCHERS.map((r) => html`<${Chip} key=${r.name} on=${people.includes(r.name)} color=${r.color} onClick=${() => togglePerson(r.name)}>
          <${Dot} color=${people.includes(r.name) ? "#fff" : r.color} size=${7} />${r.name}</${Chip}>`)}</div></div>
        <label class="fld"><span>메모</span><textarea id="actNote" rows="2" value=${notes} onInput=${(e) => setNotes(e.target.value)} placeholder="무엇을 했고 무엇을 느꼈는지"></textarea></label>
        ${err && html`<div class="err">${err}</div>`}
        <button type="button" class="btn-save" onClick=${save} disabled=${busy || (isNew && !files.length)}
          style=${{ background: MODES.activity.color, borderColor: MODES.activity.deep, boxShadow: `0 4px 0 ${MODES.activity.deep}` }}>
          <${Icon} name="Save" size=${18} />${busy && (files.length || !isNew) ? "날짜 도장 찍는 중…" : isNew ? `활동 사진 ${files.length || ""}장 저장` : "고친 내용 저장"}</button>
        ${!isNew && html`<div class="flex gap-2 flex-wrap">
          <button type="button" class="btn-ghost" onClick=${() => openSaver([{ url: item.photo, name: `에코쌤즈_활동_${ymd(item.ts)}.jpg` }], "활동 사진 앨범에 저장")}>
            <${Icon} name="ImageDown" size=${15} />앨범에 저장</button>
          ${!ask ? html`<button type="button" class="btn-ghost ml-auto text-rose-600" onClick=${() => setAsk(true)}><${Icon} name="Trash2" size=${15} />삭제</button>`
            : html`<div class="ml-auto flex items-center gap-2"><span class="text-[13px] text-rose-700">지울까요?</span>
              <button type="button" class="btn-ghost" onClick=${() => setAsk(false)}>취소</button><button type="button" class="btn-danger" onClick=${() => onDelete(item.id)}>삭제</button></div>`}
        </div>`}
      </div>
    </div>
  </div>`;
}

/* ---------- 같이: 협의회 기록 ---------- */
function MeetingList({ meetings, onAdd, onOpen, onExport }) {
  const [busy, setBusy] = useState(false);
  return html`<div class="grid gap-4">
    <button type="button" class="act-hero meet-hero" onClick=${onAdd}>
      <span class="act-hero-ic"><${Icon} name="NotebookPen" size=${28} /></span>
      <span class="flex-1 min-w-0"><b>협의회 기록하기</b><small>날짜·장소·모임 멤버·협의 내용·사진을 한 장의 회의록으로. 나중에 언제든 고칠 수 있어요.</small></span>
    </button>
    ${meetings.length ? html`<button type="button" class="exp" disabled=${busy} onClick=${async () => { setBusy(true); try { await onExport(meetings); } finally { setBusy(false); } }}>
        <${Icon} name=${busy ? "Loader2" : "FileText"} size=${20} className=${"text-photon" + (busy ? " animate-spin" : "")} />
        <span><b>${busy ? "한글 파일 만드는 중…" : `협의록 ${meetings.length}건 한글 파일로 받기`}</b><small>.hwpx · 한글에서 바로 열려요 · 협의록 양식 표 + 사진, 회차마다 쪽 나눔</small></span></button>
      <div class="meet-list">${meetings.map((m) => { const d = new Date(m.ts);
      return html`<button key=${m.id} type="button" class="minutes" onClick=${() => onOpen(m)}>
        <span class="minutes-date"><b class="mono">${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")}</b><small>${d.getFullYear()} · ${["일", "월", "화", "수", "목", "금", "토"][d.getDay()]}</small>
          <em class="mono">${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}</em></span>
        <span class="minutes-body">
          <span class="minutes-no mono">에코쌤즈 협의록 · ${m.place || "장소 미정"}</span>
          <b>${m.title || "에코쌤즈 협의회"}</b>
          <span class="minutes-who">${(m.people || []).map((n) => html`<span key=${n}><${Dot} color=${rColor(n)} size=${7} />${n}</span>`)}</span>
          ${m.content && html`<span class="minutes-text">${m.content}</span>`}
          ${m.decisions && html`<span class="minutes-dec"><${Icon} name="CircleCheck" size=${13} />${m.decisions}</span>`}
          ${m.todos && m.todos.length ? html`<span class="minutes-todo"><${Icon} name="ListTodo" size=${13} />${todosToText(m.todos)}</span>` : null}
          ${m.transcript && html`<span class="minutes-no mono"><${Icon} name="Mic" size=${11} /> 녹음 원문 ${m.transcript.length.toLocaleString()}자</span>`}
          ${m.photos && m.photos.length ? html`<span class="minutes-ph">${m.photos.slice(0, 4).map((ph, i) => html`<img key=${i} src=${ph.photo} alt="" />`)}${m.photos.length > 4 ? html`<i>+${m.photos.length - 4}</i>` : null}</span>` : null}
        </span>
      </button>`; })}</div>`
      : html`<div class="empty-note">첫 협의회를 기록해 보세요. 계획 회의, 중간 점검, 성과 정리까지 모두 여기 쌓여 마지막 아카이브와 영상에 들어가요.</div>`}
  </div>`;
}

/** 휴대폰 음성 인식으로 회의 받아 적기 (끊기면 자동으로 다시 이어 듣기) */
const SpeechRec = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
function useDictation(onLine) {
  const [on, setOn] = useState(false), [interim, setInterim] = useState(""), [err, setErr] = useState(""), [secs, setSecs] = useState(0);
  const want = useRef(false), rec = useRef(null), lock = useRef(null), t0 = useRef(0), base = useRef(0), tick = useRef(null), lineRef = useRef(onLine);
  lineRef.current = onLine;
  const elapsed = () => base.current + (want.current ? (Date.now() - t0.current) / 1000 : 0);
  const grabLock = async () => { try { if (navigator.wakeLock) lock.current = await navigator.wakeLock.request("screen"); } catch (e) {} };
  const startRec = () => {
    const r = new SpeechRec(); rec.current = r;
    r.lang = "ko-KR"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (e) => {
      let tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i], txt = res[0].transcript.trim();
        if (res.isFinal) { if (txt) lineRef.current(txt, elapsed()); } else tmp += txt + " ";
      }
      setInterim(tmp.trim());
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        want.current = false; setErr("마이크를 쓸 수 없어요. 브라우저 주소창의 자물쇠(설정)에서 마이크를 허용해 주세요.");
      } else if (e.error === "audio-capture") { want.current = false; setErr("마이크를 찾지 못했어요."); }
    };
    r.onend = () => { setInterim(""); if (want.current) setTimeout(() => { if (want.current) { try { startRec(); } catch (er) {} } }, 200); else setOn(false); };
    r.start();
  };
  const start = () => {
    if (!SpeechRec) { setErr("이 브라우저는 받아 적기를 지원하지 않아요. 크롬(안드로이드)이나 사파리(아이폰)에서 열어 주세요. 키보드의 🎤 받아쓰기로 원문 칸에 바로 입력해도 돼요."); return; }
    setErr(""); want.current = true; t0.current = Date.now(); setOn(true); grabLock();
    clearInterval(tick.current); tick.current = setInterval(() => setSecs(Math.floor(elapsed())), 1000);
    try { startRec(); } catch (e) { want.current = false; setOn(false); setErr("받아 적기를 시작하지 못했어요. 다시 눌러 보세요."); }
  };
  const stop = () => {
    if (want.current) base.current += (Date.now() - t0.current) / 1000;
    want.current = false; clearInterval(tick.current); setSecs(Math.floor(base.current));
    try { rec.current && rec.current.stop(); } catch (e) {}
    try { lock.current && lock.current.release(); } catch (e) {} lock.current = null;
    setOn(false);
  };
  useEffect(() => {
    const vis = () => { if (document.visibilityState === "visible" && want.current) grabLock(); };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); want.current = false; clearInterval(tick.current);
      try { rec.current && rec.current.abort(); } catch (e) {} try { lock.current && lock.current.release(); } catch (e) {} };
  }, []);
  return { on, interim, err, secs, start, stop, supported: !!SpeechRec };
}
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function MeetingModal({ me, item, settings, onClose, onSave, onDelete, onExport, onOpenSettings }) {
  const isNew = !item;
  const [when, setWhen] = useState(toLocalInput(item ? item.ts : Date.now()));
  const [place, setPlace] = useState(item ? item.place || "" : "");
  const [people, setPeople] = useState(item ? item.people || [] : RESEARCHERS.map((r) => r.name));
  const [title, setTitle] = useState(item ? item.title || "" : "");
  const [content, setContent] = useState(item ? item.content || "" : "");
  const [decisions, setDecisions] = useState(item ? item.decisions || "" : "");
  const [todos, setTodos] = useState(item ? (item.todos ? todosToText(item.todos) : "") : "");
  const [transcript, setTranscript] = useState(item ? item.transcript || "" : "");
  const [showTr, setShowTr] = useState(false);
  const [photos, setPhotos] = useState(item ? (item.photos || []) : []); // [{raw?, photo}]
  const [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState("");
  const [sum, setSum] = useState("idle"), [sumMsg, setSumMsg] = useState("");
  const inRef = useRef(null), camRef = useRef(null), trRef = useRef(null);
  const dict = useDictation((line, t) => setTranscript((tr) => {
    // 안드로이드 크롬은 같은 말을 조금씩 늘려 가며 여러 번 확정하기도 해서, 앞 줄을 이어 쓴 것이면 바꿔 끼운다
    const lines = tr ? tr.split("\n") : [];
    const last = lines.length ? lines[lines.length - 1].replace(/^\[\d+:\d+\]\s*/, "") : "";
    if (last && (line === last || line.startsWith(last))) { lines[lines.length - 1] = lines[lines.length - 1].replace(last, line); return lines.join("\n"); }
    if (last && last.startsWith(line)) return tr;
    return (tr ? tr + "\n" : "") + `[${mmss(t)}] ${line}`;
  }));
  useEffect(() => { if (dict.on) setShowTr(true); }, [dict.on]);
  useEffect(() => { if (trRef.current && dict.on) trRef.current.scrollTop = trRef.current.scrollHeight; }, [transcript, dict.interim]);
  const togglePerson = (n) => setPeople((ps) => ps.includes(n) ? ps.filter((x) => x !== n) : RESEARCHERS.map((r) => r.name).filter((x) => ps.includes(x) || x === n));
  const addPhotos = async (e) => {
    const list = [...(e.target.files || [])]; e.target.value = ""; if (!list.length) return;
    setBusy(true); setErr("");
    try { const out = []; for (const f of list.slice(0, 20)) out.push({ raw: await resizeImage(f, 1280, 0.85), photo: null }); setPhotos((ps) => ps.concat(out)); }
    catch (er) { setErr("사진을 읽지 못했어요."); }
    setBusy(false);
  };
  const summarize = async () => {
    if (dict.on) dict.stop();
    if (!aiReady(settings)) { onOpenSettings(); return; }
    const tr = transcript.trim();
    if (tr.length < 20) { setSumMsg("받아 적은 내용이 너무 짧아요. 조금 더 녹음해 주세요."); setSum("error"); return; }
    setSum("loading"); setSumMsg("");
    try {
      const o = await summarizeMeeting(settings, { transcript: tr.slice(-60000), when: EH.fmtWhen(fromLocalInput(when) || Date.now()), place, people, title, content });
      if (o.title) setTitle(o.title);
      if (o.content) setContent(o.content);
      setDecisions(o.decisions || "");
      setTodos(todosToText(o.todos));
      setSum("ok"); setSumMsg("정리했어요. 아래 칸을 확인하고 필요하면 고친 뒤 저장하세요.");
    } catch (e) { setSum("error"); setSumMsg(e.message || String(e)); }
  };
  const build = async () => {
    const ts = fromLocalInput(when) || Date.now();
    const meta = { mode: "meeting", researcher: me, ts, name: title.trim() || "에코쌤즈 협의회", place: place.trim(), people };
    const framed = [];
    for (const ph of photos) framed.push(ph.raw ? { raw: ph.raw, photo: await EM.composeFrame(ph.raw, meta) } : ph);
    return { ...(item || { id: uid(), kind: "meeting", researcher: me }), ts, place: place.trim(), people, title: title.trim(), content: content.trim(),
      decisions: decisions.trim(), todos: textToTodos(todos), transcript: transcript.trim(), photos: framed, editedBy: me, editedAt: Date.now() };
  };
  const save = async () => {
    if (dict.on) dict.stop();
    if (!title.trim() && !content.trim() && !transcript.trim()) { setErr("안건이나 협의 내용을 조금이라도 적어 주세요."); return; }
    setBusy(true); setErr("");
    try { onSave(await build()); } catch (e) { setErr("저장하지 못했어요. 다시 시도해 주세요."); setBusy(false); }
  };
  const exportNow = async () => { setBusy(true); setErr(""); try { await onExport([await build()]); } catch (e) { setErr(e.message || "한글 파일을 만들지 못했어요."); } setBusy(false); };
  const close = () => { if (dict.on) dict.stop(); onClose(); };
  const C = MODES.meeting;
  return html`<div class="modal-bg" onClick=${busy || dict.on ? null : close}>
    <div class="modal" role="dialog" aria-modal="true" aria-label="협의회 기록" onClick=${(e) => e.stopPropagation()} style=${{ borderColor: C.color }}>
      <div class="flex items-center gap-2 mb-3"><${Icon} name="NotebookPen" size=${20} style=${{ color: C.color }} />
        <h2 class="font-display text-[20px] text-snow">${isNew ? "협의회 기록하기" : "협의회 기록 고치기"}</h2>
        <button type="button" class="icon-btn ml-auto" onClick=${close} aria-label="닫기" disabled=${busy}><${Icon} name="X" size=${18} /></button></div>
      <div class="grid gap-4 minutes-form">
        <section class=${"rec-box" + (dict.on ? " live" : "")}>
          <div class="flex items-center gap-2 flex-wrap">
            ${dict.on
              ? html`<button type="button" class="rec-btn stop" onClick=${dict.stop}><span class="rec-sq"></span>중지</button>
                  <span class="rec-time mono"><i class="rec-dot"></i>${mmss(dict.secs)} 듣는 중</span>`
              : html`<button type="button" class="rec-btn" onClick=${dict.start} disabled=${sum === "loading"}><${Icon} name="Mic" size=${20} />${transcript ? "이어서 녹음" : "녹음 시작"}</button>
                  ${transcript && html`<span class="rec-time mono">${dict.secs ? `${mmss(dict.secs)} · ` : ""}${transcript.length.toLocaleString()}자 받아 적음</span>`}`}
            <button type="button" class="rec-sum" onClick=${summarize} disabled=${!transcript.trim() || sum === "loading"}>
              <${Icon} name=${sum === "loading" ? "Loader2" : "Sparkles"} size=${18} className=${sum === "loading" ? "animate-spin" : ""} />${sum === "loading" ? "정리하는 중…" : "정리하기"}</button>
          </div>
          ${!transcript && !dict.on && !dict.err && html`<p class="rec-help">휴대폰을 탁자 가운데 두고 녹음 시작 → 회의 → 중지 → <b>정리하기</b>. 받아 적은 말을 AI가 안건·협의 내용·결정 사항·할 일로 정리해 아래 칸을 채워요.</p>`}
          ${dict.err && html`<div class="err">${dict.err}</div>`}
          ${(transcript || dict.on) && html`<details class="rec-tr" open=${showTr} onToggle=${(e) => setShowTr(e.currentTarget.open)}>
            <summary>받아 적은 원문 ${dict.on ? "(실시간)" : "· 고칠 수 있어요"}</summary>
            <textarea ref=${trRef} id="mTr" rows="6" value=${transcript + (dict.interim ? (transcript ? "\n" : "") + "… " + dict.interim : "")} readOnly=${dict.on}
              onInput=${(e) => setTranscript(e.target.value)} placeholder="여기에 회의 내용이 적혀요"></textarea>
          </details>`}
          ${sumMsg && html`<div class=${sum === "ok" ? "ok-note" : "err"}>${sumMsg}</div>`}
          ${!aiReady(settings) && transcript && html`<p class="rec-help">정리하기는 AI 키가 필요해요. <button type="button" class="underline" onClick=${onOpenSettings}>설정 열기</button></p>`}
        </section>
        <div class="grid sm:grid-cols-2 gap-3">
          <label class="fld"><span>날짜와 시각</span><input id="mWhen" type="datetime-local" value=${when} onInput=${(e) => setWhen(e.target.value)} /></label>
          <label class="fld"><span>장소</span><input id="mPlace" value=${place} onInput=${(e) => setPlace(e.target.value)} placeholder="예: 송례중 과학실, 온라인(줌)" /></label>
        </div>
        <div><${Label}>모임 멤버</${Label}><div class="flex flex-wrap gap-1.5">${RESEARCHERS.map((r) => html`<${Chip} key=${r.name} on=${people.includes(r.name)} color=${r.color} onClick=${() => togglePerson(r.name)}>
          <${Dot} color=${people.includes(r.name) ? "#fff" : r.color} size=${7} />${r.name}</${Chip}>`)}</div></div>
        <label class="fld"><span>안건 (협의회 이름)</span><input id="mTitle" value=${title} onInput=${(e) => setTitle(e.target.value)} placeholder="예: 2차 협의회 · 학교 식물 조사 구역 나누기" /></label>
        <label class="fld"><span>협의 내용</span><textarea id="mContent" rows="7" value=${content} onInput=${(e) => setContent(e.target.value)}
          placeholder="오간 이야기, 의견, 자료를 적어요 (정리하기를 누르면 자동으로 채워져요)"></textarea></label>
        <label class="fld"><span>결정 사항</span><textarea id="mDec" rows="3" value=${decisions} onInput=${(e) => setDecisions(e.target.value)}
          placeholder="- 11월 둘째 주까지 따로 기록 5종씩"></textarea></label>
        <label class="fld"><span>향후 계획 · 할 일</span><textarea id="mTodo" rows="3" value=${todos} onInput=${(e) => setTodos(e.target.value)}
          placeholder="- 후문 쪽 식물 조사 (담당: 이귀리) · 11/7"></textarea></label>
        <div class="grid gap-2"><${Label}>사진 ${photos.length ? `${photos.length}장 · 협의회 날짜 도장이 찍혀요` : ""}</${Label}>
          ${photos.length ? html`<div class="meet-photos">${photos.map((ph, i) => html`<span key=${i} class="meet-ph">
              <img src=${ph.photo || ph.raw} alt="" /><button type="button" onClick=${() => setPhotos((ps) => ps.filter((_, j) => j !== i))} aria-label="사진 빼기"><${Icon} name="X" size=${13} /></button></span>`)}</div>` : null}
          <div class="grid grid-cols-2 gap-2">
            <button type="button" class="drop drop-meet" onClick=${() => camRef.current.click()} disabled=${busy}><${Icon} name="Camera" size=${22} />지금 찍기</button>
            <button type="button" class="drop drop-meet" onClick=${() => inRef.current.click()} disabled=${busy}><${Icon} name="Images" size=${22} />앨범에서 여러 장</button>
          </div>
          <input ref=${inRef} id="mIn" type="file" accept="image/*" multiple class="hidden" onChange=${addPhotos} />
          <input ref=${camRef} id="mCam" type="file" accept="image/*" capture="environment" class="hidden" onChange=${addPhotos} />
        </div>
        ${!isNew && item.editedBy && html`<p class="text-[12px] text-mist">마지막 수정: ${item.editedBy} · ${fmtDate(item.editedAt || item.ts)}</p>`}
        ${err && html`<div class="err">${err}</div>`}
        <button type="button" class="btn-save" onClick=${save} disabled=${busy || sum === "loading"}
          style=${{ background: C.color, borderColor: C.deep, boxShadow: `0 4px 0 ${C.deep}` }}>
          <${Icon} name="Save" size=${18} />${busy ? "잠시만요…" : isNew ? "협의회 기록 저장" : "고친 내용 저장"}</button>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" class="btn-ghost" onClick=${exportNow} disabled=${busy}><${Icon} name="FileText" size=${15} />한글 파일(.hwpx)로 받기</button>
          ${!isNew && (!ask ? html`<button type="button" class="btn-ghost ml-auto text-rose-600" onClick=${() => setAsk(true)}><${Icon} name="Trash2" size=${15} />이 협의록 삭제</button>`
          : html`<div class="ml-auto flex items-center gap-2"><span class="text-[13px] text-rose-700">지울까요?</span>
            <button type="button" class="btn-ghost" onClick=${() => setAsk(false)}>취소</button><button type="button" class="btn-danger" onClick=${() => onDelete(item.id)}>삭제</button></div>`)}
        </div>
      </div>
    </div>
  </div>`;
}
function meetingsCSV(ms) {
  const head = ["일시", "장소", "모임 멤버", "안건", "협의 내용", "결정 사항", "향후 계획·할 일", "사진 수", "녹음 원문", "마지막 수정"];
  const rows = ms.slice().sort((a, b) => a.ts - b.ts).map((m) => [new Date(m.ts).toLocaleString("ko-KR"), m.place || "", (m.people || []).join(", "), m.title || "",
    m.content || "", m.decisions || "", todosToText(m.todos), (m.photos || []).length, m.transcript || "", m.editedBy || m.researcher || ""]
    .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
  return "﻿" + head.join(",") + "\n" + rows.join("\n");
}
/** 협의회 사진을 사진첩·영상용 낱장으로 펼치기 */
const meetingPhotos = (ms) => ms.flatMap((m) => (m.photos || []).map((ph, i) => ({ id: `${m.id}#${i}`, kind: "meeting", ts: m.ts + i, title: m.title, people: m.people, researcher: m.researcher, photo: ph.photo, _meeting: m })));

/* ---------- 한글 협의록 · 전체 자료 묶음 ---------- */
const ymd = (ts) => { const d = new Date(ts), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const hm = (ts) => { const d = new Date(ts), p = (n) => String(n).padStart(2, "0"); return `${p(d.getHours())}${p(d.getMinutes())}`; };
const safeName = (s) => String(s || "").replace(/[\\/:*?"<>|\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40) || "무제";
async function minutesHwpx(ms) {
  if (!window.JSZip || !EH) throw new Error("한글 파일 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.");
  return EH.build(ms, { photos: async (m) => {
    const out = []; for (const ph of (m.photos || [])) { const u = ph.photo || ph.raw; if (u) { try { out.push(await EH.photoFromDataURL(await photoDataUrl(u))); } catch (e) {} } } return out; } });
}
const minutesFileName = (ms) => ms.length === 1 ? `에코쌤즈_협의록_${ymd(ms[0].ts)}_${safeName(ms[0].title)}.hwpx` : `에코쌤즈_협의록_전체_${ms.length}건_${today()}.hwpx`;
const dataUrlBytes = (u) => { const b = atob(u.slice(u.indexOf(",") + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
/** 사진·기록·조언·협의록을 폴더별로 정리한 ZIP */
async function buildAllZip({ records, acts, meetings }, onStep) {
  if (!window.JSZip) throw new Error("압축 도구를 불러오지 못했어요. 새로고침해 주세요.");
  const z = new window.JSZip();
  const real = records.filter((r) => !r.sample);
  const used = new Set();
  const uniq = (path) => { let p = path, i = 2; while (used.has(p)) p = path.replace(/(\.[a-z]+)$/, `_${i++}$1`); used.add(p); return p; };
  let n = 0;
  for (const r of real) {
    if (!r.photo) continue;
    const dir = r.mode === "solo" ? `01_따로_우리동네/${r.researcher}` : `02_같이_학교`;
    z.file(uniq(`${dir}/${ymd(r.ts)}_${hm(r.ts)}_${safeName(r.koreanName || "미확인")}${r.mode === "team" ? `_${r.researcher}` : ""}.jpg`), await photoBytes(r.photo)); n++;
  }
  for (const a of acts) { if (a.photo) { z.file(uniq(`03_활동사진/${ymd(a.ts)}_${hm(a.ts)}_${safeName(a.title || "활동")}.jpg`), await photoBytes(a.photo)); n++; } }
  for (const m of meetings) { let i = 0; for (const ph of (m.photos || [])) { i++; if (ph.photo) { z.file(uniq(`04_협의회/${ymd(m.ts)}_${safeName(m.title || "협의회")}/사진${i}.jpg`), await photoBytes(ph.photo)); n++; } } }
  onStep && onStep("기록표 만드는 중…");
  z.file("05_식물기록표_메모_AI조언.csv", toCSV(real));
  if (meetings.length) {
    z.file("06_협의록_목록.csv", meetingsCSV(meetings));
    onStep && onStep("한글 협의록 만드는 중…");
    z.file(`07_협의록_전체_${meetings.length}건.hwpx`, await minutesHwpx(meetings));
  }
  if (real.length) z.file("08_광합성지도.geojson", JSON.stringify(toGeoJSON(real), null, 1));
  z.file("09_백업_앱에_다시_불러오기용.json", JSON.stringify(real.map(({ raw, ...r }) => r).concat(acts.map(({ raw, ...a }) => a), meetings.map((m) => ({ ...m, photos: (m.photos || []).map((ph) => ({ photo: ph.photo })) })))));
  z.file("읽어주세요.txt", [
    "기후행동 실천모임 에코쌤즈 · 따로 또 같이 자료 묶음", `만든 날: ${new Date().toLocaleString("ko-KR")}`, "",
    `사진 ${n}장 (팀 프레임·날짜 도장이 찍힌 사진)`, `식물 기록 ${real.length}건 · 활동 사진 ${acts.length}장 · 협의록 ${meetings.length}건`, "",
    "01_따로_우리동네 : 선생님별 우리 동네 식물", "02_같이_학교 : 학교에서 같이 모은 식물", "03_활동사진", "04_협의회 : 회차별 사진",
    "05 CSV : 엑셀에서 열기 (메모, AI 광합성 해설·기후지표 근거·수업 연계 조언 포함)", "06 CSV : 협의록 목록 (녹음 원문 포함)",
    "07 .hwpx : 한글에서 열리는 협의록 (회차마다 쪽 나눔)", "08 .geojson : 지도 프로그램용 위치 데이터", "09 .json : 앱 아카이브 → '팀원 기록 합치기'로 다시 불러오기",
  ].join("\r\n"));
  onStep && onStep("압축하는 중…");
  return z.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 3 } });
}

/* ---------- 앱 ---------- */
/* ---------- 공기 탐사 (EZMAKER nano + CO₂ 센서, 블루투스) ----------
 * 5초 측정값은 이 휴대폰(ecossam-air IndexedDB)에만 두고,
 * 1분 평균을 '하루 × 장소 × 휴대폰'마다 기록 하나(kind: "air")로 묶어 팀 저장소에 올린다.
 * 보드 펌웨어(EZ_CO2_Logger)와 같은 17바이트 패킷 형식. */
const AIR_SVC = "6e400001-b5a3-f393-e0a9-e50e24dc4c02", AIR_DATA = "6e400003-b5a3-f393-e0a9-e50e24dc4c02", AIR_CMD = "6e400002-b5a3-f393-e0a9-e50e24dc4c02";
const LS_AIR = "ecossam.air.v1";
const airCfg = { get() { return store.get(LS_AIR, {}) || {}; }, set(p) { store.set(LS_AIR, { ...this.get(), ...p }); } };
const airDevId = () => { let d = airCfg.get().dev; if (!d) { d = Math.random().toString(36).slice(2, 8); airCfg.set({ dev: d }); } return d; };
const airHash = (s) => { let x = 7; for (const ch of String(s)) x = (x * 31 + ch.codePointAt(0)) >>> 0; return x.toString(36); };
const AIR_LV = [[800, "좋음", "#2FA463"], [1000, "보통", "#B9A30A"], [2000, "환기 필요", "#E07B12"], [1e9, "즉시 환기", "#D9365A"]];
const airLv = (v) => AIR_LV.find((l) => v < l[0]);
const AIR_COL = { co2: "#2FA463", t: "#D98E04", h: "#2B9BD6" };
const airRaw = {
  _p: null,
  open() {
    if (this._p) return this._p;
    this._p = new Promise((res) => { try { const rq = indexedDB.open("ecossam-air", 1);
      rq.onupgradeneeded = () => { const s = rq.result.createObjectStore("raw", { keyPath: "id" }); s.createIndex("ts", "ts"); };
      rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); } catch (e) { res(null); } });
    return this._p;
  },
  async put(list) { const d = await this.open(); if (!d || !list.length) return;
    await new Promise((res) => { try { const t = d.transaction("raw", "readwrite"); const s = t.objectStore("raw"); list.forEach((r) => s.put(r)); t.oncomplete = res; t.onerror = res; t.onabort = res; } catch (e) { res(); } }); },
  async since(ts) { const d = await this.open(); if (!d) return [];
    return new Promise((res) => { try { const out = []; const c = d.transaction("raw").objectStore("raw").index("ts").openCursor(IDBKeyRange.lowerBound(ts));
      c.onsuccess = (e) => { const cur = e.target.result; if (cur) { out.push(cur.value); cur.continue(); } else res(out); }; c.onerror = () => res(out); } catch (e) { res([]); } }); },
};
const AIR = {
  st: "idle", msg: "", dev: null, want: false, retry: 0, live: null, recent: [], loaded: false,
  buckets: new Map(), pendRaw: [], mine: new Map(), subs: new Set(), hooks: { getItem: () => null, save: async () => {}, me: "" },
  emit() { this.subs.forEach((f) => { try { f(); } catch (e) {} }); },
  sub(f) { this.subs.add(f); return () => this.subs.delete(f); },
  set(st, msg) { this.st = st; this.msg = msg || ""; this.emit(); },
  async init() { if (this.loaded) return; this.loaded = true;
    const rows = await airRaw.since(Date.now() - 86400000); rows.sort((a, b) => a.ts - b.ts); this.recent = rows; this.live = rows[rows.length - 1] || null; this.emit(); },
  async connect() {
    if (!navigator.bluetooth) { this.set("idle", "이 브라우저는 블루투스를 쓸 수 없어요. 아이폰은 Bluefy 앱에서, 안드로이드·PC는 크롬에서 에코쌤즈를 열어 주세요."); return; }
    if (!(airCfg.get().place || "").trim()) { this.set("idle", "먼저 측정 장소를 적어 주세요."); return; }
    try {
      this.dev = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: "EZ-CO2" }], optionalServices: [AIR_SVC] });
      this.dev.addEventListener("gattserverdisconnected", () => this.onDisc());
      this.want = true; await this.link();
    } catch (e) { if (e && e.name !== "NotFoundError") this.set("idle", "연결 실패: " + (e.message || e)); }
  },
  async link() {
    this.set("wait", "연결 중…");
    const srv = await this.dev.gatt.connect();
    const svc = await srv.getPrimaryService(AIR_SVC);
    const data = await svc.getCharacteristic(AIR_DATA), cmd = await svc.getCharacteristic(AIR_CMD);
    data.addEventListener("characteristicvaluechanged", (e) => this.onPacket(e.target.value));
    await data.startNotifications();
    const last = airCfg.get().last || { boot: 0, seq: -1 };
    const b = new DataView(new ArrayBuffer(7)); b.setUint8(0, 72); b.setUint16(1, last.seq < 0 ? 0xFFFF ^ last.boot : last.boot, true); b.setUint32(3, Math.max(0, last.seq) >>> 0, true);
    try { await (cmd.writeValueWithResponse ? cmd.writeValueWithResponse(b) : cmd.writeValue(b)); } catch (e) {}
    this.retry = 0; this.set("on", "");
  },
  onDisc() { this.flush(true);
    if (!this.want) { this.set("idle", ""); return; }
    this.set("wait", "다시 연결 중…");
    const wait = Math.min(30000, 1500 * 2 ** this.retry++);
    setTimeout(() => { if (this.want && this.dev) this.link().catch(() => this.onDisc()); }, wait);
  },
  disconnect() { this.want = false; if (this.dev && this.dev.gatt.connected) this.dev.gatt.disconnect(); else this.set("idle", ""); },
  onPacket(dv) {
    if (dv.byteLength < 17) return;
    const type = dv.getUint8(0), boot = dv.getUint16(1, true), seq = dv.getUint32(3, true), age = dv.getUint32(7, true);
    if (type === 3) { this.flush(false); return; }
    const r = { id: boot + "-" + seq, ts: Date.now() - age * 1000, co2: dv.getUint16(11, true), t: +(dv.getInt16(13, true) / 100).toFixed(1), h: +(dv.getUint16(15, true) / 100).toFixed(1) };
    if (!r.co2) return;
    const last = airCfg.get().last || { boot: 0, seq: -1 };
    if (boot !== last.boot || seq > last.seq) airCfg.set({ last: { boot, seq } });
    this.pendRaw.push(r); if (this.pendRaw.length >= 100) { const p = this.pendRaw; this.pendRaw = []; airRaw.put(p); }
    const place = (airCfg.get().place || "").trim() || "장소 미정";
    const m = Math.floor(r.ts / 60000) * 60000, key = m + "|" + place;
    const bk = this.buckets.get(key) || { m, place, n: 0, c: 0, t: 0, h: 0 }; bk.n++; bk.c += r.co2; bk.t += r.t; bk.h += r.h; this.buckets.set(key, bk);
    if (!this.recent.length || r.ts >= this.recent[this.recent.length - 1].ts) this.recent.push(r);
    else { const i = this.recent.findIndex((x) => x.ts > r.ts); this.recent.splice(i < 0 ? this.recent.length : i, 0, r); }
    const cut = Date.now() - 86400000; while (this.recent.length && this.recent[0].ts < cut) this.recent.shift();
    if (type === 1) { this.live = r; }
    this.emit();
  },
  /** 끝난 1분 구간을 평균 내서 '하루 × 장소' 기록에 붙이고 저장 */
  async flush(all) {
    if (this.pendRaw.length) { const p = this.pendRaw; this.pendRaw = []; airRaw.put(p); }
    const cur = Math.floor(Date.now() / 60000) * 60000, groups = new Map();
    for (const [k, b] of this.buckets) { if (!all && b.m >= cur) continue; this.buckets.delete(k);
      const id = `air_${airDevId()}_${ymd(b.m).replace(/-/g, "")}_${airHash(b.place)}`;
      (groups.get(id) || groups.set(id, { place: b.place, day: ymd(b.m), pts: [] }).get(id)).pts.push([b.m, Math.round(b.c / b.n), +(b.t / b.n).toFixed(1), +(b.h / b.n).toFixed(1), b.n]); }
    for (const [id, g] of groups) {
      const base = this.mine.get(id) || this.hooks.getItem(id) || { id, kind: "air", place: g.place, day: g.day, researcher: this.hooks.me, dev: airDevId(), points: [] };
      const mp = new Map((base.points || []).map((p) => [p[0], p]));
      for (const p of g.pts) { const o = mp.get(p[0]); if (o && o[4]) { const n = o[4] + p[4]; mp.set(p[0], [p[0], Math.round((o[1] * o[4] + p[1] * p[4]) / n), +((o[2] * o[4] + p[2] * p[4]) / n).toFixed(1), +((o[3] * o[4] + p[3] * p[4]) / n).toFixed(1), n]); } else mp.set(p[0], p); }
      const points = [...mp.values()].sort((a, b) => a[0] - b[0]);
      const item = { ...base, points, ts: points[0][0], end: points[points.length - 1][0], updated: Date.now() };
      this.mine.set(id, item);
      try { await this.hooks.save(item); } catch (e) {}
    }
  },
};
setInterval(() => { if (AIR.buckets.size) AIR.flush(false); }, 20000);
const airStats = (pts, k) => { if (!pts.length) return null; let mn = Infinity, mx = -Infinity, s = 0; for (const p of pts) { const v = p[k]; if (v < mn) mn = v; if (v > mx) mx = v; s += v; } return { mn, mx, avg: s / pts.length }; };
const itemPts = (it) => (it.points || []).map((p) => ({ ts: p[0], co2: p[1], t: p[2], h: p[3] }));
/** 튀는 값 보정 (햄펠 필터): 앞뒤 3분(7개)의 중앙값에서 크게 벗어난 값은 이웃 중앙값으로 바꿔요.
 *  숨을 불거나 센서를 손에 쥐면 CO₂·온도·습도가 한꺼번에 튀므로, CO₂가 튀거나 온도·습도가 같이 튀면 그 1분을 통째로 보정. */
/** 환기 알림(웹 푸시). 아이폰은 '홈 화면에 추가'한 에코쌤즈에서만 돼요(iOS 16.4+). */
const VAPID_PUB = "BKbrXT4tbYr5qkQUTCi1lJk1skQr2owulH4IE6cX2eGQq_7IWYL8grseHlpcJoGXShNfiW5TPQVE0YlqymKuiAc";
const airPush = {
  isIOS: () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
  standalone: () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true,
  supported: () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
  key: () => { const b = atob(VAPID_PUB.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - VAPID_PUB.length % 4) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); },
  async current() { if (!airPush.supported()) return null; const r = await navigator.serviceWorker.getRegistration("/"); return r ? r.pushManager.getSubscription() : null; },
  async save(sub, me, thr) {
    const r = await fetch(SB_URL + "/rest/v1/air_push?on_conflict=endpoint", { method: "POST", headers: sbH({ "content-type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify([{ endpoint: sub.endpoint, sub: sub.toJSON(), who: me, thr: Math.round(thr), ua: navigator.userAgent.slice(0, 200), updated_at: new Date().toISOString() }]) });
    if (!r.ok) throw new Error("저장 실패 " + r.status);
  },
  async on(me, thr) {
    const perm = await Notification.requestPermission(); if (perm !== "granted") throw new Error(perm === "denied" ? "denied" : "dismissed");
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" }); await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: airPush.key() });
    await airPush.save(sub, me, thr); return sub;
  },
  async off() { const sub = await airPush.current(); if (!sub) return;
    await fetch(SB_URL + "/rest/v1/air_push?endpoint=eq." + encodeURIComponent(sub.endpoint), { method: "DELETE", headers: sbH() }).catch(() => {});
    await sub.unsubscribe(); },
  async test() { const sub = await airPush.current(); if (!sub) throw new Error("구독 없음");
    const r = await fetch(SB_URL + "/functions/v1/air-alert", { method: "POST", headers: { "content-type": "application/json", "x-team-pin": TEAM_PIN, apikey: SB_KEY }, body: JSON.stringify({ test: true, endpoint: sub.endpoint }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "보내기 실패"); },
};
const AIR_MIN_DEV = { co2: 300, t: 1.5, h: 6 };
const median = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
function airClean(pts) {
  const n = pts.length; if (n < 5) return pts.map((p) => ({ ...p }));
  const bad = new Array(n).fill(false), K = 3;
  for (let pass = 0; pass < 1; pass++) {
    const flag = { co2: [], t: [], h: [] };
    for (const m of ["co2", "t", "h"]) for (let i = 0; i < n; i++) {
      const w = []; let lft = 0, rgt = 0;
      for (let j = Math.max(0, i - K); j <= Math.min(n - 1, i + K); j++) if (j !== i && !bad[j]) { w.push(pts[j][m]); if (j < i) lft++; else rgt++; }
      // 양쪽 이웃이 다 있어야 판단 (끝자락·급변 구간을 잘못 고치지 않게)
      if (w.length < 3 || (i > 0 && i < n - 1 && (!lft || !rgt))) { flag[m][i] = false; continue; }
      const md = median(w), mad = median(w.map((v) => Math.abs(v - md))), dev = Math.abs(pts[i][m] - md);
      flag[m][i] = dev > Math.max(3 * 1.4826 * mad, AIR_MIN_DEV[m]);
    }
    for (let i = 0; i < n; i++) if (flag.co2[i] || (flag.t[i] && flag.h[i])) bad[i] = true;
  }
  // 튄 뒤 천천히 빠지는 꼬리: 튀기 전 값의 1.5배가 넘으면서 계속 줄어드는 동안은 같이 보정
  for (let i = 1; i < n; i++) if (!bad[i] && bad[i - 1]) {
    const before = []; for (let j = i - 1; j >= 0 && before.length < K; j--) if (!bad[j]) before.push(pts[j].co2);
    const base = before.length ? median(before) : NaN;
    if (base > 0 && pts[i].co2 > base * 1.5 && pts[i].co2 < pts[i - 1].co2) bad[i] = true;
  }
  return pts.map((p, i) => { if (!bad[i]) return { ...p };
    const q = { ...p, fix: true, raw: { co2: p.co2, t: p.t, h: p.h } };
    for (const m of ["co2", "t", "h"]) { const w = []; for (let j = Math.max(0, i - K); j <= Math.min(n - 1, i + K); j++) if (!bad[j]) w.push(pts[j][m]);
      if (w.length) q[m] = m === "co2" ? Math.round(median(w)) : Math.round(median(w) * 10) / 10; }
    return q; });
}
/** 측정 구간(seg)마다 따로 보정해서 장소가 바뀌는 경계를 넘어 섞이지 않게 */
const airCleanSegs = (pts) => { const out = []; let cur = [];
  for (const p of pts) { if (cur.length && (cur[cur.length - 1].seg !== p.seg || p.ts - cur[cur.length - 1].ts > 300000)) { out.push(...airClean(cur)); cur = []; } cur.push(p); }
  out.push(...airClean(cur)); return out; };

function drawAirChart(cv, pts, metric, t0, t1, thr) {
  const W = cv.clientWidth, H = cv.clientHeight, dpr = window.devicePixelRatio || 1; if (!W) return;
  cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext("2d"); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
  const mute = "#5F7A68", f = metric === "co2" ? (v) => Math.round(v).toLocaleString() : (v) => v.toFixed(1);
  let ps = pts.filter((p) => p.ts >= t0 && p.ts <= t1);
  const maxN = Math.max(60, Math.floor(W));
  if (ps.length > maxN) { const step = ps.length / maxN, o = [];
    for (let i = 0; i < maxN; i++) { const s = ps.slice(Math.floor(i * step), Math.floor((i + 1) * step)); if (!s.length) continue;
      o.push({ ts: s[s.length >> 1].ts, seg: s[s.length >> 1].seg, fix: s.some((q) => q.fix), co2: s.reduce((a, b) => a + b.co2, 0) / s.length, t: s.reduce((a, b) => a + b.t, 0) / s.length, h: s.reduce((a, b) => a + b.h, 0) / s.length }); } ps = o; }
  const L = W < 420 ? 42 : 54, R = 12, T = 14, B = 28;
  if (!ps.length) { g.fillStyle = mute; g.textAlign = "center"; g.font = '16px Jua,sans-serif'; g.fillText("이 기간에 기록이 없어요", W / 2, H / 2); return; }
  let lo = Math.min(...ps.map((p) => p[metric])), hi = Math.max(...ps.map((p) => p[metric]));
  if (metric === "co2") { lo = Math.min(lo, 400); hi = Math.max(hi, 1100); }
  const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
  const x = (ts) => L + (ts - t0) / (t1 - t0) * (W - L - R), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  if (metric === "co2") { let prev = lo; for (const [lim, , c] of AIR_LV) { const top = Math.min(lim, hi); if (top > prev) { g.fillStyle = c + "14"; g.fillRect(L, y(top), W - L - R, y(prev) - y(top)); } prev = Math.max(prev, lim); } }
  g.fillStyle = mute; g.strokeStyle = "rgba(29,59,42,.1)"; g.lineWidth = 1; g.textAlign = "right"; g.textBaseline = "middle"; g.font = '11px "JetBrains Mono",monospace';
  for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, yy = y(v); g.beginPath(); g.moveTo(L, yy); g.lineTo(W - R, yy); g.stroke(); g.fillText(f(v), L - 6, yy); }
  g.textAlign = "center"; g.textBaseline = "top"; const long = t1 - t0 > 86400000 * 1.5;
  const ticks = W < 420 ? 3 : 5; for (let i = 0; i <= ticks; i++) { const ts = t0 + (t1 - t0) * i / ticks, d = new Date(ts);
    const lab = long ? `${d.getMonth() + 1}/${d.getDate()}` : `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    g.fillText(lab, Math.min(W - R - 16, Math.max(L + 16, x(ts))), H - B + 9); }
  if (metric === "co2" && thr > lo && thr < hi) { g.setLineDash([5, 4]); g.strokeStyle = "#D9365A"; g.beginPath(); g.moveTo(L, y(thr)); g.lineTo(W - R, y(thr)); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = AIR_COL[metric]; g.lineWidth = 2.5; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); let prev = null;
  let pseg;
  for (const p of ps) { const X = x(p.ts), Y = y(p[metric]); if (!prev || p.ts - prev > 300000 || p.seg !== pseg) g.moveTo(X, Y); else g.lineTo(X, Y); prev = p.ts; pseg = p.seg; }
  g.stroke();
  // 보정한 1분: 주황 동그라미
  g.strokeStyle = "#E07B12"; g.lineWidth = 2; for (const p of ps) if (p.fix) { g.beginPath(); g.arc(x(p.ts), y(p[metric]), 4, 0, 7); g.stroke(); }
  const lp = ps[ps.length - 1]; g.fillStyle = "#fff"; g.strokeStyle = AIR_COL[metric]; g.beginPath(); g.arc(x(lp.ts), y(lp[metric]), 4.5, 0, 7); g.fill(); g.stroke();
}
function AirChart({ pts, metric, t0, t1, thr }) {
  const ref = useRef(null), args = useRef(null); args.current = { pts, metric, t0, t1, thr };
  useEffect(() => { const cv = ref.current; if (!cv) return; const draw = () => { const a = args.current; drawAirChart(cv, a.pts, a.metric, a.t0, a.t1, a.thr); };
    const ro = new ResizeObserver(draw); ro.observe(cv); return () => ro.disconnect(); }, []);
  useEffect(() => { const cv = ref.current; if (cv) drawAirChart(cv, pts, metric, t0, t1, thr); });
  return html`<div class="air-fig"><canvas ref=${ref}></canvas></div>`;
}
const MetricChips = ({ v, set }) => html`<div class="flex gap-1.5 flex-wrap">${[["co2", "CO₂"], ["t", "온도"], ["h", "습도"]].map(([k, l]) =>
  html`<button key=${k} type="button" class=${"chip" + (v === k ? " chip-on" : "")} aria-pressed=${v === k} onClick=${() => set(k)}>${l}</button>`)}</div>`;
const airCsv = (pts) => "﻿시간,CO2(ppm),온도(C),습도(%),보정,원래 CO2,원래 온도,원래 습도\n" + pts.map((p) => { const d = new Date(p.ts), q = (n) => String(n).padStart(2, "0");
  return `${ymd(p.ts)} ${q(d.getHours())}:${q(d.getMinutes())}:${q(d.getSeconds())},${Math.round(p.co2)},${p.t},${p.h},${p.fix ? "튀는 값 보정" : ""},${p.fix ? Math.round(p.raw.co2) + "," + p.raw.t + "," + p.raw.h : ",,"}`; }).join("\n");

/** 같은 보드(휴대폰)·같은 날·같은 장소의 기록(와이파이 보드는 1시간 단위)을 하나로 묶기 */
function groupAirs(airs) {
  const g = new Map();
  for (const a of airs) {
    if (a.kind !== "air" || !(a.points || []).length) continue;
    const dev = a.dev || (a.id.split("_")[1] || "?"), day = a.day || ymd(a.ts);
    const key = `${dev}|${day}|${a.place}`;
    const x = g.get(key) || { key, dev, day, place: a.place, src: a.src || "ble", ids: [], pm: new Map() };
    x.ids.push(a.id); for (const p of a.points) x.pm.set(p[0], p); g.set(key, x);
  }
  return [...g.values()].map((x) => { const points = [...x.pm.values()].sort((a, b) => a[0] - b[0]);
    return { key: x.key, dev: x.dev, day: x.day, place: x.place, src: x.src, ids: x.ids, points, ts: points[0][0], end: points[points.length - 1][0] }; })
    .sort((a, b) => b.end - a.end);
}
const agoTxt = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : fmtDate(ts); };
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/* 식물 실험: 밀폐 용기 속 CO₂가 1분에 얼마나 바뀌었나 (최소제곱 기울기) */
const EXP_COND = { light: ["빛 있음", "#2FA463", "Sun"], dark: ["어둡게", "#475569", "Moon"], empty: ["빈 용기", "#94A3B8", "Box"] };
function co2Slope(pts) {
  if (!pts || pts.length < 2) return null;
  const t0 = pts[0].ts, xs = pts.map((p) => (p.ts - t0) / 60000), ys = pts.map((p) => p.co2), n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  return { rate: sxx ? sxy / sxx : 0, delta: ys[n - 1] - ys[0], first: ys[0], last: ys[n - 1], min: xs[n - 1] };
}
/** 규모 비교: ppm/분 × 부피(L) → g CO₂/분 (25℃, 1기압: 1mol = 24.45L, CO₂ 44.01g) */
const gPerMin = (rate, liters) => Math.abs(rate) * 1e-6 * liters / 24.45 * 44.01;
function AirView({ me, airs, onDelete, onSaveCfg, onStart, onStop, onDelSess, onRenameSess, say }) {
  const [rn, setRn] = useState(null); // 장소 이름 고치기 {id, v}
  const [, force] = useState(0);
  useEffect(() => { AIR.init(); return AIR.sub(() => force((n) => n + 1)); }, []);
  useEffect(() => { const t = setInterval(() => force((n) => n + 1), 30000); return () => clearInterval(t); }, []);
  const cfg = airCfg.get();
  const [place, setPlace] = useState(cfg.place || "");
  const [thr, setThr] = useState(cfg.thr || 1000);
  const [metric, setMetric] = useState("co2"), [range, setRange] = useState(3600000);
  const [openKey, setOpenKey] = useState(null), [m2, setM2] = useState("co2");
  const [ask, setAsk] = useState(null), [showBle, setShowBle] = useState(false);
  const [editDev, setEditDev] = useState(null), [editPlace, setEditPlace] = useState("");
  const [boardSel, setBoardSel] = useState(null);
  const [newPlace, setNewPlace] = useState(""), [busy, setBusy] = useState(false);
  const [boxL, setBoxL] = useState(cfg.boxL || 5), [room, setRoom] = useState(cfg.room || [7, 9, 3]);
  const [scP, setScP] = useState(""), [scR, setScR] = useState("");
  const [mkind, setMkind] = useState("place"), [cond, setCond] = useState("light"), [plant, setPlant] = useState("");
  const [fixOn, setFixOn] = useState(cfg.fix !== false);
  const toggleFix = () => { const v = !fixOn; setFixOn(v); airCfg.set({ fix: v }); };
  const clean = (ps) => fixOn ? airCleanSegs(ps) : ps;
  // 환기 알림 상태: ios-home(홈 화면 추가 필요) / unsupported / denied / off / on
  const [pushSt, setPushSt] = useState("…"), [pushBusy, setPushBusy] = useState(false);
  useEffect(() => { (async () => {
    if (airPush.isIOS() && !airPush.standalone()) return setPushSt("ios-home");
    if (!airPush.supported()) return setPushSt("unsupported");
    if (Notification.permission === "denied") return setPushSt("denied");
    const sub = await airPush.current().catch(() => null); setPushSt(sub ? "on" : "off");
    if (sub) airPush.save(sub, me, thr).catch(() => {}); })(); }, []);
  const pushOn = async () => { setPushBusy(true); try { await airPush.on(me, thr); setPushSt("on"); say("환기 알림을 켰어요"); }
    catch (e) { if (e.message === "denied") { setPushSt("denied"); } else say("알림을 켜지 못했어요 · " + e.message); } finally { setPushBusy(false); } };
  const pushOff = async () => { setPushBusy(true); try { await airPush.off(); setPushSt("off"); say("환기 알림을 껐어요"); } finally { setPushBusy(false); } };
  const pushTest = async () => { setPushBusy(true); try { await airPush.test(); say("시험 알림을 보냈어요"); } catch (e) { say("시험 알림 실패 · " + e.message); } finally { setPushBusy(false); } };
  // 장소 비교
  const [cmpMetric, setCmpMetric] = useState("co2"), [cmpRange, setCmpRange] = useState("all");
  const now = Date.now();
  const groups = useMemo(() => groupAirs(airs), [airs]);
  const cfgs = useMemo(() => new Map(airs.filter((a) => a.kind === "air_cfg").map((c) => [c.dev, c])), [airs]);
  // 와이파이 보드 목록: 보드마다 가장 최근 값
  const boards = useMemo(() => { const m = new Map();
    for (const gq of groups) { if (gq.src !== "wifi") continue; const b = m.get(gq.dev); if (!b || gq.end > b.end) m.set(gq.dev, gq); }
    return [...m.values()].sort((a, b) => b.end - a.end); }, [groups]);
  const board = boards.find((b) => b.dev === boardSel) || boards[0] || null;
  const bLast = board ? board.points[board.points.length - 1] : null;
  // 측정 구간: 시작~종료 사이의 보드 1분 평균만 '측정 기록'으로 보여 줘요 (보드는 켜져 있는 동안 계속 재요)
  const devPts = (dev) => groups.filter((x) => x.dev === dev).flatMap((x) => itemPts(x));
  const sessions = useMemo(() => airs.filter((a) => a.kind === "air_sess").map((s) => { const e = s.end || Infinity;
    const pts = devPts(s.dev).filter((p) => p.ts >= s.start - 60000 && p.ts <= e).sort((a, b) => a.ts - b.ts);
    const m = new Map(pts.map((p) => [p.ts, { ...p, seg: s.id }])); const raw = [...m.values()];
    return { ...s, raw, pts: fixOn ? airClean(raw) : raw }; }).sort((a, b) => b.start - a.start), [airs, groups, fixOn]);
  const curSess = board ? sessions.find((s) => s.dev === board.dev && !s.end) : null;
  const recentPlaces = [...new Set(sessions.map((s) => s.place).concat(boards.map((b) => (cfgs.get(b.dev) || {}).place || b.place)))].filter(Boolean).slice(0, 6);
  const hhmm = (t) => { const d = new Date(t), q = (n) => String(n).padStart(2, "0"); return `${q(d.getHours())}:${q(d.getMinutes())}`; };
  const durTxt = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`; };
  const openSess = sessions.find((x) => "s:" + x.id === openKey);
  // 지금 공기: 블루투스로 막 받은 값이 있으면 그것, 아니면 와이파이 보드의 최근 1분 평균
  const bleLive = AIR.live && now - AIR.live.ts < 120000 ? AIR.live : null;
  const live = bleLive || (bLast ? { ts: bLast[0], co2: bLast[1], t: bLast[2], h: bLast[3] } : null);
  const fresh = live && now - live.ts < (bleLive ? 120000 : 600000);
  const on = AIR.st === "on", wait = AIR.st === "wait";
  const lv = live ? airLv(live.co2) : null;
  const frac = live ? Math.max(0, Math.min(1, (live.co2 - 400) / 2100)) : 0;
  const open = groups.find((x) => x.key === openKey);
  const [showRaw, setShowRaw] = useState(false);
  const savePlace = (v) => { setPlace(v); airCfg.set({ place: v }); };
  // 실시간 그래프: 블루투스 값이 있으면 그것, 없으면 선택한 보드의 기록
  const blePts = AIR.recent.filter((p) => p.ts >= now - range);
  // 측정 중이면 그 측정(장소)의 값만, 아니면 보드 값을 측정 구간별로 끊어서
  const boardPts = useMemo(() => { if (!board) return [];
    if (curSess) return curSess.pts;
    const ss = sessions.filter((x) => x.dev === board.dev), m = new Map();
    for (const p of devPts(board.dev)) { const se = ss.find((x) => p.ts >= x.start - 60000 && p.ts <= (x.end || Infinity)); m.set(p.ts, { ...p, seg: se ? se.id : "-" }); }
    return clean([...m.values()].sort((a, b) => a.ts - b.ts)); }, [board, curSess, sessions, groups, fixOn]);
  const chartPts = blePts.length ? blePts : boardPts.filter((p) => p.ts >= now - range);
  const nFix = chartPts.filter((p) => p.fix).length;
  const st = airStats(chartPts, metric);
  const f = metric === "co2" ? (v) => Math.round(v).toLocaleString() : (v) => v.toFixed(1);
  const srcLabel = bleLive ? "블루투스 · 5초마다" : board ? `보드 ${board.dev.toUpperCase()} · ${(cfgs.get(board.dev) || {}).place || board.place} · 1분 평균` : "";
  const exps = sessions.filter((x) => x.type === "exp");
  return html`<div class="grid gap-4">
    <section class="glass p-4 text-[13.5px] leading-relaxed">
      <b class="font-display text-[16px]" style=${{ color: "var(--grass-deep)" }}>이 탭으로 보는 두 가지</b>
      <div class="grid gap-1 mt-1.5">
        <span><b>식물 실험</b> · 밀폐 용기 속 식물이 빛을 받으면 CO₂가 줄고, 어두우면 늘어요. 식물 기록에 뜨는 광합성 '계산값'을 직접 확인해요.</span>
        <span><b>장소 비교</b> · 바깥 공기는 바람에 섞여서 식물 효과보다 사람·차가 내뿜는 CO₂가 더 크게 보여요. 어디서 CO₂가 생기는지 비교해요.</span></div>
    </section>
    ${fresh && live.co2 >= thr && html`<div class="air-alarm" role="alert"><${Icon} name="Wind" size=${20} />CO₂ ${live.co2.toLocaleString()}ppm · 기준(${Number(thr).toLocaleString()}ppm)을 넘었어요. 환기하거나 자리를 옮겨 주세요!</div>`}
    ${board && html`<section class=${"glass p-4 air-meas" + (curSess ? " on" : "")}>
      ${curSess ? html`<div class="grid gap-3">
          <div class="flex items-center gap-2 min-w-0"><span class="air-rec shrink-0"><i></i>측정 중</span>
            <b class="font-display text-[20px] truncate" style=${{ color: "var(--grass-deep)" }}>${curSess.place}</b></div>
          <small class="text-mist text-[13.5px]">${fmtDay(curSess.start)} ${hhmm(curSess.start)}부터 · ${durTxt(now - curSess.start)}째 · 1분 기록 ${curSess.pts.length}개</small>
          <button type="button" class="btn-danger air-big w-full" disabled=${busy} onClick=${async () => { setBusy(true); try { await onStop(curSess); } finally { setBusy(false); } }}><${Icon} name="Square" size=${17} />측정 종료</button></div>`
        : html`<form class="grid gap-2" onSubmit=${async (e) => { e.preventDefault();
            if (mkind === "exp") { const pl = plant.trim(); if (cond !== "empty" && !pl) { say("어떤 식물을 넣었는지 적어 주세요"); return; }
              const label = cond === "empty" ? "빈 용기 (대조)" : `${pl} · ${EXP_COND[cond][0]}`;
              setBusy(true); try { await onStart(board.dev, label, { type: "exp", cond, plant: cond === "empty" ? "" : pl }); } finally { setBusy(false); } return; }
            const v = newPlace.trim(); if (!v) { say("측정 장소를 먼저 적어 주세요"); return; }
            setBusy(true); try { await onStart(board.dev, v, { type: "place" }); setNewPlace(""); } finally { setBusy(false); } }}>
          <div class="seg3">${[["place", "장소 비교"], ["exp", "식물 실험 (밀폐 용기)"]].map(([k, l]) => html`<button key=${k} type="button" class=${"seg3-b" + (mkind === k ? " on" : "")} onClick=${() => setMkind(k)}>${l}</button>`)}</div>
          ${mkind === "exp" ? html`<div class="grid gap-2">
            <div class="flex gap-1.5 flex-wrap">${Object.entries(EXP_COND).map(([k, [l, c, ic]]) => html`<button key=${k} type="button" class=${"chip" + (cond === k ? " chip-on" : "")} onClick=${() => setCond(k)}><${Icon} name=${ic} size=${13} />${l}</button>`)}</div>
            ${cond !== "empty" && html`<label class="fld"><span class="lbl"><${Icon} name="Leaf" size=${14} /> 용기에 넣은 식물</span>
              <input class="air-place" type="text" maxlength="30" placeholder="예: 상추 화분, 스킨답서스" value=${plant} onInput=${(e) => setPlant(e.target.value)} /></label>`}
            <small class="text-mist text-[12.5px]">보드(센서)와 식물을 투명 용기에 넣고 뚜껑을 닫은 뒤 시작하세요. 15~20분 재고 종료해요. ${cond === "dark" ? "용기를 은박지나 상자로 덮어 빛을 막아요." : cond === "empty" ? "식물 없이 재서, 줄어든 게 정말 식물 때문인지 확인해요." : "햇빛이나 밝은 조명 아래에 두어요."}</small>
            <button type="submit" class="btn-save air-big w-full" disabled=${busy}><${Icon} name="Play" size=${17} />실험 시작</button></div>`
          : html`<div class="grid gap-2">
          <label class="fld"><span class="lbl"><${Icon} name="MapPin" size=${14} /> 어디에서 재나요?</span>
            <input class="air-place" type="text" maxlength="30" placeholder="예: 3학년 2반 교실, 운동장, 과학실" value=${newPlace} onInput=${(e) => setNewPlace(e.target.value)} /></label>
          ${recentPlaces.length > 0 && html`<div class="flex gap-1.5 flex-wrap">${recentPlaces.map((pl) => html`<button key=${pl} type="button" class=${"chip" + (newPlace === pl ? " chip-on" : "")} onClick=${() => setNewPlace(pl)}>${pl}</button>`)}</div>`}
          <button type="submit" class="btn-save air-big w-full" disabled=${busy}><${Icon} name="Play" size=${17} />측정 시작</button>
          <small class="text-mist text-[12.5px]">시작을 누른 때부터 종료할 때까지가 한 번의 측정 기록으로 남아요. 날짜·시각·장소가 같이 저장돼요.</small></div>`}</form>`}
    </section>`}

    <section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="Wind" size=${18} />지금 공기</h2>
        <span class=${"air-conn" + (fresh ? " on" : on || wait ? " wait" : "")}><i></i>${fresh ? (bleLive ? "블루투스 기록 중" : "보드 기록 중") : on || wait ? "연결 중…" : live ? "새 값 기다리는 중" : "아직 기록 없음"}</span></div>
      ${boards.length > 1 && !bleLive && html`<div class="flex gap-1.5 flex-wrap mb-3">${boards.map((b) => html`<button key=${b.dev} type="button" class=${"chip" + (board && b.dev === board.dev ? " chip-on" : "")} onClick=${() => setBoardSel(b.dev)}>
        ${(cfgs.get(b.dev) || {}).place || b.place}</button>`)}</div>`}
      <div class="air-live">
        <div class="air-gauge">
          <svg viewBox="0 0 128 82" aria-hidden="true">
            <defs><linearGradient id="airg" x1="0" x2="1"><stop offset="0" stop-color="#2FA463"/><stop offset=".35" stop-color="#C6DE3A"/><stop offset=".62" stop-color="#F5B70B"/><stop offset="1" stop-color="#D9365A"/></linearGradient></defs>
            <path d="M12 70 A52 52 0 0 1 116 70" fill="none" stroke="#E6EFDC" stroke-width="10" stroke-linecap="round"/>
            <path d="M12 70 A52 52 0 0 1 116 70" fill="none" stroke="url(#airg)" stroke-width="10" stroke-linecap="round" stroke-dasharray=${`${(Math.PI * 52 * frac).toFixed(1)} 200`} style=${{ transition: "stroke-dasharray .8s ease" }}/>
            <text x="64" y="58" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="24" font-weight="700" fill="#1D3B2A">${live ? live.co2.toLocaleString() : "––"}</text>
            <text x="64" y="72" text-anchor="middle" font-size="9" fill="#5F7A68">CO₂ ppm</text>
          </svg>
          <span class="air-lv" style=${{ background: lv ? lv[2] : "#94A3B8" }}>${lv ? lv[1] : "측정 대기 중"}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-1 gap-2.5">
          <div class="stat air-temp"><div class="lbl">온도</div><b class="mono text-[26px]">${live ? live.t.toFixed(1) : "––"}</b><small class="text-mist"> ℃</small></div>
          <div class="stat air-hum"><div class="lbl">습도</div><b class="mono text-[26px]">${live ? live.h.toFixed(1) : "––"}</b><small class="text-mist"> %</small></div>
        </div>
      </div>
      <p class="text-[13px] text-mist mt-2">${live ? `${srcLabel} · ${agoTxt(live.ts)}${fresh ? "" : " · 보드 전원과 핫스팟을 확인해 주세요"}`
        : "보드를 켜고 휴대폰 핫스팟을 켜 두면, 1분마다 여기에 새 값이 올라와요."}</p>
    </section>

    <section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="Activity" size=${18} />실시간 그래프</h2>
        <span class="text-[12.5px] text-mist">${blePts.length ? "블루투스 5초 값" : curSess ? `지금 측정: ${curSess.place} · ${hhmm(curSess.start)}부터` : board ? "보드 1분 평균 · 측정마다 끊어서" : ""}</span></div>
      <div class="flex justify-between gap-2 flex-wrap"><${MetricChips} v=${metric} set=${setMetric} />
        <div class="flex gap-1.5 flex-wrap">${[[3600000, "1시간"], [21600000, "6시간"], [86400000, "24시간"]].map(([v, l]) =>
          html`<button key=${v} type="button" class=${"chip" + (range === v ? " chip-on" : "")} aria-pressed=${range === v} onClick=${() => setRange(v)}>${l}</button>`)}</div></div>
      <${AirChart} pts=${chartPts} metric=${metric} t0=${curSess && !blePts.length ? Math.max(now - range, curSess.start - 60000) : now - range} t1=${now} thr=${thr} />
      <div class="flex items-center gap-2 flex-wrap mt-1.5">
        <button type="button" class=${"chip" + (fixOn ? " chip-on" : "")} aria-pressed=${fixOn} onClick=${toggleFix}>튀는 값 보정 ${fixOn ? "켬" : "끔"}</button>
        <span class="text-[12.5px] text-mist">${fixOn ? (nFix ? html`<span style=${{ color: "#C0620A", fontWeight: 700 }}>○ ${nFix}분</span> 튀는 값을 앞뒤 값으로 보정했어요 (숨·손 닿음 등)` : "튀는 값 없음") : "보정 없이 원래 값 그대로"}</span></div>
      <div class="grid grid-cols-3 gap-2 mt-2 text-center">${[["최저", "mn"], ["평균", "avg"], ["최고", "mx"]].map(([l, k]) =>
        html`<div key=${k} class="stat"><div class="lbl">${l}</div><b class="mono text-[17px]">${st ? f(st[k]) : "–"}</b></div>`)}</div>
    </section>

    ${exps.length > 0 && html`<section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="Leaf" size=${18} />식물 실험 결과</h2>
        <span class="text-[12.5px] text-mist">밀폐 용기 · 1분에 바뀐 CO₂</span></div>
      <div class="grid gap-2.5">${exps.slice(0, 30).map((x) => { const r = co2Slope(x.pts), c = EXP_COND[x.cond] || EXP_COND.light, dn = r && r.rate < 0;
        const w = r ? Math.min(100, Math.abs(r.rate) / 20 * 100) : 0;
        return html`<div key=${x.id} class="grid gap-1">
          <div class="flex items-center gap-2"><span class="chip" style=${{ borderColor: c[1], color: c[1], padding: "2px 8px" }}><${Icon} name=${c[2]} size=${12} />${c[0]}</span>
            <b class="truncate flex-1 min-w-0 text-[14.5px]">${x.cond === "empty" ? "빈 용기 (대조)" : x.plant || x.place}</b>
            ${r ? html`<b class="mono text-[16px]" style=${{ color: dn ? "#2FA463" : "#C0620A" }}>${r.rate > 0 ? "+" : ""}${r.rate.toFixed(1)}</b><small class="text-mist">ppm/분</small>` : html`<small class="text-mist">${x.end ? "값 부족" : "측정 중…"}</small>`}</div>
          ${r && html`<div class="air-bar"><i style=${{ width: w.toFixed(1) + "%", background: dn ? "#2FA463" : "#E8A33D" }}></i></div>
          <small class="text-mist text-[12px]">${fmtDay(x.start)} ${hhmm(x.start)} · ${Math.round(r.min)}분 동안 ${Math.round(r.first).toLocaleString()} → ${Math.round(r.last).toLocaleString()}ppm (${r.delta > 0 ? "+" : ""}${Math.round(r.delta)}) · ${dn ? "줄었어요" : Math.abs(r.rate) < 0.5 ? "거의 그대로" : "늘었어요"}</small>`}</div>`; })}</div>
      <p class="text-[12px] text-mist mt-3 leading-relaxed">빛 있음에서 줄고(초록), 어둡게에서 늘고(주황), 빈 용기는 거의 그대로면 → 식물의 광합성과 호흡이 확인된 거예요. 같은 식물로 빛·어둡게를 번갈아 재면 비교가 쉬워요.</p>
    </section>`}
    ${(() => {
      const plants = exps.filter((x) => x.cond === "light").map((x) => ({ x, r: co2Slope(x.pts) })).filter((o) => o.r && o.r.rate < 0);
      const rooms = sessions.filter((x) => x.type !== "exp").map((x) => ({ x, r: co2Slope(x.pts) })).filter((o) => o.r && o.r.rate > 0).sort((a, b) => b.r.rate - a.r.rate);
      const pSel = plants.find((o) => o.x.id === scP) || plants[0], rSel = rooms.find((o) => o.x.id === scR) || rooms[0];
      const vol = room[0] * room[1] * room[2] * 1000;
      const gP = pSel ? gPerMin(pSel.r.rate, boxL) : 0, gR = rSel ? gPerMin(rSel.r.rate, vol) : 0, n = gP ? gR / gP : 0;
      const setNum = (fn) => (e) => fn(Math.max(0.1, +e.target.value || 0));
      return html`<section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-2"><h2 class="pill-h"><${Icon} name="Scale" size=${18} />규모 비교: 교실 하나 = 화분 몇 개?</h2></div>
      <p class="text-[13px] text-mist">식물 실험(빛 있음)에서 줄어든 속도와 교실에서 늘어난 속도를 같은 단위(g CO₂/분)로 바꿔 비교해요. 탄소 흡수는 화분 몇 개가 아니라 녹지의 규모와 질로 키워야 한다는 근거예요.</p>
      <div class="grid grid-cols-2 gap-2 mt-3">
        <label class="fld"><span class="lbl">실험 용기 부피 (L)</span><input type="number" step="0.5" min="0.1" value=${boxL} onInput=${setNum((v) => { setBoxL(v); airCfg.set({ boxL: v }); })} /></label>
        <div class="fld"><span class="lbl">교실 가로·세로·높이 (m)</span><div class="flex gap-1">${[0, 1, 2].map((i) => html`<input key=${i} type="number" step="0.1" min="0.1" style=${{ width: "33%" }} value=${room[i]} onInput=${setNum((v) => { const r = room.slice(); r[i] = v; setRoom(r); airCfg.set({ room: r }); })} />`)}</div></div></div>
      ${!plants.length || !rooms.length ? html`<p class="text-[13.5px] mt-3" style=${{ color: "#B8651A" }}>${!plants.length ? "· '식물 실험 · 빛 있음'에서 CO₂가 줄어든 기록이 필요해요. " : ""}${!rooms.length ? "· 교실에서 CO₂가 오른 '장소 비교' 기록이 필요해요." : ""}</p>` : html`
      <div class="grid gap-1.5 mt-3 text-[13px]">
        <label class="flex items-center gap-2"><span class="text-mist shrink-0">식물</span><select class="flex-1 min-w-0" value=${pSel.x.id} onChange=${(e) => setScP(e.target.value)}>${plants.map((o) => html`<option key=${o.x.id} value=${o.x.id}>${o.x.plant || o.x.place} · ${o.r.rate.toFixed(1)}ppm/분 · ${fmtDay(o.x.start)}</option>`)}</select></label>
        <label class="flex items-center gap-2"><span class="text-mist shrink-0">교실</span><select class="flex-1 min-w-0" value=${rSel.x.id} onChange=${(e) => setScR(e.target.value)}>${rooms.map((o) => html`<option key=${o.x.id} value=${o.x.id}>${o.x.place} · +${o.r.rate.toFixed(1)}ppm/분 · ${fmtDay(o.x.start)}</option>`)}</select></label></div>
      <div class="dg-ba mt-3"><div><small>화분 1개 흡수</small><b class="mono">${(gP * 1000).toFixed(3)}</b><small>mg CO₂/분</small></div><span class="text-mist">vs</span><div><small>교실 증가</small><b class="mono">${gR.toFixed(2)}</b><small>g CO₂/분</small></div></div>
      <div class="scale-big"><span>교실 하나</span><b>=</b><span>화분 약 <em class="mono">${n >= 100 ? Math.round(n / 10) * 10 : Math.round(n)}</em>개</span></div>
      <details class="text-[12px] text-mist mt-1"><summary>계산식</summary><div class="mono leading-relaxed mt-1">g CO₂/분 = ppm/분 × 10⁻⁶ × 부피(L) ÷ 24.45 × 44.01<br/>화분: ${Math.abs(pSel.r.rate).toFixed(1)} × 10⁻⁶ × ${boxL} ÷ 24.45 × 44.01 = ${(gP * 1000).toFixed(4)} mg<br/>교실: ${rSel.r.rate.toFixed(1)} × 10⁻⁶ × ${vol.toLocaleString()} ÷ 24.45 × 44.01 = ${gR.toFixed(3)} g</div>
        <p class="mt-1">25℃·1기압 기준 어림값이에요. 교실 값은 창문을 닫고 수업할 때 잰 기록을 고르세요.</p></details>`}
    </section>`; })()}
    ${(() => { const since = cmpRange === "today" ? new Date(new Date().setHours(0, 0, 0, 0)).getTime() : cmpRange === "7d" ? now - 7 * 86400000 : 0;
      const by = new Map();
      for (const x of sessions) { if (x.type === "exp" || (x.end || now) < since) continue; const ps = x.pts.filter((p) => p.ts >= since); if (!ps.length) continue;
        const k = x.place.trim(), o = by.get(k) || { place: k, pts: [], n: 0 }; o.pts.push(...ps); o.n++; by.set(k, o); }
      const rows = [...by.values()].map((o) => ({ ...o, st: airStats(o.pts, cmpMetric) })).sort((a, b) => b.st.avg - a.st.avg);
      const unit = cmpMetric === "co2" ? "ppm" : cmpMetric === "t" ? "℃" : "%", f = cmpMetric === "co2" ? (v) => Math.round(v).toLocaleString() : (v) => v.toFixed(1);
      const top = Math.max(...rows.map((r) => r.st.mx), cmpMetric === "co2" ? Math.max(thr * 1.15, 1200) : cmpMetric === "t" ? 35 : 100, 1);
      const col = (v) => cmpMetric === "co2" ? airLv(v)[2] : AIR_COL[cmpMetric];
      return html`<section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 class="pill-h"><${Icon} name="BarChart3" size=${18} />장소 비교</h2>
        <span class="text-[12.5px] text-mist">측정 기록의 장소별 평균${fixOn ? " · 튀는 값 보정" : ""}</span></div>
      <div class="flex justify-between gap-2 flex-wrap"><${MetricChips} v=${cmpMetric} set=${setCmpMetric} />
        <div class="flex gap-1.5 flex-wrap">${[["today", "오늘"], ["7d", "7일"], ["all", "전체"]].map(([v, l]) =>
          html`<button key=${v} type="button" class=${"chip" + (cmpRange === v ? " chip-on" : "")} aria-pressed=${cmpRange === v} onClick=${() => setCmpRange(v)}>${l}</button>`)}</div></div>
      ${!rows.length ? html`<p class="text-[14px] text-mist py-5 text-center">이 기간에 측정 기록이 없어요. 장소를 바꿔 가며 측정하면 여기서 한눈에 비교돼요.</p>`
        : html`<div class="grid gap-3 mt-3">${rows.map((r) => html`<div key=${r.place} class="grid gap-1">
            <div class="flex items-baseline gap-2"><b class="truncate flex-1 min-w-0 text-[14.5px]">${r.place}</b>
              <b class="mono text-[17px]">${f(r.st.avg)}</b><small class="text-mist">${unit} 평균</small></div>
            <div class="air-bar"><i style=${{ width: (r.st.avg / top * 100).toFixed(1) + "%", background: col(r.st.avg) }}></i>
              <u style=${{ left: (r.st.mx / top * 100).toFixed(1) + "%" }} title="최고"></u>
              ${cmpMetric === "co2" && html`<s style=${{ left: (thr / top * 100).toFixed(1) + "%" }}></s>`}</div>
            <small class="text-mist text-[12px]">최고 ${f(r.st.mx)} · 최저 ${f(r.st.mn)} · ${r.pts.length}분 · ${r.n}번 측정${cmpMetric === "co2" ? ` · 기준 넘은 시간 ${r.pts.filter((p) => p.co2 >= thr).length}분` : ""}</small></div>`)}</div>
          <p class="text-[12px] text-mist mt-3">막대 = 평균, 세로 눈금 = 최고값${cmpMetric === "co2" ? ", 빨간 점선 = 알림 기준" : ""}</p>`}
    </section>`; })()}

    <section class="glass p-4">
      <div class="flex items-center justify-between gap-2 flex-wrap mb-1"><h2 class="pill-h"><${Icon} name="School" size=${18} />우리 공기 기록</h2>
        <span class="text-[12.5px] text-mist">1분 평균 · 팀 모두 함께 봐요</span></div>
      ${!sessions.length ? html`<p class="text-[14px] text-mist py-4 text-center">아직 측정 기록이 없어요. 위에서 장소를 적고 '측정 시작'을 눌러 보세요.</p>`
        : html`<div class="grid gap-2 mt-2">${sessions.slice(0, 80).map((x) => { const s = x.pts.length ? airStats(x.pts, "co2") : null, l = s ? airLv(s.avg) : [0, "", "#B8C7BD"];
          return html`<button key=${x.id} type="button" class=${"air-row" + ("s:" + x.id === openKey ? " on" : "")} onClick=${() => setOpenKey("s:" + x.id === openKey ? null : "s:" + x.id)}>
            <span class="air-dot" style=${{ background: l[2] }}></span>
            <span class="grid text-left min-w-0"><b class="truncate">${x.place}${!x.end ? html` <span class="air-rec sm"><i></i>측정 중</span>` : ""}</b>
              <small class="text-mist">${fmtDay(x.start)} · ${hhmm(x.start)}–${x.end ? hhmm(x.end) : "지금"} · ${durTxt((x.end || now) - x.start)}</small></span>
            <span class="ml-auto text-right shrink-0">${s ? html`<b class="mono">${Math.round(s.avg).toLocaleString()}</b><small class="text-mist"> 평균</small><br/><small class="mono text-mist">최고 ${s.mx.toLocaleString()}</small>` : html`<small class="text-mist">값 기다리는 중</small>`}</span></button>`; })}</div>`}
      ${openSess && (() => { const pts = openSess.pts, s2 = pts.length ? airStats(pts, m2) : null, f2 = m2 === "co2" ? (v) => Math.round(v).toLocaleString() : (v) => v.toFixed(1);
        const over = pts.filter((p) => p.co2 >= thr).length, t1 = openSess.end || now;
        return html`<div class="air-detail mt-3">
          <div class="flex items-center gap-2 flex-wrap mb-2">${rn && rn.id === openSess.id
              ? html`<form class="flex gap-1.5 items-center" style=${{ flex: "1 1 100%", minWidth: 0 }} onSubmit=${async (e) => { e.preventDefault(); const v = rn.v.trim(); if (!v) { say("장소 이름을 적어 주세요"); return; } await onRenameSess(openSess, v); setRn(null); }}>
                  <input type="text" maxlength="40" value=${rn.v} onInput=${(e) => setRn({ ...rn, v: e.target.value })} autoFocus
                    style=${{ flex: "1 1 auto", minWidth: 0, width: "100%", fontSize: 16, padding: "8px 12px", border: "2px solid #1F7A3E", borderRadius: 12, background: "#fff" }} />
                  <button type="submit" class="mini-btn on" style=${{ whiteSpace: "nowrap", flex: "none" }}>저장</button><button type="button" class="mini-btn" style=${{ whiteSpace: "nowrap", flex: "none" }} onClick=${() => setRn(null)}>취소</button></form>`
              : html`<b class="font-display text-[19px]" style=${{ color: "var(--grass-deep)" }}>${openSess.place}</b>
                <button type="button" class="mini-btn" onClick=${() => setRn({ id: openSess.id, v: openSess.place })}><${Icon} name="Pencil" size=${12} />이름 고치기</button>`}
            <span class="text-[13px] text-mist">${fmtDay(openSess.start)} ${hhmm(openSess.start)}–${openSess.end ? hhmm(openSess.end) : "지금"}</span>
            <button type="button" class="icon-btn ml-auto" onClick=${() => setOpenKey(null)} aria-label="닫기"><${Icon} name="X" size=${18} /></button></div>
          <${MetricChips} v=${m2} set=${setM2} />
          <${AirChart} pts=${pts} metric=${m2} t0=${openSess.start - 60000} t1=${t1 + 60000} thr=${thr} />
          <div class="grid grid-cols-3 gap-2 mt-2 text-center">${[["최저", "mn"], ["평균", "avg"], ["최고", "mx"]].map(([l, k]) =>
            html`<div key=${k} class="stat"><div class="lbl">${l}</div><b class="mono text-[17px]">${s2 ? f2(s2[k]) : "–"}</b></div>`)}</div>
          <p class="text-[13px] text-mist mt-2">${over ? `기준(${Number(thr).toLocaleString()}ppm)을 넘은 시간: 약 ${over}분` : `기준(${Number(thr).toLocaleString()}ppm)을 넘은 적 없어요`}
            ${fixOn && pts.some((p) => p.fix) ? html`<br/><span style=${{ color: "#C0620A" }}>튀는 값 보정: ${pts.filter((p) => p.fix).map((p) => `${hhmm(p.ts)} (${Math.round(p.raw.co2).toLocaleString()}→${p.co2.toLocaleString()}ppm)`).join(", ")}</span>` : ""}</p>
          <div class="flex gap-2 mt-2 flex-wrap">
            <button type="button" class="btn-ghost" disabled=${!pts.length} onClick=${() => saveFile(`공기_${openSess.place}_${ymd(openSess.start)}_${hhmm(openSess.start).replace(":", "")}.csv`, airCsv(pts), "text/csv")}><${Icon} name="Download" size=${15} />1분 평균 CSV</button>
            ${openSess.end && html`<button type="button" class="btn-ghost ml-auto" style=${{ color: "var(--rose)" }} onClick=${() => setAsk({ sess: openSess, place: openSess.place, ts: openSess.start })}><${Icon} name="Trash2" size=${15} />이 기록 지우기</button>`}</div>
        </div>`; })()}
      <button type="button" class="text-[13px] text-mist mt-3 flex items-center gap-1" onClick=${() => setShowRaw(!showRaw)} aria-expanded=${showRaw}>
        <${Icon} name=${showRaw ? "ChevronUp" : "ChevronDown"} size=${15} />보드가 쌓은 전체 기록 (측정 시작과 상관없이)</button>
      ${showRaw && (!groups.length ? html`<p class="text-[14px] text-mist py-5 text-center">아직 공기 기록이 없어요. 보드를 켜면 1분마다 쌓여요.</p>`
        : html`<div class="grid gap-2 mt-2">${groups.slice(0, 60).map((a) => { const s = airStats(itemPts(a), "co2"), l = airLv(s.avg);
          return html`<button key=${a.key} type="button" class=${"air-row" + (a.key === openKey ? " on" : "")} onClick=${() => setOpenKey(a.key === openKey ? null : a.key)}>
            <span class="air-dot" style=${{ background: l[2] }}></span>
            <span class="grid text-left min-w-0"><b class="truncate">${a.place}</b><small class="text-mist">${fmtDay(a.ts)} · ${hm(a.ts).replace(/(\d\d)(\d\d)/, "$1:$2")}–${hm(a.end).replace(/(\d\d)(\d\d)/, "$1:$2")} · ${a.points.length}분 · ${a.src === "wifi" ? "보드 " + a.dev.toUpperCase() : "블루투스"}</small></span>
            <span class="ml-auto text-right shrink-0"><b class="mono">${Math.round(s.avg).toLocaleString()}</b><small class="text-mist"> 평균</small><br/><small class="mono text-mist">최고 ${s.mx.toLocaleString()}</small></span></button>`; })}</div>`)}
      ${open && (() => { const pts = itemPts(open), s2 = airStats(pts, m2), f2 = m2 === "co2" ? (v) => Math.round(v).toLocaleString() : (v) => v.toFixed(1);
        const over = pts.filter((p) => p.co2 >= thr).length;
        return html`<div class="air-detail mt-3">
          <div class="flex items-center gap-2 flex-wrap mb-2"><b class="font-display text-[19px]" style=${{ color: "var(--grass-deep)" }}>${open.place}</b><span class="text-[13px] text-mist">${fmtDay(open.ts)}</span>
            <button type="button" class="icon-btn ml-auto" onClick=${() => setOpenKey(null)} aria-label="닫기"><${Icon} name="X" size=${18} /></button></div>
          <${MetricChips} v=${m2} set=${setM2} />
          <${AirChart} pts=${pts} metric=${m2} t0=${open.ts - 60000} t1=${open.end + 60000} thr=${thr} />
          <div class="grid grid-cols-3 gap-2 mt-2 text-center">${[["최저", "mn"], ["평균", "avg"], ["최고", "mx"]].map(([l, k]) =>
            html`<div key=${k} class="stat"><div class="lbl">${l}</div><b class="mono text-[17px]">${s2 ? f2(s2[k]) : "–"}</b></div>`)}</div>
          <p class="text-[13px] text-mist mt-2">${over ? `기준(${Number(thr).toLocaleString()}ppm)을 넘은 시간: 약 ${over}분` : `기준(${Number(thr).toLocaleString()}ppm)을 넘은 적 없어요`}</p>
          <div class="flex gap-2 mt-2 flex-wrap">
            <button type="button" class="btn-ghost" onClick=${() => saveFile(`공기_${open.place}_${open.day}.csv`, airCsv(pts), "text/csv")}><${Icon} name="Download" size=${15} />1분 평균 CSV</button>
            <button type="button" class="btn-ghost ml-auto" style=${{ color: "var(--rose)" }} onClick=${() => setAsk(open)}><${Icon} name="Trash2" size=${15} />이 기록 지우기</button></div>
        </div>`; })()}
    </section>

    <section class="glass p-4">
      <h2 class="pill-h mb-3"><${Icon} name="Wifi" size=${18} />와이파이 보드</h2>
      ${!boards.length ? html`<p class="text-[13.5px] text-mist">아직 기록을 올린 보드가 없어요. 컴퓨터(크롬·엣지·웨일)에서 아래 설치 페이지를 열어 보드에 프로그램을 넣어 주세요.</p>`
        : html`<div class="grid gap-2">${boards.map((b) => { const cp = (cfgs.get(b.dev) || {}).place, cur = cp || b.place, alive = now - b.end < 600000;
          return html`<div key=${b.dev} class="air-row" style=${{ cursor: "default" }}>
            <span class="air-dot" style=${{ background: alive ? "var(--grass)" : "#B8C7BD" }}></span>
            ${editDev === b.dev ? html`<form class="flex gap-2 flex-1 min-w-0" onSubmit=${(e) => { e.preventDefault(); const v = editPlace.trim(); if (!v) return; onStart(b.dev, v); setEditDev(null); }}>
                <input class="air-thr flex-1 min-w-0" style=${{ textAlign: "left", fontFamily: "var(--f-body)", fontSize: "16px" }} maxlength="30" value=${editPlace} onInput=${(e) => setEditPlace(e.target.value)} autofocus />
                <button type="submit" class="btn-ghost">저장</button></form>`
              : html`<span class="grid text-left min-w-0 flex-1"><b class="truncate">${cur}</b><small class="text-mist">보드 ${b.dev.toUpperCase()} · 마지막 기록 ${agoTxt(b.end)}${cp && cp !== b.place ? " · 장소 바꾸는 중" : ""}</small></span>
                <button type="button" class="btn-ghost shrink-0" onClick=${() => { setEditDev(b.dev); setEditPlace(cur); }}><${Icon} name="MapPin" size=${15} />장소 바꾸기</button>`}
          </div>`; })}</div>`}
      <div class="mt-3 flex items-center gap-2 flex-wrap"><a class="btn-ghost" href="/air-setup" target="_blank" rel="noopener"><${Icon} name="Cpu" size=${15} />보드 설치 페이지</a>
        <span class="text-[12.5px] text-mist">컴퓨터에서 열기 · ${location.host}/air-setup</span></div>
      <div class="insight mt-3 text-[13.5px]"><b>야외에서 쓸 때</b>
        <ol class="list-decimal pl-5 mt-1 grid gap-1">
          <li>아이폰 설정 → 개인용 핫스팟 → <b>'다른 사람의 연결 허용'</b>과 <b>'호환성 최대화'</b>를 켜세요.</li>
          <li>보드를 보조배터리에 연결해 켜면, 핫스팟에 붙어서 1분마다 기록을 올려요.</li>
          <li>데이터가 안 터지는 곳에서도 보드에 저장해 뒀다가 다시 연결되면 한꺼번에 올라와요.</li>
          <li>이 화면은 사파리·네이버 등 평소 쓰는 브라우저 그대로 보면 돼요.</li>
        </ol></div>
    </section>

    <section class="glass p-4">
      <h2 class="pill-h mb-3"><${Icon} name="Bell" size=${18} />알림 기준</h2>
      <div class="flex items-center gap-2 flex-wrap"><label for="airThr" class="text-[13px] text-mist">CO₂가 이 값을 넘으면 경고</label>
        <input id="airThr" class="air-thr" type="number" min="400" max="40000" step="50" value=${thr} onChange=${(e) => { const v = +e.target.value || 1000; setThr(v); airCfg.set({ thr: v }); if (pushSt === "on") airPush.current().then((sub) => sub && airPush.save(sub, me, v)).catch(() => {}); }} /><span class="text-[13px] text-mist">ppm</span></div>
      <div class="air-scale">${AIR_LV.map(([lim, l, c], i) => html`<div key=${l} style=${{ background: c }}>${l}<br/>${i === 0 ? "~800" : i === 3 ? "2,000~" : `${AIR_LV[i - 1][0].toLocaleString()}~${lim.toLocaleString()}`}</div>`)}</div>
    
      <div class="air-push mt-3">
        <div class="flex items-center gap-2 flex-wrap"><b class="flex-1 min-w-0 text-[15px]"><${Icon} name="BellRing" size=${17} /> 휴대폰 환기 알림</b>
          ${pushSt === "on" && html`<span class="air-conn on"><i></i>켜짐</span>`}</div>
        <p class="text-[13px] text-mist mt-1">측정 중에 CO₂가 <b>2분 연속</b> 기준(${Number(thr).toLocaleString()}ppm)을 넘으면 앱을 닫아 둬도 알림이 와요. 다시 내려가면 한 번 더 알려 줘요. (30분에 한 번까지)</p>
        ${pushSt === "ios-home" ? html`<ol class="list-decimal pl-5 mt-2 grid gap-1 text-[13.5px]">
            <li>사파리 아래쪽 <b>공유 버튼</b>(네모에 위 화살표)을 누르세요.</li>
            <li><b>홈 화면에 추가</b>를 누르세요.</li>
            <li>홈 화면에 생긴 <b>에코쌤즈</b> 아이콘으로 열고, 여기서 <b>알림 켜기</b>를 누르세요.</li></ol>
            <p class="text-[12.5px] text-mist mt-1">아이폰은 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요. (네이버 앱 안에서는 안 돼요)</p>`
        : pushSt === "unsupported" ? html`<p class="text-[13.5px] mt-2">이 브라우저는 알림을 지원하지 않아요. 크롬·사파리(홈 화면 앱)에서 열어 주세요.</p>`
        : pushSt === "denied" ? html`<p class="text-[13.5px] mt-2">알림이 차단돼 있어요. 휴대폰 <b>설정 → 알림 → 에코쌤즈</b>에서 허용한 뒤 다시 열어 주세요.</p>`
        : pushSt === "on" ? html`<div class="flex gap-2 mt-2 flex-wrap"><button type="button" class="btn-ghost" disabled=${pushBusy} onClick=${pushTest}><${Icon} name="Send" size=${15} />시험 알림 보내기</button>
            <button type="button" class="btn-ghost" disabled=${pushBusy} onClick=${pushOff}><${Icon} name="BellOff" size=${15} />알림 끄기</button></div>`
        : pushSt === "off" ? html`<button type="button" class="btn-save mt-2 w-full air-big" disabled=${pushBusy} onClick=${pushOn}><${Icon} name="Bell" size=${17} />알림 켜기</button>` : ""}
      </div>
    </section>

    ${!isIOS() && html`<section class="glass p-4">
      <button type="button" class="flex items-center gap-2 w-full text-left" onClick=${() => setShowBle(!showBle)} aria-expanded=${showBle}>
        <${Icon} name="Bluetooth" size=${18} /><b class="flex-1">블루투스로 바로 연결 (안드로이드·PC 크롬)</b><${Icon} name=${showBle || on || wait ? "ChevronUp" : "ChevronDown"} size=${18} /></button>
      ${(showBle || on || wait) && html`<div class="mt-3 grid gap-3">
        <p class="text-[13px] text-mist">블루투스 펌웨어(EZ_CO2_Logger)를 올린 보드에만 쓸 수 있어요. 5초 값은 이 기기에, 1분 평균은 팀 기록으로 올라가요.</p>
        <label class="fld"><span class="lbl">측정 장소</span>
          <input class="air-place" type="text" maxlength="30" placeholder="예: 3학년 2반 교실" value=${place} onInput=${(e) => savePlace(e.target.value)} /></label>
        ${AIR.msg && !wait && html`<div class="err" role="alert">${AIR.msg}</div>`}
        ${on || wait ? html`<button type="button" class="btn-ghost" onClick=${() => AIR.disconnect()}><${Icon} name="BluetoothOff" size=${16} />연결 끊기 ${wait ? "· " + (AIR.msg || "연결 중…") : ""}</button>`
          : html`<button type="button" class="btn-save" onClick=${() => AIR.connect()}>보드 연결하고 기록 시작</button>`}
        <button type="button" class="btn-ghost justify-self-start" onClick=${async () => { const rows = (await airRaw.since(0)).sort((a, b) => a.ts - b.ts);
          if (!rows.length) { say("이 기기에 저장된 5초 측정값이 없어요"); return; } saveFile(`공기_5초원본_${ymd(Date.now())}.csv`, airCsv(rows), "text/csv"); }}>
          <${Icon} name="Download" size=${15} />5초 원본 CSV (이 기기)</button>
      </div>`}
    </section>`}

    ${ask && html`<div class="modal-bg" onClick=${() => setAsk(null)}><div class="modal max-w-sm" role="dialog" aria-modal="true" onClick=${(e) => e.stopPropagation()}>
      <p class="text-[15px] mb-4">${ask.place} · ${fmtDay(ask.ts)} 공기 기록을 지울까요? 팀 모두의 화면에서 사라지고 되돌릴 수 없어요.</p>
      <div class="flex justify-end gap-2"><button type="button" class="btn-ghost" onClick=${() => setAsk(null)}>취소</button>
        <button type="button" class="btn-danger" onClick=${() => { if (ask.sess) onDelSess(ask.sess); else { onDelete(ask.ids); ask.ids.forEach((id) => AIR.mine.delete(id)); } setAsk(null); setOpenKey(null); }}>지우기</button></div></div></div>`}
  </div>`;
}

const SHARE = (() => { try { return new URLSearchParams(location.search).has("share"); } catch (e) { return false; } })();
/** 둘러보기: 비밀번호 없이 앱 전체를 보기만 하는 모드 (?share=1 또는 ?view=1) */
const VIEW = (() => { try { const q = new URLSearchParams(location.search); return q.has("share") || q.has("view"); } catch (e) { return false; } })();
const PUB_ID = (() => { try { return new URLSearchParams(location.search).get("p"); } catch (e) { return null; } })();
function App() {
  if (PUB_ID) return html`<${PlantPage} id=${PUB_ID} />`;
  const saved = store.get(LS_SET, {});
  const [settings, setSettings] = useState({ apiKey: saved.apiKey || "", model: saved.model || DEFAULT_MODEL });
  const [auth, setAuth] = useState(() => { if (VIEW) return { name: RESEARCHERS[0].name, guest: true }; store.del("ecossam.v1.auth"); const a = store.get(LS_AUTH, null); return a && (RESEARCHERS.some((r) => r.name === a.name) || a.name === STUDENT.name) ? a : null; });
  const me = auth ? auth.name : RESEARCHERS[0].name;
  const [records, setRecords] = useState([]);
  const recRef = useRef(records); recRef.current = records;
  const [acts, setActs] = useState([]);
  const [actEdit, setActEdit] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [airs, setAirs] = useState([]);
  const [rxs, setRxs] = useState([]);
  const airRef = useRef(airs); airRef.current = airs;
  const [meetEdit, setMeetEdit] = useState(null);
  const [teamSub, setTeamSub] = useState("plants");
  const [showSwitch, setShowSwitch] = useState(false);
  const [saver, setSaver] = useState(null);
  // 새 버전 알림: 앱을 다시 볼 때마다 서버의 빌드 번호와 비교
  const [newVer, setNewVer] = useState(false);
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible" || !window.__BUILD__ || window.__BUILD__.startsWith("__")) return;
      try { const t = await (await fetch("/?v=" + Date.now(), { cache: "no-store" })).text(); const m = t.match(/__BUILD__ = "(\d+)"/);
        if (m && m[1] !== window.__BUILD__) setNewVer(true); } catch (e) {}
    };
    const iv = setInterval(check, 5 * 60 * 1000); document.addEventListener("visibilitychange", check); setTimeout(check, 4000);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", check); };
  }, []);
  useEffect(() => { const fn = (e) => setSaver(e.detail); window.addEventListener("eco-save", fn); return () => window.removeEventListener("eco-save", fn); }, []);
  const depth = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTabS] = useState(() => { const hsh = (location.hash || "").slice(1); return TABS.some((t) => t.id === hsh) ? hsh : "today"; });
  const [weather, setWeather] = useState(null), [wState, setWState] = useState("idle"), [wErr, setWErr] = useState("");
  const [gps, setGps] = useState(null);
  const [follow, setFollow] = useState(false);
  const [draft, setDraft] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState("");
  const lastWx = useRef(null), gpsRef = useRef(null); gpsRef.current = gps;

  const say = (m) => { setToast(m); clearTimeout(say.t); say.t = setTimeout(() => setToast(""), 2600); };
  const setTab = (t) => { if (t === tabRef.current) { window.scrollTo(0, 0); return; } setTabS(t); try { history.pushState(null, "", "#" + t); depth.current++; } catch (e) {} window.scrollTo(0, 0); };
  const tabRef = useRef(tab); tabRef.current = tab;
  const goBack = () => {
    if (depth.current > 0) history.back();
    else if (tab !== "today") { setTabS("today"); try { history.replaceState(null, "", "#today"); } catch (e) {} window.scrollTo(0, 0); }
  };
  const goHome = () => setTab("today");
  useEffect(() => { const fn = () => { const hsh = (location.hash || "").slice(1); depth.current = Math.max(0, depth.current - 1);
      setTabS(TABS.some((t) => t.id === hsh) ? hsh : "today"); window.scrollTo(0, 0); };
    window.addEventListener("popstate", fn); return () => window.removeEventListener("popstate", fn); }, []);

  // 기록 불러오기 (IndexedDB) + 이전 버전 기록 옮기기
  useEffect(() => { (async () => {
    let all = await db.all();
    const old = store.get(LS_OLD, null);
    if (old && Array.isArray(old)) { for (const r of old) { if (!r.sample) await db.put({ mode: "team", ...r }); } store.del(LS_OLD); all = await db.all(); }
    if (!all.length && !store.get("ecossam.v2.seeded", false)) { for (const r of sampleRecords()) await db.put(r); store.set("ecossam.v2.seeded", true); all = await db.all(); }
    all.sort((a, b) => upKey(b) - upKey(a));
    setRecords(all.filter((r) => !r.kind)); setActs(all.filter((r) => r.kind === "activity")); setMeetings(all.filter((r) => r.kind === "meeting")); setAirs(all.filter((r) => r.kind === "air" || r.kind === "air_cfg" || r.kind === "air_sess")); setRxs(all.filter((r) => r.kind === "rx")); setLoaded(true);
    syncNow();
  })(); }, []);

  // ---- 팀 공용 저장소와 맞추기 ----
  const [sync, setSync] = useState({ state: "idle", at: 0, msg: "" });
  const syncing = useRef(false), syncAgain = useRef(false);
  const reloadFromDb = async () => {
    const all = (await db.all()).sort((a, b) => upKey(b) - upKey(a));
    if (!all.filter((r) => !r.sample).length && recRef.current.some((r) => !r.sample)) return; // 저장소가 잠깐 비어 보여도 화면의 기록은 지키기
    setRecords(all.filter((r) => !r.kind)); setActs(all.filter((r) => r.kind === "activity")); setMeetings(all.filter((r) => r.kind === "meeting"));
    // 이 휴대폰이 지금 쓰는 공기 기록은 메모리의 최신본을 우선(동기화 중 덮어쓰기 방지)
    setRxs(all.filter((r) => r.kind === "rx"));
    setAirs(all.filter((r) => r.kind === "air" || r.kind === "air_cfg" || r.kind === "air_sess").map((a) => { const m = AIR.mine.get(a.id); return m && (m.points || []).length > (a.points || []).length ? m : a; }));
  };
  const syncNow = async () => {
    if (syncing.current) { syncAgain.current = true; return; }
    syncing.current = true; setSync((x) => ({ ...x, state: "syncing" }));
    try {
      const dq = store.get(LS_DELQ, []);
      if (dq.length) { await cloud.upsert(dq.map((d) => ({ id: d.id, kind: d.kind || "plant", deleted: true, data: {} }))); store.set(LS_DELQ, []); }
      const up = (await db.all()).filter((r) => !r.sample && (r._dirty || !r._synced));
      for (let i = 0; i < up.length; i += 2) {
        const cl = await Promise.all(up.slice(i, i + 2).map(toCloudItem));
        await cloud.upsert(cl.map((o) => ({ id: o.id, kind: o.kind || "plant", author: o.researcher || null, ts: o.ts || null, data: o, deleted: false })));
        for (const o of cl) await db.put({ ...o, _synced: true });
      }
      let since = store.get(LS_SINCE, ""), got = 0;
      for (let guard = 0; guard < 40; guard++) {
        const rows = await cloud.pull(since);
        for (const row of rows) {
          if (row.deleted) await db.del(row.id); else if (row.data && row.data.id) await db.put({ ...row.data, _synced: true });
          since = row.updated_at; got++;
        }
        store.set(LS_SINCE, since);
        if (rows.length < 500) break;
      }
      await reloadFromDb();
      setSync({ state: "ok", at: Date.now(), msg: "", up: up.length, got });
      migrateFrames();
    } catch (e) {
      setSync({ state: navigator.onLine === false ? "offline" : "error", at: Date.now(), msg: String((e && e.message) || e).slice(0, 160) });
    } finally {
      syncing.current = false;
      if (syncAgain.current) { syncAgain.current = false; setTimeout(syncNow, 400); }
    }
  };
  useEffect(() => {
    const vis = () => { if (document.visibilityState === "visible") syncNow(); };
    const iv = setInterval(() => { if (document.visibilityState === "visible") syncNow(); }, 25000);
    const iv2 = setInterval(() => { if (document.visibilityState === "visible" && tabRef.current === "air") syncNow(); }, 15000);
    document.addEventListener("visibilitychange", vis); window.addEventListener("online", syncNow);
    return () => { clearInterval(iv); clearInterval(iv2); document.removeEventListener("visibilitychange", vis); window.removeEventListener("online", syncNow); };
  }, []);
  const putLocal = (item) => db.put({ ...item, _dirty: true });
  // 예전 사진을 새 프레임(식재·자생 테두리)으로 다시 찍기 — 원본(raw)이 있는 식물 기록만, 한 번에 하나씩
  const migrating = useRef(false);
  const migrateFrames = async () => {
    if (migrating.current) return; migrating.current = true;
    try {
      const todo = (await db.all()).filter((r) => !r.kind && !r.sample && r.raw && (r.frameV || 0) < FRAME_V);
      let n = 0;
      for (const r of todo) {
        const origin = r.origin != null && r.origin !== "" ? r.origin : (ORIGIN_SEED[r.id] || "");
        try {
          const photo = await EM.composeFrame(r.raw, { origin, mode: r.mode, researcher: r.researcher, ts: r.ts, name: r.koreanName || "", sci: r.scientificName || "", place: r.place || MODES[r.mode].place });
          await db.put({ ...r, origin, photo, frameV: FRAME_V, _dirty: true }); n++;
        } catch (e) {}
      }
      if (n) { await reloadFromDb(); say(`사진 ${n}장에 식재·자생 테두리를 새로 입혔어요`); setTimeout(syncNow, 300); }
    } finally { migrating.current = false; }
  };
  const putRx = async (it) => { setRxs((xs) => [it, ...xs.filter((x) => x.id !== it.id)]); await putLocal(it); setTimeout(syncNow, 200); };
  const delRx = async (it) => { await db.del(it.id); delCloud(it.id, "rx"); setTimeout(syncNow, 200); setRxs((xs) => xs.filter((x) => x.id !== it.id)); say("처방을 지웠어요"); };
  const delCloud = (id, kind) => { const q = store.get(LS_DELQ, []); q.push({ id, kind }); store.set(LS_DELQ, q); };
  // 공기 탐사: 1분 평균 기록을 저장하고 팀 저장소로 올리기
  const airSyncT = useRef(null);
  AIR.hooks.me = me;
  AIR.hooks.getItem = (id) => airRef.current.find((a) => a.id === id) || null;
  AIR.hooks.save = async (item) => {
    setAirs((as) => [item, ...as.filter((a) => a.id !== item.id)]);
    await putLocal(item);
    clearTimeout(airSyncT.current); airSyncT.current = setTimeout(syncNow, 1500);
  };
  const deleteAir = async (ids) => { for (const id of ids) { await db.del(id); delCloud(id, "air"); } setTimeout(syncNow, 200); setAirs((as) => as.filter((a) => !ids.includes(a.id))); say("공기 기록을 지웠어요"); };
  const saveAirCfg = async (dev, place) => { const it = { id: "air_cfg_" + dev, kind: "air_cfg", dev, place, researcher: me, ts: Date.now() };
    setAirs((as) => [it, ...as.filter((a) => a.id !== it.id)]); await putLocal(it); setTimeout(syncNow, 200); };
  const putAir = async (it) => { setAirs((as) => [it, ...as.filter((a) => a.id !== it.id)]); await putLocal(it); setTimeout(syncNow, 200); };
  // 측정 시작: 장소를 보드에 알려 주고(보드 기록 이름표), 측정 구간(air_sess)을 새로 만들어요
  const startAirSess = async (dev, place, extra = {}) => { const t = Date.now();
    for (const o of airRef.current.filter((a) => a.kind === "air_sess" && a.dev === dev && !a.end)) await putAir({ ...o, end: t, ts: t });
    await saveAirCfg(dev, place);
    await putAir({ id: `air_sess_${dev}_${t}`, kind: "air_sess", dev, place, start: t, end: null, researcher: me, ts: t, ...extra }); say(`'${place}' 측정을 시작했어요`); };
  const stopAirSess = async (s) => { const t = Date.now(); await putAir({ ...s, end: t, ts: t }); say(`'${s.place}' 측정을 끝냈어요`); };
  const renameAirSess = async (s, place) => { await putAir({ ...s, place, ts: Date.now() }); say(`장소 이름을 '${place}'로 고쳤어요`); };
  const delAirSess = async (s) => { await db.del(s.id); delCloud(s.id, "air_sess"); setTimeout(syncNow, 200); setAirs((as) => as.filter((a) => a.id !== s.id)); say("측정 기록을 지웠어요"); };

  const loadWx = useCallback(async (lat, lng, fromGps) => {
    setWState("loading");
    try { const w = await fetchWeather(lat, lng); setWeather(w); setWState("ok"); lastWx.current = { lat, lng, t: Date.now(), gps: !!fromGps }; }
    catch (e) { setWState("error"); setWErr(e.name === "AbortError" ? "기상 서버가 응답하지 않아요. 잠시 뒤 새로 고침을 눌러 주세요." : "기상 정보를 불러오지 못했어요. 인터넷 연결을 확인하세요."); }
  }, []);
  // 처음엔 내 우리 동네 기준, GPS가 잡히면 현재 위치 기준
  useEffect(() => { if (!auth) return; const hm = getHome(auth.name); loadWx(hm.lat, hm.lng, false); }, [auth && auth.name]);
  useEffect(() => {
    if (!navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition((q) => setGps({ lat: q.coords.latitude, lng: q.coords.longitude, accuracy: q.coords.accuracy }),
      () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(id);
  }, []);
  useEffect(() => {
    if (!gps) return; const L0 = lastWx.current;
    const moved = !L0 || !L0.gps || Math.hypot((gps.lat - L0.lat) * 111000, (gps.lng - L0.lng) * 88000) > 500;
    if (moved || Date.now() - L0.t > 600000) loadWx(gps.lat, gps.lng, true);
  }, [gps]);
  useEffect(() => { const t = setInterval(() => { const q = gpsRef.current; if (q) loadWx(q.lat, q.lng, true); else { const hm = getHome(me); loadWx(hm.lat, hm.lng, false); } }, 600000); return () => clearInterval(t); }, [me]);

  const login = (name, group) => { const a = { name, at: Date.now(), ...(group ? { group } : {}) }; store.set(LS_AUTH, a); setAuth(a); setTab("today"); };
  const logout = () => { store.del(LS_AUTH); setAuth(null); setDraft(null); setOpenId(null); setActEdit(null); setMeetEdit(null); window.scrollTo(0, 0); };
  const switchTo = (name) => { const a = { name, at: Date.now() }; store.set(LS_AUTH, a); setAuth(a); setShowSwitch(false); say(`${name} 님으로 바꿨어요`); };
  const saveMeeting = async (m) => {
    await putLocal(m); setTimeout(syncNow, 200);
    setMeetings((ms) => [m, ...ms.filter((x) => x.id !== m.id)].sort((a, b) => b.ts - a.ts)); setMeetEdit(null);
    say("협의회 기록을 저장했어요"); setTeamSub("meetings"); setTab("team");
  };
  const exportMinutes = async (ms) => {
    say("한글 협의록을 만드는 중…");
    try { const blob = await minutesHwpx(ms); saveFile(minutesFileName(ms), blob); say("한글 협의록(.hwpx)을 받았어요"); }
    catch (e) { say(e.message || "한글 파일을 만들지 못했어요"); throw e; }
  };
  useEffect(() => { let live = true;
    fetch(TEAM_AI, { method: "GET" }).then((r) => r.ok ? r.json() : null).then((j) => { if (live && j) setSettings((st) => ({ ...st, team: !!j.configured, plantnet: j.plantnet || "" })); }).catch(() => {});
    return () => { live = false; }; }, []);
  const deleteMeeting = async (id) => { await db.del(id); delCloud(id, "meeting"); setTimeout(syncNow, 200); setMeetings((ms) => ms.filter((m) => m.id !== id)); setMeetEdit(null); say("협의회 기록을 지웠어요"); };
  const addRecord = (mode, spot) => setDraft({ mode, pos: null, spot });
  const onMapPick = useCallback((lat, lng) => { setOpenId(null); setDraft({ mode: "team", pos: { lat, lng, source: "map", accuracy: null } }); }, []);
  const saveRecord = async (rec) => {
    setRecords((rs) => [rec, ...rs]); setDraft(null); // 창부터 닫고, 저장은 뒤에서
    const ok = await putLocal(rec); setTimeout(syncNow, 200);
    say(ok ? `${MODES[rec.mode].label} 기록 저장 · ${rec.koreanName || "식물"}` : "저장 공간이 부족해요. 아카이브에서 백업 후 정리하세요.");
    // 앱 카메라로 찍은 사진은 휴대폰 앨범에 자동으로 남지 않아서, 바로 저장할 수 있게 물어본다
    if (rec.photo && !rec.fromAlbum) setSaver({ items: [{ url: rec.photo, name: `에코쌤즈_${rec.koreanName || "식물"}_${ymd(rec.ts)}_${hm(rec.ts)}.jpg` }], title: "방금 찍은 사진, 앨범에도 남길까요?" });
    setTab(rec.mode === "solo" ? "solo" : "team");
  };
  const saveActs = async (list) => {
    for (const a of list) await putLocal(a); setTimeout(syncNow, 200);
    setActs((as) => { const mm = new Map(as.map((x) => [x.id, x])); list.forEach((a) => mm.set(a.id, a)); return [...mm.values()].sort((a, b) => b.ts - a.ts); });
    setActEdit(null); say(list.length > 1 ? `활동 사진 ${list.length}장을 올렸어요` : "활동 사진을 저장했어요");
  };
  const deleteAct = async (id) => { await db.del(id); delCloud(id, "activity"); setTimeout(syncNow, 200); setActs((as) => as.filter((a) => a.id !== id)); setActEdit(null); say("활동 사진을 지웠어요"); };
  const updateRecord = async (rec, msg) => {
    await putLocal(rec); setTimeout(syncNow, 200);
    setRecords((rs) => rs.map((r) => (r.id === rec.id ? rec : r)).sort((a, b) => upKey(b) - upKey(a))); say(msg || "고쳤어요");
  };
  const updateMany = async (list) => {
    for (const r of list) await putLocal(r); setTimeout(syncNow, 200);
    const mm = new Map(list.map((r) => [r.id, r]));
    setRecords((rs) => rs.map((r) => mm.get(r.id) || r).sort((a, b) => upKey(b) - upKey(a))); say(`iNaturalist 기준으로 ${list.length}건을 고쳤어요`);
  };
  const deleteRecord = async (id) => { await db.del(id); delCloud(id, "plant"); setTimeout(syncNow, 200); setRecords((rs) => rs.filter((r) => r.id !== id)); setOpenId(null); say("기록을 지웠어요"); };
  const clearSamples = async () => { for (const r of records.filter((x) => x.sample)) await db.del(r.id); setRecords((rs) => rs.filter((r) => !r.sample)); say("예시를 지웠어요"); };
  const importJSON = (file) => {
    const rd = new FileReader();
    rd.onload = async (e) => {
      try {
        const arr = JSON.parse(e.target.result); if (!Array.isArray(arr)) throw 0;
        const ok = arr.filter((o) => o && o.id && !o.kind && typeof o.lat === "number" && o.weather && o.model).map((o) => ({ mode: "team", ...o }));
        const okA = arr.filter((o) => o && o.id && o.kind === "activity" && o.photo);
        const okM = arr.filter((o) => o && o.id && o.kind === "meeting");
        for (const o of ok.concat(okA, okM)) await putLocal(o); setTimeout(syncNow, 200);
        const merge = (rs, add) => { const mm = new Map(rs.map((r) => [r.id, r])); add.forEach((o) => mm.set(o.id, o)); return [...mm.values()].sort((a, b) => b.ts - a.ts); };
        setRecords((rs) => merge(rs, ok)); setActs((as) => merge(as, okA)); setMeetings((ms) => merge(ms, okM));
        say(`식물 ${ok.length}건 · 활동 사진 ${okA.length}장 · 협의록 ${okM.length}건을 합쳤어요`);
      } catch (_) { say("합치기 실패: 이 앱에서 보낸 JSON 파일인지 확인하세요"); }
    };
    rd.readAsText(file);
  };

  const RO = () => say("둘러보기에서는 볼 수만 있어요 · 기록은 에코쌤즈 연구원 입장 후");
  const ro = (fn) => (VIEW ? RO : fn);
  if (!auth) return html`<${Gate} onLogin=${login} />`;
  const openRec = records.find((r) => r.id === openId);
  if (auth.name === STUDENT.name) return html`<div class="app tab-is-team">
    <div class="strip"><div class="strip-in">
      <span class="nav-logo"><span class="strip-team">기후행동 실천모임 <b>에코쌤즈</b> × 송그린</span>
        <span class="strip-title"><${Icon} name="School" size=${18} />학교 식물 같이 모으기<small>송그린 탐사대</small></span></span>
      <div class="flex items-center gap-1.5 shrink-0 ml-auto">
        <button type="button" class="nav-out" onClick=${logout}><${Icon} name="LogOut" size=${16} /><span class="nav-lbl">나가기</span></button></div>
    </div></div>
    ${(sync.state === "error" || sync.state === "offline") && html`<button type="button" class="sync-warn" onClick=${syncNow}><${Icon} name="CloudOff" size=${14} />${sync.state === "offline" ? "인터넷 끊김 · 기록은 이 휴대폰에 먼저 저장돼요" : "팀 저장소 연결 안 됨 · 눌러서 다시 맞추기"}</button>`}
    <main class="wrap pb-12 pt-3">
      ${!loaded ? html`<div class="boot" style=${{ minHeight: "30vh" }}>기록을 불러오는 중…</div>`
        : html`<${TeamView} records=${records} meetings=${[]} sub="plants" setSub=${() => {}} onAdd=${addRecord} onOpen=${setOpenId} student=${true} />`}
      <footer class="text-center text-[11px] text-mist leading-relaxed mt-6">기후행동 실천모임 에코쌤즈 × 송그린 · 사진에 친구 얼굴이 나오지 않게 찍어요</footer>
    </main>
    ${draft && html`<${RecordModal} draft=${{ ...draft, mode: "team" }} researcher=${me} weather=${weather} settings=${settings} gps=${gps} student=${true}
      onClose=${() => setDraft(null)} onSave=${(r) => saveRecord({ ...r, mode: "team" })} onOpenSettings=${() => {}} />`}
    ${saver && html`<${PhotoSaver} items=${saver.items} title=${saver.title} onClose=${() => setSaver(null)} />`}
    ${openRec && !draft && html`<${DetailModal} rec=${openRec} me=${me} settings=${settings} student=${true} onClose=${() => setOpenId(null)} onDelete=${deleteRecord} onUpdate=${updateRecord} onOpenSettings=${() => {}} />`}
    ${toast && html`<div class="toast" role="status">${toast}</div>`}
  </div>`;
  const counts = { solo: records.filter((r) => r.mode === "solo" && r.researcher === me).length, team: records.filter((r) => r.mode === "team").length + meetings.length, activity: acts.length };

  return html`<div class=${"app tab-is-" + tab}>
    <${NavBar} tab=${tab} name=${me} canBack=${depth.current > 0 || tab !== "today"} onBack=${goBack} onHome=${goHome}
      onSwitch=${VIEW ? RO : () => setShowSwitch(true)} onSettings=${VIEW ? RO : () => setShowSettings(true)} onLogout=${VIEW ? () => { location.href = "/"; } : logout} hasKey=${aiReady(settings)} />
    ${VIEW && html`<div class="view-band"><${Icon} name="Eye" size=${15} /><span>둘러보기 · 보기만 할 수 있어요</span><a href="/">연구원 입장</a></div>`}
    ${(sync.state === "error" || sync.state === "offline") && html`<button type="button" class="sync-warn" onClick=${syncNow}><${Icon} name="CloudOff" size=${14} />${sync.state === "offline" ? "인터넷 끊김 · 기록은 이 휴대폰에 먼저 저장돼요" : "팀 저장소 연결 안 됨 · 눌러서 다시 맞추기"}</button>`}
    ${tab === "today" && html`<${Hero} />`}
    <main class="wrap pb-28">
      ${!loaded ? html`<div class="boot" style=${{ minHeight: "30vh" }}>기록을 불러오는 중…</div>`
        : tab === "today" ? html`<${TodayView} me=${me} records=${records} airs=${airs} rxs=${rxs} weather=${weather} wState=${wState} wErr=${wErr} gps=${!!gps}
            onRefresh=${() => { const q = gps; if (q) loadWx(q.lat, q.lng, true); else { const hm = getHome(me); loadWx(hm.lat, hm.lng, false); } }} onAdd=${ro(addRecord)} onOpen=${setOpenId} goTab=${setTab}
            meetings=${meetings} onAddMeeting=${ro(() => setMeetEdit({ isNew: true }))} onMeetings=${() => { setTeamSub("meetings"); setTab("team"); }} />`
        : tab === "solo" ? html`<${SoloView} me=${me} records=${records} gps=${gps} onAdd=${ro(addRecord)} onOpen=${setOpenId} say=${say} />`
        : tab === "team" ? html`<${TeamView} records=${records} meetings=${meetings} sub=${teamSub} setSub=${setTeamSub} onAdd=${ro(addRecord)} onOpen=${setOpenId}
            onAddMeeting=${ro(() => setMeetEdit({ isNew: true }))} onOpenMeeting=${(m) => setMeetEdit(m)} onExportMinutes=${exportMinutes} />`
        : tab === "air" ? html`<${AirView} me=${me} airs=${airs} onDelete=${ro(deleteAir)} onSaveCfg=${ro(saveAirCfg)} onStart=${ro(startAirSess)} onStop=${ro(stopAirSess)} onDelSess=${ro(delAirSess)} onRenameSess=${ro(renameAirSess)} say=${say} readOnly=${VIEW} />`
        : tab === "rx" ? html`<${DiagView} me=${me} records=${records} airs=${airs} rxs=${rxs} onSaveRx=${ro(putRx)} onDelRx=${ro(delRx)} onOpen=${setOpenId} say=${say} readOnly=${VIEW} onUpdateMany=${VIEW ? undefined : updateMany} />`
        : tab === "activity" ? html`<${ActivityView} me=${me} acts=${acts} onAdd=${() => setActEdit({ isNew: true })} onOpen=${(a) => setActEdit(a)} />`
        : tab === "map" ? html`<${MapView} records=${records} gps=${gps} follow=${follow} setFollow=${setFollow} onMapPick=${VIEW ? () => {} : onMapPick} onOpen=${setOpenId} openId=${openId} />`
        : html`<${ArchiveView} records=${records} acts=${acts} meetings=${meetings} onOpen=${setOpenId} onOpenAct=${(a) => setActEdit(a)} onOpenMeeting=${(m) => setMeetEdit(m)} onClearSamples=${ro(clearSamples)} onImport=${ro(importJSON)} sync=${sync} onSync=${syncNow} />`}
      <footer class="text-center text-[11px] text-mist leading-relaxed mt-6">기후행동 실천모임 에코쌤즈 · 이정연 · 신민화 · 이귀리 · 정종화<br/>기상 Open-Meteo · 지도 © Esri 위성사진, OpenStreetMap · 탄소 고정 값은 대표 계수 기반 추정치</footer>
    </main>
    <${TabBar} tab=${tab} setTab=${setTab} counts=${counts} />
    ${draft && html`<${RecordModal} draft=${draft} researcher=${me} weather=${weather} settings=${settings} gps=${gps}
      onClose=${() => setDraft(null)} onSave=${saveRecord} onOpenSettings=${() => setShowSettings(true)} />`}
    ${meetEdit && html`<${MeetingModal} me=${me} item=${meetEdit.isNew ? null : meetEdit} settings=${settings} onClose=${() => setMeetEdit(null)} onSave=${ro(saveMeeting)} onDelete=${ro(deleteMeeting)}
      onExport=${exportMinutes} onOpenSettings=${() => setShowSettings(true)} />`}
    ${newVer && html`<button type="button" class="new-ver" onClick=${() => location.reload()}><${Icon} name="RefreshCw" size=${16} />새 버전이 나왔어요 · 눌러서 새로고침</button>`}
    ${saver && html`<${PhotoSaver} items=${saver.items} title=${saver.title} onClose=${() => setSaver(null)} />`}
    ${showSwitch && html`<${SwitchModal} me=${me} onPick=${switchTo} onClose=${() => setShowSwitch(false)} />`}
    ${actEdit && html`<${ActivityModal} me=${me} item=${actEdit.isNew ? null : actEdit} onClose=${() => setActEdit(null)} onSave=${ro(saveActs)} onDelete=${ro(deleteAct)} />`}
    ${openRec && !draft && html`<${DetailModal} rec=${openRec} me=${me} settings=${settings} readOnly=${VIEW} onClose=${() => setOpenId(null)} onDelete=${ro(deleteRecord)} onUpdate=${ro(updateRecord)} onOpenSettings=${VIEW ? RO : () => setShowSettings(true)} />`}
    ${showSettings && html`<${SettingsModal} settings=${settings} onClose=${() => setShowSettings(false)}
      onSave=${(s) => { setSettings(s); store.set(LS_SET, { ...store.get(LS_SET, {}), apiKey: s.apiKey, model: s.model }); setShowSettings(false); say(s.apiKey ? "AI 설정을 저장했어요" : "API 키를 지웠어요"); }} />`}
    ${toast && html`<div class="toast" role="status">${toast}</div>`}
  </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
