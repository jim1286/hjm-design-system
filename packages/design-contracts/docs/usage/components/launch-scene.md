# LaunchScene

- 단계: 컴포넌트
- 상태: 개발(베타)
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-23
- 근거: `src/launch-scene.tsx`. 유틸버스 시작 장면(2026-12-22)을 여러 앱이 따르기로 한 사용자 결정에서 공통 부분만 옮겼다

## 언제 쓰나

앱을 켤 때 시스템 시작 화면(정지 그림)을 이어받아 짧은 브랜드 장면을 한 번 보여 줄 때 쓴다.
HJM은 시계, 눌러서 넘기기, 앱 준비 대기, 퇴장, 모션 줄이기, 스크린리더 숨김을 맡는다.
그림과 움직임은 앱이 공급한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 데이터를 불러오는 동안의 표시 | [Skeleton](skeleton.md) |
| Web | 없음 |

## 공개 이름과 import

`@hjmds/react-native/launch-scene`: `LaunchScene`, `LaunchClock`, `launchTiming`, 곡선 도우미 `launchPart`·`launchBump`·`launchOvershoot`.
`react-native-reanimated`와 `react-native-worklets`가 설치돼 있어야 한다. HJM은 `expo-splash-screen`에 의존하지 않는다.

## 최소 사용 예

```tsx
SplashScreen.setOptions({ duration: 0, fade: false });
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

<HjmNativeProvider>
  <App />
  <LaunchScene ready={settingsLoaded} ground="#ffffff" onStart={() => SplashScreen.hide()}>
    {(clock) => <MyMascot clock={clock} />}
  </LaunchScene>
</HjmNativeProvider>
```

## 지킬 것

- `t`가 0일 때 그림은 시스템 시작 화면과 크기·위치·배경이 같아야 한다. 다르면 이어받는 순간 튄다.
- 첫 프레임의 그림이 모두 준비되면 `pictureReady()`를 부른다(`Image.onLoadEnd`). 부르지 않아도 1초 뒤에는 시작한다.
- `ready`에는 설정·글꼴·첫 경로 같은 기기 안의 준비만 넣는다. 네트워크를 기다리지 않는다. 준비되지 않아도 4초에는 비킨다.
- 바탕은 스스로 걷히고, 그림은 앱이 `leave`(0→1)로 치운다.
- 재생하는 동안 상태바 글자는 어두운 색이다. 바탕이 어두우면 `statusBar="light-content"`를 준다.
- 프로세스당 한 번만 재생한다.
