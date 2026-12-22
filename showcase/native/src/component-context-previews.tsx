import { useState } from "react";
import { BottomCTA, Button, Card, List, ListRow, Notice, Stack, Text } from "@hjmds/react-native";
import { Sheet } from "@hjmds/react-native/overlays";
import { bottomCtaContextExample as cta, cardListExample as cardList, noticeTonesExample, sheetActionsExample as sheets } from "../../shared/component-context-examples";

const noop = () => {};

export function BottomCtaContextPreview() {
  return <BottomCTA
    topAccessory={<Stack axis="inline" justify="between" gap="md"><Text tone="muted">{cta.total.label}</Text><Text emphasis="strong">{cta.total.value}</Text></Stack>}
    primaryAction={{ label: cta.primary, onPress: noop }}
    bottomAccessory={<Button tone="ghost" size="small" onPress={noop}>{cta.later}</Button>} />;
}

export function CardListPreview() {
  return <Card title={cardList.title}>
    <List label={cardList.label} appearance="filled">
      {cardList.rows.map((row) => <ListRow key={row.id} title={row.title} trailing={<Text tone="muted">{row.value}</Text>} />)}
    </List>
  </Card>;
}

export function SheetActionsPreview() {
  const [open, setOpen] = useState<"one" | "two" | null>(null);
  const close = () => setOpen(null);
  return <Stack gap="sm">
    <Button tone="secondary" onPress={() => setOpen("one")}>{sheets.one.trigger}</Button>
    <Button tone="ghost" onPress={() => setOpen("two")}>{sheets.two.trigger}</Button>
    <Sheet open={open === "one"} onOpenChange={(next) => { if (!next) close(); }} title={sheets.one.title} titleVisibility="visible" closeLabel={sheets.close}
      footer={<Button onPress={close}>{sheets.one.primary}</Button>}>
      <Text>{sheets.one.body}</Text>
    </Sheet>
    <Sheet open={open === "two"} onOpenChange={(next) => { if (!next) close(); }} title={sheets.two.title} titleVisibility="visible" closeLabel={sheets.close}
      footer={<><Button tone="secondary" onPress={close}>{sheets.two.secondary}</Button><Button onPress={close}>{sheets.two.primary}</Button></>}>
      <Text>{sheets.two.body}</Text>
    </Sheet>
  </Stack>;
}

export function NoticeTonesPreview() {
  return <Stack gap="sm">{noticeTonesExample.map((notice) => <Notice key={notice.tone} {...notice} />)}</Stack>;
}
