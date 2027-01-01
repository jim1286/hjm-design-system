# LaunchScene

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 2.10.0
- 검토일: 2026-12-23
- 근거: `src/launch-scene.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

앱을 켤 때 시스템 시작 화면(정지 그림)을 이어받아 **브랜드 장면**을 한 번 보여 줄 때 쓴다. HJM은 시계, 눌러서 넘기기,
앱 준비 대기, 퇴장, 모션 줄이기, 스크린리더 숨김을 맡고 그림과 움직임은 앱이 공급한다. 2026-12-23 유틸버스의 시작 장면을
다른 앱도 따르기로 한 사용자 결정에서 공통 부분을 옮겼다.

베타(개발 소스·미게시) API다. Web renderer는 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 데이터를 불러오는 동안의 표시 | [Skeleton](skeleton.md) |
| 앱을 쓰는 중에 한 번 보여 주는 장면(발권·편지 열기·보내기) | [ScriptedScene](scripted-scene.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `LaunchScene` | 시작 장면의 껍데기. 베타 | 없음 | `@hjmds/react-native/launch-scene` |
| `LaunchClock`·`LaunchSceneProps` | 타입 | 없음 | 같은 경로 |
| `launchTiming` | 유지·퇴장·상한 시간 | 없음 | 같은 경로 |
| `launchPart`·`launchBump`·`launchOvershoot`·`launchShouldLeave` | 장면 곡선과 퇴장 판정 worklet | 없음 | 같은 경로 |

`react-native-reanimated`와 `react-native-worklets`(optional peer)가 설치돼 있어야 한다. `expo-splash-screen`은 HJM이 아니라 앱이 연결한다.

## 최소 사용 예

Web: 없음.

```tsx
// Native
import * as SplashScreen from "expo-splash-screen";
import { LaunchScene } from "@hjmds/react-native/launch-scene";

SplashScreen.setOptions({ duration: 0, fade: false });
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

<LaunchScene ready={settingsLoaded} ground="#ffffff" onStart={() => SplashScreen.hide()}>
  {(clock) => <MyMascot clock={clock} />}
</LaunchScene>
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 부모를 가득 덮는다 | `launch-scene.tsx` |
| 간격 | 없음 | 없음 |
| 순서·정렬 | 앱 뒤에 형제로 둔다. 그림은 가운데 | `launch-scene.tsx` |
| 고정·스크롤 | 앱 위에 고정. 재생하는 동안 아래 앱은 눌리지 않는다 | `launch-scene.tsx` |
| 좁은 폭 | 그림의 크기는 앱이 정한다 | 없음 |

## 꼭 지킬 것

- `t`가 0일 때 그림은 시스템 시작 화면과 크기·위치·배경이 같아야 한다. 다르면 이어받는 순간 튄다.
- 첫 프레임의 그림이 모두 준비되면 `pictureReady()`를 부른다(`Image.onLoadEnd`). 부르지 않아도 1초 뒤에는 시작한다.
- `ready`에는 설정·글꼴·첫 경로 같은 기기 안의 준비만 넣는다. 네트워크를 기다리지 않는다. 준비되지 않아도 4초에는 비킨다.
- 바탕은 스스로 걷히고, 그림은 앱이 `leave`(0→1)로 치운다.
- 앱을 켜자마자 뜨는 시트·권한 요청은 `onDone` 뒤에 연다. 네이티브 모달은 장면보다 위에 그려져 장면을 덮는다. 다시 재생하지 않을 때도 `onDone`은 불린다.
- 재생하는 동안 상태바 글자는 어두운 색이다. 바탕이 어두우면 `statusBar="light-content"`를 준다. 바탕이 반쯤 걷히면 장면이 놓고 앱이 정한 색으로 돌아간다.
  앱의 `StatusBar`는 뿌리에 두어 장면보다 먼저 붙인다(RN은 나중에 붙은 것을 따른다). 그러면 장면이 떠 있는 동안 장면이 이기므로, 장면 그림 안에 `StatusBar`를 또 두거나 앱의 글자색을 `onDone`까지 미루지 않는다. 그렇게 하면 어두운 앱이 다 드러난 뒤까지 검은 글자가 남는다.
- 프로세스당 한 번만 재생한다. 모션 줄이기는 기기 설정을 직접 따르며 provider의 `reducedMotion`은 쓰지 않는다.
