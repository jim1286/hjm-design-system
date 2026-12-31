import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { control, spacing } from "@hjmds/design-contracts/foundations";
import { buttonRecipe, fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { listRowRecipe, switchRecipe } from "@hjmds/design-contracts/recipes";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Button,
  Card,
  HjmProvider,
  IconButton,
  ListRow,
  Stack,
  Surface,
  Switch,
  TextArea,
  TextField,
  Tag,
  Text,
} from "../src/index.js";

describe("Web core normalization", () => {
  it("emits canonical Text, Surface, and Stack defaults", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Text>본문</Text>
        <Surface>표면</Surface>
        <Stack><span>항목</span></Stack>
      </HjmProvider>,
    );
    // Named attributes define normalization; a new font role must not make source attribute order a contract.
    const textRoot = markup.match(/<span\b([^>]*)>본문<\/span>/u)?.[1] ?? "";
    expect(textRoot).toContain('data-variant="body"');
    expect(textRoot).toContain('data-font-role="reading"');
    expect(textRoot).toContain('data-tone="primary"');
    expect(textRoot).toContain('data-emphasis="regular"');
    expect(markup).toContain('data-tone="default" data-bordered="true"');
    expect(markup).toContain('data-padding="none" data-radius="lg"');
    expect(markup).toContain('data-axis="block" data-gap="md"');
    expect(markup).toContain('align-items:stretch');
    expect(markup).toContain('justify-content:flex-start');
  });

  it("uses the shared Tag and Card anatomy while keeping Web heading semantics", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Tag tone="attention">주의</Tag>
        <Card
          actions={<Button>확인</Button>}
          description="설명"
          leading={<span>✨</span>}
          media={<img alt="미디어" />}
          selected
          title="제목"
        >
          내용
        </Card>
      </HjmProvider>,
    );
    expect(markup).toContain('class="hjm-tag__label"');
    expect(markup).toContain('data-state="selected"');
    expect(markup).toContain('data-tone="selected" data-bordered="true"');
    expect(markup).toContain('<h3 class="hjm-card__title" data-slot="title" data-text-size="regular">제목</h3>');
    for (const slot of [
      "media",
      "body",
      "header",
      "leading",
      "description",
      "content",
      "actions",
    ]) {
      expect(markup).toContain(`data-slot="${slot}"`);
    }
  });

  it("retains the shared Surface edge when neutral fills use the canvas", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Surface tone="accent" bordered={false}>무테</Surface>
        <Surface tone="accent" bordered>테두리</Surface>
      </HjmProvider>,
    );
    expect(markup.match(/data-tone="accent" data-bordered="false"/g)).toHaveLength(1);
    expect(markup.match(/data-tone="accent" data-bordered="true"/g)).toHaveLength(1);

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(css).toContain(
      '.hjm-surface[data-tone="accent"][data-bordered="true"] { border-color: color-mix',
    );
    expect(css).not.toMatch(
      /\.hjm-surface\[data-tone="accent"\] \{[^}]*border-color/,
    );
    expect(css).toContain(
      '.hjm-tag[data-tone="info"] { background: var(--hjm-color-bg); }',
    );
    expect(css).toContain("font-size: var(--hjm-type-caption-size)");
  });

  it("keeps text-field focus on the shared rounded control instead of the inner input", () => {
    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    // The frame draws focus when its own editor has it (2026-12-13 fieldRecipe.focusHalo), never the editor itself.
    expect(css).toContain(".hjm-field__control:has(> :is(input, textarea):focus)");
    expect(css).not.toContain(".hjm-field__input:focus-visible");
  });

  it("emits shared IconButton defaults", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <IconButton label="메뉴">☰</IconButton>
      </HjmProvider>,
    );
    expect(markup).toContain('data-tone="ghost"');
    expect(markup).toContain('data-size="medium"');
    expect(markup).toContain('data-shape="rounded"');
    expect(markup).toContain('data-state="idle"');

    // Effective hit areas and hitSlop overrides are browser behavior, covered in screen-chrome.browser.test.tsx.
  });

  it("maps every Button size to shared height and typography", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Button size="small">작게</Button>
        <Button size="medium">보통</Button>
        <Button size="large">크게</Button>
      </HjmProvider>,
    );
    for (const size of ["small", "medium", "large"]) {
      expect(markup).toContain(`data-size="${size}"`);
    }
    expect(markup).toContain(
      `--hjm-control-button-small:${buttonRecipe.sizes.small.height}px`,
    );
    expect(markup).toContain(`--hjm-space-xxs:${spacing.xxs}px`);
    expect(buttonRecipe.sizes.small.hitSlop).toBe(spacing.xxs);
    expect(
      buttonRecipe.sizes.small.height + buttonRecipe.sizes.small.hitSlop * 2,
    ).toBeGreaterThanOrEqual(control.minTouchTarget);

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(css).toMatch(
      /\.hjm-button \{[^}]*min-block-size: var\(--hjm-control-button-medium\);[^}]*font-size: var\(--hjm-type-body-size\);[^}]*line-height: var\(--hjm-type-body-line-height\);/s,
    );
    expect(css).toMatch(
      /\.hjm-button\[data-size="small"\] \{[^}]*min-block-size: var\(--hjm-control-button-small\);[^}]*font-size: var\(--hjm-type-label-size\);[^}]*line-height: var\(--hjm-type-label-line-height\);/s,
    );
    expect(css).toMatch(
      /\.hjm-button\[data-size="large"\] \{[^}]*min-block-size: var\(--hjm-control-button-large\);[^}]*font-size: var\(--hjm-type-body-large-size\);[^}]*line-height: var\(--hjm-type-body-large-line-height\);/s,
    );
  });

  it("owns pill geometry, leading alignment and a contents host as CSS axes", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider host="contents" systemTheme="light">
        <Button align="leading" shape="pill">Row</Button>
      </HjmProvider>,
    );
    expect(markup).toContain('data-shape="pill"');
    expect(markup).toContain('data-align="leading"');
    expect(markup).toContain('data-host="contents"');

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(css).toContain('.hjm-button[data-size][data-shape="pill"] { border-radius: var(--hjm-radius-full); }');
    expect(css).toMatch(
      /\.hjm-button\[data-align="leading"\] \{[^}]*justify-content: flex-start;/s,
    );
    // A contents host keeps the variables but stops painting the surface.
    expect(css).toMatch(
      /\.hjm-root\[data-host="contents"\] \{[^}]*display: contents;[^}]*background: transparent;/s,
    );
  });

  it("carries the toggle state and the link tone's padding reset in CSS", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Button selected tone="secondary">Toggle</Button>
        <Button tone="link">Inline</Button>
      </HjmProvider>,
    );
    expect(markup).toContain('data-selected="true"');
    expect(markup).toContain('aria-pressed="true"');

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(css).toMatch(
      /\.hjm-button\[data-tone="link"\] \{[^}]*padding-inline: 0;/s,
    );
    // 2026-10-28 (8c02a337, button.md): selection keeps the tone's own fill and border and changes only the
    // foreground of non-filled tones; primary/danger keep their inverse content.
    const selectedRule = css.match(
      /\.hjm-button\[data-selected="true"\]:not\(:is\(\[data-tone="primary"\], \[data-tone="danger"\], \[data-tone="dangerSecondary"\], \[data-tone="weak"\], \[data-tone="dangerWeak"\]\)\),\s*\.hjm-icon-button\[data-selected="true"\]:not\(\[data-tone="primary"\]\):not\(\[data-tone="danger"\]\),[^{]*\{([^}]*)\}/s,
    )?.[1];
    expect(selectedRule).toBeDefined();
    expect(selectedRule).toContain("color: var(--hjm-color-text);");
    expect(selectedRule).not.toMatch(/background|border/);
    expect(css).not.toMatch(/\.hjm-(?:icon-)?button\[data-selected="true"\][^{}]*\{[^}]*(background|--hjm-button-face-fill|border-color)/s);
  });

  it("draws dangerSecondary as an unfilled danger outline with danger text (buttonRecipe.tones.dangerSecondary)", () => {
    const css = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");
    expect(css).toContain('.hjm-button[data-tone="dangerSecondary"] { color: var(--hjm-color-danger); background: transparent; border-color: var(--hjm-color-danger); }');
    const markup = renderToStaticMarkup(<Button tone="dangerSecondary">삭제</Button>);
    expect(markup).toContain('data-tone="dangerSecondary"');
    // Unfilled tones never take the raised face (resolveButtonDepth).
    expect(renderToStaticMarkup(<Button tone="dangerSecondary" appearance="raised">삭제</Button>)).not.toContain('data-raised="true"');
  });

  it("gives an icon-button toggle the same selected treatment", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <IconButton label="Sound" selected tone="secondary"><span /></IconButton>
      </HjmProvider>,
    );
    expect(markup).toContain('data-selected="true"');
    expect(markup).toContain('aria-pressed="true"');
  });

  it("binds the ListRow density and leading frame from the recipe on web", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <ListRow description="Two line" leadingShape="circle" leading={<span />} title="Row" />
      </HjmProvider>,
    );
    expect(markup).toContain('data-lines="two"');
    expect(markup).toContain('data-shape="circle"');
    expect(markup).toContain(
      `--hjm-list-row-comfortable-two-line:${listRowRecipe.density.comfortable.twoLineMinHeight / 16}rem`,
    );
    expect(markup).toContain(
      `--hjm-list-row-leading-size:${listRowRecipe.leadingSize / 16}rem`,
    );

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    // The stylesheet must read the recipe variables, never a second copy of the numbers.
    expect(css).toMatch(
      /\.hjm-list-row \{[^}]*min-block-size: var\(--hjm-list-row-comfortable-one-line\);/s,
    );
    expect(css).toMatch(
      /\.hjm-list-row__leading \{[^}]*inline-size: var\(--hjm-list-row-leading-size\);/s,
    );
  });

  it("clips a Surface to its own radius except when a shadow would be cut", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Surface>flat</Surface>
        <Surface tone="raised">raised</Surface>
      </HjmProvider>,
    );
    expect(markup).toContain('data-clips="true"');
    expect(markup).toContain('data-clips="false"');
    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(css).toContain('.hjm-surface[data-clips="true"] { overflow: hidden; }');
  });

  it("bounds a multiline field in visible lines from the recipe", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <TextArea label="Note" maxVisibleLines={7} minVisibleLines={4} />
      </HjmProvider>,
    );
    expect(markup).toContain("--hjm-field-min-visible-lines:4");
    expect(markup).toContain("--hjm-field-max-visible-lines:7");
    expect(markup).toContain(
      `--hjm-field-multiline-min-height:${fieldRecipe.multilineMinHeight / 16}rem`,
    );

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    // The old stylesheet carried 80px/78px instead of the recipe minimum.
    expect(css).not.toMatch(/--multiline \{ min-block-size: 80px/);
    expect(css).toMatch(
      /\.hjm-field__control--multiline \{[^}]*min-block-size: var\(--hjm-field-multiline-min-height\);/s,
    );
  });

  it("centres a ceremonial field value through the align axis", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <TextField align="center" label="Nickname" />
        <TextField label="Email" />
      </HjmProvider>,
    );
    expect(markup).toContain('data-align="center"');
    expect(markup).toContain('data-align="start"');
    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    expect(css).toContain(
      '.hjm-field[data-align="center"] .hjm-field__input { text-align: center; }',
    );
  });

  it("binds the Switch size recipe on web", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <Switch checked label="On" size="small" />
      </HjmProvider>,
    );
    expect(markup).toContain('data-size="small"');
    expect(markup).toContain(
      `--hjm-switch-small-width:${switchRecipe.sizes.small.width / 16}rem`,
    );
    expect(markup).toContain(
      `--hjm-switch-small-offset:${
        (switchRecipe.sizes.small.width -
          switchRecipe.sizes.small.thumb -
          switchRecipe.sizes.small.inset * 2) / 16
      }rem`,
    );

    const css = readFileSync(
      fileURLToPath(new URL("../src/styles.css", import.meta.url)),
      "utf8",
    );
    // The old stylesheet carried 48/28/22/3px, matching neither recipe size.
    expect(css).not.toMatch(/\.hjm-switch__track \{[^}]*inline-size: 48px/s);
    expect(css).toMatch(
      /\.hjm-switch__track \{[^}]*inline-size: var\(--hjm-switch-track-width\);/s,
    );
  });

  it("raises the compact control height variables under minimumVisualTarget", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider minimumVisualTarget systemTheme="light">
        <Button size="small">작게</Button>
      </HjmProvider>,
    );
    // The axis moves the emitted variable, so every rule reading a control
    // height — Button, IconButton, PasswordField — follows without its own case.
    expect(markup).toContain(`--hjm-control-button-small:${control.minTouchTarget}px`);
    expect(markup).toContain(`--hjm-control-button-large:${buttonRecipe.sizes.large.height}px`);
  });
});
