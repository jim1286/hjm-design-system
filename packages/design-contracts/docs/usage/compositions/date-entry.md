# 날짜 직접 입력

- 단계: 구성
- 상태: 배포
- 지원: Web · Native
- 적용: 1.14.0
- 검토일: 2026-10-15
- 근거: [날짜 입력 조사](../../../../../docs/qa/2026-10-07-date-entry-reference.md), `src/date-entry.ts`
- 스토리북: `배포/구성/입력과 작성/날짜 직접 입력`

승급: 2026-10-07 사용자 승인, [검토 결과](../../../../../docs/qa/2026-10-07-experiment-promotion-release.md). Storybook 분류이며 제품 적용 증거는 별도다.

공통 구조·배치·상태·배지의 소유권은 [화면과 구성 선택](../SELECTION.md#소유권)을 따른다. 앱은 데이터·문구·브랜드·추가 기능을 공개 슬롯과 콜백으로 연결한다. 아래 코드 골격을 앱별 기본 구조 복제의 근거로 사용하지 않는다. 전용 구성 API가 없는 콘텐츠 묶음은 [CompositionLayout](../components/composition-layout.md)의 제목·배지·행동·본문·상태·footer 슬롯을 사용한다.

## 언제 쓰나

사용자가 알고 있는 날짜를 직접 입력할 때 쓴다. DatePicker는 달력에서 날짜를 선택하는 API이므로
부분 연도·월 이름을 편집하는 초안을 담지 않는다. 새 DateEntry는 Field의 optional extension이며
기존 FieldGroup의 `layout="inline" inlineParts="text"` 안에서 TextField를 합성한다. 달력·언어·시간대 계산은 제품이 맡는 기존 Calendar 경계를 유지한다.

## 구성 요소

| 컴포넌트 | 역할 | 지침 |
| --- | --- | --- |
| DateEntry | 날짜 초안·필드 순서·오류 연결 | 이 문서 |
| FieldGroup | 그룹 이름·설명·대상별 오류 연결·입력 수명 | [관련 입력 묶음](field-group.md) |
| TextField | 각 날짜 조각 입력·포커스·오류 | [Field](../components/field.md) |
| Button | 제품의 확인/저장 | [Button](../components/button.md) |

## 배치

```text
그룹 이름
설명(선택)
오류 안내 한 번         ← 해당 칸 테두리로 연결
[연도]   [월]   [일]   ← 제품 order
[확인]                ← 제품 행동
결과/서버 상태         ← 제품 소유
```

| 영역 | 컴포넌트 | 위치 | 크기·간격 |
| --- | --- | --- | --- |
| 바깥 틀 | Web fieldset / Native View | 제품 폼 안 | 최소 폭 0, 테두리 없는 그룹 |
| 그룹 이름 | Web legend / Native Text label | 맨 위 | 아래 spacing.sm 12 |
| 입력 | TextField 3개 | order 순서 | 간격 spacing.md 16, Web 최소 10ch 자동 줄바꿈, Native 기준 spacing.xxxl × 3 × textScale |
| 오류 | 그룹 안내 + TextField invalid | 입력 위 한 번 | 해당 필드만 오류 테두리, Web 설명 ID·Native hint 연결 |
| 확인 | 제품 Button | 그룹 다음 | DateEntry 내부에 저장 버튼을 넣지 않음 |

## 흐름과 상태

1. value는 `{year, month, day}` 원문 문자열이다. onValueChange는 한 필드만 바꾼 새 초안을 전달한다.
2. order는 세 필드가 중복 없이 한 번씩 나온 배열이다. RTL만으로 날짜 순서를 추측하지 않는다.
3. required 기본 false. 전체 공백은 optional이면 오류가 없고 일부만 비면 optional이어도 incomplete다.
4. 모든 조각이 있으면 parse가 valid/value 또는 incomplete·invalid/code/fields를 반환한다. 입력을
  자동 정규화하거나 다음 필드로 자동 이동하지 않는다. parse는 동결된 복사본을 받는다.
5. showErrors 기본 false. 제품은 제출/blur 정책에 맞춰 켠다. 오류 문구는 formatIssue로 지역화한다.
6. 목적이 birthdate일 때만 날짜 조각 자동완성을 요청한다. 일반 date는 off다. 실제 자동완성은 OS/브라우저 소유다.
7. monthInput 기본 text는 월 이름 입력을 허용한다. 숫자만 받는 제품은 numeric을 명시한다.

| 상태 | 모습 | 포커스·알림 |
| --- | --- | --- |
| 기본 | 세 입력과 설명 | 자동 초점 이동 없음 |
| 진행 중 | 미완성 원문 유지 | 일반 Tab/터치로 이동, validation 노출은 제품 제어 |
| 실패 | 그룹 오류 한 번과 해당 필드의 오류 테두리 | Web 연결된 오류 설명, Native 그룹+조각 이름·오류 hint, iOS 그룹 안내 한 번 |
| 확인 | 제품에 전달한 valid 값 | 확인 UI/서버 저장은 제품 소유. 결과 변경은 Web status, Native Android live region과 iOS announcement로 알림 |
| 비활성·읽기 전용 | 편집 차단 | 기존 callback도 새 잠금·읽기 전용을 따르며 언마운트 뒤 편집 차단 |

## 코드 골격

```tsx
// Web
import { DateEntry } from "@hjmds/react/date-entry";
// Resolver: @hjmds/design-contracts/date-entry.
<DateEntry value={draft} onValueChange={setDraft}
  order={["year", "month", "day"]}
  labels={{ label: t("date.label"), year: t("date.year"), month: t("date.month"), day: t("date.day") }}
  required showErrors={submitted} parse={parseProductDate} formatIssue={formatDateIssue}
  onBlur={part => markTouched(part)} />
```

```tsx
// Native
import { DateEntry } from "@hjmds/react-native/date-entry";
<DateEntry value={draft} onValueChange={setDraft} order={["year", "month", "day"]}
  labels={localizedLabels} parse={parseProductDate} formatIssue={formatDateIssue}
  required showErrors={submitted} />
```

parse는 순수 함수다. 네트워크 요청·Date.now·초안 변경을 넣지 않는다. 날짜 체계·허용 범위·
로케일별 숫자와 월 이름은 제품이 결정한다. valid.value는 제품이 정한 날짜 문자열이며
resolveDateEntryDraft는 실제 날짜 유효성을 다시 계산하지 않는다. 저장 실패 시 draft를 유지한다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 그룹 | fieldset/legend | 각 필드의 접근성 이름에 그룹 포함 |
| 자동완성 | bday 조각 | Android birthdate 조각 + iOS 명시적 textContentType |


Web은 fieldset/legend와 필드별 label·aria-describedby를 사용한다. Native는 그룹 이름을 각 입력의
접근성 이름에 포함하며 세 입력을 하나의 접근성 노드로 합치지 않는다. Native 날짜 자동완성은
Android의 `birthdate-year/month/day`와 iOS의 명시적 `birthdateYear/Month/Day` content type을 연결한다. Web은 `bday-year/month/day`다. Web className, 양쪽 layoutStyle을 지원한다.

## 함정

- 서버 저장 완료와 valid 초안을 구분한다. 편집하면 이전 확인 결과를 무효화한다.
- Showcase의 Gregorian/영어 월 파서는 예제 정책이며 HJM 기본 파서가 아니다.
- Calendar로 부분 입력을 강제로 변환하거나 NumberField로 교체하면 원문 보존 계약이 깨진다.
- Web 390px 다크/RTL/2배 글자와 iOS 2배 글자에서 오류 복구를 확인했다. 제품 팔레트·스크린리더·자동완성 실제 검증은 남아 있다. 실험 등록은 승격·게시가 아니다.
- Native 화면 호스트는 키보드 inset을 처리하는 ScrollView 등으로 하단 행동에 접근할 수 있어야 한다. DateEntry 내부에 중첩 스크롤을 만들지 않는다.

2026-10-13 실제 독립 Story 검수에서 iOS 확인 결과 안내가 빠진 것을 확인해 기존 PatternStatus를 연결했다. 확인 후 필드 순서만 바꾸면 같은 날짜 결과를 유지하고, 원문을 편집하면 이전 결과를 지운다. 예제의 로컬 확인은 서버 저장을 뜻하지 않는다.

DateEntry는 그룹 설명을 모든 입력에, 그룹 오류를 영향받는 입력에만 연결한다. 재정렬은 입력 identity를 유지한다. 늦은 편집 callback도 최신 초안의 해당 조각만 바꾸며 그룹 잠금·언마운트는 FieldGroup의 edit session이 차단한다.
