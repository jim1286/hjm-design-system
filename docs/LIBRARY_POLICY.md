# HJM Design System 라이브러리 적용 정책

## Optional interaction adoption — 2026-09-30

The user requested all six candidates in the [research](plans/oss-absorption-research-2026-09-30.md).
[Interaction adapters](interaction-adapters.md) records exact peers, licenses, ownership, removal and
the conditional-export and native-availability patch for Screen Transitions 4.0.0. These are optional entries; root
imports retain their existing native-module requirements. Motion Primitives' selected pattern uses
browser WAAPI with a packaged MIT notice instead of an animation engine (framer-motion until 2026-12-23).
Manifest/lock and central library-policy changes are justified by this adoption, not a blanket
approval for every component from these upstream repositories. Native peer warnings on the base
RN 0.81 fixture are not evidence of optional-host compatibility. Device testing and publication are
separate from typechecking, browser tests and JavaScript exports.

기준: 2026-09-08. [포트폴리오 공통 정책](https://github.com/jim1286/app-portfolio/blob/main/docs/LIBRARY_POLICY.md)과
[Query 정책](https://github.com/jim1286/app-portfolio/blob/main/docs/libraries/TANSTACK_QUERY_POLICY.md)을 이 저장소에도 적용한다.
라이브러리 선택은 제품의 framework·runtime 경계 안에서 하며, 모듈마다 별도 원칙을 복제하지 않는다.
중앙 변경을 아직 게시하지 않은 로컬 적용에서는 함께 둔 `app-portfolio` checkout의 같은 경로를 원문으로 읽는다. GitHub 링크는 게시 후 소비 경로이며 원격 반영 완료를 뜻하지 않는다.

공용 계약·React·React Native renderer가 각각 호환성 원문을 소유한다. renderer의 React 계열은 peer 계약이며 앱 상태·QueryClient·HTTP·인증·제품 API를 DS로 가져오지 않는다. 변경은 공개 API·접근성·대표 소비 앱 영향으로 검증한다. 상세 배포 범위는 RELEASE_GOVERNANCE 문서를 따른다.

대표 구현의 실제 진입 파일·수정 근거·동작 검사·미검증 범위는 [2026-09-08 구현 경계 조사표](https://github.com/jim1286/app-portfolio/blob/main/docs/audits/2026-09-08/LIBRARY_BOUNDARIES.md)의 이 저장소 행을 따른다. manifest와 lock의 전체 위치·직접 선언은 같은 감사의 `library-inventory.json`이 기록한다.

## 의존성 및 변경 계약

- 실제 버전은 각 manifest와 lockfile이 원문이다. 중앙 [등록부](https://github.com/jim1286/app-portfolio/blob/main/docs/library-policy.json)의 `hjm-design-system` 항목은 채택한 라이브러리·허용 버전 계열·Query 소스 소유권을 기록한다.
- 적용 분류: `framework`, `native-platform`, `storage`, `testing`, `toolchain`, `ui`.
- manifest 추가·이동·삭제는 중앙 `repositories.hjm-design-system.manifests`와 실제 패키지 소비 관계를 함께 갱신한다. 빈 manifest도 등록한다.
- 새 라이브러리·다른 major 계열·Git/path source 변경은 사용 목적, 기존 기능 중복, renderer/서버 경계, 제거 방법과 관련 검증을 기록한 뒤 중앙 등록부도 갱신한다.
- HTTP는 runtime별 공용 transport, runtime 입력은 소유 schema, 비밀은 secure adapter, UI 로컬 상태는 화면/도메인 owner를 사용한다. 별도 캐시·HTTP client·schema를 화면에서 임의로 만들지 않는다.
- 버전 숫자를 맞추기 위한 framework 호환성 무시나 불필요한 패키지 추가는 하지 않는다. peer·SDK·빌드 도구는 해당 호환성 계약을 우선한다.

## 검사와 증거

포트폴리오 루트에서 다음을 실행한다. 독립 checkout의 설치·제품 검사는 해당 저장소의 기존 명령을 사용한다.

```bash
npm ci --ignore-scripts --prefix scripts/library-policy-tools
node scripts/check-library-policies.mjs --module hjm-design-system
```

중앙 검사는 direct manifest 경로·등록·버전 계열·근거 파일 존재와 등록된 Query key factory/생성 위치를 검사한다. 문서 내용의 정확성이나 모든 간접 호출까지 증명하지 않는다.
API 요청의 모든 입력, 계정 격리, persistence race, 실기기 동작은 해당 행동 테스트와 QA로 확인한다.
이 문서와 정적 검사 통과만으로 전체 library API의 런타임 검증이나 원격 required gate 설치를 주장하지 않는다.

## 전이 의존성 보안 권고 처리 — 2026-09-10

Dependabot alerts 6건(high 2·medium 3·low 1)을 확인하고 아래와 같이 정리했다.
전부 lockfile의 전이 의존성이며 게시되는 `dependencies`/`peerDependencies`는 바뀌지 않았다.

락파일 갱신(`pnpm update --recursive`)으로 닫힌 것:

| 패키지 | 변화 | 권고 |
| --- | --- | --- |
| js-yaml | 3.15.1 → 3.15.2, 4.3.1 → 4.3.2 | high 2건 |
| @vitest/mocker | vitest 4.1.11 상향에 포함 | medium |

`pnpm-workspace.yaml`의 `overrides`로 닫은 것:

| 패키지 | 변화 | 이유 |
| --- | --- | --- |
| valibot | 1.2.0 → 1.4.2 | 같은 major 안의 minor이고 트리에 1.4.2가 이미 있어 중복 사본까지 없어진다 |

**닫지 않고 남긴 것과 근거.** 둘 다 dev 전용 toolchain의 전이 의존성이고, 하한을 올리려면
상위 도구에 major를 강제해야 한다. 게시 산출물에는 들어가지 않으므로 소비 앱에 전달되지 않는다.

| 패키지 | 현재 → 요구 | 상위 | 남긴 이유 |
| --- | --- | --- | --- |
| esbuild | 0.27.7 → 0.28.1 (low) | storybook 10.4.4 | 0.x minor는 semver 관례상 breaking이다. low 1건을 위해 storybook 빌드 경로를 흔들지 않는다 |

두 항목은 상위 도구가 올라올 때 함께 해소한다. 상위 major를 강제하는 override는 넣지 않는다.
이 판단은 정적 검토이며, 빌드 도구의 런타임 노출 범위를 실측한 것은 아니다.

또한 이 저장소의 `packageManager`는 `pnpm@11.18.0`으로, 포트폴리오 baseline인 11.24.0과
다르다. 이번 변경 범위가 아니라 그대로 뒀고 HJM 릴리스 절차에서 함께 정한다.

### uuid는 닫았다 — 판단을 정정한다 (2026-09-10, 같은 날 추가)

위에서 `uuid` 7.0.3(`xcode@3.0.1` 경유)을 major 4단계 차이라는 이유로 남기기로 했다.
**두 가지 근거로 판단을 바꿨다.**

1. **포트폴리오 안에 선례가 넷 있다.** taground·unairplane·spint·diairy가 모두
   `'xcode>uuid': 11.1.1` 중첩 override를 쓰고 각 저장소 검사를 통과한다. Xcode 프로젝트
   파서 경로에서 이 major override가 동작한다는 근거가 추측이 아니라 실측으로 있었다.
2. **남겨 두면 Actions가 계속 빨간색으로 남는다.** Dependabot updater가 매 실행마다
   실패한다 — 닫을 수 없는 보안 권고를 자동 수정하려다 실패하는 것이다.

```
security_update_not_possible {
  "dependency-name": "uuid",
  "latest-resolvable-version": "7.0.3",
  "lowest-non-vulnerable-version": "14.0.0"
}
Error: The updater encountered one or more errors.
```

`xcode@3.0.1`이 `~7.0.0`을 선언하므로 Dependabot이 도달할 수 있는 최대가 7.0.3이고,
그것이 여전히 취약하므로 수정안을 만들지 못한다. 이 실패는 **매 Dependabot 실행마다
반복**되며 다른 실제 문제를 가린다. override로 하한을 적는 것이 그 반복을 끝내는 유일한 길이다.

검증: `pnpm ci:check` exit 0 — packages 검사, renderer 번들 예산, workspace·evidence·docs·
governance 검사, **양쪽 showcase**(native check + web storybook build, canonical story 94개와
navigation page 13개 검증)까지 전부.

남은 것은 `esbuild`(low) 하나다. 그것은 storybook 10.4.4가 0.27.7을 끌어오고 0.x minor를
건너야 해서 남긴다. 다만 이 항목은 Dependabot updater를 실패시키지 않는다 —
security update 대상이 아니기 때문이다.
## Liquid Toast optional renderer — 2026-09-28

User-requested absorption of expo-dynamic-notifications adds Skia 2.6.2, Reanimated 4.5.1 and Worklets
0.10.1 as optional renderer peers, development typecheck dependencies and Native showcase runtime.
The optional `toast-liquid` and `thinking-orb` entries import these runtimes; later native adapters also use Reanimated through their separately documented entries. The default Metro fixture rejects these modules during
resolution, including when installed locally, so ordinary consumers do not acquire an implicit native
module requirement. Geometry, timing and lifecycle stay within the existing Toast contract.

Expo 57/RN 0.86.2 is the effect's bundle fixture. Reanimated/Worklets declare RN 0.83–0.86, whereas the
base renderer still tests RN 0.81.6. The resulting development-only peer warning does not establish
effect support on 0.81. A separate entry was chosen over raising the base renderer's RN minimum.
No Expo-only UI modules or network clients are added. Removing the adapter and presentation hint
restores standard Toast; removal of native peers requires the host's normal binary update procedure.

See [usage and compatibility](../packages/react-native/docs/liquid-toast.md) and
[design decisions](plans/liquid-toast.md). Native UI, performance and assistive-technology checks are
separate from mock tests and JS bundling. Original source license notices ship in both packages that
contain adapted code. Native package `files` includes its usage document as well as the notice.

## ThinkingOrb source absorption — 2026-09-29

User-requested absorption vendors MIT geometry/presets at Thinking Orbs commit
`de85557ca220332586d070d8788c0e1d6e877a0d`, rather than adding its React package as a
runtime dependency. Only the optional Native entry uses the existing Skia/Reanimated peers.
Root exports do not load the engine or these optional peers. The source/license record,
catalog freeze exception, compatibility and promotion conditions are in
[ThinkingOrb](../packages/design-contracts/docs/thinking-orb.md). Removing this entry and
its host usage restores ordinary Spinner; no app dependencies or release versions change here.

## Optional presentation adoption — 2026-09-29

The user explicitly requested all six shortlisted libraries with platform-specific adoption allowed.
[Optional adapters](../packages/design-contracts/docs/optional-adapters.md) records exact versions,
entry points, MIT provenance, host setup, failure behavior, removal cost and runtime evidence limits.
NumberFlow and Bloom extend web Statistic/Menu; Zoom Toolkit, Keyboard Controller, Gorhom Sheet
and Zeego supply native-specific capabilities. They are optional peers plus development dependencies,
with actual runtime imports only in opt-in entries. This avoids imposing native linking requirements
on the base renderer. Central library-policy.json registers the new direct dependencies and lanes.
Zeego's older exact peer versions follow its published contract; newer native-module majors were
rejected as an unverified substitution. Native device and transitive security audits remain separate.

## Native showcase build compatibility — 2026-09-29

Android RN 0.86.2 compilation exposed `@react-native-menu/menu@1.2.2` calling the old
Java `setHitSlopRect` API after RN 0.81 converted it to a Kotlin property. The pinned
workspace patch uses property access and preserves both superclass hit testing and
the menu TouchDelegate update. A blind major override was rejected because Zeego
pins 1.2.2. Remove this patch when Zeego adopts an upstream compatible release.
This workspace patch is not inherited by consumers installing the published HJM
package; Android hosts using the optional context-menu adapter need the same patch
until that upstream update. It is unrelated to ThinkingOrb's renderer implementation.

Skia postinstall is explicitly enabled in `pnpm-workspace.yaml`: its binary packages
were installed, but the required copy into `libs/` had been skipped and CMake could
not find `libskia.a`. The official `install-skia` command restored those files.
See [upstream API migration issue](https://github.com/react-native-menu/menu/issues/1144).

The complete iOS showcase now uses ios-context-menu 3.2.1 and ios-utilities 5.2.0.
Their podspecs respect RN 0.86's prebuilt dependency mode instead of forcing an old
Folly version. Two pinned patches handle Xcode 27's iOS 16 subtitle availability
and exclude the removed legacy RCTRootContentView reference from Fabric builds.
Keeping the legacy fallback in Fabric was rejected because it caused a linker
failure. Remove these patches when the upstream packages include equivalent fixes.
The full iOS build and a native menu save action passed on the existing iPhone 17
simulator. The Orb-only autolinking/story filter has therefore been removed.

## iOS 27 showcase launch fix — 2026-09-29

`HJMNativeShowcase-2026-09-29-174721.ips` confirms the UIKit
`___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke`
SIGTRAP at launch. Expo 57.0.21 lacks the required scene delegate. The showcase
uses Expo ~57.0.25 and the existing portfolio scene-lifecycle config plugin, which
creates the scene-owned window and preserves Expo URL forwarding. Hand-editing
generated ios files was rejected because prebuild would discard the fix. Remove
the plugin when Expo's template owns scene wiring. This is showcase host repair,
not a claim about a published consumer app or OS-wide release validation.

## Optional QR encoding and test decoding

`qrcode-generator@2.0.4` is an optional peer of both QRCode renderer entries and a
dev dependency for typechecking/showcase tests. Base renderer entries and contracts
remain independent of the encoder. Native QR rendering additionally requires
`react-native-svg@15.15.5`. `jsqr@1.4.0` is test-only: decoding the actual generated
matrix catches corrupt UTF-8 or module geometry that SVG snapshots would miss.
These versions are registered in the central library policy; installing unrelated
optional presentation peers is not required for QRCode.

## Physical iPhone development preview — 2026-10-01

The user requested the native design-system preview on the same private remote development page as their Expo apps. `expo-dev-client ~57.0.19` (MIT, Expo SDK 57) belongs only to the native showcase host and supplies the launcher/Fast Refresh runtime; the published renderer remains Expo-independent. Removing it requires replacing the physical-device launcher workflow. The dedicated Metro uses private Tailscale HTTPS because iPhone ATS rejected HTTP. Contract and renderer dist builds are watched alongside Metro, so source edits reach the workspace preview without changing published export contracts. Native changes still require rebuilding the showcase.

## Static generated avatars — 2026-10-01

The user's visual integration request adds `blobatar`, `@blobatar/react`, and
`@blobatar/react-native` at exactly 2.7.0 (MIT). They are optional renderer peers,
development dependencies for checks, and showcase runtime dependencies. Only
`/avatar-blobatar` imports them. A second generator was rejected because it would
drift from upstream artwork and Web/Native identity. Native uses the existing SVG
peer; the animated entry, Reanimated and Worklets are not imported. No new native
binary dependency or postinstall was introduced. Removing the adapter restores
Avatar initials; consumers opt in rather than changing all profiles implicitly.
Exact versions pin the seed-to-face generation. Root registry entries document
this same 2.x adoption; this paragraph supplies the rationale for JSON changes.

## Selected Lucide glyphs and decorative surfaces — 2026-10-01

`lucide-react` and `lucide-react-native` 1.49.0 (ISC) are optional adapter peers
and showcase dependencies. Named glyph imports flow through the existing Icon
frame; importing the HJM root does not import Lucide. A dynamic icon dictionary
was rejected to avoid bundling the entire library. Missing semantic mappings are
explicit errors. Package licenses remain with upstream packages. The Native
adapter's public seam includes scalar appearance props only so supported RN
versions do not exchange incompatible StyleProp declarations.

EffectSurface uses no new engine dependency: Web uses SVG/WAAPI, Native uses the
existing react-native-svg and core Animated. It independently implements simple
seeded gradients/noise rather than redistributing Shaders.com code or presets.

## Lucide as the only icon artwork — 2026-11-05

The user made Lucide the single icon source and asked for HJM's hand-drawn semantic paths to be removed
(their refresh arrowheads shipped detached from the arc, and they drifted from the Lucide glyphs products
placed beside them). `@hjmds/react` now depends on `lucide` 1.49.0 (ISC, no dependencies or peers) and paints
the built-in Icon, toast close and photo-source marks from its icon nodes through named imports, so bundlers
keep only those icons. In 2.6.0 `@hjmds/react-native` made `lucide-react-native` and `react-native-svg` required peers: `/icon-svg`
and every core control draw their marks with Lucide components imported per icon file (Metro does not tree-shake
the package barrel). Contracts stay
dependency-free and only name each icon (`semanticIconLucideNames`). A meaning Lucide lacks maps to its
nearest icon (`trendFlat` → `equal`); drawing a new mark needs the user's explicit approval. Every managed
Native consumer already shipped both packages except utilverse, which adopted them first. Web text-character marks,
the toggle-feedback defaults and the play/pause morph moved to Lucide in the same release.

## Native typography candidate loader — 2026-10-01

`showcase/native` uses Expo SDK-matched `expo-font@57.0.4` directly for the
Typography Studio's explicit OTF/TTF URI loader. The same version already existed
in the lockfile and ExpoFont was present in the host Podfile.lock; no second font
engine or runtime package dependency is introduced. This replaces unverified
`status=ready` story arguments with `loadAsync` followed by `isLoaded`. Stale
responses do not replace the current candidate. Expo retains registration for the
app process; reset changes only preview selection. Loader errors retain system
font fallback. Removing this studio loader removes the direct dependency; no
product font or font binary is bundled. Device registration/rendering was subsequently verified with a Satoshi candidate; see
[Native evidence](evidence/native-visual-integration-2026-10-01/README.md). Pod registration and Metro/type checks alone do not prove it.

## Native test and Storybook peer alignment — 2026-10-01

The renderer test workspace now uses `react-native@0.86.2`, matching the existing Expo 57 showcase and the declared Reanimated 4.5.1 / Worklets 0.10.1 compatibility range (RN 0.83–0.86). Leaving test RN 0.81.6 in that graph made `pnpm peers check` fail even while mocked renderer tests passed. This changes the development dependency only: the public base peer range stays `>=0.81`; optional native modules keep their own narrower host requirements. React Native 0.86.2 CLI requires matching metro-config 0.86.2, which declares Metro ^0.84.3; the smoke tool therefore uses Metro 0.84.3 and must pass the production bundle probe. These toolchain lanes are added to the central registry without removing the older lanes used elsewhere. No installed app binary is upgraded by this change.

Native Storybook remains 10.4.4 with the binary's safe-area-context 5.7.0. Its caret ranges had resolved Native UI/theming/common to 10.6.0, whose UI requires safe-area 5.8.0 and Storybook ^10.5.4. Scoped workspace overrides pin these Native UI modules to 10.4.4 and their React renderer to 10.4.0; the latter declares Storybook ^10.4.0. Web keeps its existing 10.6 renderer. Upgrading safe-area merely to satisfy a development UI dependency was rejected because it would require changing the installed native binary. Remove these pins when the Native host, UI modules and native peers are intentionally upgraded together. Package manifests from the exact registry versions were inspected before changing resolution.

React Native's 0.86 lane is already registered centrally for this workspace; no new library is introduced. Matching Metro toolchain lanes are recorded as described above. Installation uses `--ignore-scripts` because all affected changes are development JS/type dependencies and the existing native host is retained. Verification includes fresh peer resolution, package checks, both showcases and a development-host smoke.

## Video dialog product host — 2026-10-07

The reference audit requests an actual media preview, not a fake play button.
Native Showcase uses `expo-video@57.0.5` (MIT), the Expo SDK 57 documented lane,
only as the product-owned host inside the existing HJM Dialog. HJM published
packages gain no video dependency or new overlay state engine. The central
registry adds `npm:expo-video` / `registry:57` for this development host.

The host is loaded only after `requireOptionalNativeModule("ExpoVideo")` succeeds,
so an older development client can explain missing support without crashing.
This fallback is not playback evidence. No native binary is rebuilt by installing
the JS package. The hook releases its player on modal content unmount; autoplay,
background playback, PiP and Native fullscreen are not enabled because a short
preview must stop when its dialog closes. Remove the dependency when removing
the Native preview. Web uses the browser video element with no extra engine.
Source: https://docs.expo.dev/versions/v57.0.0/sdk/video/ .

## Progressive blur experimental host — 2026-10-07

The reference investigation found end-of-list occlusion and requires actual
Web/Native comparison before promotion. Published ProgressiveBlur renderers add
no blur/mask engine peer. Native receives a product-owned renderLayer callback;
only Showcase installs expo-blur 57.0.3 (MIT), matching Expo SDK 57, and
@react-native-masked-view/masked-view 0.3.2 (MIT), its bundled module lane.
react-native-svg 15.15.5 is now a direct Showcase dependency because the example
renders its alpha mask directly; this is the existing HJM peer version/lane.
Expo Go 57 declares SVG 15.15.4, so the installed host must be checked separately
and is not assumed identical to the 15.15.5 development-client host.

The central registry adds the two new libraries and HJM consumption. Dynamic
loading follows native module/view availability checks; absent support leaves the
list usable with an explicit notice. Android connects BlurTargetView, blurTarget
and dimezisBlurView so the legacy semitransparent fallback is not passed off as
blur. Older-Android cost, masked UIKit backdrop behavior and per-device layer
counts remain experimental until measured. Remove these Showcase dependencies
if the host example is removed. No binary is rebuilt by installation.

## Document file export Showcase host — 2026-10-07

The reference experiment must exercise an actual file, rather than calling text sharing a file save.
Native Showcase adds MIT expo-file-system 57.0.7 and expo-sharing 57.0.22, pinned to the installed
Expo 57.0.25 bundled module lanes. Published contracts/renderers gain no storage or sharing peer.
The central registry already permits registry:57 and now records HJM consumption. FileSystem and
ExpoSharing native availability is checked before loading either package; no binary is rebuilt.

The host writes a generated TXT into a unique Showcase cache directory, verifies readback, then
opens the share sheet. No personal files or remote URLs are read. expo-sharing returns Promise<void>
and does not expose a saved/cancelled receipt, so only initiation is displayed. Cache files remain
available to receiving applications; deleting them immediately after the Promise resolves could
race a recipient read. QA removes only verified fixture files after recording their hash. Removing
this example also removes its two Showcase dependencies. Sources: the installed packages' public
types/native implementations and https://docs.expo.dev/versions/v57.0.0/sdk/sharing/ .

## 2026-10-19 라이브러리 업데이트

사용자의 포트폴리오 의존성 갱신 요청으로 manifest와 lock을 함께 갱신했다. 주요 변경: expo ~58.0.14, react-native 0.88.0, vitest ^5.0.5, vite ^7.3.7 / 8.3.4.

Vitest 5의 Vite 필수 peer를 실제 검사 소비처에 devDependency로 선언한다. Node 타입은 지원 Node 계열에 맞추고 native 라이브러리는 Expo SDK의 조합을 우선한다. TypeScript compiler API 소비와 SDK peer 검토 없이 TypeScript 7을 강제하지 않는다. 기존 앱 버전·배포·스토어 제출 상태는 이 작업에서 올리지 않는다.

검증 결과·설치 가능한 버전 선택 근거·미완료 항목은 [중앙 업데이트 기록](https://github.com/jim1286/app-portfolio/blob/main/docs/design/LIBRARY_UPDATE_2026-10-19.md)에 구분한다. 현재 기록은 로컬 작업이며 해당 중앙 Git URL의 원격 게시를 뜻하지 않는다.

SDK 58의 RN 0.88은 InteractionManager와 NativeMethods를 제거하고 host instance 타입을 바꿨다. renderer는 공개 ComponentRef 기반으로 이관하며 emitted declaration에 RN private 경로를 노출하지 않는다. masked-view 0.3.2의 제거된 타입 참조는 타입 전용 patch로 직접 수정했고 upstream이 해당 선언을 고친 버전을 게시하면 제거한다. 공식 SDK 58 scene template과 겹치는 HJM의 SDK 57 전용 플러그인은 제거했다. 소스·JS 번들 확인과 새 native binary·기기 QA·npm 게시는 별개다.

### RN 0.88 Fabric runtime access

2026-10-23: rebuilding the complete SDK 58 Native Showcase failed because ios-utilities 5.2.0
read `.bridge` from the removed `RCTSurfacePresenterBridgeAdapter`. Its UIApplication lookup also
assumed `RCTAppDelegate` and recursively called itself for scene-based Expo delegates.
The existing pinned patch now gives `RNIUtilitiesModule` a weak `surfacePresenter` property;
RN's `RCTInstance._attachBridgelessAPIsToModule` injects it through `setSurfacePresenter:`.
Fabric helpers read that actual per-runtime presenter, so mounting-manager, component registry
and scheduler access no longer depend on a Paper bridge or an AppDelegate subclass.
The host object is installed through `RCTTurboModuleWithJSIBindings`, using the runtime and
CallInvoker provided by React. JS callbacks use that paired invoker rather than a removed
`RCTCxxBridge.runtime` lookup. Framework-qualified React imports support the prebuilt headers.
Legacy-only adapter access is guarded by `RCT_REMOVE_LEGACY_ARCH`; it is unavailable in that architecture.
This does not disable Fabric or remove native adapters from the showcase. Remove the patch additions
when upstream supports the same per-runtime lifecycle and RN 0.88's removed legacy API.

The installed old showcase also had `RCT_jsLocation=localhost:8187` and Worklets C++ 0.10.1 while
current JS requires 0.13.0. Local Storybook uses port 8084; setting the correct bundle address
restores delivery but a matching native rebuild is still required. The launch scripts now explicitly
select the development client and `hjm-showcase` scheme rather than Expo Go.

Validation: the complete SDK 58 iOS Debug showcase build succeeded on 2026-10-23 with all optional
native adapters linked. On the existing iPhone 17 Pro / iOS 26.5 in Device Hub, Storybook
loaded its on-device story list and the category-filter Pills story; selecting Place changed both
the checked radio and its result text. This launch check does not establish every adapter flow.

## 2026-12-25 라이브러리 갱신 (같은 메이저)

사용자 지시("앱등 라이브러리도 다 업데이트 해줘"). 네이티브 부품은 npm 최신이 아니라 Expo 58.1 호환표를 따른다: expo 58.1.5,
react-native 0.88.2, worklets 0.13.3, safe-area-context 5.11.1. react 19.3.0, gesture-handler 3.3, keyboard-controller 1.22.7,
svg 15.16.0, async-storage 2.2.0은 표와 같아 그대로 뒀다. 그 밖에는 vitest 5.1.2, vite 8.4.5(쇼케이스 웹도 7에서 8로), Storybook 10.6.11/10.7.3,
lucide 계열 1.96.0, dnd-kit 0.5.4, sortables 1.11.0, reanimated-carousel 5.2.2, screen-transitions 4.2.0, teleport 1.3.0, React Navigation 7.5.5.

- **peer 범위.** 정확한 버전으로 묶으면 앱이 자기 때에 올릴 수 없어 같은 메이저(0.x는 같은 마이너)로 넓혔다: lucide-react(-native) ^1.49.0,
  dnd-kit ~0.5.0, sortables ^1.10.1, reanimated-carousel ^5.1.1, React Navigation ^7.4.1, worklets 0.13.x, safe-area-context ~5.11.1 추가.
  screen-transitions는 우리 패치가 버전마다 필요해 4.0.0과 4.2.0만 받는다.
- **아이콘.** 렌더러가 부르는 아이콘 경로는 1.49.0과 1.96.0에 모두 있다. HJM이 그리는 67개 가운데 그림이 달라진 것은 circle-question-mark 하나이고 뜻은 같다.
- **expo-modules-core override 제거.** Xcode 27.2 컴파일 수정이 든 버전을 expo 58.1.5가 직접 부른다. 게시 기간 예외도 함께 지웠다.
- **패치.** screen-transitions 4.2.0에는 두 수정이 없어 같은 패치를 옮겼다. ios-context-menu, ios-utilities, masked-view는 새 버전이 없다.
  `packages/react-native/docs/patches`의 두 iOS 사본은 실제 패치보다 낡아 있어 맞췄다.
- **playwright 1.64.1 유지.** 새 버전은 새 브라우저 파일을 내려받아야 한다.
- 네이티브 빌드, 타입 검사, 코드 시험은 하지 않았다. 설치된 쇼케이스 앱은 새로 빌드해야 이 JS와 맞는다.

### 메이저 (같은 날, 따로 커밋)

- **@react-native-menu/menu 1.2.2 → 2.4.0.** 우리 패치의 세 수정(Kotlin 속성 두 곳, React/RCTBridge 헤더)이 들어 있어 패치를 지웠다. 2.4는 hitSlop을
  메뉴의 터치 영역 확장에 넣지 않지만 HJM과 Zeego는 그 값을 넘기지 않는다. Zeego 3.0.6이 1.2.2를 정확히 요구해 peer 경고 하나가 남는다. 가리지 않고 둔다.
  네이티브 빌드와 메뉴 열기는 아직 확인하지 않았다.
- **framer-motion 13.5.1 → 14.14.0.** bloom-menu(MorphingMenu)만 쓴다. 15.0.3은 배치 움직임을 처음 쓸 때 불러와서, 메뉴의 첫 열림이 폭 110에서 203으로
  한 번에 뛰었다(둘째 열림은 정상). 13.5.1과 14.14.0은 첫 열림부터 이어진다. bloom-menu나 framer-motion이 미리 불러올 길을 주면 15로 간다.
- **보류:** Storybook 11(iOS 촬영 도구가 이 위에서 돌아 촬영이 끝난 뒤), TypeScript 7(우리 검사 도구가 컴파일러 API를 쓰는데 7.1의 기본 진입점은 버전 번호만 준다),
  @changesets/cli 3(버전 올리기를 돌려 봐야 확인된다. 다음 게시 때 정한다), Expo 58 표 밖의 네이티브 메이저.
