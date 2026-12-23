import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BellRing, Blocks, Globe, Layers, LayoutGrid, Navigation, Pointer, Table2, TextCursorInput, Type, type LucideIcon } from "lucide-react";

import {
  antDesignReferenceSystem,
  componentCatalog,
  designSystemVersion,
  summarizeAntDesignCoverage,
  summarizeComponentRoadmap,
  type ComponentCatalogEntry,
  type ComponentCategory,
  type ComponentRoadmapState,
} from "@hjmds/design-contracts";
import { showcaseEnvironmentMatrix } from "@hjmds/design-contracts/showcase";
import {
  componentCategoryExplorerHref,
  componentStoryHref,
} from "./components/story-factory";
import { categoryLabels, relationshipLabels, roadmapStateLabels } from "./components/showcase-labels";
import { Button, ButtonLink } from "@hjmds/react/actions";
import { List, ListRow, Statistic } from "@hjmds/react/display";
import { EmptyState } from "@hjmds/react/feedback";
import { TextField } from "@hjmds/react/forms";
import { Stack, Surface, Text } from "@hjmds/react/layout";
import { Tabs } from "@hjmds/react/navigation";
import { ProportionBar } from "@hjmds/react/proportion-bar";
import { Toast } from "@hjmds/react/toast";

const catalog: readonly ComponentCatalogEntry[] = componentCatalog;
const explorerHref = "?path=/story/components-overview--explorer";

const categories: readonly Readonly<{ id: ComponentCategory; description: string; Icon: LucideIcon }>[] = [
  { id: "foundation", description: "글자, 아이콘과 의미 기반 기본 요소", Icon: Type },
  { id: "layout", description: "구성, 리듬과 반응형 구조", Icon: LayoutGrid },
  { id: "action", description: "명령, 이동과 핵심 행동", Icon: Pointer },
  { id: "input", description: "데이터 입력, 검증과 선택", Icon: TextCursorInput },
  { id: "navigation", description: "경로, 보기 전환과 목록 이동", Icon: Navigation },
  { id: "data-display", description: "구조화된 내용과 정보 밀도", Icon: Table2 },
  { id: "feedback", description: "진행, 결과와 알림", Icon: BellRing },
  { id: "overlay", description: "겹쳐 뜨는 초점과 맥락 영역", Icon: Layers },
  { id: "provider", description: "웹·앱을 아우르는 설정 경계", Icon: Globe },
  { id: "utility", description: "플랫폼 보조 기능과 구조 효과", Icon: Blocks },
];

const roadmapDescriptions: Readonly<Record<ComponentRoadmapState, string>> = {
  "contract-ready": "규칙과 핵심 로직이 있어 제품 화면에서 확인할 차례예요.",
  composed: "이미 있는 컴포넌트를 조합해 해결했어요.",
  "evidence-needed": "실제 제품에서 쓰인 근거를 더 모은 뒤 안정 단계로 옮겨요.",
  prerequisite: "먼저 만들어야 할 기반이 있어요.",
  declined: "HJM의 방향이나 실행 환경과 맞지 않아 만들지 않아요.",
};

const noop = () => {};

const featured: readonly Readonly<{ name: string; description: string; preview: ReactNode }>[] = [
  { name: "Button", description: "화면에서 가장 중요한 행동 하나", preview: <Button>계속하기</Button> },
  { name: "Field", description: "이름표, 설명과 오류를 입력에 묶는 틀", preview: <TextField label="선수 이름" defaultValue="홍길동" /> },
  { name: "Surface", description: "관련 있는 내용을 묶는 면", preview: <Surface bordered padding="md"><Stack gap="xxs"><Text emphasis="strong">강변 산책</Text><Text tone="muted">42분 · 3.1km</Text></Stack></Surface> },
  { name: "Tabs", description: "같은 대상을 다른 보기로 전환", preview: <Tabs label="보기" items={[{ id: "overview", label: "개요" }, { id: "usage", label: "사용법" }, { id: "api", label: "API" }]} /> },
  { name: "Toast", description: "방금 한 일의 결과를 짧게 알림", preview: <Toast descriptor={{ id: "home-toast", tone: "success", title: "저장했어요", description: "언제든 다시 고칠 수 있어요.", closeLabel: "닫기" }} onDismissRequest={noop} /> },
  { name: "EmptyState", description: "비어 있는 이유와 다음에 할 일", preview: <EmptyState title="아직 기록이 없어요" description="첫 산책을 남겨 보세요." /> },
];

/** Pictures of the components, not controls: inert keeps them out of the tab order and the accessibility tree. */
function HeroPreview() {
  return (
    <Surface inert bordered padding="lg" radius="lg">
      <Stack gap="lg">
        <Statistic density="hero" descriptor={{ id: "home-distance", label: "이번 주에 걸은 거리", value: "14.2", suffix: "km" }} />
        <List label="산책 기록">
          <ListRow title="강변 길" trailing={<Text tone="muted">42분</Text>} />
          <ListRow title="뒷산 둘레길" trailing={<Text tone="muted">1시간 5분</Text>} />
          <ListRow title="동네 한 바퀴" trailing={<Text tone="muted">28분</Text>} />
        </List>
        <Button>산책 시작하기</Button>
      </Stack>
    </Surface>
  );
}

export function Introduction() {
  const roadmap = Object.entries(summarizeComponentRoadmap()) as [ComponentRoadmapState, number][];
  const nextSteps = roadmap.filter(([state, count]) => count > 0 && state in roadmapDescriptions);
  const { relationships } = summarizeAntDesignCoverage();

  return (
    <main className="hjm-page hjm-home">
      <header className="hjm-home-hero">
        <div className="hjm-home-copy">
          <p className="hjm-eyebrow">HJM Design System · v{designSystemVersion}</p>
          <h1 className="hjm-title">조용한 화면 위에<br />중요한 순간만 선명하게.</h1>
          <p className="hjm-lead">웹과 앱이 같은 토큰과 규칙으로 화면을 만들어요.</p>
          <nav className="hjm-home-actions" aria-label="바로 가기">
            <ButtonLink href={explorerHref}>전체 컴포넌트 보기</ButtonLink>
            <ButtonLink tone="secondary" href="?path=/story/foundations-colors--default">기초 요소 보기</ButtonLink>
            <ButtonLink tone="ghost" href="?path=/story/components-catalog--evidence-matrix">구현·검증 현황</ButtonLink>
          </nav>
        </div>
        <HeroPreview />
      </header>

      <section className="hjm-showcase-section" aria-labelledby="featured-title">
        <h2 className="hjm-section-title" id="featured-title">대표 컴포넌트</h2>
        <div className="hjm-feature-grid">
          {featured.map(({ name, description, preview }) => {
            const entry = catalog.find((candidate) => candidate.name === name);
            return entry ? (
              <article className="hjm-feature-card" key={name}>
                <div className="hjm-feature-preview" inert><div>{preview}</div></div>
                <div className="hjm-feature-link"><ListRow title={name} description={description} href={componentStoryHref(entry)} trailingAccessory="disclosure" /></div>
              </article>
            ) : null;
          })}
        </div>
      </section>

      <section className="hjm-showcase-section" aria-labelledby="categories-title">
        <h2 className="hjm-section-title" id="categories-title">분류별로 찾기</h2>
        <div className="hjm-category-grid">
          {categories.map(({ id, description, Icon }) => (
            <ListRow key={id} href={componentCategoryExplorerHref(id)} title={categoryLabels[id]} description={description}
              leadingIcon={{ presentation: "glyph", render: ({ size, strokeWidth }) => <Icon aria-hidden size={size} strokeWidth={strokeWidth} /> }}
              trailing={`${catalog.filter((entry) => entry.category === id).length}개`} trailingAccessory="disclosure" />
          ))}
        </div>
      </section>

      {nextSteps.length ? (
        <section className="hjm-showcase-section" aria-labelledby="roadmap-title">
          <h2 className="hjm-section-title" id="roadmap-title">남은 일</h2>
          <List label="남은 일">
            {nextSteps.map(([state, count]) => <ListRow key={state} title={roadmapStateLabels[state]} description={roadmapDescriptions[state]} trailing={`${count}개`} />)}
          </List>
        </section>
      ) : null}

      <section className="hjm-showcase-section" aria-labelledby="coverage-title">
        <h2 className="hjm-section-title" id="coverage-title">{antDesignReferenceSystem.name}과 견준 범위</h2>
        <Stack gap="md">
          <Text tone="muted">모양과 API는 옮기지 않고, 풀려는 문제만 HJM의 방식으로 다시 나눴어요.</Text>
          <ProportionBar label={`${antDesignReferenceSystem.name} 대응 방식`} emptyLabel="견준 항목이 없어요"
            segments={(["direct", "adapted", "decomposed"] as const).map((id) => ({ id, label: relationshipLabels[id], value: relationships[id], valueLabel: `${relationships[id]}개` }))} />
        </Stack>
      </section>

      <section className="hjm-showcase-section" aria-labelledby="environment-title">
        <h2 className="hjm-section-title" id="environment-title">예제마다 확인하는 환경</h2>
        <List label="예제마다 확인하는 환경">
          {showcaseEnvironmentMatrix.map((environment) => <ListRow key={environment.id} title={environment.label} />)}
        </List>
      </section>
    </main>
  );
}

const meta = { includeStories: ["Overview"],
  id: "home-overview", title: "배포/컴포넌트/개요/사용 안내",
  component: Introduction,
  excludeStories: ["Introduction"],
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof Introduction>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Overview: Story = { name: "개요",};
