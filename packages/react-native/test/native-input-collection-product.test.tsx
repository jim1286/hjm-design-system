import type { ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { ActivityIndicator, Modal, Pressable, TextInput } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Checkbox,
  CheckboxGroup,
  Combobox,
  HjmNativeProvider,
  Menu,
  RadioGroup,
  SearchField,
  SegmentedControl,
  Select,
  Text,
  TextArea,
} from "../src/index.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(node: ReactNode): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">{node}</HjmNativeProvider>,
      { createNodeMock: () => ({ focus: vi.fn() }) },
    );
  });
  return renderer!;
}

function byLabel(renderer: ReactTestRenderer, label: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === label);
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Native field and choice product adapters", () => {
  it("accepts an accessibility-only TextArea and renders SearchField affordance adapters", () => {
    const textArea = render(<TextArea accessibilityLabel="메모 입력" />);
    expect(textArea.root.findByType(TextInput).props.accessibilityLabel).toBe("메모 입력");

    const renderLeading = vi.fn(() => <Text>검색 아이콘</Text>);
    const renderClearIcon = vi.fn(() => <Text>지우기 아이콘</Text>);
    const renderBusyIndicator = vi.fn(() => <Text>대기 아이콘</Text>);
    const onClear = vi.fn();
    const search = render(
      <SearchField
        accessibilityLabel="선수 검색"
        busyLabel="검색 중"
        clearLabel="검색어 지우기"
        defaultValue="손흥민"
        onClear={onClear}
        renderBusyIndicator={renderBusyIndicator}
        renderClearIcon={renderClearIcon}
        renderLeading={renderLeading}
        trailing={<Text>후행</Text>}
      />,
    );
    expect(renderLeading).toHaveBeenCalledWith(expect.objectContaining({ disabled: false }));
    expect(renderClearIcon).toHaveBeenCalledWith(expect.objectContaining({ size: expect.any(Number) }));
    expect(search.root.findAll((node) => node.children.includes("후행"))).toHaveLength(0);
    act(() => byLabel(search, "검색어 지우기").props.onPress());
    expect(onClear).toHaveBeenCalledOnce();
    act(() => {
      search.update(
        <HjmNativeProvider reducedMotion theme="light">
          <SearchField
            accessibilityLabel="선수 검색"
            busy
            busyLabel="검색 중"
            clearLabel="검색어 지우기"
            renderBusyIndicator={renderBusyIndicator}
          />
        </HjmNativeProvider>,
      );
    });
    expect(renderBusyIndicator).toHaveBeenCalled();
  });

  it("supports mixed/read-only Checkbox slots and immutable CheckboxGroup control", () => {
    const onCheckedChange = vi.fn();
    const mixed = render(
      <Checkbox
        checked="mixed"
        label="전체 선택"
        onCheckedChange={onCheckedChange}
        renderIndicator={({ checked }) => <Text>{String(checked)}</Text>}
      />,
    );
    expect(byLabel(mixed, "전체 선택").props.accessibilityState.checked).toBe("mixed");
    act(() => byLabel(mixed, "전체 선택").props.onPress());
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    const readOnlyChange = vi.fn();
    const readOnly = render(
      <Checkbox checked label="약관" onCheckedChange={readOnlyChange} readOnly readOnlyLabel="읽기 전용" />,
    );
    act(() => byLabel(readOnly, "약관").props.onPress());
    expect(readOnlyChange).not.toHaveBeenCalled();
    expect(byLabel(readOnly, "약관").props.accessibilityHint).toContain("읽기 전용");

    const initial = new Set(["sports"]);
    const onValueChange = vi.fn();
    const group = render(
      <CheckboxGroup
        accessibilityLabel="관심사"
        items={[{ id: "sports", label: "스포츠" }, { id: "music", label: "음악" }]}
        onValueChange={onValueChange}
        value={initial}
      />,
    );
    act(() => byLabel(group, "음악").props.onPress());
    expect(initial).toEqual(new Set(["sports"]));
    expect(onValueChange).toHaveBeenCalledWith(new Set(["sports", "music"]));
    expect(() => render(
      <CheckboxGroup
        accessibilityLabel="오류"
        items={[{ id: "known", label: "알려짐" }]}
        onValueChange={() => undefined}
        value={new Set(["missing"])}
      />,
    )).toThrow(/must exist/u);
  });

  it("uses the shared card presentation by default for standalone and grouped choices", () => {
    const checkbox = render(<Checkbox checked label="기본 체크" />);
    const [checkboxStyle] = byLabel(checkbox, "기본 체크").props.style({ pressed: false });
    expect(checkboxStyle).toMatchObject({
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 12,
    });

    const radio = render(
      <RadioGroup
        accessibilityLabel="기본 라디오 그룹"
        items={[{ value: "standard", label: "기본 라디오" }]}
      />,
    );
    const [radioStyle] = byLabel(radio, "기본 라디오").props.style({ pressed: false });
    expect(radioStyle).toMatchObject({
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 12,
    });

    const group = render(
      <CheckboxGroup
        accessibilityLabel="기본 체크 그룹"
        items={[{ id: "email", label: "기본 그룹 체크" }]}
      />,
    );
    const [groupStyle] = byLabel(group, "기본 그룹 체크").props.style({ pressed: false });
    expect(groupStyle).toMatchObject({
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 12,
    });
  });

  it("renders Radio and Segmented leading slots with recipe appearances", () => {
    const radioLeading = vi.fn(() => <Text>라디오 선행</Text>);
    const radio = render(
      <RadioGroup
        accessibilityLabel="배송"
        indicator="none"
        items={[{ value: "fast", label: "빠름", description: "내일 도착" }]}
        orientation="horizontal"
        presentation="card"
        renderLeading={radioLeading}
        size="small"
      />,
    );
    expect(radioLeading).toHaveBeenCalledWith(
      expect.objectContaining({ value: "fast" }),
      expect.objectContaining({ selected: false, size: expect.any(Number) }),
    );
    expect(byLabel(radio, "빠름").props.accessibilityState.checked).toBe(false);

    const segmentLeading = vi.fn(() => <Text>세그먼트 선행</Text>);
    render(
      <SegmentedControl
        label="보기"
        items={[{ value: "list", label: "목록", renderLeading: segmentLeading }]}
      />,
    );
    expect(segmentLeading).toHaveBeenCalledWith(
      expect.objectContaining({ selected: true, color: expect.any(String) }),
    );
  });
});

describe("Native collection surfaces", () => {
  it("exposes read-only collection triggers as disabled without opening them", () => {
    const selectOpen = vi.fn();
    const select = render(
      <Select
        accessibilityLabel="언어"
        dismissLabel="닫기"
        items={[{ id: "ko", label: "한국어", textValue: "한국어" }]}
        onOpenChange={selectOpen}
        placeholder="선택"
        readOnly
      />,
    );
    const selectTrigger = select.root.find((node) => node.props.accessibilityRole === "combobox");
    expect(selectTrigger.props.accessibilityState.disabled).toBe(true);
    act(() => selectTrigger.props.onPress());
    expect(selectOpen).not.toHaveBeenCalled();

    const combobox = render(
      <Combobox
        accessibilityLabel="도시"
        clearLabel="지우기"
        dismissLabel="닫기"
        emptyMessage="없음"
        items={[{ id: "seoul", label: "서울", textValue: "서울" }]}
        loadingMessage="검색 중"
        readOnly
      />,
    );
    expect(combobox.root.findByType(TextInput).props).toMatchObject({
      editable: false,
      accessibilityState: expect.objectContaining({ disabled: true }),
    });

    const menuOpen = vi.fn();
    const menu = render(
      <Menu
        dismissLabel="닫기"
        items={[{ id: "profile", label: "프로필" }]}
        onOpenChange={menuOpen}
        readOnly
        triggerLabel="계정 메뉴"
      />,
    );
    const menuTrigger = menu.root.findAllByType(Pressable).find(
      (node) => node.props.accessibilityLabel === "계정 메뉴",
    );
    expect(menuTrigger).toBeDefined();
    expect(menuTrigger?.props.accessibilityState.disabled).toBe(true);
    act(() => menuTrigger?.props.onPress());
    expect(menuOpen).not.toHaveBeenCalled();
  });

  it("supports Select sections, reasoned close, leading adapters, and after-dismiss selection", () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    const onSelectionChange = vi.fn();
    const onAfterDismiss = vi.fn();
    const renderOptionLeading = vi.fn(() => <Text>국기</Text>);
    const renderer = render(
      <Select
        defaultOpen
        dismissLabel="닫기"
        accessibilityLabel="언어"
        onOpenChange={onOpenChange}
        onSelectionAfterDismiss={onAfterDismiss}
        onSelectionChange={onSelectionChange}
        placeholder="선택"
        renderOptionLeading={renderOptionLeading}
        sections={[{
          id: "asia",
          label: "아시아",
          items: [{ id: "ko", label: "한국어", textValue: "한국어" }],
        }]}
      />,
    );
    expect(renderer.root.findAllByType(Modal)).toHaveLength(1);
    act(() => byLabel(renderer, "한국어").props.onPress());
    expect(onSelectionChange).toHaveBeenCalledWith("ko");
    expect(onOpenChange).toHaveBeenCalledWith(false, "selection");
    expect(onAfterDismiss).not.toHaveBeenCalled();
    act(() => {
      vi.runOnlyPendingTimers();
    });
    expect(onAfterDismiss).toHaveBeenCalledWith("ko");
    expect(renderOptionLeading).toHaveBeenCalledWith(
      expect.objectContaining({ id: "ko" }),
      expect.objectContaining({ placement: "option" }),
    );
  });

  it("supports Combobox section states, retry, leading adapters, and after-dismiss commit", () => {
    vi.useFakeTimers();
    const onCommitAfterDismiss = vi.fn();
    const onOpenChange = vi.fn();
    const renderer = render(
      <Combobox
        defaultOpen
        accessibilityLabel="도시"
        clearLabel="지우기"
        dismissLabel="닫기"
        emptyMessage="없음"
        loadingMessage="검색 중"
        onCommitAfterDismiss={onCommitAfterDismiss}
        onOpenChange={onOpenChange}
        renderLeading={() => <Text>도시 아이콘</Text>}
        sections={[{
          id: "kr",
          label: "대한민국",
          items: [{ id: "seoul", label: "서울", textValue: "서울" }],
        }]}
      />,
    );
    act(() => byLabel(renderer, "서울").props.onPress());
    expect(onOpenChange).toHaveBeenCalledWith(false, "selection");
    expect(onCommitAfterDismiss).not.toHaveBeenCalled();
    act(() => {
      vi.runOnlyPendingTimers();
    });
    expect(onCommitAfterDismiss).toHaveBeenCalledWith("seoul", "selection");

    const localized = render(
      <Combobox
        accessibilityLabel="선수 검색"
        clearLabel="지우기"
        defaultOpen
        dismissLabel="닫기"
        emptyMessage="없음"
        items={[{ id: "lee", label: "이정후", textValue: "이정후" }]}
        loadingMessage="검색 중"
        openHint="두 번 탭하여 선수 찾기를 열어요"
        sheetTitle="비교 선수"
      />,
    );
    expect(localized.root.findAllByType(TextInput)[0]!.props.accessibilityHint)
      .toBe("두 번 탭하여 선수 찾기를 열어요");
    // Collection sheets keep their title in the accessibility tree, following the shared no-visible-title policy.
    expect(localized.root.findAll((node) => node.props.accessibilityLabel === "비교 선수" && node.props.accessibilityRole === "header").length).toBeGreaterThan(0);
    expect(localized.root.findAll((node) => node.children.includes("비교 선수"))).toHaveLength(0);

    const onRetry = vi.fn();
    const error = render(
      <Combobox
        accessibilityLabel="도시"
        asyncState={{ status: "error", message: "실패" }}
        clearLabel="지우기"
        defaultOpen
        dismissLabel="닫기"
        emptyMessage="없음"
        items={[]}
        loadingMessage="검색 중"
        onRetry={onRetry}
        retryLabel="다시 시도"
      />,
    );
    const retry = error.root.findAllByType(Pressable).find((node) =>
      node.findAll((candidate) => candidate.children.includes("다시 시도")).length > 0,
    );
    expect(retry).toBeDefined();
    act(() => retry?.props.onPress());
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("supports sectioned Menu actions and executes navigation only after teardown", () => {
    vi.useFakeTimers();
    const onAction = vi.fn();
    const onActionAfterDismiss = vi.fn();
    const onOpenChange = vi.fn();
    const renderer = render(
      <Menu
        defaultOpen
        dismissLabel="닫기"
        onAction={onAction}
        onActionAfterDismiss={onActionAfterDismiss}
        onOpenChange={onOpenChange}
        sections={[{
          id: "account",
          label: "계정",
          items: [{ id: "logout", label: "로그아웃", textValue: "로그아웃", tone: "danger" }],
        }]}
        triggerLabel="계정 메뉴"
      />,
    );
    act(() => byLabel(renderer, "로그아웃").props.onPress());
    expect(onAction).toHaveBeenCalledWith("logout");
    expect(onOpenChange).toHaveBeenCalledWith(false, "selection");
    expect(onActionAfterDismiss).not.toHaveBeenCalled();
    act(() => {
      vi.runOnlyPendingTimers();
    });
    expect(onActionAfterDismiss).toHaveBeenCalledWith("logout");
  });

  it("renders busy collection messages without exposing unavailable options", () => {
    const select = render(
      <Select
        asyncState={{ status: "loading", message: "불러오는 중" }}
        dismissLabel="닫기"
        label="팀"
        items={[]}
        placeholder="선택"
        defaultOpen
      />,
    );
    expect(select.root.findAllByType(ActivityIndicator)).not.toHaveLength(0);
    expect(select.root.findAll((node) => node.props.accessibilityLabel === "불러오는 중")).not.toHaveLength(0);

    const menu = render(
      <Menu
        asyncState={{ status: "loading", message: "메뉴 불러오는 중" }}
        defaultOpen
        dismissLabel="닫기"
        items={[]}
        triggerLabel="메뉴"
      />,
    );
    expect(menu.root.findAll((node) => node.props.accessibilityLabel === "메뉴 불러오는 중")).not.toHaveLength(0);
  });
});

it("dismisses Select from its named sheet handle without committing a choice", () => {
  const onOpenChange = vi.fn(); const onSelectionChange = vi.fn();
  const tree = render(<Select label="지역" dismissLabel="지역 선택 닫기" placeholder="지역 선택" defaultOpen
    items={[{ id: "mapo", label: "마포구", textValue: "마포구" }]} onOpenChange={onOpenChange} onSelectionChange={onSelectionChange} />);
  const close = tree.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === "지역 선택 닫기" && typeof node.props.style !== "function" && node.props.style?.alignSelf === "center")!;
  expect(close).toBeDefined();
  // The drawn strip is short; hitSlop reaches the 44 target.
  expect(close.props.style.minWidth).toBeGreaterThanOrEqual(44);
  expect(close.props.style.height + (close.props.hitSlop.top + close.props.hitSlop.bottom)).toBeGreaterThanOrEqual(44);
  act(() => close.props.onPress());
  expect(onOpenChange).toHaveBeenCalledWith(false, "programmatic");
  expect(onSelectionChange).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

// Utilverse QA round 30 (독서 모임 v1463): a saved pick left the items (a list without those already chosen) while the
// parent still passed its key, and the RangeError took the whole screen down. It is drawn as no selection and reported.
it("draws a controlled key the items dropped as no selection and reports null once", () => {
  const onSelectionChange = vi.fn();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const people = [{ id: "a", label: "김영희", textValue: "김영희" }, { id: "b", label: "박순자", textValue: "박순자" }];
  const picker = (items: typeof people) => (
    <Select label="발제자" placeholder="발제할 회원을 골라 주세요" dismissLabel="닫기" items={items} selectedKey="a" onSelectionChange={onSelectionChange} />
  );
  const tree = render(picker(people));
  expect(tree.root.findAll((node) => node.children.includes("김영희")).length).toBeGreaterThan(0);
  expect(() => act(() => tree.update(<HjmNativeProvider reducedMotion theme="light">{picker([people[1]!])}</HjmNativeProvider>))).not.toThrow();
  expect(onSelectionChange).toHaveBeenCalledTimes(1);
  expect(onSelectionChange).toHaveBeenCalledWith(null);
  expect(tree.root.findAll((node) => node.children.includes("발제할 회원을 골라 주세요")).length).toBeGreaterThan(0);
  act(() => tree.update(<HjmNativeProvider reducedMotion theme="light">{picker([people[1]!])}</HjmNativeProvider>));
  expect(onSelectionChange).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
  act(() => tree.unmount());
});
