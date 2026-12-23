# Mentions contract

## 문제

텍스트 입력 중 트리거 문자(`@`, `#`)를 만나면 후보 목록을 띄우고, 하나를 고르면 트리거부터
현재 커서까지를 선택한 후보로 바꾸며 뒤에 공백 하나를 남긴다. Ant Design `Mentions`와
`direct` crosswalk를 따른다.

## 이게 새 컴포넌트인가

먼저 판정할 것: Mentions는 `TextArea` + `Menu`(또는 Combobox의 collection) 조합으로
완결되는가, 새 계약이 필요한가.

**후보 목록 자체는 완결된다.** 후보를 필터링하고 화살표 키로 훑고 loading/empty/error를
알리는 문제는 `behaviorRegistry.combobox`가 이미 소유한 문제와 다르지 않다 —
`comboboxRecipe`의 popover/listbox anatomy, `AsyncCollectionState`, IME 조합 중 미리
필터링/커밋하지 않는다는 `"ime-composition-does-not-prematurely-filter-or-commit"` 시나리오
전부 그대로 재사용된다. 이 부분에 대해서는 새 recipe나 새 behaviorRegistry entry를 만들지
않는다.

**새 계약이 필요한 지점은 하나뿐이다.** 자유 텍스트 문자열 안에서 "지금 활성 트리거가
있는가, 그 query는 무엇인가, 커밋 시 어느 범위를 무엇으로 바꾸는가"를 결정하는 문제는
TextArea에도 Combobox에도 없다 — Combobox는 입력창 전체가 곧 query이지 텍스트 중간의
트리거를 찾지 않는다. 이 트리거 탐지·삽입 범위 계산이 `src/mentions.ts`가 담는 전부다.

## 일반화한 계약

### 트리거 탐지는 문자열과 커서 오프셋만 본다

`findActiveMentionTrigger(text, cursorPosition, triggers)`는 개별 키 입력 이벤트가 아니라
현재 확정된 텍스트 값과 커서 위치만 읽는다. 커서에서 왼쪽으로 스캔하다 공백을 만나면
즉시 포기(활성 트리거 없음)하고, 트리거 문자를 만나되 그 앞이 시작 위치나 공백이면
활성 매치로 확정한다.

- **`"user@example.com"`처럼 트리거 앞이 공백/시작이 아니면 열리지 않는다** — Slack,
  Discord, GitHub 등 모든 멘션 UI가 공유하는 "트리거는 토큰의 시작에서만 유효하다"는
  관례다. validator를 먼저 이 입력으로 시험한 이유가 이것이다: 순진한 구현은 문자열에
  트리거 문자가 있다는 것만으로 열어버리기 쉽다.
- **공백을 타이핑하면 이미 열린 멘션도 닫힌다** — query가 공백을 건너 무한히 늘어나는
  것을 막는다. 같은 관례.
- **트리거 바로 다음(빈 query)도 유효한 활성 매치다** — `"@"`만 입력한 순간에도 팝업이
  열려야 기본 후보 목록을 보여줄 수 있다.

### 커서 오프셋 기반이라 한글 조합에 특별 처리가 필요 없다

이 계약은 텍스트 값이 확정된 뒤에만 동작하므로, 조합 중인 자모(예: "ㅎ")도 그 순간 문자열
안의 유효한 코드 포인트일 뿐이다. Combobox가 조합 중 필터링을 유예하는 것과 달리, Mentions는
유예할 이유가 없다 — 렌더러가 시각적 안정성을 위해 `compositionend`까지 팝업 리포지션을
미루는 것은 허용되지만, 이 계약이 요구하지는 않는다.

### 삽입은 항상 트리거 문자를 정확히 한 번 포함한다

`resolveMentionInsertion(text, match, cursorPosition, insertedText)`는 트리거를 호출자가
아니라 이 함수가 붙인다 — 잊거나 중복으로 붙이는 실수 자체를 불가능하게 만든다. 교체
범위는 항상 `[match.triggerStart, cursorPosition)`이고, 삽입 뒤 공백 하나를 항상 더해
사용자가 바로 다음 단어를 이어 칠 수 있게 한다.

### 다중 트리거는 문자와 id가 모두 유일해야 한다

`MentionTriggerConfig`는 `@`(사용자 멘션), `#`(해시태그)처럼 여러 트리거를 동시에 지원할
수 있게 하되(antd의 `prefix: string | string[]`가 이미 이 요구를 문서화하고 있다), 트리거
문자 중복과 id 중복을 모두 거부한다 — 어느 후보 소스로 갈지 제품이 `triggerId`로 분기할
수 있어야 하기 때문이다.

## HJM 기본값

- 팝업 anatomy·recipe: `comboboxRecipe`를 그대로 재사용. 새 recipe 없음.
- 팝업 behavior: `behaviorRegistry.combobox`를 그대로 재사용. 새 behaviorRegistry entry
  없음. `mentionsBehaviorScenarios`는 트리거 탐지·삽입 슬라이스만 추가한다.
- 삽입 후 공백 하나: 고정 기본값, 옵션으로 빼지 않았다 — 측정된 대안 요구가 없다.

## 플랫폼 번역

Web과 Native 모두 텍스트 값 + 커서 오프셋이라는 같은 입력으로 동작하므로 이 계약 자체는
플랫폼 중립이다. Web `<textarea>`의 `selectionStart`, RN `TextInput`의 `onSelectionChange`가
각각 `cursorPosition`을 공급하고, 렌더러가 팝업을 caret 근처에 앵커링하는 방법(Web
absolute position 계산 vs RN 측정된 caret rect)만 플랫폼별로 다르다 — 이건 Combobox
popover가 이미 겪는 것과 같은 종류의 렌더러 문제다.

## 검증 화면

이 조사 당시 제품 채택은 미확인이었다. 2026-09-29부터 제품 채택은 관측으로 분리하며,
현재 성숙도는 catalog와 [승격 기준](stable-promotion.md)을 따른다.

## Renderer 성숙도 (2026-09-29)

`@hjmds/react/mentions`와 `@hjmds/react-native/mentions`의 `Mentions`가 이 모듈을
실행하며 양 surface 모두 stable이다.

- **새 목록 계약을 만들지 않았다.** 팝업은 Combobox의 listbox 어휘(`role="listbox"`/
  `option`, `aria-activedescendant`, 방향키·Enter·Escape)를 그대로 쓰고, 이 모듈은
  trigger 탐색과 치환 범위만 담당한다.
- **caret은 입력뿐 아니라 이동에서도 다시 읽는다.** 화살표·클릭으로 캐럿만 움직여도 활성
  trigger가 달라지므로 `keyup`/`click`에서도 `findActiveMentionTrigger`를 다시 부른다.
- **`mousedown`은 blur만 막고 확정은 `click`에서 한다.** blur가 먼저 일어나면 삽입이 의존하는
  캐럿 위치가 이미 사라진다. 오른쪽·가운데 누름과 밖으로 끌어 놓은 누름은 확정하지 않는다.
- **필터·로딩은 제품 소유다.** 후보 목록과 빈 문구를 제품이 넘기고, renderer는 활성 match를
  `onMentionQueryChange`로 알린다.
- Native `onMentionQueryChange`는 commit effect 이후 호출해, 부모가 후보 상태를 갱신해도
  render-phase update를 일으키지 않는다. 후보 영역은 `list` 역할과 제품 제공 label을 갖고,
  각 press action은 후보 이름으로 노출된다.
- Web과 Native 모두 긴 visible field label을 실제 renderer matrix에서 검증한다. Web은
  component browser test에서 토큰 탐지, 중간 커서 삽입, Arrow 순환, Enter/Escape, pointer,
  empty state를 확인한다. Native host-action test는 중간 커서 범위 치환, trailing text 보존,
  query callback이 commit 이후 전달되는 것과 이름 있는 후보 action을 확인한다.
- IME 조합과 후보 필터링/loading은 플랫폼·제품 소유 흐름이다. 이 package 검증은 실제
  iOS/Android IME, VoiceOver/TalkBack 동작 또는 제품 adapter를 실행했다고 주장하지 않는다.
