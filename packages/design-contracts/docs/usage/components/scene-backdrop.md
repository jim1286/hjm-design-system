# SceneBackdrop

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 이름 장면 2.11.0, `renderScene`·Web 미게시(2.11.2 이후)
- 검토일: 2027-01-01
- 근거: `src/scene-backdrop.ts`, Native `src/scene-backdrop.tsx`·`src/scene-backdrop-core.tsx`, Web `src/scene-backdrop.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/시각 효과/움직이는 장면`

## 언제 쓰나

수면·명상·날씨·계절 화면처럼 **장면이 화면의 분위기인 곳**에서 내용 뒤에 천천히 움직이는 그림을 깐다. 장면은 이름으로 고르거나(`scene`, Native만), 제품이 직접 그린다(`renderScene`).

`renderScene`은 **화면의 주인공이 제품의 실제 사물일 때** 쓴다(비행기 창밖, 지도 위 하늘). 그림·색·날씨 계산은 제품이 갖고, 시계·멈춤 규칙·장면 바꿈·동작 줄이기·실패 격리는 HJM이 갖는다.

베타 API다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 은은한 빛·결만 필요한 히어로 | [EffectSurface](effect-surface.md) |
| 목표를 이룬 순간의 축하 | [Celebration](celebration.md) |
| 앱을 열 때 한 번 재생하는 장면 | [LaunchScene](launch-scene.md) |
| 움직이지 않는 그림 | [Image](image.md) |
| 목록·표·폼처럼 읽고 적는 화면, 목록의 줄마다 | 쓰지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SceneBackdrop` | 움직이는 배경. 베타 | `@hjmds/react/scene-backdrop`(`renderScene`만) | `@hjmds/react-native/scene-backdrop` |
| `SceneBackdropCore` | 제품 장면만 그리는 같은 부품. Skia가 필요 없다 | 없음(`SceneBackdrop`이 그 역할) | `@hjmds/react-native/scene-backdrop-core` |
| `SceneClock` | `renderScene`이 받는 `{ time, moving, size }` | 같은 경로 | 두 경로 모두 |
| `SceneBackdropName`·`SceneBackdropStrength` | 이름 장면의 타입 | 없음 | `@hjmds/react-native/scene-backdrop` |
| `sceneBackdropRecipe`·`resolveSceneBackdrop` | 색·세기·셰이더 | `@hjmds/design-contracts/components/scene-backdrop` | 같은 경로 |

필요한 peer: Native `react-native-reanimated`·`react-native-worklets`, 이름 장면은 `@shopify/react-native-skia`도. Web은 없다.

## 최소 사용 예

```tsx
// Native
import { SceneBackdrop } from "@hjmds/react-native/scene-backdrop";

<SceneBackdrop scene="rain" visible={isFocused} style={{ flex: 1 }}>
  <SleepTimer />
</SceneBackdrop>
```

제품 장면:

```tsx
// Native: Skia로 그리는 창밖. 프레임마다 React가 다시 그리지 않도록 time은 UI thread에서만 읽는다.
import { SceneBackdropCore, type SceneClock } from "@hjmds/react-native/scene-backdrop-core";

function Sky({ time, size, sky }: SceneClock & { sky: SkyState }) {
  const uniforms = useDerivedValue(() => ({ uSize: [size.width, size.height], uTime: time.value, ...sky }));
  return <Canvas style={size}><Fill><Shader source={SKY} uniforms={uniforms} /></Fill></Canvas>;
}

<SceneBackdropCore sceneKey={side} frameIntervalMs={50} resolutionScale={2} lowPower={lowPower} visible={isFocused}
  accessibilityLabel={t("window.view")} renderScene={(clock) => <Sky {...clock} sky={sky[side]} />} style={{ flex: 1 }}>
  <FlightPanel />
</SceneBackdropCore>
```

```tsx
// Web: time.onChange가 바로 한 번, 그 뒤 시계가 갈 때마다 부른다.
import { SceneBackdrop, type SceneClock } from "@hjmds/react/scene-backdrop";

function Sky({ time, size }: SceneClock) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => time.onChange((seconds) => drawSky(canvas.current, seconds)), [time, size]);
  return <canvas ref={canvas} width={size.width} height={size.height} />;
}

<SceneBackdrop className="window" renderScene={(clock) => <Sky {...clock} />}><FlightPanel /></SceneBackdrop>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `scene` | `rain`·`snow`·`stars`·`waves`·`bubbles`·`leaves`·`petals` | 둘 중 하나 필수 | Native만. 다른 이름은 TypeError다. `renderScene`과 함께 쓸 수 없다 |
| `renderScene` | `({ time, moving, size }) => ReactNode` | 둘 중 하나 필수 | 제품이 그리는 장면. `time`은 초, `size`는 그릴 크기(0인 동안은 부르지 않는다) |
| `sceneKey` | string · number | 없음 | 다른 장면이라는 표시. 바뀌면 새 장면이 420ms 동안 앞 장면 위로 나타난다. 같은 값이면 제자리에서 이어 그린다 |
| `stillTime` | 초 | `4` | 시계가 시작하는 시각. 움직일 수 없는 곳에서는 이 한 장만 보인다. 처음 한 번만 읽는다 |
| `frameIntervalMs` | ms | `0`(매 프레임) | 그리는 간격. 구름처럼 느린 장면은 50이면 충분하다 |
| `resolutionScale` | `1` · `2` | `1` | 2는 반 크기로 그려 두 배로 키운다(화소 4분의 1). 가는 선이 있는 장면에는 쓰지 않는다 |
| `paused` | boolean | `false` | 사용자가 멈춤을 고른 상태 |
| `lowPower` | boolean | `false` | 저전력 모드. 기기 상태는 제품이 읽어 넘긴다 |
| `accessibilityLabel` | string | 없음 | 장면이 정보일 때의 이름. 이미지로 읽는다. 없으면 장식이라 읽지 않는다 |
| `strength` | `soft` · `strong` | `soft` | 이름 장면만. `strong`은 위에 글이 거의 없거나 큰 글자만 있을 때 |
| `color` | `ColorReference` | 장면마다 정한 색 | 이름 장면만. 테마 역할 색으로만 바꾼다 |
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
- 5초 넘게 움직이는 장면에는 멈추는 길을 둔다(WCAG 2.2.2). 제품이 버튼을 두고 `paused`로 넘긴다.
- 제품 장면은 `size`를 꽉 채워 불투명하게 그린다. 바뀌는 동안 앞 장면이 아래에 그대로 남으므로 비치는 장면은 겹쳐 보인다.
- 제품 장면 위 글자의 대비는 제품이 맡는다.
- 시계는 `visible={false}`·`paused`·`lowPower`·동작 줄이기·앱이 뒤로 감에서 멈추고, 돌아오면 멈춘 자리에서 잇는다(첫 걸음은 최대 세 프레임).

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 장면 | `renderScene`만 | 이름 장면과 `renderScene` |
| `time` | `value`와 `onChange(draw)`. 웹에는 UI thread가 없어 그리는 함수를 등록한다 | Reanimated `SharedValue<number>` |
| 멈춤 | 화면 밖(IntersectionObserver)·가려진 페이지에서도 스스로 멈춘다 | 화면 밖은 모른다. `visible`로 알린다. 앱이 뒤로 가면 스스로 멈춘다 |
| 동작 줄이기 | 멈춘 그림 한 장, 장면은 바로 바뀐다 | 같다 |
| 크기·자리 | `className`·`layoutStyle` | `style` |

## 함정

- `stars`는 어두운 테마에서 가장 별답다. 밝은 테마에서는 흰 바탕의 작은 반짝임이다.
- 셰이더를 그리지 못하는 기기에서는 바탕색만 남고 내용은 그대로 보인다.
- 기기에서 확인하지 않은 것: 프레임 속도, 배터리, 오래 켜 둔 뒤의 움직임.

## 근거

- 2027-01-01 `renderScene`·Web: 비행중 창밖(`WindowScene`), 다에리 하늘, 스핀트 들판이 시계와 멈춤 규칙을 각자 만들고 있었다. 50ms·반 해상도·세 프레임 상한·420ms는 비행중의 값이다. SVG·View로 그리는 제품이 Skia를 들이지 않도록 `scene-backdrop-core`를 나눴다. 화면에서 확인하지 않았다.
- 2026-12-31 유틸버스 라이브러리 2차 묶음(사용자 승인): Skia는 이미 설치돼 있는데 쓸 길이 없었다. 셰이더 글이나 그림 파일을 받지 않고 이름만 받아, 라이선스와 깨진 셰이더를 걱정하지 않게 했다.
- 별도 밤 바탕을 두지 않은 까닭: 바탕을 바꾸면 그 위의 모든 글자색도 바꿔야 한다.
