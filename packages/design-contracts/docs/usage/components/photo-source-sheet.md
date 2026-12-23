# PhotoSourceSheet

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.17.1
- 검토일: 2026-10-20
- 근거: [반복 화면 조합](../../screen-patterns.md), Web·Native `src/screens.tsx`·`src/screen-flows.tsx`; 기존 개별 지침을 새 규격으로 통합. 예제 스토리는 2026-10-06 사용자 승인으로 스토리북 배포([승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정)). 스토리북 배포는 API 게시가 아니다(`적용` 참고)
- 스토리북: `배포/컴포넌트/오버레이/사진 출처 시트`, `배포/구성/선택과 필터/사진 촬영과 앨범 선택`

## 언제 쓰나

사진 버튼 하나에서 **앨범에서 고르기 / 촬영하기**를 고르게 할 때 쓴다. [Sheet](sheet.md)와 [ListRow](list-row.md) 두 개의 아이콘 목록
조합이며 출처 선택만 한다. 권한 요청·카메라 실행·파일 선택·업로드는 `onSelect`에서 제품이 한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 여러 사진 선택·순서·업로드 상태 | [MediaSelectionScreen](media-selection-screen.md) |
| 파일 일반 선택 | [FilePicker](file-picker.md) |
| 업로드 진행 한 건 | [UploadItem](upload-item.md) |
| 사진을 받지 않는 입력(댓글 등) | 추가하지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `PhotoSourceSheet` | supplemental, 루트 barrel에 없음 | `/screen-flows` | `/screen-flows` |

`@hjmds/react/screen-flows`, `@hjmds/react-native/screen-flows`로만 import한다. 추가 optional peer는 없다.
HJM은 Expo·브라우저 카메라 SDK에 의존하지 않는다.

## 최소 사용 예

```tsx
// Web — 숨긴 file input을 onSelect 콜스택 안에서 클릭한다
import { useRef, useState } from "react";
import { PhotoSourceSheet } from "@hjmds/react/screen-flows";

export function PhotoPicker() {
  const [open, setOpen] = useState(false);
  const library = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  return <>
    <input ref={library} type="file" accept="image/*" multiple hidden onChange={addFiles} />
    <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={addFiles} />
    <PhotoSourceSheet
      open={open}
      onOpenChange={setOpen}
      labels={{
        title: t("photo.source.title"),
        library: t("photo.source.library"),
        camera: t("photo.source.camera"),
        cancel: t("common.cancel"),
      }}
      onSelect={(source) => (source === "camera" ? camera : library).current?.click()}
    />
  </>;
}
```

```tsx
// Native
import { PhotoSourceSheet } from "@hjmds/react-native/screen-flows";

<PhotoSourceSheet
  open={open}
  onOpenChange={setOpen}
  labels={{
    title: t("photo.source.title"),
    library: t("photo.source.library"),
    camera: t("photo.source.camera"),
    cancel: t("common.cancel"),
  }}
  cameraAvailable={hasCamera}
  onSelect={(source) => (source === "camera" ? takePhoto() : pickFromLibrary())}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `boolean` | 필수 | 제어형 열림 |
| `onOpenChange` | `(open: boolean) => void` | 필수 | 닫기·선택 시 `false` |
| `onSelect` | `(source: "library" \| "camera") => void` | 필수 | 고르면 시트를 닫고(`onOpenChange(false)`) 호출한다. 호출 시점은 플랫폼 차이 참고 |
| `labels` | `{ title, library, camera, cancel }` | 필수 | `cancel`은 Sheet 닫기 버튼 이름 |
| `cameraAvailable` | `boolean` | `true` | `false`면 촬영 행을 숨긴다. 기기 카메라 유무는 제품이 판단한다 |
| `disabled` | `boolean` | `false` | 두 선택 행을 막고 선택을 무시한다 |
| `onRemove` | `() => void` | — | 개발 소스·미게시(2026-12-07, Web·Native). 지금 사진을 지우는 위험 행(`tone="danger"`, 휴지통 glyph)을 맨 아래에 더한다. 사진이 있을 때만 넘기고 `labels.remove`가 필요하다(없으면 `TypeError`). Native는 시트가 닫힌 뒤, Web은 즉시 호출한다. 삭제 요청과 실패 문구는 제품이 소유한다 |
| `labels.remove` | 문구 | — | `onRemove`와 함께만 쓴다 |
| `appearance` | `plain` · `filled` | `plain` | 개발 소스·미게시(2026-12-07). `filled`는 [행동 시트 구성](sheet.md#행동선택-시트-구성-2026-12-07-개발-소스미게시)대로 출처 행을 `List appearance="filled"` 카드 하나에, 지우기를 별도 카드에 두고 판 없는 glyph(ListRow `leadingIcon` `glyph`)로 표시한다 |
| `surface` | `canvas` · `elevated` | `canvas` | Sheet `surface`를 그대로 넘긴다. 캔버스 색 어두운 화면 위에서는 `elevated` |

## 배치

2026-10-20 사용자 선택: 테두리 버튼 두 개의 표현을 아이콘 목록형으로 통일한다.
두 출처는 동등한 행동이므로 같은 색 아이콘 배경을 쓰고 전체 행을 누를 수 있게 한다.
공개 props·플랫폼 선택기 호출 시점은 유지하며 이 변경은 아직 미게시다.
2026-12-23부터 아이콘 배경은 고정 회색 대신 브랜드의 옅은 톤이다(2026-12-08 사용자 지시: 콘텐츠 블록을 회색 면으로 채우지 않는다).
2026-10-20 기기 피드백(판과 그림이 잘 구분되지 않음)은 모든 등록 테마에서 그림 대비 3:1 이상을 시험해 지킨다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | Sheet 기본 `placement="bottom"`·`size="auto"`(내용 높이, 화면 높이 0.9 상한), Web 최대 폭 640; 선택 항목은 기본 `comfortable` ListRow 두 개. 40pt 선행 프레임 안에 24pt 앨범·카메라 아이콘, `radius.md`, 배경 `surfaceAccent`(브랜드의 옅은 톤)·선 `contentBrand` | `sheetRecipe`, `screen-flows.tsx` |
| 간격 | 시트 안 여백은 Sheet 소유(두 플랫폼 좌우 `spacing.lg` 20 · 위아래 `spacing.sm` 12 + 하단 safe area); 선택 행 사이는 `Stack gap="xxs"` (`spacing.xxs` 4); 행 내부 간격·높이는 `listRowRecipe`; 바깥에 padding을 더하지 않는다 | Web `.hjm-sheet__body`, Native `sheetRecipe.content`, `Stack gap="xxs"` |
| 순서·정렬 | Sheet 손잡이 → 앨범 → 촬영(`cameraAvailable`일 때만). `labels.title`은 보이지 않는 시트 이름(2026-10-17 사용자 결정: 시트는 보이는 제목 없이 `title`을 접근성 이름으로만 쓴다) | Web·Native `screen-flows.tsx`의 `PhotoSourceSheet` |
| 고정·스크롤 | 화면 하단에 뜨는 오버레이(배경 막) — 선택 뒤 picker 호출 시점은 플랫폼 차이 참고 | `Sheet` |
| 좁은 폭·큰 글자 | 행 문구는 줄바꿈되고 Sheet 높이가 늘어난다(0.9 상한을 넘으면 본문 스크롤); 카메라가 없으면 앨범 행 하나만 남는다 | `sheetRecipe.content.maxHeightRatio` |

## 꼭 지킬 것

- `labels`의 네 문구는 모두 i18n 키로 넣는다. 색은 HJM Provider 테마를 따른다.
- 취소·권한 거부·기기 없음일 때 기존 초안과 첨부를 지우지 않는다. 권한 거부에는 앨범 대안을 안내한다.
- EXIF 제거·크기·개수 제한·업로드는 제품 계약을 따른다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `onSelect` 호출 시점 | 클릭 콜스택 안에서 즉시(브라우저 사용자 활성화 보존) | 시트가 실제로 닫힌 뒤(`Sheet`의 dismiss 완료) |
| `onSelect`에서 할 일 | 숨긴 `input[type=file]` 클릭. 촬영은 `capture="environment"` input을 따로 둔다 | 카메라 권한 요청 후 촬영, 또는 앨범 선택기 실행 |

## 함정

- Web에서 `onSelect` 안의 file input 클릭을 `setTimeout`·애니메이션 뒤로 미루면 브라우저가 거부할 수 있다. 같은 콜스택에서 클릭한다.
- Native에서 닫히는 Modal 위에 카메라·선택기를 띄우면 iOS가 표시하지 못한다. 그래서 dismiss 완료 뒤에 호출되며, 제품이 타이머로 다시 앞당기지 않는다.
- `capture`를 지원하지 않는 브라우저·기기는 OS 파일 선택 화면으로 대체될 수 있어 실제 촬영을 보장하지 않는다. 앨범 input에는 `capture`를 붙이지 않는다.

2026-10-20 사용자 결정: 사진 출처 아이콘은 앱 브랜드 팔레트와 관계없이 위 중성색으로 통일한다. 주요 버튼의 브랜드 색은 유지한다.
