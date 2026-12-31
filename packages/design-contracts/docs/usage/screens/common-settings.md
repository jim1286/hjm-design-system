# 앱 설정

- 단계: 화면
- 상태: 배포
- 지원: Web · Native
- 적용: 구성 API 지침 참조
- 검토일: 2026-12-31
- 근거: [반복 화면 조합](../../screen-patterns.md); 공통 API와 실제 Web·Native 예제의 슬롯·상태를 대조해 중복 조립 방지. 2026-10-06 사용자 승인으로 스토리북 배포(이전 `실험/화면/공통 화면/설정`, [승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정))
- 스토리북: `배포/화면/설정/앱 설정`

공통 구조·배치·상태·배지의 소유권은 [화면과 구성 선택](../SELECTION.md#소유권)을 따른다. 앱은 데이터·문구·브랜드·추가 기능을 공개 슬롯과 콜백으로 연결한다. 아래 코드 골격을 앱별 기본 구조 복제의 근거로 사용하지 않는다. 전용 화면 API가 없는 제품 콘텐츠는 `ScreenLayout`의 본문에 HJM 구성을 연결한다.

## 목적

SettingsScreen을 사용해 설정 흐름을 구성한다. 제품이 데이터·권한·서버 확정·문구를 공급하며, 예제의 메모리 저장을 운영 저장으로 취급하지 않는다.

## 영역 구조

```text
host: 남은 높이·safe area·키보드
└─ 제목 → 설정 그룹(이름 → 행 카드 → 캡션·안내)
```

| 영역 | 컴포넌트 | 위치 | 크기·간격 |
| --- | --- | --- | --- |
| 바깥 틀 | SettingsScreen | route 본문 | [API 배치 규칙](../components/settings-screen.md#배치), host 남은 높이 |
| 내용 | 공개 슬롯 | 제목 → 계정 그룹 → 나머지 그룹 | 화면 recipe의 sectionGap·itemGap; 슬롯 안은 각 지침 토큰 |
| 상태 | state 또는 해당 API 상태 | 본문 자리·비차단 notice | 입력 중 실패는 본문 높이와 초안을 유지 |

## 설정 그룹 표준 (2026-10-25)

2026-10-25 사용자 지시로 정했다. 같은 날 Spint·BurnTok·Utilverse 설정을 나란히 보니 그룹 이름과 순서가 앱마다 달랐다
("앱 설정" 한 묶음, "언어" 묶음 안의 "언어" 행 하나, 계정이 맨 아래 등). 행 아이콘 유무도 서로 달랐다.
모든 앱·웹의 설정 화면은 아래 그룹 id·이름·순서를 쓴다.
해당 항목이 없는 그룹은 생략한다. 순서를 바꾸거나 이름을 제품마다 바꾸지 않는다.

| 순서 | 섹션 `id` | 이름(ko / en) | 넣는 것 |
| --- | --- | --- | --- |
| 1 | `account` | 계정 / Account | 내 프로필 입구·닉네임·프로필 사진·연결한 계정. 손님이면 로그인 행 하나 |
| 2 | `display` | 화면 / Display | 화면 모드 → 언어 → 그 밖의 표시 설정(홈 화면 테마, 글자 방향 등). 언어도 여기 둔다 |
| 3 | `sound` | 소리와 진동 / Sound & haptics | 효과음·진동. 없으면 생략 |
| 4 | `notifications` | 알림 / Notifications | 푸시 알림, 알림 종류 설정, 알림함 입구 |
| 5 | `privacy` | 개인정보 / Privacy | 사용 통계 보내기, 광고 개인정보 선택, 차단한 사용자 |
| 6 | `support` | 도움과 약관 / Help & legal | 문의·문제 알리기, 개인정보처리방침, 이용약관, 오픈소스 라이선스 |
| 7 | `account-actions` | 계정 관리 / Account actions | 로그아웃, 계정 삭제. 항상 맨 끝의 별도 묶음이다(파괴 행동 규칙) |

- **그룹마다 카드 하나(2026-12-31 사용자 지시, 다에리 설정 구성).** 행은 `SettingsScreen` 섹션의 `rows`로 넘긴다(미게시. 게시 전에는 `children`에 `List`를 둔다). 이동 행은 `trailingAccessory="disclosure"`, 내 사진·이름은 별도 블록이 아니라 `account` 카드의 첫 행이다. 누를 수 없는 버전은 모든 그룹 뒤 화면 맨 끝의 캡션(`footnote`)이다. 로그아웃과 계정 삭제는 `account-actions` 카드 하나에 함께 두고 삭제만 `danger`로 구분한다. 화면이 프로필 자체인 앱은 `profile` 슬롯을 계속 쓸 수 있다.
- **바탕은 카드와 구분된다(2026-12-31 사용자 지시 "배경색도 대비가 있게").** 흰 바탕 테마는 옅은 브랜드 색조, 바탕이 이미 다른 테마는 그 색을 쓴다. 중립 회색은 쓰지 않는다.
- **그룹 이름과 행 이름을 겹치지 않는다.** "언어" 그룹 안의 "언어" 행처럼 한 행만 담는 같은 이름 그룹을 만들지 않는다. 그래서 언어와 화면 모드는 `display` 하나에 둔다.
- **"앱 설정"처럼 내용을 말하지 않는 묶음 이름을 쓰지 않는다.** 위 표의 그룹으로 나눈다.
- **행 시작 아이콘:** 선택 행(ChoiceRow)과 이동 행(ListRow)은 같은 그룹 안에서 모두 시작 아이콘을 둔다. 아이콘 크기·색은 `listRowRecipe.trailing.glyph`와 `iconColor`를 쓴다. 켜고 끄는 행도 이웃 행에 아이콘이 있으면 같이 둔다. 이때는 `ListRow`(아이콘·제목·설명)의 `trailing`에 `labelVisibility="hidden"`인 `Switch`를 넣는다. `Switch presentation="row"`는 스위치만 모인 그룹에 쓴다. 이웃 `ListRow`와 제목 크기·위아래 여백·글자 시작 자리가 달라 한 그룹에 섞으면 어긋난다(2026-12-24 비행중 설정). 한 그룹 안에서 아이콘 있는 행과 없는 행을 섞지 않는다.
- **색 판 아이콘(개발 소스·미게시, 2026-12-07):** iOS 설정처럼 행마다 다른 평면색 판 위 흰 아이콘을 쓰는 제품은 ListRow `leadingIcon`(`presentation: "plate"`, 제품 팔레트의 `color` 하나)으로 그린다. 2026-12-07 사용자 방향("행마다 한 가지 평면색, 그러데이션 없이")에 따라 위의 중성 아이콘 규칙의 예외로 허용한다. 한 그룹 안에서는 모든 행이 판을 갖거나 모두 갖지 않는다. 판 색은 흰 glyph와 3:1 이상 대비가 나는 색만 쓰고, 색이 뜻을 혼자 전하지 않게 행 이름이 의미를 말한다. 그러데이션·그림자·제품이 직접 그린 판은 쓰지 않는다.
- **프로필 탭이 있는 앱:** 내 프로필 탭에서 설정을 여는 앱(Spint·BurnTok)도 같은 순서를 쓴다. `account` 그룹에는 프로필 화면에서 할 수 없는 항목(닉네임·연결한 계정·사진 지우기)만 남긴다. 사진 변경 자체는 내 사진을 누르는 것으로 한다([Avatar 지침](../components/avatar.md)).
- **문구는 제품이 소유한다.** 그룹 이름은 위 의미를 지키는 제품 i18n 문구이고, 영어 외 언어는 같은 뜻으로 번역한다. `id`는 위 영문 id를 그대로 쓴다.

## 버튼과 행동 위치

| 행동 | 컴포넌트·tone | 위치 | 개수·순서 |
| --- | --- | --- | --- |
| 작업 | SettingsScreen 공개 행동 슬롯 | 스위치만 모인 그룹은 Switch 행 자체로, ListRow와 섞인 그룹은 행 끝 Switch로 토글; 언어·화면 테마는 ChoiceRow 행이 선택 시트를 연다 | 같은 표면에 경쟁하는 primary 하나만 |
| 복구 | Button·secondary | 오류 근처 | 재시도할 대상과 범위를 표시 |

## 상태

| 상태 | 화면 모습 | 행동 |
| --- | --- | --- |
| 기본 | 제목 → 설정 그룹 카드 | 각 공개 콜백을 제품 상태에 연결 |
| 로딩 | 최초 조회는 본문 상태, 저장은 해당 행동 pending | 중복 제출 차단; 성공을 먼저 표시하지 않음 |
| 빈 | 실제 조회 0건 또는 아직 작성하지 않은 상태 안내 | 시작·조건 해제 등 맥락에 맞는 대안 |
| 오류 | 저장 실패는 notice로 알리고 마지막 확인값으로 복구 | 실패 원인과 재시도 경로 제공 |


### 즉시 저장과 일괄 저장 선택

| 상황 | 연결 | 유지·복구 |
| --- | --- | --- |
| 즉시 저장 | 각 Switch 행의 pending·오류 | 실패하면 마지막 확인값으로 복구하고 다른 설정은 유지한다 |
| 일괄 저장 | 하단 저장 + 별도의 draft/saved | 실패하면 초안을 유지한다. 즉시 저장 방식의 되돌리기를 그대로 적용하지 않는다 |
| 새로 받은 값 | 초안 수정 여부를 비교 | 편집 중 재조회 응답으로 초안을 덮지 않는다 |
| 파괴 행동 | 일반 설정 묶음 뒤 별도 영역 | 로그아웃·탈퇴를 일반 토글과 같은 즉시 실행으로 연결하지 않는다 |

## 사용하는 지침

| 지침 | 쓰는 곳 |
| --- | --- |
| [SettingsScreen](../components/settings-screen.md) | 필수 props·슬롯·플랫폼 차이 |
| [ChoiceRow](../components/choice-row.md) | 언어·화면 테마 같은 한 값 선택 설정 |
| [Button](../components/button.md) | 동작·로딩·보조 행동 |
| [ScreenLayout](../components/screen-layout.md) | 화면 높이·본문 교체·스크롤 소유 |

## 코드 골격

문서와 Storybook은 같은 실행 예제를 참조한다. 제품 데이터·문구·저장·라우팅은 제품에서 연결하고,
아래 preview의 메모리 상태를 서버 저장으로 취급하지 않는다. 예제는 읽기용이며 제품에서 showcase를 import하지 않는다.

<!-- usage-example: Web ../../../../../showcase/web/src/patterns/settings-page-preview.tsx -->
- [Web 실행 예제](https://github.com/jim1286/hjm-design-system/blob/9fccb921216a06bac2568ca8252bd0b4d7c48d95/showcase/web/src/patterns/settings-page-preview.tsx): 공개 SettingsScreen·ChoiceRow·Switch 행·Sheet 조합과 로컬 설정 상태.
<!-- usage-example: Native ../../../../../showcase/native/src/settings-page-preview.tsx -->
- [Native 실행 예제](https://github.com/jim1286/hjm-design-system/blob/9fccb921216a06bac2568ca8252bd0b4d7c48d95/showcase/native/src/settings-page-preview.tsx): 같은 흐름의 Native 공개 API와 이벤트 연결.

고정 SHA의 예제는 설치 패키지에서도 열 수 있다. 해당 예제와 현재 checkout의 후속 변경을 구분하고 설치된 공개 타입을 기준으로 사용한다.

## 큰 글자·다크·좁은 폭

| 조건 | 바뀌는 것 |
| --- | --- |
| 큰 글자 | 2배 글자에서 제목·행은 내용 높이로 증가. footer·닫기·입력 필드가 겹치지 않는지 확인 |
| 다크 | semantic 색으로 내용과 표면을 함께 전환; 예제 브랜드 색을 제품 기본값으로 복사하지 않음 |
| 좁은 폭 | 320px부터 한 열로 읽기 순서 유지. 가상화 본문은 scroll=content, 중첩 스크롤 금지 |
| 키보드 | Native host가 safe area와 키보드를 한 번 처리; Web은 포커스된 입력과 footer 가림 확인 |

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `Switch` import | `@hjmds/react/selection` | `@hjmds/react-native/inputs` |
| `ListRow` import·누르기 | `@hjmds/react/display`, `onClick` | `@hjmds/react-native/data-display`, `onPress` |

## 함정

- 저장 실패는 notice로 알리고 마지막 확인값으로 복구.
- 선택·프로필 수정은 `기본`에서 직접 조작한다.
- Storybook은 실제 서버·OS 권한·라우터 연동 증거가 아니다. 기본·다크·큰 글자와 실패/복구를 각각 확인한다.

SettingsScreen은 화면 제목 아래의 그룹 이름을 `Text label / strong / muted`로 표시하고,
그룹 간격은 `md`, 제목과 내용 간격은 `xs`로 둔다. 그룹마다 추가하던 진한 선은 제거하며,
행 자체의 경계·터치 영역은 유지한다. 제품에서 내부 스타일을 덮거나 별도 설정 틀을 복제하지 않는다.
Web의 의미 있는 section heading과 Native의 header 역할은 유지한다.

## 근거

- 즉시 저장과 일괄 저장 선택 상황 표: 2026-10-13 전수 점검 — 최초 조회와 변경 요청의 상태를 같은 골격으로 설명하던 부분을 구체화했다.
- 선택·프로필 수정 별도 스토리 없음: 2026-10-06 인자 없이 기본과 같은 화면이던 `새 계정 기본 설정`·`선택과 프로필 수정` 스토리를 뺐다.
- 그룹 이름 `Text label / strong / muted`·진한 선 제거: 2026-10-08 Spint 실화면 검토 — 일반 Section의 큰 제목과 상단 구분선이 설정 행보다 강하게 보였다.
