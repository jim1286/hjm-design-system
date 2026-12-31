# Barcode

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-31
- 근거: `src/barcode.ts`, Native `src/barcode.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/데이터 표시/바코드`(Native)

## 언제 쓰나

상품 번호나 회원 번호를 **매장 스캐너가 읽는 막대**로 보일 때 쓴다. EAN-13과 Code 128이다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 주소·긴 글을 휴대폰 카메라로 읽게 할 때 | [QRCode](qr-code.md) |
| 번호를 읽고 적기만 할 때 | [Text](text.md)의 `numeric` |
| 바코드를 **읽는** 화면 | 없음. 카메라는 제품이 소유한다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Barcode` | 막대 바코드. 베타 | 없음 | `@hjmds/react-native/barcode` |
| `BarcodeProps`·`BarcodeFormat` | 타입 | 없음 | 같은 경로 |
| `barcodeRecipe`·`resolveBarcode`·`ean13CheckDigit` | 크기와 막대 계산 | `@hjmds/design-contracts/components/barcode` | 같은 경로 |

필요한 peer: `react-native-svg`.

## 최소 사용 예

```tsx
// Native
import { Barcode } from "@hjmds/react-native/barcode";

<Barcode value={member.number} label={t("member.barcode")} invalidMessage={t("member.barcodeInvalid")} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | string | 필수 | EAN-13은 숫자 12자리(검사 숫자를 붙인다) 또는 맞는 13자리. Code 128은 영문·숫자·기호(ASCII 32~126) 48자까지. 글자는 한 자가 11칸, 숫자는 두 자가 11칸이라 폭 343dp에는 글자 26자쯤, 숫자는 48자까지 들어간다 |
| `format` | `ean13` · `code128` | `code128` | 상품 번호는 `ean13`, 회원·쿠폰 번호는 `code128` |
| `label` | string | 필수 | 접근성 이름. 뒤에 번호를 이어 읽는다 |
| `invalidMessage` | string | 필수 | 그릴 수 없거나 칸이 좁을 때 빈 자리에 보이는 말 |
| `showValue` | boolean | `true` | 막대 아래 번호. 스캐너가 못 읽으면 직원이 친다 |
| `height` | number(dp) | 72 | 막대 높이 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 칸 너비에 맞추되 한 칸(module) 1~3dp, 기기 픽셀의 정수배. 막대 높이는 `height` | `resolveBarcodeModuleSize`, `barcodeRecipe.height` |
| 간격 | EAN-13 왼쪽 11·오른쪽 7칸, Code 128 양쪽 10칸의 흰 여백 | `barcodeRecipe.quietZone` |
| 순서·정렬 | 가운데. 막대 아래에 번호 | `barcode.tsx` |
| 고정·스크롤 | 스크롤 안에 두어도 된다. 스캔하는 화면이면 스크롤 없이 한눈에 보이게 둔다 | 제품 |
| 좁은 폭·큰 글자 | 한 칸이 1dp보다 좁아지면 막대를 줄이지 않고 `invalidMessage`를 보인다 | `resolveBarcodeModuleSize` |
| 색 | 어두운 테마에서도 검정 막대·흰 바탕 | `barcodeRecipe` |

## 꼭 지킬 것

- 좌우 여백을 줄이는 카드 안에 다시 가두지 않는다. 긴 번호는 칸이 좁으면 그려지지 않는다.
- 화면 밝기는 올리지 않는다. 결제·적립 화면에서 필요하면 제품이 올리고 되돌린다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/barcode` |

## 함정

- 13자리의 검사 숫자가 틀리면 고쳐 그리지 않고 `invalidMessage`를 보인다. 다른 상품을 팔게 된다.
- 기기에서 확인하지 않은 것: 실제 스캐너·카메라로 읽기.

## 근거

- 검정·흰색 고정: QRCode와 같다. 스캐너는 밝은 바탕의 어두운 막대를 읽는다.
- 계산을 직접 센다: 2026-12-31 표 두 개와 검사 숫자라 새 의존성이 없다. 대조는 bwip-js 4.11.4로 했다(EAN-13 임의 2만 개 동일, Code 128 2만 개의 막대 폭·검사 값·되읽기 일치).
