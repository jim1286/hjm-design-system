# TimePicker

2026-10-19: 사용자가 승인한 통합 열 선택 디자인으로 독립 컴포넌트를 제공한다.
이 결정은 과거의 ‘Select 두 개로 충분하므로 새 renderer를 만들지 않는다’ 판단을 대체한다.
선택의창에서 날짜 선택 시트 안에 다시 시·분 Sheet가 열리는 실제 요구가 생겼고,
두 열의 초안·확정·취소와 접근성 이동을 제품별로 조립하지 않도록 HJM으로 옮겼다.

- 계약과 recipe: `src/time-picker.ts`. Web/RN: `@hjmds/react/time-picker`, `@hjmds/react-native/time-picker`.
- `presentation="field"`(기본): 필드 한 개 → Web Popover / Native Sheet 한 개. 두 열 선택은 초안이며 확인 버튼으로만 `onValueChange`한다. 닫기·Escape·바깥 누름·시트 dismiss는 확정하지 않는다.
- `presentation="inline"`: 같은 두 열을 기존 폼·시트 안에 표시한다. 최종 확인은 바깥 폼이 소유한다. 각 선택에서 완전하고 사용 가능한 값은 `HH:mm`, 미완성·선택 불가 초안은 `null`로 전달한다. 부모가 null을 반영해도 사용 중인 부분 선택은 유지한다.
- 2026-10-23 휠 피커 도입 요청: `selectionStyle="list"`는 기존 탭 목록, `"wheel"`은 관성 스크롤과 중앙 스냅이다. 별도의 WheelPicker를 만들지 않고 같은 초안·확정 계약을 확장했다. 추가 Native peer는 없다. 이 옵션은 개발 소스의 미게시 변경이다.
- 2026-12-23 기본값: iOS·Android는 `wheel`, Web은 `list`다. 목록이 휠과 똑같이 보여 돌려 놓고 이전 시각이 저장되는 일이 있었다. 목록에 다른 모양을 주는 안은 손가락으로 돌리는 습관을 그대로 두므로 고르지 않았다.
- 휠의 양 끝에 두 행씩 여백을 두어 첫 값·마지막 값도 중앙에 놓인다. 가장 가까운 사용 가능 행으로 스냅하고, 같은 거리이면 앞 행을 선택한다. 초기 배치·외부 값 갱신·프로그램 정렬은 선택 이벤트가 아니다. 빈 `inline` 값은 첫 행을 보여도 선택하지 않고 중앙 테두리도 그리지 않으며, 빈 `field`는 지금 시각, `openAt`을 주면 그 시각의 초안으로 연다(`resolveTimePickerStart`). 간격 밖 값은 바로 앞 행에 테두리 없이 놓고, 기존 off-grid·불가한 조합을 자동으로 고치지 않는다.
- 사용자 스크롤이 지나는 사용 가능 값은 초안에 반영한다. 확인은 도는 중에도 누를 수 있고, 두 열이 스스로 멈춘 뒤 그 행을 보낸다. 누른 순간의 행을 쓰지 않는 이유는 JS가 화면보다 한두 행 늦어, 어느 행을 골라도 사람이 본 행과 어긋나기 때문이다(2026-12-23 선택의창 출발 시각이 1~2분 뒤처져 저장됐다). 멈출 행을 예측하지도 않는다. iOS `onScrollEndDrag`의 `targetContentOffset`은 RN 내부 delegate 순서(순서 없는 `NSHashTable`)에 따라 행 맞춤 전 값일 수 있다. 그래서 네이티브와 같은 맞춤 규칙을 한 번 더 적용한 자리(`resolveTimePickerLanding`)로 더 움직일지만 판정한다. 이미 맞춘 값에 다시 적용해도 같다.
- 멈춤은 시간 제한 없이 이벤트로 판정한다(`createTimePickerMotion`). Native는 `onMomentumScrollEnd`이고, 관성이 없어 iOS가 그 이벤트를 보내지 않는 놓기(속도 0, 양 끝, 감속률 0)는 `onScrollEndDrag`에서 바로 멈춘 것으로 본다. 활강 중인 휠을 끌지 않고 손가락으로 세웠다 떼면 `onTouchEnd`가 끝이다. 손가락이 끄는 동안 늦게 온 이전 활강의 끝 보고(Android)는 무시한다. 행 사이에 서면 가장 가까운 행으로 보내고 그 스크롤이 끝나야 멈춘 것이다. Web은 `scrollend`다.
- `ref`의 `settle(): Promise<string | null>`(`TimePickerHandle`)이 같은 기다림을 바깥 버튼에 준다. field의 확인도 이 길을 쓴다. 멈춰 있으면 바로 끝나고, 끝날 때는 `onValueChange`가 그 값을 이미 전달한 뒤다. 기다리는 동안 휠을 다시 만지거나, 바깥에서 값이 바뀌거나(프리셋 등), 비활성·읽기 전용이 되거나, 닫히거나 사라지면 `null`이다. 이미 기다리는 중이면 새 호출이 `null`을 받아 두 번 눌러도 한 번만 확정된다. Web은 시각을 답하는 순간 두 열을 그 시각에 세운다. Chromium은 회전이 이어지는 중에도 휠이 행에 닿으면 `scrollend`를 보내므로, 그대로 두면 남은 관성이 답한 시각과 다른 행으로 휠을 옮긴다(2026-12-23 14:42를 저장하고 14:51에 섰다). 저장에 실패해 폼이 남으면 아래 외부 `value` 변경과 같은 규칙으로 다음 회전을 받는다.
- inline의 각 값 변경은 바깥 폼의 초안이며 최종 확정은 바깥 폼이 소유한다. 시 변경으로 선택한 분이 불가능해져도 분을 임의로 바꾸지 않는다.
- 값은 `HH:mm | null`, 날짜·시간대·서머타임·현재 시각 계산은 제품 소유. 자정 `00:00`도 유효하다.
- `minuteStep` 기본 1. 60의 양의 정수 약수만 허용한다. 기존 값이 간격과 맞지 않아도 자동 반올림하지 않는다.
- `isTimeUnavailable(time)`은 제품이 제공한다. 시는 사용 가능한 분이 하나라도 있으면 선택할 수 있다. 선택한 분을 몰래 바꾸지 않으며, 그 조합이 불가하면 확인할 수 없다.
- 외부 `value` 변경은 초안에 반영한다. 도는 휠은 그 자리에서 두 열을 함께 끝내고 새 값의 행으로 옮긴다. 다음 렌더에 맡기면 지나가던 행이 새 시각에 섞이고, 우연히 값이 같은 열은 멈추지 않는다(2026-12-23 선택의창에서 19:08 프리셋이 19:45가 됐다). 손가락이 휠에 닿은 채면 휠은 손가락을 따라 움직일 수 있지만 고르지 않고, 떼면 새 값의 행으로 돌아온다. 다시 끌면 새 회전이다. 남은 움직임은 바깥 값이 몇 번 더 와도 고르지 않는다. Web은 트랙패드 관성과 브라우저의 행 맞춤이 값을 놓은 뒤에도 이어진다. `scrollend`나 포인터 위치는 입력이 끝났다는 증거가 아니므로, wheel 이벤트끼리의 입력 시각 간격이 250ms 미만으로 이어지는 동안은 옛 회전으로 보고 고르지 않는다. 그동안 목록의 세로 스크롤을 막아 새 값의 행에 세워 둔다(이미 진행 중이던 움직임은 되돌린다). 간격이 그 이상 벌어진 뒤의 wheel, 누르기, 키 입력은 새 회전이다. 서 있던 휠은 첫 wheel부터 고른다. 돌던 휠에 바깥 값을 넣거나 시각을 확정하고 250ms 안에 다시 굴리기 시작하면 옛 관성과 구분되지 않아, 한 번 쉬었다 굴릴 때까지 먹지 않는다(받아들이는 한계). Android는 누른 줄로 가던 이동을 멈추지 못하므로 그 줄에 닿는 즉시 되돌린다. 비활성·읽기 전용으로 전환하면 열린 선택기를 닫고 확정하지 않는다.
- Web: 열마다 roving focus, 방향키·Home·End가 비활성 항목을 건너뛰며 선택한다. 휠의 PageUp·PageDown은 보이는 줄 수(5)만큼 옮겨 고르고 끝에서 멈춘다. Enter/Space는 버튼 기본 동작. Popover가 초점·Escape·바깥/blur dismiss·복귀를 소유한다.
- Native: 각 값은 이름·checked/disabled 상태를 가진 radio이며 host 활성화를 사용한다. Sheet가 back·dismiss·safe area·복귀를 소유한다. 실제 VoiceOver/TalkBack 기기 검증과 host action 검사는 구분한다.
- 휠의 Web 표현은 기존 listbox·option·roving keyboard를 유지하고 CSS scroll snap과 [scrollend](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event)로 멈춤을 판정한다. scrollend 지원 브라우저가 필요하며 오래된 브라우저 대상은 기존 list를 선택한다. Native는 [ScrollView의 snapToOffsets](https://reactnative.dev/docs/scrollview#snaptooffsets)와 drag/momentum 이벤트를 사용한다. 열마다 adjustable 역할과 increment/decrement로 불가한 행을 건너뛴다. 내부 radio들은 휠에서 보조기술에 중복 노출하지 않는다.
- 동작 줄이기는 Provider 설정을 따른다. 값 정렬을 즉시 수행하며 Native 감속률은 0으로 설정한다. 스크롤 선택과 확정·취소 의미는 유지한다.

기존 Collection/Select는 단일 선택으로 닫히는 계약이다. TimePicker는 그 wrapper가 아니라 두 부분을 한 번에 확정하는 세션이다. 목록 값과 공통 Popover/Sheet/Button을 재사용하며, 날짜 엔진이나 새 native peer를 추가하지 않는다.

디자인 모티브: [Ant Design](https://ant.design/components/time-picker/)의 통합 열·확정,
[Material 3](https://m3.material.io/components/time-pickers/)의 큰 시각 표시.
색·모서리·간격은 HJM recipe와 소비 제품의 semantic palette를 따른다.

## 2026-10-23 개발 확인 범위

공통 계약 4개, Web 브라우저 13개, Native host 10개, 검색 연결 브라우저 1개가 통과했다.
양 renderer의 소스 빌드와 Web·Native Showcase 타입 확인도 통과했다. Web 실화면에서 분 휠을 굴려
`14:30 → 14:55` 변경과 중앙 정렬을 확인했다. 전체 renderer 테스트 타입 검사에는 기존
`packages/react/test/selection-motion.browser.test.tsx`의 미사용 `page` import 오류가 남아 있으며 변경 범위 밖이다.

Native 실제 제스처·VoiceOver/TalkBack 확인은 **미완료**다. 기존 iPhone 17 Pro·iOS 26.5에 설치된
Showcase 바이너리는 RN 0.86.2이고 소스는 0.88.0이어서 호환 개발 빌드를 시도했다.
메뉴 헤더 import와 이미지 로더 프로토콜은 기존 pnpm 패치에서 바로잡았지만,
`react-native-ios-utilities@5.2.0/ios/Sources/ObjcHelpers/UIView+RNIPaperHelpers.mm:34`가 RN 0.88에서
제거된 `RCTSurfacePresenterBridgeAdapter.bridge`를 참조하여 빌드가 중단됐다.
[어댑터 이관 조건](../../../docs/interaction-adapters.md#sdk-58-native-showcase-build-blocker-2026-10-23)을 해결한 뒤
현재 소스로 개발 바이너리를 빌드·설치하고 휠 제스처·취소·확정·보조기술 액션을 재개해야 한다.
호환성 미확인을 휠의 기기 검증 완료나 패키지 게시로 해석하지 않는다.
