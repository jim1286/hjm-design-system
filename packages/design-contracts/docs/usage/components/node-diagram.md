# NodeDiagram

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-31
- 근거: `src/node-diagram.ts`, Native `src/node-diagram.tsx`·`internal/diagram-engines.ts`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/데이터 표시/관계도`(Native)

## 언제 쓰나

가계도·조직도·순서도처럼 **누가 누구 아래인지, 무엇 다음이 무엇인지**를 상자와 선으로 보일 때 쓴다. 제품은 이름과 이어짐만 주고 자리는 부품이 정한다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 접고 펴는 목록, 60개를 넘는 단계 | [Tree](tree.md) |
| 한 줄로만 이어지는 진행 단계 | [JourneyProgress](journey-progress.md) |
| 사람이 직접 자리를 옮기는 그림 | 없음. 이 부품은 자리를 받지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `NodeDiagram` | 관계도. 베타 | 없음 | `@hjmds/react-native/node-diagram` |
| `NodeDiagramProps`·`DiagramNode`·`DiagramLink`·`DiagramDirection` | 타입 | 없음 | 같은 경로 |
| `nodeDiagramRecipe`·`resolveNodeDiagram` | 크기·배치 계산(배치 엔진은 renderer가 넘긴다) | `@hjmds/design-contracts/components/node-diagram` | 같은 경로 |

필요한 peer: `@dagrejs/dagre` ^3.1.5, `d3-hierarchy` ^3.1.2(둘 다 순수 JS), `react-native-svg`.

## 최소 사용 예

```tsx
// Native
import { NodeDiagram } from "@hjmds/react-native/node-diagram";

const nodes = [{ id: "dad", label: "아빠" }, { id: "mom", label: "엄마" }, { id: "me", label: "나", detail: "1998" }];
const links = [{ from: "dad", to: "me" }, { from: "mom", to: "me" }];

<NodeDiagram label={t("family.tree")} nodes={nodes} links={links} selectedId={selected} onNodePress={setSelected} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 그림 전체의 접근성 이름 |
| `nodes` | `{ id, label, detail? }[]` | 필수 | 60개까지(넘으면 RangeError). 형제는 준 순서대로 선다. `detail`은 아래 작은 글 한 줄 |
| `links` | `{ from, to }[]` | 필수 | 위(먼저)에서 아래(다음)로. 위가 둘 이상이어도 된다. 없는 id, 자기 자신은 TypeError다 |
| `direction` | `down` · `right` | `down` | `right`는 짧은 순서에만 쓴다 |
| `arrows` | boolean | `false` | 다음 쪽에 화살표. 순서도에 켠다 |
| `selectedId` · `onNodePress` | string · null, `(id) => void` | 없음 | 고른 상자는 굵은 테두리 |
| `describeNode` | `(node) => string` | 이름과 `detail` | 화면 읽기 문구. 누구의 자녀인지처럼 선이 하는 말을 넣는다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 상자는 모두 100×44, `detail`이 하나라도 있으면 모두 100×64. 폰 폭에 셋이 들어간다 | `nodeDiagramRecipe.node` |
| 간격 | 옆 16, 줄 사이 32(부모가 둘이면 40) | `nodeDiagramRecipe.gap` |
| 순서·정렬 | 부모가 하나씩이면 부모가 자녀들 가운데 위. 같은 부모들을 둔 자녀는 부모들 사이 한 점에 매달린다. RTL에서도 좌우를 뒤집지 않는다 | `resolveNodeDiagram` |
| 고정·스크롤 | 폭을 넘으면 스스로 옆으로 밀린다. 처음에는 첫 상자가 가운데다. 높이는 그림만큼이라 위아래는 화면이 스크롤한다 | `node-diagram.tsx` |

## 꼭 지킬 것

- 맨 위에 보일 사람을 `nodes`의 처음에 둔다.
- `nodes`와 `links`는 바뀔 때만 새 배열로 준다. 매번 새로 만들면 배치를 매번 다시 계산한다.
- 부부는 자녀로만 이어진다. 자녀가 없는 부부는 `detail`에 적는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/node-diagram` |
| 화면 읽기 | — | 상자를 `nodes` 순서로 읽는다. 선은 읽지 않으므로 `describeNode`를 준다 |

## 함정

- 부모가 둘 이상이거나 되돌아가는 이어짐이 있으면 좌우 순서는 선이 덜 겹치게 정해진다. 준 순서와 다를 수 있다.
- 기기에서 확인하지 않은 것: 처음 가운데로 옮기기, 옆으로 밀기, 화면 읽기.

## 근거

- 2026-12-31 유틸버스 라이브러리 2차 묶음(사용자 승인): 가계도·조직도를 부탁하면 그릴 부품이 없었다.
- 나무는 d3-hierarchy, 나머지는 dagre가 자리를 정한다. dagre만 쓰면 부모가 자녀 가운데에 서지 않고, 부모가 둘이면 부부가 떨어지고 선이 자녀 수만큼 겹쳐서 묶는 점을 넣었다.
- dagre가 정한 순서에서 이웃한 두 상자를 바꾸면 선이 덜 교차할 때 바꾼다. 재혼한 사람이 두 배우자 사이에 서지 않았다.
- 같은 줄의 가족 묶음끼리 가로선이 겹치면 높이를 나눈다. 재혼 가족에서 세 사람이 한 부모처럼 읽혔다.
