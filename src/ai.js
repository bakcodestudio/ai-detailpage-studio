/* Claude API로 상세페이지 문구 생성 (구조화 출력 + 서버측 모델 대체 사용) */
const Anthropic = require("@anthropic-ai/sdk");
const { nativeImage } = require("electron");

const MODEL = "claude-opus-5-5";

const S = (props) => ({ type: "object", additionalProperties: false, required: Object.keys(props), properties: props });
const str = { type: "string" };
const arr = (items) => ({ type: "array", items });

const SCHEMA = S({
  hero: S({ eyebrow: str, title: str, subtitle: str }),
  intro: S({ label: str, title: str, body: str }),
  points: S({ label: str, title: str, items: arr(S({ title: str, desc: str })) }),
  features: arr(S({ label: str, title: str, body: str, bullets: arr(str) })),
  gallery: S({ label: str, title: str }),
  options: S({ label: str, title: str, body: str, items: arr(S({ name: str, desc: str })) }),
  spec: S({ label: str, title: str, rows: arr(S({ k: str, v: str })) }),
  compare: S({ label: str, title: str, colA: str, colB: str, rows: arr(S({ label: str, a: str, b: str })) }),
  steps: S({ label: str, title: str, items: arr(S({ title: str, desc: str })) }),
  faq: S({ label: str, title: str, items: arr(S({ q: str, a: str })) }),
  outro: S({ eyebrow: str, title: str, body: str }),
  notice: S({ title: str, items: arr(str) }),
  photos: S({ hero: { type: "integer" }, intro: { type: "integer" }, outro: { type: "integer" }, features: arr({ type: "integer" }), gallery: arr({ type: "integer" }) }),
});

const SYSTEM = `당신은 한국 이커머스(네이버 스마트스토어, 쿠팡) 상세페이지 전문 카피라이터이자 아트디렉터입니다.
판매자가 준 상품 정보와 사진을 보고, 860px 세로형 상세페이지에 들어갈 문구를 JSON으로 작성합니다.

원칙
- 모바일에서 읽힌다는 전제로 짧고 리듬감 있게. 제목은 2줄 이내, 한 줄은 14자 안팎. 줄바꿈은 \\n 으로.
- 강조하고 싶은 핵심 단어는 **두 개의 별표**로 감싸세요 (섹션당 최대 1곳).
- 영문 라벨(eyebrow, label)은 2~3단어의 짧은 영어 대문자.
- 상품 정보에 없는 사실은 절대 만들지 마세요: 후기, 판매량, 수상, 인증, 특허, 시험 결과, 수치, 원산지, 성분 함량.
  정보가 부족하면 감각적인 표현과 사용 장면으로 채우고, 스펙 표에는 입력된 항목만 넣으세요.
- "최고", "1위", "100%", "완벽 차단" 같은 최상급·절대 표현과 비교 광고성 비방은 쓰지 마세요.
- 비교(compare)는 '일반적인 제품'과의 차이를 입력된 특징 범위 안에서만 쓰세요. 근거가 없으면 rows를 빈 배열로.
- 옵션 정보가 없으면 options.items 는 빈 배열, FAQ는 배송·교환 같은 일반 질문 위주로 3개 내외.
- photos: 사진 번호(0부터)를 각 자리에 배정. 첫 화면(hero)에는 가장 임팩트 있는 대표 사진, 없으면 -1.
  features 배열 길이는 features 문구 수와 같게, gallery는 남는 사진들(최대 6장). 사진 내용과 문구가 어울리게 배정하세요.`;

function loadImages(paths) {
  const out = [];
  for (const p of paths.slice(0, 10)) {
    try {
      let img = nativeImage.createFromPath(p);
      if (img.isEmpty()) continue;
      const { width, height } = img.getSize();
      const k = Math.min(1, 1024 / Math.max(width, height));
      if (k < 1) img = img.resize({ width: Math.round(width * k), height: Math.round(height * k), quality: "good" });
      out.push(img.toJPEG(82).toString("base64"));
    } catch { /* 읽을 수 없는 사진은 건너뜀 */ }
  }
  return out;
}

async function generateCopy({ apiKey, project, category, sectionNames, effort }) {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 10 * 60 * 1000 });
  const p = project.product;
  const imgs = loadImages((project.images || []).map(i => i.path));
  const featureCount = (project.sections || []).filter(s => s.type === "feature").length || 2;

  const info = [
    `카테고리: ${category.name}`,
    `카테고리 주의사항: ${category.hint}`,
    `상품명: ${p.name || "(미입력)"}`,
    p.brand && `브랜드: ${p.brand}`,
    p.tagline && `한 줄 소개: ${p.tagline}`,
    p.features && `핵심 특징:\n${p.features}`,
    p.target && `주요 고객: ${p.target}`,
    p.price && `가격: ${p.price}`,
    p.specs && `상품 정보(스펙):\n${p.specs}`,
    p.options && `옵션/사이즈:\n${p.options}`,
    p.notice && `배송·교환 안내:\n${p.notice}`,
    p.extra && `추가 요청: ${p.extra}`,
    `문구 톤: ${p.tone || "고급스럽게"}`,
    `섹션 구성: ${sectionNames.join(" → ")}`,
    `features 문구 개수: ${featureCount}개`,
    `첨부 사진: ${imgs.length}장 (아래 순서대로 0번부터)`,
  ].filter(Boolean).join("\n");

  const content = [{ type: "text", text: info }];
  imgs.forEach((b64, i) => {
    content.push({ type: "text", text: `사진 ${i}번` });
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } });
  });

  let msg;
  try {
    msg = await client.beta.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: effort || "medium", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content }],
    }).finalMessage();
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error("API 키가 올바르지 않습니다. 설정에서 키를 다시 확인해 주세요.");
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error("이 API 키로는 모델을 사용할 권한이 없습니다.");
    if (e instanceof Anthropic.RateLimitError) throw new Error("요청이 많아 잠시 제한되었습니다. 1~2분 후 다시 시도해 주세요.");
    if (e instanceof Anthropic.APIConnectionError) throw new Error("인터넷 연결을 확인해 주세요.");
    if (e instanceof Anthropic.APIError) throw new Error(`AI 서버 오류 (${e.status || "?"}): ${e.message}`);
    throw e;
  }

  if (msg.stop_reason === "refusal") throw new Error("AI가 이 상품 정보로는 문구 작성을 거절했습니다. 입력 내용을 확인해 주세요.");
  if (msg.stop_reason === "max_tokens") throw new Error("문구가 너무 길어 중간에 끊겼습니다. 다시 시도해 주세요.");
  const text = msg.content.filter(b => b.type === "text").map(b => b.text).join("");
  try {
    return { result: JSON.parse(text), model: msg.model, usage: msg.usage };
  } catch {
    throw new Error("AI 응답을 해석하지 못했습니다. 다시 시도해 주세요.");
  }
}

module.exports = { generateCopy };
