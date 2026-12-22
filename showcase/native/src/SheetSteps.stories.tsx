import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Button } from "@hjmds/react-native/actions";
import { BottomCTA } from "@hjmds/react-native/bottom-cta";
import { List, ListRow } from "@hjmds/react-native/data-display";
import { TextField } from "@hjmds/react-native/inputs";
import { Sheet } from "@hjmds/react-native/overlays";
import { SheetSteps } from "@hjmds/react-native/sheet-steps";
import { Text } from "@hjmds/react-native/primitives";
import { sheetStepsExample as copy, type SheetStepsExampleId } from "../../shared/redesign-parts";

// The sheet stays; the product owns the step, the text already typed and the footer action of each step.
function SheetStepsPreview() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<SheetStepsExampleId>("method");
  const [text, setText] = useState("");
  return <>
    <Button onPress={() => { setStep("method"); setOpen(true); }}>{copy.openLabel}</Button>
    <Sheet open={open} onOpenChange={setOpen} title={copy.openLabel} closeLabel={copy.closeLabel}
      footer={step === "write" ? <BottomCTA primaryAction={{ label: copy.nextLabel, disabled: !text.trim(), onPress: () => setStep("done") }} />
        : step === "done" ? <BottomCTA primaryAction={{ label: copy.finishLabel, onPress: () => setOpen(false) }} /> : undefined}>
      <SheetSteps steps={copy.steps} step={step} {...(step === "write" ? { back: { label: copy.backLabel, onPress: () => setStep("method") } } : {})}>
        {step === "method" ? <List label={copy.steps[0].title}>{copy.methods.map(method => <ListRow key={method} title={method} onPress={() => setStep("write")} />)}</List>
          : step === "write" ? <TextField label={copy.fieldLabel} value={text} onValueChange={setText} />
          : <Text>{copy.doneText}</Text>}
      </SheetSteps>
    </Sheet>
  </>;
}

const meta = { title: "배포/컴포넌트/오버레이/시트 안 단계", component: SheetStepsPreview } satisfies Meta<typeof SheetStepsPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ReducedMotion: Story = { name: "동작 줄이기", globals: { motion: "reduced" } };
