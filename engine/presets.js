/* 기본 제공 프리미엄 템플릿. 문구는 어떤 상품에도 맞게 바꿔 쓰는 견본이며,
   사진 번호(image)는 '사진 슬롯'입니다. 사진이 부족하면 미리보기에만 자리가 표시되고 내보낼 때는 빠집니다. */
(function (root) {
  const C = {
    hero: { layout: "cover", eyebrow: "PREMIUM COLLECTION", title: "공간의 품격을\n완성하는 단 하나", subtitle: "오래 바라볼수록 더 깊어지는\n프리미엄 컬렉션을 소개합니다", image: 0 },
    intro: { label: "BRAND STORY", title: "좋은 것은\n**시간이 증명합니다**", body: "유행처럼 스쳐 지나가는 것이 아니라\n매일 곁에 두고 오래 아끼게 되는 것.\n작은 디테일 하나까지 타협하지 않고\n처음부터 다시 생각했습니다.", image: 1 },
    full1: { height: "tall", caption: "Crafted for everyday moments", image: 2 },
    ch1: { tone: "dark", no: "01", label: "CHAPTER ONE", title: "선택의 기준이\n달라집니다", body: "보기 좋은 것을 넘어, 오래도록 만족스러운 것.\n그 기준으로 모든 과정을 설계했습니다." },
    points: { label: "WHY US", title: "이 상품을 선택해야 하는\n**네 가지 이유**", items: [
      { title: "검증된 소재", desc: "오래 사용해도 변함없도록\n소재 선택부터 엄격하게 골랐습니다." },
      { title: "섬세한 마감", desc: "눈에 잘 띄지 않는 모서리와 뒷면까지\n하나하나 손으로 다듬었습니다." },
      { title: "공간을 살리는 디자인", desc: "어떤 인테리어에도 자연스럽게 어울리는\n절제된 비율과 컬러." },
      { title: "꼼꼼한 검수와 포장", desc: "출고 전 검수를 거쳐\n받는 순간까지 안전하게 보내드립니다." }] },
    split1: { side: "left", label: "DETAIL 01", title: "보이지 않는 곳까지\n정성을 들였습니다", body: "손이 닿지 않는 뒷면과 모서리까지\n같은 기준으로 마감했습니다.\n완성도는 결국 디테일에서 결정되니까요.", image: 3 },
    split2: { side: "right", label: "DETAIL 02", title: "손끝에 닿는\n완성도", body: "처음 만졌을 때의 매끄러운 감촉,\n오래 사용해도 변하지 않는 견고함.\n직접 느껴 보시면 차이를 아실 거예요.", image: 4 },
    details: { label: "CLOSE UP", title: "가까이 볼수록\n**더 분명한 차이**", image: 5, items: [
      { title: "엣지 마감", desc: "날카롭지 않게\n부드럽게 다듬은 모서리", image: 6 },
      { title: "표면 질감", desc: "빛 반사를 줄인\n고급스러운 표면", image: 7 },
      { title: "견고한 구조", desc: "휘거나 틀어지지 않는\n안정적인 설계", image: 8 }] },
    layers: { label: "STRUCTURE", title: "한 겹 한 겹\n완성도를 쌓았습니다", items: [
      { name: "보호 코팅", desc: "표면을 지켜 주는 마감층" },
      { name: "메인 레이어", desc: "제품의 핵심이 되는 층" },
      { name: "지지 레이어", desc: "형태를 단단하게 잡아 주는 층" },
      { name: "마감 백판", desc: "뒷면까지 깔끔한 마무리" }] },
    keyfacts: { label: "KEY FACTS", title: "숫자로 확인하는\n**확실한 차이**", items: [
      { value: "00", label: "핵심 수치를\n입력하세요" }, { value: "00", label: "검증된 사실만\n적어 주세요" }, { value: "00", label: "예) 두께·용량·\n제작 기간" }] },
    quote: { quote: "가장 좋은 디자인은\n**오래 곁에 두고 싶은** 디자인입니다.", by: "OUR PHILOSOPHY", image: 9 },
    ch2: { tone: "paper", no: "02", label: "CHAPTER TWO", title: "일상에 스며드는\n아름다움", body: "특별한 날뿐 아니라 매일의 평범한 순간까지\n조금 더 아름답게 만들어 드립니다." },
    feat1: { layout: "wide", label: "POINT 01", title: "어떤 공간에 두어도\n**자연스럽게**", body: "과하지 않은 비율과 차분한 톤으로\n거실, 침실, 작업 공간 어디에서나\n공간의 분위기를 한층 높여 줍니다.", bullets: "모던·내추럴·클래식 어떤 인테리어에도\n작은 공간에도 부담 없는 디자인", image: 10 },
    feat2: { layout: "inset", label: "POINT 02", title: "오래 써도\n처음 그대로", body: "쉽게 변색되거나 변형되지 않도록\n내구성을 먼저 생각했습니다.\n관리도 어렵지 않아 오래도록 편하게 사용하실 수 있어요.", bullets: "관리가 쉬운 소재\n변형에 강한 구조\n오래가는 마감", image: 11 },
    scenes: { label: "SCENE", title: "일상의 어느 순간에도\n자연스럽게", items: [
      { title: "거실의 포인트", desc: "가장 오래 머무는 공간을\n특별하게", image: 12 },
      { title: "편안한 침실", desc: "하루의 시작과 끝을\n함께하는", image: 13 },
      { title: "나만의 작업실", desc: "영감을 주는\n작은 갤러리", image: 14 },
      { title: "마음을 전하는 선물", desc: "소중한 사람에게\n오래 남는 선물", image: 15 }] },
    gallery: { label: "GALLERY", title: "디테일까지 완벽하게", images: [16, 17, 18, 19, 20] },
    recommend: { label: "RECOMMEND", title: "이런 분께\n**꼭 추천드려요**", items: "오래 쓸 수 있는 좋은 물건을 찾는 분\n공간에 포인트를 주고 싶은 분\n소중한 사람에게 특별한 선물을 하고 싶은 분\n디테일과 마감까지 꼼꼼히 따지는 분" },
    compare: { label: "COMPARE", title: "무엇이 다른가요?", colA: "우리 상품", colB: "일반 제품", rows: [
      { label: "소재", a: "검증된 프리미엄 소재", b: "일반 소재" }, { label: "마감", a: "모서리·뒷면까지 수작업", b: "기계 마감" },
      { label: "검수", a: "출고 전 전수 검수", b: "샘플 검수" }, { label: "포장", a: "파손 방지 안심 포장", b: "기본 포장" }] },
    options: { label: "OPTION", title: "공간에 맞게\n고르세요", body: "", items: [
      { name: "S 사이즈", desc: "책상·선반 위에\n두기 좋은 크기", image: null }, { name: "M 사이즈", desc: "가장 많이 선택하는\n표준 크기", image: null },
      { name: "L 사이즈", desc: "벽 한 면을 채우는\n존재감", image: null }, { name: "맞춤 제작", desc: "원하는 크기로\n문의해 주세요", image: null }] },
    package: { label: "IN THE BOX", title: "구성품", image: 21, items: [
      { name: "본품", desc: "선택하신 옵션 1개" }, { name: "설치 부속", desc: "바로 사용할 수 있는 기본 부속" },
      { name: "안내서", desc: "사용·관리 방법 안내" }, { name: "안심 포장", desc: "파손 방지 전용 박스" }] },
    steps: { label: "HOW TO", title: "주문부터 받기까지", items: [
      { title: "주문 · 결제", desc: "옵션을 선택하고 주문해 주세요." }, { title: "제작 · 검수", desc: "꼼꼼하게 제작하고 출고 전 한 번 더 확인합니다." },
      { title: "안전 포장 · 출고", desc: "파손되지 않도록 포장해 보내드립니다." }, { title: "수령", desc: "받으신 뒤 문제가 있으면 바로 문의해 주세요." }] },
    spec: { label: "INFORMATION", title: "상품 정보", rows: [
      { k: "상품명", v: "" }, { k: "소재", v: "" }, { k: "사이즈", v: "" }, { k: "구성", v: "" }, { k: "제조국", v: "" }, { k: "A/S 안내", v: "" }], image: null },
    promise: { label: "OUR PROMISE", title: "받는 순간까지\n책임지겠습니다", items: [
      { title: "출고 전 검수", desc: "보내기 전 상품 상태를\n한 번 더 확인합니다." }, { title: "안전한 포장", desc: "파손되지 않도록\n꼼꼼하게 포장합니다." },
      { title: "친절한 응대", desc: "궁금한 점은 언제든\n편하게 문의해 주세요." }, { title: "교환 · 반품", desc: "문제가 있으면 안내에 따라\n빠르게 도와드립니다." }] },
    faq: { label: "FAQ", title: "자주 묻는 질문", items: [
      { q: "배송은 얼마나 걸리나요?", a: "결제 확인 후 영업일 기준으로 출고됩니다. 정확한 일정은 상품 안내를 확인해 주세요." },
      { q: "선물 포장이 가능한가요?", a: "주문 시 요청 사항에 남겨 주시면 확인 후 안내드립니다." },
      { q: "관리는 어떻게 하나요?", a: "부드러운 천으로 가볍게 닦아 주세요. 자세한 방법은 동봉된 안내서를 참고해 주세요." },
      { q: "교환·반품은 어떻게 하나요?", a: "수령 후 7일 이내 고객센터 또는 톡톡 문의로 접수해 주세요." }] },
    outro: { eyebrow: "PREMIUM COLLECTION", title: "오늘의 선택이\n오래도록 기억되도록", body: "당신의 공간에 가장 잘 어울리는\n하나를 만나 보세요.", image: 22 },
    notice: { title: "구매 전 꼭 확인해 주세요", items: "상품 수령 후 7일 이내 교환·반품 신청이 가능합니다.\n단순 변심에 의한 교환·반품 시 왕복 배송비는 구매자 부담입니다.\n모니터 환경에 따라 실제 색상과 약간의 차이가 있을 수 있습니다.\n주문 제작 상품은 제작 시작 후 취소가 어려울 수 있습니다." },
  };
  const T = (k, type) => ({ type, data: JSON.parse(JSON.stringify(C[k])) });

  const PREMIUM = [T("hero", "hero"), T("intro", "intro"), T("ch1", "chapter"), T("points", "points"),
    T("split1", "split"), T("details", "details"), T("layers", "layers"), T("keyfacts", "keyfacts"),
    T("quote", "quote"), T("feat1", "feature"), T("scenes", "scenes"),
    T("gallery", "gallery"), T("recommend", "recommend"), T("package", "package"),
    T("steps", "steps"), T("spec", "spec"), T("promise", "promise"), T("faq", "faq"), T("outro", "outro"), T("notice", "notice")];

  const PRESETS = [
    { id: "premium-gallery", name: "프리미엄 갤러리", desc: "블랙·베이지·골드 · 20개 섹션 · 4.5~5만px(1720px 기준)", category: "living",
      theme: "noir", fontPair: "gallery", palette: {}, scale: 1.1, sections: PREMIUM },
    { id: "editorial-beauty", name: "에디토리얼 뷰티", desc: "누드·로즈 매거진 톤 · 20개 섹션", category: "beauty",
      theme: "blush", fontPair: "editorial", palette: {}, scale: 1.1,
      sections: [T("hero", "hero"), T("intro", "intro"), T("quote", "quote"), T("points", "points"), T("split1", "split"), T("split2", "split"),
        T("details", "details"), T("keyfacts", "keyfacts"), T("ch1", "chapter"), T("feat1", "feature"), T("feat2", "feature"), T("scenes", "scenes"),
        T("gallery", "gallery"), T("recommend", "recommend"), T("steps", "steps"), T("spec", "spec"), T("faq", "faq"), T("promise", "promise"), T("outro", "outro"), T("notice", "notice")] },
    { id: "modern-tech", name: "모던 테크", desc: "차콜·민트 미니멀 · 19개 섹션", category: "digital",
      theme: "tech", fontPair: "plex", palette: {}, scale: 1.1,
      sections: [T("hero", "hero"), T("intro", "intro"), T("keyfacts", "keyfacts"), T("points", "points"), T("ch1", "chapter"), T("split1", "split"),
        T("split2", "split"), T("layers", "layers"), T("details", "details"), T("compare", "compare"), T("feat1", "feature"), T("scenes", "scenes"),
        T("options", "options"), T("package", "package"), T("spec", "spec"), T("faq", "faq"), T("promise", "promise"), T("outro", "outro"), T("notice", "notice")] },
    { id: "natural-living", name: "내추럴 리빙", desc: "크림·올리브 감성 · 18개 섹션", category: "living",
      theme: "natural", fontPair: "poetic", palette: {}, scale: 1.1,
      sections: [T("hero", "hero"), T("intro", "intro"), T("full1", "fullimage"), T("points", "points"), T("quote", "quote"), T("split1", "split"),
        T("split2", "split"), T("feat1", "feature"), T("scenes", "scenes"), T("gallery", "gallery"), T("recommend", "recommend"), T("options", "options"),
        T("steps", "steps"), T("spec", "spec"), T("promise", "promise"), T("faq", "faq"), T("outro", "outro"), T("notice", "notice")] },
  ];
  PRESETS.forEach(p => { p.builtin = true; p.kind = "dptemplate"; p.version = 1; });

  const api = { PRESETS };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
