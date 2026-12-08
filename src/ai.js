/* Claude API: ① 섹션별 문구 생성  ② 레퍼런스 상세페이지 분석 → 새 템플릿
   (구조화 출력 + 서버측 대체 모델 사용) */
const Anthropic = require("@anthropic-ai/sdk");
const { nativeImage } = require("electron");

const MODEL = "claude-opus-5-5";

const S = (props) => ({ type: "object", additionalProperties: false, required: Object.keys(props), properties: props });
const str = { type: "string" };
const int = { type: "integer" };
const arr = (items) => ({ type: "array", items });

/* 모든 섹션이 공유하는 결과 형태 → 앱에서 섹션별로 변환 */
const GENERIC = {
  label: str, title: str, body: str, bullets: arr(str),
  items: arr(S({ title: str, desc: str, value: str })),
  photo: int, photos: arr(int),
};

/* 섹션 종류별로 generic 필드를 어떻게 쓰는지 */
const GUIDE = {
  hero: "label=영문 라벨, title=메인 카피(2줄), body=서브 카피, photo=대표 사진",
  intro: "label, title, body=브랜드 이야기 3~4줄, photo",
  points: "label, title, items=[{title, desc}] 3~4개",
  feature: "label, title, body, bullets=체크포인트 2~4개, photo",
  gallery: "label, title, photos=사진 번호들",
  options: "label, title, body, items=[{title=옵션명, desc}] (옵션 정보가 없으면 빈 배열)",
  spec: "label, title, items=[{title=항목명, desc=내용}] 입력된 스펙만",
  compare: "label, title, items=[{title=비교 항목, desc=우리 상품, value=일반 제품}] (근거가 없으면 빈 배열)",
  steps: "label, title, items=[{title, desc}] 단계",
  faq: "label, title, items=[{title=질문, desc=답변}] 3~4개",
  outro: "label=영문 라벨, title=마지막 한 줄, body, photo",
  notice: "title, bullets=안내 문구들",
  chapter: "label=영문 챕터명, title=장면 전환 카피(2줄), body=한두 줄",
  quote: "label=서명·출처(브랜드명 또는 영문), title=인용 문장(2줄, 철학·약속), photo=배경 사진 또는 -1",
  split: "label, title, body 2~3줄, photo",
  fullimage: "title=짧은 영문 또는 한글 캡션(없어도 됨), photo",
  details: "label, title, photo=큰 사진, items=[{title, desc}] 3개, photos=각 디테일 사진",
  scenes: "label, title, items=[{title=장면, desc}] 4개, photos=각 장면 사진",
  keyfacts: "label, title, items=[{value=숫자·핵심어, desc=설명}] — 입력된 사실의 수치만. 없으면 빈 배열",
  recommend: "label, title, bullets=추천 대상 4개",
  package: "label, title, photo, items=[{title=구성품, desc}] 입력된 구성만",
  promise: "label, title, items=[{title, desc}] 4개 (포장·검수·응대 등 판매자가 지킬 수 있는 일반적 약속, 구체적 기한·수치 금지)",
  layers: "label, title, items=[{title=층 이름, desc}] 위에서부터 (입력된 구조만, 없으면 일반적인 표현)",
};

const RULES = `원칙
- 모바일에서 읽힌다는 전제로 짧고 리듬감 있게. 제목은 2줄 이내, 한 줄은 14자 안팎. 줄바꿈은 \\n.
- 핵심 단어는 **두 개의 별표**로 강조 (섹션당 최대 1곳).
- 영문 라벨은 2~3단어의 짧은 영어 대문자.
- 입력되지 않은 사실은 절대 만들지 마세요: 후기, 판매량, 수상, 인증, 특허, 시험 결과, 수치, 원산지, 성분 함량, 기한.
  정보가 부족하면 감각적인 표현과 사용 장면으로 채우세요.
- "최고", "1위", "100%", "완벽" 같은 최상급·절대 표현, 타사 비방 금지.
- photo/photos 는 첨부 사진 번호(0부터). 쓸 사진이 없으면 photo=-1, photos=[].`;

function toJpegB64(img, maxSide) {
  const { width, height } = img.getSize();
  const k = Math.min(1, maxSide / Math.max(width, height));
  if (k < 1) img = img.resize({ width: Math.round(width * k), height: Math.round(height * k), quality: "good" });
  return img.toJPEG(82).toString("base64");
}
function loadImages(paths, max = 12) {
  const out = [];
  for (const p of paths.slice(0, max)) {
    try { const img = nativeImage.createFromPath(p); if (!img.isEmpty()) out.push(toJpegB64(img, 1024)); } catch {}
  }
  return out;
}

async function call(apiKey, effort, system, content, schema) {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 15 * 60 * 1000 });
  let msg;
  try {
    msg = await client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      output_config: { effort: effort || "medium", format: { type: "json_schema", schema } },
      messages: [{ role: "user", content }],
    }).finalMessage();
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error("API 키가 올바르지 않습니다. 설정에서 키를 다시 확인해 주세요.");
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error("이 API 키로는 모델을 사용할 권한이 없습니다.");
    if (e instanceof Anthropic.RateLimitError) throw new Error("요청이 많아 잠시 제한되었습니다. 1~2분 후 다시 시도해 주세요.");
    if (e instanceof Anthropic.APIConnectionError) throw new Error("인터넷 연결을 확인해 주세요.");
    if (/credit balance/i.test(String(e && e.message))) throw new Error("API 크레딧 잔액이 부족합니다. console.anthropic.com → Settings → Billing에서 크레딧을 충전한 뒤 다시 시도해 주세요. (키는 정상입니다)");
    if (e instanceof Anthropic.InternalServerError || (e && e.status === 529)) throw new Error("AI 서버가 일시적으로 혼잡합니다. 잠시 후 다시 시도해 주세요.");
    if (e instanceof Anthropic.APIError) throw new Error(`AI 서버 오류 (${e.status || "?"}): ${e.message}`);
    throw e;
  }
  if (msg.stop_reason === "refusal") throw new Error("AI가 이 요청은 처리할 수 없다고 응답했습니다. 입력 내용을 확인해 주세요.");
  if (msg.stop_reason === "max_tokens") throw new Error("결과가 너무 길어 중간에 끊겼습니다. 섹션 수를 줄이거나 다시 시도해 주세요.");
  const text = msg.content.filter(b => b.type === "text").map(b => b.text).join("");
  try { return JSON.parse(text); } catch { throw new Error("AI 응답을 해석하지 못했습니다. 다시 시도해 주세요."); }
}

function productInfo(p, category) {
  return [
    `카테고리: ${category.name}`, `카테고리 주의사항: ${category.hint}`,
    `상품명: ${p.name || "(미입력)"}`, p.brand && `브랜드: ${p.brand}`, p.tagline && `한 줄 소개: ${p.tagline}`,
    p.features && `핵심 특징:\n${p.features}`, p.target && `주요 고객: ${p.target}`, p.price && `가격: ${p.price}`,
    p.specs && `상품 정보(스펙):\n${p.specs}`, p.options && `옵션/사이즈:\n${p.options}`, p.notice && `배송·교환 안내:\n${p.notice}`,
    p.extra && `추가 요청: ${p.extra}`, `문구 톤: ${p.tone || "고급스럽게"}`,
  ].filter(Boolean).join("\n");
}

/* ① 현재 섹션 구성 그대로 문구 작성. sections: [{type, name}] (활성 섹션만, 순서대로) */
async function generateCopy({ apiKey, effort, project, category, sections }) {
  const imgs = loadImages((project.images || []).map(i => i.path));
  const list = sections.map((s, i) => `${i + 1}. [${s.type}] ${s.name} — ${GUIDE[s.type] || ""}`).join("\n");
  const content = [{ type: "text", text: `${productInfo(project.product, category)}\n\n섹션 구성 (${sections.length}개, 이 순서·개수 그대로 sections 배열을 채우세요):\n${list}\n\n첨부 사진: ${imgs.length}장 (0번부터). 같은 사진을 여러 번 쓰는 것은 최소화하고, 사진 내용과 문구가 어울리게 배정하세요.` }];
  imgs.forEach((b64, i) => { content.push({ type: "text", text: `사진 ${i}번` }); content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } }); });
  const schema = S({ sections: arr(S(GENERIC)) });
  const system = `당신은 한국 이커머스(네이버 스마트스토어, 쿠팡) 프리미엄 상세페이지 전문 카피라이터이자 아트디렉터입니다.
판매자가 준 상품 정보와 사진으로, 주어진 섹션 구성 각각에 들어갈 문구를 작성합니다.
섹션 사이에 흐름(호기심 → 공감 → 근거 → 확신 → 구매)이 이어지도록 쓰고, 같은 표현을 반복하지 마세요.
${RULES}`;
  const r = await call(apiKey, effort, system, content, schema);
  return { sections: r.sections || [] };
}

/* ② 레퍼런스 분석 → 새 템플릿 (사진·문구·로고는 가져오지 않고 구조와 분위기만) */
async function analyzeReference({ apiKey, effort, tiles, category, product, types, fonts }) {
  const content = [{ type: "text", text:
`아래 이미지는 참고용 상세페이지를 위에서부터 순서대로 자른 화면 ${tiles.length}장입니다.
이 페이지의 구성 흐름, 섹션별 레이아웃, 여백감, 색 체계, 글꼴 분위기를 분석해서
우리 프로그램의 섹션 종류로 '새로운' 템플릿을 설계하세요.

사용 가능한 섹션 종류:
${Object.entries(types).map(([k, v]) => `- ${k}: ${v} / 필드 사용법: ${GUIDE[k]}`).join("\n")}

variant 값: hero=cover|stack, feature=wide|inset, split=left|right, chapter=dark|paper|light, fullimage=tall|wide, 그 외는 빈 문자열.
fontPair 후보: ${fonts.map(f => `${f.id}(${f.name}: ${f.desc})`).join(", ")}
템플릿을 쓸 카테고리: ${category.name}${product && product.name ? ` / 상품: ${product.name}` : ""}` }];
  tiles.forEach((b64, i) => { content.push({ type: "text", text: `화면 ${i + 1}/${tiles.length}` }); content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } }); });

  const hex = { type: "string", description: "#RRGGBB" };
  const schema = S({
    name: str, desc: str, analysis: str,
    fontPair: { type: "string", enum: fonts.map(f => f.id) },
    palette: S({ bg: hex, paper: hex, cream: hex, ink: hex, sub: hex, mute: hex, line: hex, accent: hex, dark: hex, onDark: hex, onDarkSub: hex }),
    sections: arr(S({ type: { type: "string", enum: Object.keys(types) }, variant: str, ...GENERIC })),
  });
  const system = `당신은 상세페이지 아트디렉터입니다. 참고 페이지를 분석해 '구조와 분위기'만 차용한 새 템플릿을 만듭니다.
저작권 원칙 (반드시 지킬 것)
- 참고 페이지의 문장, 슬로건, 브랜드명, 상품명, 로고, 사진, 일러스트를 그대로 옮기지 마세요.
- 모든 문구는 새로 작성한 견본 문구입니다. ${product && product.name ? "입력된 상품에 맞춰" : "어떤 상품에도 바꿔 쓸 수 있게"} 쓰되, 입력되지 않은 사실(수치·인증·후기)은 만들지 마세요.
- 구성 순서와 리듬은 참고하되 섹션 6~30개로 재구성하고, 마지막은 outro → notice 로 끝내세요.
- palette 는 참고 페이지의 색감을 바탕으로 본문 대비 4.5:1 이상이 되게 조정하세요. onDark 는 dark 배경 위 글자색.
- photo/photos 는 사진 '슬롯' 번호입니다. 사진이 필요한 자리마다 0부터 순서대로 새 번호를 매기세요.
- analysis: 참고 페이지의 특징을 3~5줄로 요약 (한국어).
${RULES}`;
  return call(apiKey, effort, system, content, schema);
}

module.exports = { generateCopy, analyzeReference, toJpegB64 };
