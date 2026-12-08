# AI 상세페이지 스튜디오

사진과 상품 정보만 넣으면 AI가 스마트스토어·쿠팡용 **860px 상세페이지**를 디자인해 주는 Windows 프로그램입니다.

## 주요 기능

- **카테고리별 구성**: 패션·뷰티·식품·건강기능식품·리빙·디지털·유아·반려동물·스포츠 등 카테고리에 맞춘 섹션 구성과 필수 안내 문구
- **AI 문구 생성 (Claude)**: 상품 정보와 사진을 보고 메인 카피부터 FAQ까지 작성하고, 사진을 섹션에 배치합니다
  - 없는 후기·수치·인증은 만들지 않도록 설계되어 있고, 화장품법·식품표시광고법 등 카테고리별 주의사항이 반영됩니다
  - 모델이 혼잡할 때는 서버가 자동으로 대체 모델을 사용합니다 (fallbacks)
- **디자인**: 테마 7종, 폰트 조합 7종 (모두 상업적 이용 가능한 SIL OFL 폰트 내장), 포인트 컬러, 가독성(글자 크기) 3단계
- **편집**: 미리보기에서 섹션 클릭 → 바로 편집, 섹션 추가·복제·숨기기·순서 변경, 사진 초점 지정
- **내보내기**: 섹션별 JPG(860px / 1720px) + 전체 한 장. 섹션 중간이 잘리지 않습니다
- **자동 업데이트**: 실행 시 GitHub Releases에서 새 버전을 확인하고, 버튼 한 번으로 받아서 설치합니다

## 사용 방법

1. [Releases](https://github.com/bakcodestudio/ai-detailpage-studio/releases)에서 `AI-Detailpage-Studio-Setup-x.y.z.exe`를 받아 설치합니다.
   - 코드 서명이 없는 설치 파일이라 Windows SmartScreen 경고가 뜰 수 있습니다: **추가 정보 → 실행**
2. 설정(⚙)에 Anthropic API 키를 넣습니다. [Claude Console](https://console.anthropic.com/settings/keys)에서 발급할 수 있고, 사용한 만큼 본인 계정에 청구됩니다. 키 없이도 기본 문구로 만들 수 있습니다.
3. 카테고리 → 상품 정보 → 사진 → **AI로 상세페이지 만들기** → 다듬기 → **이미지 내보내기**

## 개발

```powershell
npm install
npm start          # 실행
npm run dist       # 설치 파일 만들기 (dist/)
```

## 새 버전 배포 (자동 업데이트)

```powershell
npm version patch          # 1.0.0 → 1.0.1, 태그 v1.0.1 생성
git push --follow-tags     # GitHub Actions가 설치 파일을 빌드해 Releases에 올림
```

설치된 프로그램은 다음 실행 때 새 버전을 알려 줍니다.

## 라이선스

- 폰트: Pretendard, Noto Serif/Sans KR, 나눔명조, 고운바탕, 고운돋움, 검은고딕(Black Han Sans), 도현, Cormorant Garamond, Playfair Display, Montserrat — 모두 SIL Open Font License 1.1
