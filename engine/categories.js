/* 카테고리: 추천 디자인 + 섹션 구성 + 필수 안내 + AI 작성 시 주의사항 */
(function (root) {
  const BASE_NOTICE = [
    "상품 수령 후 7일 이내 교환·반품 신청이 가능합니다.",
    "단순 변심에 의한 교환·반품 시 왕복 배송비는 구매자 부담입니다.",
    "모니터 환경에 따라 실제 색상과 약간의 차이가 있을 수 있습니다.",
  ];

  const CATEGORIES = [
    { id: "fashion", name: "패션·잡화", en: "NEW COLLECTION", theme: "noir", font: "gallery",
      sections: ["hero", "intro", "points", "feature", "feature", "gallery", "options", "spec", "outro", "notice"],
      steps: "세탁·보관 방법", notice: [...BASE_NOTICE, "착용 흔적, 택 제거, 세탁 후에는 교환·반품이 어렵습니다."],
      hint: "소재, 핏, 실측 사이즈, 세탁 방법을 구체적으로. 착용감을 감각적으로 묘사." },
    { id: "beauty", name: "뷰티·화장품", en: "SKIN CARE", theme: "blush", font: "soft",
      sections: ["hero", "intro", "points", "feature", "feature", "steps", "spec", "faq", "outro", "notice"],
      steps: "사용 방법", notice: [...BASE_NOTICE, "피부에 이상이 있는 경우 사용을 중지하고 전문의와 상담하세요.", "개봉 후에는 교환·반품이 어렵습니다."],
      hint: "화장품법: 질병 치료·예방, 의약품 오인 표현 금지. 미백·주름개선 등 기능성은 심사(보고)받은 제품만 표기. '100% 효과', '부작용 없음' 금지." },
    { id: "food", name: "식품", en: "FRESH FROM ORIGIN", theme: "fresh", font: "classic",
      sections: ["hero", "intro", "points", "feature", "gallery", "steps", "spec", "faq", "outro", "notice"],
      steps: "맛있게 즐기는 법", notice: [...BASE_NOTICE.slice(1), "신선식품 특성상 단순 변심에 의한 반품은 어렵습니다.", "수령 즉시 상품 상태를 확인하시고 이상이 있으면 사진과 함께 문의해 주세요."],
      hint: "식품표시광고법: 질병 예방·치료 효능, 건강기능식품 오인 표현 금지. 원산지·원재료는 입력된 정보만 사용. 맛·식감·산지 이야기를 감각적으로." },
    { id: "health", name: "건강기능식품", en: "DAILY WELLNESS", theme: "royal", font: "modern",
      sections: ["hero", "intro", "points", "feature", "spec", "steps", "faq", "outro", "notice"],
      steps: "섭취 방법", notice: [...BASE_NOTICE.slice(1), "본 제품은 질병의 예방 및 치료를 위한 의약품이 아닙니다.", "특이체질, 알레르기 체질, 임산부는 섭취 전 전문가와 상담하세요."],
      hint: "건강기능식품 표시광고는 사전 자율심의 대상. 식약처가 인정한 기능성 문구만 그대로 사용하고, 입력되지 않은 기능성·수치는 절대 만들지 말 것." },
    { id: "living", name: "리빙·인테리어", en: "LIVING OBJECT", theme: "natural", font: "poetic",
      sections: ["hero", "intro", "points", "feature", "feature", "gallery", "options", "spec", "steps", "outro", "notice"],
      steps: "관리 방법", notice: [...BASE_NOTICE, "수작업 공정 특성상 개체마다 미세한 차이가 있을 수 있습니다."],
      hint: "공간에 놓였을 때의 장면을 그리듯 묘사. 소재, 크기, 관리법을 명확히." },
    { id: "digital", name: "디지털·가전", en: "SMART DEVICE", theme: "tech", font: "modern",
      sections: ["hero", "intro", "points", "feature", "feature", "compare", "spec", "faq", "outro", "notice"],
      steps: "사용 방법", notice: [...BASE_NOTICE, "포장 개봉 및 제품 사용 후에는 교환·반품이 제한될 수 있습니다."],
      hint: "스펙은 입력된 수치만 사용. KC 인증 번호가 있으면 상품 정보에 표기. 기술 용어는 쉬운 말로 풀어서." },
    { id: "kids", name: "유아·키즈", en: "LITTLE MOMENTS", theme: "blush", font: "soft",
      sections: ["hero", "intro", "points", "feature", "feature", "spec", "steps", "faq", "outro", "notice"],
      steps: "사용 방법", notice: [...BASE_NOTICE, "어린이제품 안전인증(KC) 정보는 상품 정보를 확인해 주세요.", "보호자의 지도 아래 사용해 주세요."],
      hint: "안전성은 입력된 인증·시험 결과만 언급. 부모의 걱정을 덜어주는 따뜻한 톤." },
    { id: "pet", name: "반려동물", en: "FOR YOUR BUDDY", theme: "natural", font: "soft",
      sections: ["hero", "intro", "points", "feature", "gallery", "spec", "steps", "faq", "outro", "notice"],
      steps: "급여·사용 방법", notice: [...BASE_NOTICE, "반려동물의 체질에 따라 반응이 다를 수 있습니다."],
      hint: "사료·간식이면 질병 치료 효능 표현 금지. 보호자 시점의 공감 톤." },
    { id: "sports", name: "스포츠·레저", en: "MOVE BETTER", theme: "tech", font: "impact",
      sections: ["hero", "intro", "points", "feature", "feature", "gallery", "options", "spec", "outro", "notice"],
      steps: "사용 방법", notice: BASE_NOTICE,
      hint: "활동 장면이 떠오르는 역동적인 문장. 기능은 입력된 사실만." },
    { id: "etc", name: "기타", en: "SPECIAL EDITION", theme: "minimal", font: "modern",
      sections: ["hero", "intro", "points", "feature", "feature", "gallery", "spec", "faq", "outro", "notice"],
      steps: "이용 방법", notice: BASE_NOTICE,
      hint: "상품의 핵심 가치를 명확하게." },
  ];

  const TONES = ["고급스럽게", "친근하게", "전문적으로", "감성적으로", "간결하고 힘있게"];

  const api = { CATEGORIES, TONES };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
