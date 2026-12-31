# SceneBackdrop

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-31
- 근거: `src/scene-backdrop.ts`, Native `src/scene-backdrop.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/시각 효과/움직이는 장면`(Native)

## 언제 쓰나

수면·명상·날씨·계절 화면처럼 **장면이 화면의 분위기인 곳**에서 내용 뒤에 천천히 움직이는 그림을 깐다. 장면은 이름으로 고른다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 은은한 빛·결만 필요한 히어로 | [EffectSurface](effect-surface.md) |
| 목표를 이룬 순간의 축하 | [Celebration](celebration.md) |
| 목록·표·폼처럼 읽고 적는 화면, 목록의 줄마다 | 쓰지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SceneBackdrop` | 움직이는 배경. 베타 | 없음 | `@hjmds/react-native/scene-backdrop` |
| `SceneBackdropProps`·`SceneBackdropName`·`SceneBackdropStrength` | 타입 | 없음 | 같은 경로 |
| `sceneBackdropRecipe`·`resolveSceneBackdrop` | 색·세기·셰이더 | `@hjmds/design-contracts/components/scene-backdrop` | 같은 경로 |

필요한 peer: `@shopify/react-native-skia`, `react-native-reanimated`.

## 최소 사용 예

```tsx
// Native
import { SceneBackdrop } from "@hjmds/react-native/scene-backdrop";

<SceneBackdrop scene="rain" visible={isFocused} style={{ flex: 1 }}>
  <SleepTimer />
</SceneBackdrop>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `scene` | `rain`·`snow`·`stars`·`waves`·`bubbles`·`leaves`·`petals` | 필수 | 다른 이름은 TypeError다 |
| `strength` | `soft` · `strong` | `soft` | `strong`은 위에 글이 거의 없거나 큰 글자만 있을 때 |
| `color` | `ColorReference` | 장면마다 정한 색 | 테마 역할 색으로만 바꾼다 |
| `visible` | boolean | `true` | 보이지 않는 탭·화면에서 false로 멈춘다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 내용이나 `style`이 정한 크기를 채운다. 스스로 크기를 갖지 않는다 | `scene-backdrop.tsx` |
| 바탕 | 언제나 테마의 바탕색. 글자색을 바꾸지 않아도 읽힌다 | `palette.theme.bg` |
| 고정·스크롤 | 스크롤되는 내용을 안에 넣으면 장면은 가만히 있다 | — |

## 꼭 지킬 것

- 한 화면에 하나만 둔다. 움직이는 동안 화면 전체를 매 프레임 다시 그린다.
- 장면은 장식이다. 비가 온다는 사실은 글로도 적는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/scene-backdrop` |
| 동작 줄이기 | — | 멈춘 그림 한 장. 앱이 뒤로 가도 멈춘다 |

## 함정

- `stars`는 어두운 테마에서 가장 별답다. 밝은 테마에서는 흰 바탕의 작은 반짝임이다.
- 셰이더를 그리지 못하는 기기에서는 바탕색만 남고 내용은 그대로 보인다.
- 기기에서 확인하지 않은 것: 프레임 속도, 배터리, 오래 켜 둔 뒤의 움직임.

## 근거

- 2026-12-31 유틸버스 라이브러리 2차 묶음(사용자 승인): Skia는 이미 설치돼 있는데 쓸 길이 없었다. 셰이더 글이나 그림 파일을 받지 않고 이름만 받아, 라이선스와 깨진 셰이더를 걱정하지 않게 했다.
- 별도 밤 바탕을 두지 않은 까닭: 바탕을 바꾸면 그 위의 모든 글자색도 바꿔야 한다.
