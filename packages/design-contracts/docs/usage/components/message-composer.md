# MessageComposer

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.17.1
- 검토일: 2026-10-20
- 근거: [반복 화면 조합](../../screen-patterns.md), Web·Native `src/screens.tsx`·`src/screen-flows.tsx`; 기존 개별 지침을 새 규격으로 통합. 예제 스토리는 2026-10-06 사용자 승인으로 스토리북 배포([승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정)). 스토리북 배포는 API 게시가 아니다(`적용` 참고)
- 스토리북: `배포/컴포넌트/입력/메시지 작성창`, `배포/구성/입력과 작성/메시지 작성`, `배포/구성/입력과 작성/댓글 작성`, `배포/화면/소통/채팅`

## 언제 쓰나

채팅·DM·댓글 입력창에 쓴다. 1~5줄로 자라는 TextArea와 전송 버튼, 선택적으로 사진 첨부 미리보기,
답장 대상 표시, 첨부 버튼을 하나로 조합한다. 값은 완전 제어형이고 HJM은 초안을 지우지 않는다.

용도별 조합은 [댓글 작성](../compositions/purpose-input-comment.md)과 [메시지 작성](../compositions/purpose-input-message.md)을 먼저 선택한다. 입력·전송 엔진은 같고 답글·첨부·문구만 목적에 맞게 연결한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 일반 폼의 여러 줄 입력 | [TextArea](text-area.md) |
| @멘션 자동완성 입력 | [Mentions](mentions.md) |
| 채팅 화면 전체 틀(타임라인 + 작성창 자리) | [ChatScreen](chat-screen.md)의 `composer` 슬롯에 이 컴포넌트를 넣는다 |
| 댓글 화면 전체 | [CommentThreadScreen](comment-thread-screen.md)의 `composer` 슬롯 |
| 키보드 위에 붙이기 | [KeyboardDock](keyboard-dock.md) 등 keyboard 계열과 합성 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `MessageComposer` | supplemental, 루트 barrel에 없음 | `/screens` | `/screens` |

`@hjmds/react/screens`, `@hjmds/react-native/screens`로만 import한다. 추가 optional peer는 없다.

## 최소 사용 예

```tsx
// Web
import { MessageComposer } from "@hjmds/react/screens";

<MessageComposer
  label={t("chat.input")}
  sendLabel={t("chat.send")}
  value={draft}
  onValueChange={setDraft}
  pending={sending}
  onSend={async (text) => { const ok = await send(text, photos); if (ok) { setDraft(""); setPhotos([]); } }}
/>
```

```tsx
// Native
import { MessageComposer } from "@hjmds/react-native/screens";
import { Image } from "react-native";

<MessageComposer
  label={t("chat.input")}
  sendLabel={t("chat.send")}
  value={draft}
  onValueChange={setDraft}
  pending={sending}
  sendIcon={<ArrowUpIcon />}
  sendPresentation="circle"
  attachmentAction={{ label: t("chat.attachPhoto"), icon: <PhotoIcon />, onPress: openPhotoSource }}
  attachments={photos.map((p) => ({ id: p.id, preview: <Image source={{ uri: p.uri }} />, removeLabel: t("chat.removePhoto") }))}
  onRemoveAttachment={removePhoto}
  onSend={sendDraft}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `string` | 필수 | 완전 제어형. HJM은 초안을 지우지 않는다 |
| `label` | `string` | 필수 | 접근성 이름; placeholder 생략 시 같은 문구 |
| `placeholder` | `string` | `label` | 짧은 시각 안내와 전체 접근성 이름을 분리 |
| `description` · `error` · `invalid` | `string` · `string` · `boolean` | 없음 | TextArea의 안내·오류 연결. Web describedby/invalid, Native hint/오류 표면. `error`는 나타나거나 바뀔 때 즉시(assertive) 알린다(1.30.0 이후 수정). 작성창 전용 알림은 없고 TextArea의 공용 Field 오류 계약([Field](field.md#오류-알림))을 그대로 쓴다 |
| `onBlur` | `() => void` | 없음 | host의 입력 중 상태 해제 |
| `submitMode` | `"newline"` · `"send"` | `"newline"` | Web Enter 전송은 Shift/IME/229 보호. Native send는 submit, newline은 기존 줄바꿈 |
| `sendLabel` | `string` | 필수 | 전송 버튼 문구·접근성 이름 |
| `onValueChange` | `(value: string) => void` | 필수 | 입력 변경 |
| `onSend` | `(value: string) => void` | 필수 | 현재 문자열만 넘긴다 |
| `disabled` · `pending` | `boolean` | `false` | 둘 중 하나면 입력·첨부·삭제·답장 취소가 모두 잠긴다. `pending`은 전송 버튼 loading이며 초점과 키보드를 유지한다. 그동안 친 글자는 들어가지 않으며, Native에서는 입력창이 비워지기 전에 친 변경(지우기·자동 교정 포함)이 비운 뒤에 도착해도 버려 보낸 글을 되살리지 않는다. 비운 뒤의 입력은 보낸 글로 시작해도 그대로 받는다. `disabled`는 초점을 놓는다 |
| `sendDisabled` | `boolean` | `false` | 전송만 막고 편집은 열어 둔다 |
| `additionalContent` | `boolean` | `false` | 글·첨부 밖에 보낼 내용이 있으면 `true`. 전송 가능 판정에 더한다 |
| `maxLength` | `number` | 없음 | 입력 최대 글자 수. 입력칸과 같은 UTF-16 단위로 세어 이모지 하나가 2 이상이다. 넘게 되는 `quickInserts` 칸은 비활성화하고, 이미 넘은 초안은 자르지 않고 보내기만 막는다(`lengthFeedback`과 무관) |
| `leadingAction` | `ReactNode` | 없음 | 입력 테두리 **안** 글자 앞 시작 쪽 도구 버튼. 자라는 입력의 세로 가운데에 맞춘다(Web `.hjm-field__leading` `align-self: center`, Native `alignSelf: "center"`). 행동이라 흐린 affix 색을 쓰지 않는다. 버튼 자리는 시작 쪽 테두리에서 `spacing.xxs` 4만 띄워, 빈 누르는 자리가 아니라 아이콘이 글자 안쪽 여백에 선다(2026-12-31) |
| `inputRef` | Web `Ref<HTMLTextAreaElement>` · Native `Ref<TextInput>` | 없음 | 답글 선택 뒤 포커스 유지 |
| `context` | `ReactNode` | 없음 | 답장 대상 위 임의 슬롯 |
| `replyTo` | `{ author, excerpt, cancelLabel, onCancel() }` | 없음 | 입력창 위 답장 대상과 취소 버튼 |
| `editTarget` | `{ label, excerpt, cancelLabel, onCancel }` | 없음 | 보낸 메시지 편집 대상. `replyTo`와 동시에 제공하지 않는다. 같은 입력을 유지하며 pending 동안 취소를 잠근다. 제품이 편집 전 초안 보관·취소 복원·서버 성공 후 종료를 소유한다. 저장은 `sendLabel`과 체크 모양 `sendIcon`으로 연결 |
| `sendIcon` | `ReactNode` | 없음 | 주면 아이콘 모드: 빈 입력에서는 입력창 안에 `attachmentAction`, 내용이 있거나 `pending`이면 전송 아이콘(`attachmentAction.persistent`면 둘 다). 없으면 입력창 옆 텍스트 `Button` |
| `sendPresentation` | `"inline"` · `"circle"` | `"inline"` | `circle`은 primary 원형 `IconButton size="small"`(댓글·DM 레퍼런스). `sendIcon`이 있을 때만 의미가 있다 |
| `attachmentAction` | `{ label, icon, onPress(), disabled?, persistent? }` | 없음 | 첨부 버튼(ghost `IconButton`). 미게시 `persistent`(기본 `false`): 아이콘 모드에서 내용이 있어도 입력창 안 전송 버튼 앞에 남는다. 이때 첨부 줄 끝에는 같은 버튼을 다시 그리지 않는다. `sendIcon`이 없으면 효과가 없다 |
| `attachments` | `readonly { id, removeLabel, preview, disabled? }[]` | `[]` | 첨부 미리보기. 있으면 `onRemoveAttachment` 필수 |
| `onRemoveAttachment` | `(id: string) => void` | 없음 | 첨부 제거 |
| Web `layoutStyle` | `HjmCompositionStyleProp` | 없음 | 작성창 루트 배치(margin·width·flex 등). 1.13.0 변경 |

전송 가능 조건: `disabled`·`pending`·`sendDisabled`가 아니고, 글(공백 제외)·첨부·`additionalContent` 중 하나가 있을 때(`canSubmitMessage`).

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 입력 `composerMinLines` 1 ~ `composerMaxLines` 5줄(넘으면 입력 안에서 스크롤), `shape="large"`; 첨부 썸네일 `attachmentSize` 80(radius `radius.md`); 제거 버튼은 `IconButton size="small"` 36 + 사방 hit 4(실제 타깃 44), 그 안 보이는 원 `attachmentRemoveSize` 24; circle 전송은 `IconButton size="small"` 36 | `screen-patterns.ts`, `icon-button-recipe.ts` `sizes.small`, Web `styles.css`, Native `MessageComposer` |
| 간격 | 세로 묶음(context·답장 대상·첨부·입력 줄) 사이와 입력–텍스트 전송 버튼 사이 `screenPatternRecipe.itemGap`(`spacing.sm` 12, 두 플랫폼. 2026-10-06까지 Web은 8, 1.13.0 변경); 답장 대상 줄·첨부 사이 `spacing.sm` 12; circle 전송은 입력 글자와 `spacing.sm` 12, 오른쪽 끝 8 | `screenPatternRecipe.itemGap`, Web `.hjm-message-composer`·`__row`(`--hjm-message-composer-gap`), Native `Stack gap="sm"`·`itemGap` |
| 순서·정렬 | `context` → 답장 대상(작성자·발췌 → 취소) → 첨부 썸네일(→ 첨부 버튼) → 입력·전송 한 줄, 전송은 입력 아래쪽(`flex-end`)에 맞춘다. 입력 줄 안은 `leadingAction` → 글자 → (아이콘 모드) 전송/첨부. `persistent`면 첨부 → 전송 | 렌더 순서, Web `forms.tsx` `hjm-field__leading` |
| 작성자 아바타 | 미게시: `leading`은 입력칸 밖, 입력 줄 시작 쪽에 놓는다(세로 가운데). 이모지 빠른 입력 줄은 그 위에서 작성창 전체 폭을 쓴다. 아바타를 작성창 바깥 Stack으로 감싸지 않는다 | Web `.hjm-message-composer__leading`, Native `MessageComposer` |
| 이모지 빠른 입력 | 미게시: `quickInserts={ label, items: [{ id, emoji, label }] }`를 주면 입력 줄 위에 44 원형 칸(이모지 26)을 고르게 펼친다. 누르면 초안 끝에 이모지를 붙인다(인스타그램 댓글 시트 실측). 댓글처럼 길게 누르기 반응이 없는 화면에서 쓴다 | `composerQuickInsertRecipe` |
| 높이 고정 | 미게시: 아이콘 전송 모드에서 전송 버튼 자리를 항상 확보(보이지 않고 보조기술에서도 숨김)해 첫 글자를 입력할 때 입력칸 높이가 바뀌지 않는다 | Web `.hjm-message-composer__trailing`, Native `MessageComposer` |
| 답장 중 | 미게시: `replyTo`가 있으면 답장 대상(제목 굵게 + 원문 한 줄 말줄임 + 원형 × `IconButton size="small"` secondary)·첨부·입력 줄을 `surface` 배경, radius `radius.xl` 24, 안쪽 `spacing.sm` 12 카드 하나로 감싼다. 카드는 입력 바깥으로 12 넓어지므로 입력창 폭은 답장 전과 같다. 작성창 좌우에 12 이상의 여백을 둔다. `replyTo.author`에는 "소희에게 답장"처럼 완성된 문구를 넘긴다 | Web·Native `MessageComposer` |
| 고정·스크롤 | 자체 고정 없음: 화면 composer 슬롯(footer)에 넣는다; 첨부는 가로 스크롤; 키보드 adapter는 host 하나만 | ChatScreen·CommentThreadScreen `composer` |
| 좁은 폭·큰 글자 | 입력이 남은 폭을 채우고(`flex: 1`, 최소 폭 0) 전송 버튼은 줄지 않는다; 큰 글자에서도 5줄 상한 뒤 입력 안 스크롤로 기록을 가리지 않는다 | Web `.hjm-message-composer__row`, Native `layoutStyle={{ flex: 1 }}` |

## 꼭 지킬 것

- 문구(`label`은 접근성 이름; placeholder 생략 시 같은 문구, `sendLabel`, `removeLabel`, `cancelLabel`)는 모두 i18n 키로 넣는다.
- `onSend(value)`는 현재 문자열만 넘긴다. 첨부 목록은 제품 상태에서 읽고, **서버 성공 뒤에만** 제품이 글·첨부·답장 대상을 지운다.
- 첨부 `id`는 비어 있지 않고 유일해야 하며 `removeLabel`이 필요하다. 첨부가 있으면 `onRemoveAttachment`가 필수다. 어기면 던진다.
- 사진 권한·선택기·업로드·개수 제한은 제품 소유다. 출처 선택 UI는 [PhotoSourceSheet](photo-source-sheet.md)를 쓴다.
- Enter는 기본 줄바꿈이다. 데스크톱 채팅만 `submitMode="send"`로 선택할 수 있고 Shift+Enter·IME 조합·Safari keyCode 229는 전송하지 않는다. Native는 별도로 선택하지 않으면 줄바꿈을 유지한다.
- 입력 연결(blur/IME/검증)이 더 필요하면 제품이 내부 TextArea를 따로 조립하지 않고 기존 MessageComposer 엔진의 공개 축을 확장한다.
- 로컬 준비 사진은 `attachments`로 표시하며 UploadItem의 서버 업로드 완료로 가장하지 않는다. 준비 중 해당 항목의 `disabled`와 attachmentAction.disabled를 연결해 편집 가능한 본문과 사진 제거를 분리한다. 서버 성공 전 초안을 지우지 않는다.
- 답글에 `@이름 `을 미리 넣는 등 글이 있는 채로 시작하는 입력에서 사진을 받으면 `attachmentAction.persistent`를 켠다. 끄면 사진 버튼이 처음부터 보이지 않는다. 사진을 한 장만 받으면 첨부가 있는 동안 `attachmentAction`을 넘기지 않는다.
- Web 배치는 `layoutStyle`로 한다. Native는 스타일 통로가 없어 감싸는 레이아웃에서 배치한다.
- 전송 실패는 `error`로 넘긴다. 알림을 위해 같은 문구를 화면 `notice`의 Notice나 `context`의 `role="alert"` 문구로 한 번 더 그리지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `inputRef` 타입 | `HTMLTextAreaElement` | `TextInput` |
| 첨부 목록 | CSS 클래스 `hjm-message-composer__attachments` | 가로 ScrollView |
| 이벤트 이름 | `attachmentAction.onPress`(내부에서 onClick으로 연결) | `onPress` |
| 배치 prop | `layoutStyle`(루트) | 없음 |


### 고정 아이콘과 큰 글자

Native 내장 삭제·메뉴 기호는 고정 아이콘 틀의 크기를 유지한다. 주변 제목·라벨은 계속 확대한다. Chip의 체크와 Toast 닫기는 기존 비확대 경로를 유지하며 회귀 검사에 포함한다. 제품이 전달한 아이콘 슬롯은 제품이 같은 조건을 검증한다.

## 근거

- `error` 즉시 알림: 2026-10-18 번뚝 DM. 작성창 `error`가 입력 아래에 보이기만 하고 낭독되지 않아(Web 알림 없음, iOS live region 미지원) 전송 실패를 화면 notice의 Notice로 따로 알렸다. 첫 수정은 작성창에만 숨긴 alert를 더해 Web 탐색 모드에서 같은 문구를 두 번 읽었으므로, 같은 날 모든 Field 컨트롤의 공용 오류 계약으로 옮겼다.

- `attachmentAction.persistent`: 2026-12-31 유틸버스 댓글 사진. 답글 초안이 `@이름 `으로 시작해 사진 버튼이 처음부터 전송 버튼에 가려졌다. 기존 화면은 그대로 두려고 선택 값으로 더했다.
- 답장 중 카드 배치: 2026-10-16 카카오톡 실측.
- `submitMode` 등 입력 공개 축: 2026-10-07 번뚝 채택에서 기존 blur/IME/검증 연결이 누락됐다.
- Native 내장 기호 고정 크기: 2026-10-06 최근 검색 삭제 기호가 큰 글자에서 잘리는 것을 재현했다.

- 미게시 `descriptionAlign="end"`: 글자 수처럼 입력 아래 끝에 놓을 보조 문구에 사용한다. 기본값은 `start`이며 오류 문구 정렬은 바꾸지 않는다. 2026-10-20 번뚝 아이디어방의 `0/300자` 우측 배치 요청을 반영했다. 제품에서 별도 카운터를 중복 렌더하지 않는다.
