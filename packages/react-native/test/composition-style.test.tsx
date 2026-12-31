import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, Text as NativeText, TextInput, View, type ViewStyle } from "react-native";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  Button,
  Card,
  Field,
  HjmNativeProvider,
  Surface,
  TextArea,
  TextField,
  hjmCompositionStyleKeys,
  type ButtonProps,
  type FieldProps,
  type HjmCompositionStyle,
  type HjmCompositionStyleProp,
  type SurfaceProps,
  type TextAreaProps,
  type CardProps,
  type ContainerProps,
  type IconButtonProps,
  type SectionProps,
  type StackProps,
  type SwitchProps,
  type TagProps,
  type TextProps,
  type SheetProps,
  type SheetSize,
} from "../src/index.js";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
  .IS_REACT_ACT_ENVIRONMENT = true;

function render(node: React.ReactNode): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion theme="light">
        {node}
      </HjmNativeProvider>,
    );
  });
  return renderer!;
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!Array.isArray(style)) return (style ?? {}) as Record<string, unknown>;
  return Object.assign({}, ...style.map(flattenStyle));
}

describe("React Native composition style boundary", () => {
  it("clips raised card media without removing the surface shadow", () => {
    const renderer = render(<Card tone="raised" radius="lg" media={<View testID="card-media" />} />);
    const clippingFrame = renderer.root.findAllByType(View).find(node => {
      const style = flattenStyle(node.props.style);
      return style.overflow === "hidden" && style.borderRadius === 16;
    });
    expect(clippingFrame?.findByProps({ testID: "card-media" })).toBeDefined();
    const surface = renderer.root.findAllByType(View).find(node => flattenStyle(node.props.style).elevation === 4);
    expect(flattenStyle(surface?.props.style).overflow).toBe("visible");
    act(() => renderer.unmount());
  });

  it("rejects untyped public paint overrides without exposing the private recipe renderer", () => {
    const unsafe = { style: { backgroundColor: "red" } };
    expect(() => render(<Button {...unsafe}>Save</Button>)).toThrow("Button style/labelStyle were removed");
  });

  it("exports one reusable layout-only type for Stable Core props", () => {
    const placement = {
      alignSelf: "stretch",
      flexGrow: 1,
      marginEnd: 8,
      marginTop: 16,
      width: "100%",
    } satisfies HjmCompositionStyle;

    expect(placement).toMatchObject({ flexGrow: 1, marginTop: 16, width: "100%" });
    expect(hjmCompositionStyleKeys).toEqual(expect.arrayContaining([
      "alignSelf",
      "flex",
      "marginTop",
      "width",
    ]));
    expectTypeOf<ButtonProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<SurfaceProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<FieldProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<TextAreaProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    // 배치 전용 style은 컴포넌트마다 따로 열지 않는다. 하나라도 빠지면 소비 앱이
    // 그 컴포넌트에서만 legacy `style`을 쓸 수밖에 없어 계약이 무너진다.
    expectTypeOf<TextProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<StackProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<ContainerProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<SectionProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<CardProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<TagProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<SwitchProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();
    expectTypeOf<IconButtonProps["layoutStyle"]>()
      .toEqualTypeOf<HjmCompositionStyleProp | undefined>();

    type ControlledVisualValue = HjmCompositionStyle[
      | "backgroundColor"
      | "borderRadius"
      | "height"
      | "opacity"
      | "padding"
      | "transform"
    ];
    type ControlledVisualValueIsExcluded = NonNullable<ControlledVisualValue> extends never
      ? true
      : false;
    expectTypeOf<ControlledVisualValueIsExcluded>().toEqualTypeOf<true>();

    const invalidPlacement = {
      // @ts-expect-error Controlled visual keys are not composition styles.
      backgroundColor: "#ff0000",
    } satisfies HjmCompositionStyle;
    const invalidTypography = {
      // @ts-expect-error Text typography keys are not composition styles.
      fontSize: 20,
    } satisfies HjmCompositionStyle;
    const legacyVisualStyle: ViewStyle = { backgroundColor: "#00ff00" };
    const invalidButtonPlacement = {
      // @ts-expect-error A broad ViewStyle variable cannot bypass the composition boundary.
      layoutStyle: legacyVisualStyle,
    } satisfies Pick<ButtonProps, "layoutStyle">;
    void invalidPlacement;
    void invalidTypography;
    void invalidButtonPlacement;
  });

  it("keeps recipe paint while accepting canonical placement", () => {
    const renderer = render(
      <>
        <Button
          layoutStyle={{ marginTop: 8, width: "100%" }}
          onPress={() => undefined}
        >
          저장
        </Button>
        <Surface
          layoutStyle={{ flexGrow: 1, marginTop: 9 }}
          testID="canonical-surface"
        />
        <Field
          label="사용자 정의 필드"
          layoutStyle={{ marginTop: 10 }}
        >
          <View testID="field-control" />
        </Field>
        <TextArea
          accessibilityLabel="설명"
          layoutStyle={{ marginTop: 11 }}
        />
      </>,
    );

    const button = renderer.root.findByType(Pressable);
    expect(flattenStyle(button.props.style({ pressed: false }))).toMatchObject({

      marginTop: 8,
      width: "100%",
    });
    const surfaceHost = renderer.root.findAllByType(View).find(
      (node) => node.props.testID === "canonical-surface",
    );
    expect(flattenStyle(surfaceHost?.props.style)).toMatchObject({

      flexGrow: 1,
      marginTop: 9,
    });
    expect(flattenStyle(renderer.root.findByProps({ testID: "field-control" }).parent?.props.style))
      .toMatchObject({ marginTop: 10 });
    expect(flattenStyle(renderer.root.findByType(TextInput).props.style))
      .not.toMatchObject({ fontSize: 31 });
    const textAreaFrame = renderer.root.findAllByType(View).find((node) => {
      const style = flattenStyle(node.props.style);
      return style.marginTop === 11;
    });
    expect(flattenStyle(textAreaFrame?.props.style)).toMatchObject({

      marginTop: 11,
    });
  });
});

describe("sheet height axis", () => {
  it("keeps sheet height in the recipe instead of a caller style", () => {
    // 소비 제품이 `contentStyle={{ height: "60%" }}`로 시트 높이를 정하고 있었다.
    // 높이는 recipe 소유이므로 semantic 단계로 노출하고, contentStyle은 배치 전용으로
    // 좁혔다. auto는 내용이 높이를 정하고 maxHeightRatio가 상한을 잡는다.
    expect(sheetRecipe.sizes).toMatchObject({
      auto: null,
      medium: 0.6,
      large: 0.85,
      full: 1,
    });
    expect(sheetRecipe.defaults.size).toBe("auto");
    expectTypeOf<SheetProps["size"]>().toEqualTypeOf<SheetSize | undefined>();
    // contentStyle이 배치 전용으로 좁혀졌는지 확인한다. 시각 키는 타입에서 막힌다.
    type SheetContent = NonNullable<SheetProps["contentStyle"]>;
    expectTypeOf<{ marginTop: 4 }>().toMatchTypeOf<SheetContent>();
    // 시각 키는 never로 좁혀져 값을 넣을 수 없다.
    expectTypeOf<HjmCompositionStyle["height"]>().toEqualTypeOf<undefined>();
  });
});

describe("multiline field height axis", () => {
  it("caps a growing field through the recipe instead of a caller style", () => {
    // 소비 제품이 `inputStyle={{ maxHeight: 160 }}`으로 작성창 성장을 막고 있었다.
    // 높이는 recipe 소유이므로 보이는 줄 수라는 semantic 축으로 노출한다.
    expect(fieldRecipe.multilineMaxVisibleLines).toBe(null);
    expectTypeOf<TextAreaProps["maxVisibleLines"]>().toEqualTypeOf<number | undefined>();
    const renderer = render(
      <HjmNativeProvider theme="light">
        <TextArea label="본문" maxVisibleLines={6} value="" onValueChange={() => {}} />
      </HjmNativeProvider>,
    );
    const input = renderer.root.findByType(TextInput);
    const flattened = Object.assign({}, ...[input.props.style].flat(4).filter(Boolean));
    expect(flattened.maxHeight).toBe(
      flattened.lineHeight * 6 + fieldRecipe.paddingVertical * 2,
    );
  });

  it("opens a composer several lines tall through the same axis", () => {
    // `inputStyle={{ minHeight: 112 }}`의 반대 방향도 같은 단위로 요청한다.
    expectTypeOf<TextAreaProps["minVisibleLines"]>().toEqualTypeOf<number | undefined>();
    const renderer = render(
      <HjmNativeProvider theme="light">
        <TextArea label="본문" minVisibleLines={4} value="" onValueChange={() => {}} />
      </HjmNativeProvider>,
    );
    const flattened = Object.assign(
      {},
      ...[renderer.root.findByType(TextInput).props.style].flat(4).filter(Boolean),
    );
    // The frame owns the border, so the inner input carries the inset height.
    expect(flattened.minHeight).toBe(
      flattened.lineHeight * 4 + fieldRecipe.paddingVertical * 2 - fieldRecipe.borderWidth * 2,
    );
  });

  it("centres a ceremonial value through the align axis", () => {
    // `inputStyle={{ textAlign: "center" }}`을 쓰던 닉네임 필드의 대체 축.
    expect(fieldRecipe.defaults.align).toBe("start");
    const centred = render(
      <HjmNativeProvider theme="light">
        <TextField align="center" label="별명" value="" onValueChange={() => {}} />
      </HjmNativeProvider>,
    );
    const flattened = Object.assign(
      {},
      ...[centred.root.findByType(TextInput).props.style].flat(4).filter(Boolean),
    );
    expect(flattened.textAlign).toBe("center");

    const defaulted = render(
      <HjmNativeProvider theme="light">
        <TextField label="별명" value="" onValueChange={() => {}} />
      </HjmNativeProvider>,
    );
    expect(
      Object.assign(
        {},
        ...[defaulted.root.findByType(TextInput).props.style].flat(4).filter(Boolean),
      ).textAlign,
    ).toBe("left");
  });

  it("never shrinks below the recipe minimum", () => {
    const renderer = render(
      <HjmNativeProvider theme="light">
        <TextArea label="본문" minVisibleLines={1} value="" onValueChange={() => {}} />
      </HjmNativeProvider>,
    );
    const flattened = Object.assign(
      {},
      ...[renderer.root.findByType(TextInput).props.style].flat(4).filter(Boolean),
    );
    expect(flattened.minHeight).toBe(
      fieldRecipe.multilineMinHeight - fieldRecipe.borderWidth * 2,
    );
  });

  it("keeps the editor floor for two visible lines (utilverse callers stay 80pt)", () => {
    const renderer = render(
      <HjmNativeProvider theme="light">
        <TextArea label="본문" minVisibleLines={2} value="" onValueChange={() => {}} />
      </HjmNativeProvider>,
    );
    const flattened = Object.assign(
      {},
      ...[renderer.root.findByType(TextInput).props.style].flat(4).filter(Boolean),
    );
    expect(flattened.minHeight).toBe(
      Math.max(fieldRecipe.multilineMinHeight, flattened.lineHeight * 2 + fieldRecipe.paddingVertical * 2) - fieldRecipe.borderWidth * 2,
    );
  });
});

it("grows, caps and shrinks a bounded composer with its measured content", () => {
  const tree = render(<HjmNativeProvider><TextArea label="댓글" minVisibleLines={1} maxVisibleLines={5} value="내용" /></HjmNativeProvider>);
  const input = () => tree.root.findByType(TextInput);
  const style = () => Object.assign({}, ...[input().props.style].flat(4).filter(Boolean));
  const initial = style().height;
  const measurement = () => {
    const node = tree.root.findAllByType(NativeText).find(candidate => candidate.props.onTextLayout);
    // The fixture must fail explicitly if its measurement host disappears; an
    // unchecked find() broke strict typechecking in the Storybook delivery gate.
    if (!node) throw new Error("Bounded composer measurement host is missing");
    return node;
  };
  expect(input().props.scrollEnabled).toBe(false);
  act(() => measurement().props.onTextLayout({nativeEvent:{lines:Array.from({length:50},()=>({height:20}))}}));
  // The frame draws its 1pt border around the editor, so the capped editor is that much shorter.
  expect(style().height).toBe(style().maxHeight - 2);
  expect(input().props.scrollEnabled).toBe(true);
  act(() => measurement().props.onTextLayout({nativeEvent:{lines:[{height:20}]}}));
  expect(style().height).toBe(initial);
  expect(input().props.scrollEnabled).toBe(false);
});
