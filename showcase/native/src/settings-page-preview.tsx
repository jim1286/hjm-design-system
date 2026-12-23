import { useState, type ReactNode } from "react";
import { SettingsScreen, type ScreenLayoutProps } from "@hjmds/react-native/screens";
import { Button } from "@hjmds/react-native/actions";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { Heading } from "@hjmds/react-native/heading";
import { Avatar, ListRow } from "@hjmds/react-native/data-display";
import { Sheet } from "@hjmds/react-native/overlays";
import { Bell, ChevronRight, Globe2, HelpCircle, Info, ShieldCheck, Volume2, Palette, UserRound } from "lucide-react-native";
import type { ScreenContentState } from "@hjmds/design-contracts/screen-patterns";
import { avatarRecipe } from "@hjmds/design-contracts/recipes";
import { HjmNativeProvider, useHjmNativeTheme } from "@hjmds/react-native/provider";
import { Switch, TextField } from "@hjmds/react-native/inputs";
import { ChoiceRow } from "@hjmds/react-native/choice-row";

const icons = { bell: Bell, next: ChevronRight, language: Globe2, help: HelpCircle, shield: ShieldCheck, sound: Volume2, palette: Palette, user: UserRound, info: Info };
function Icon({ name }: { name: keyof typeof icons }) {
  const Component = icons[name];
  const { colors } = useHjmNativeTheme();
  return <Component size={20} strokeWidth={1.8} color={colors.textMuted} />;
}
type Props = { exit: NonNullable<ScreenLayoutProps["exit"]>; state: ScreenContentState; stateAction: ReactNode };
type Panel = "profile" | "help" | null;
const themes = [{ value: "system", label: "기기 설정 따르기" }, { value: "light", label: "라이트 모드" }, { value: "dark", label: "다크 모드" }];
const languages = [{ value: "ko", label: "한국어" }, { value: "en", label: "English" }, { value: "ja", label: "日本語" }];

/** Local fixture state models product-owned settings; it never writes an account or OS permission. */
export function SettingsPagePreview({ exit, state, stateAction }: Props) {
  const [panel, setPanel] = useState<Panel>(null);
  const [theme, setTheme] = useState("system");
  const [language, setLanguage] = useState("ko");
  const [replies, setReplies] = useState(true);
  const [sounds, setSounds] = useState(false);
  const [name, setName] = useState("서연");
  const [draftName, setDraftName] = useState(name);
  const [activityVisible, setActivityVisible] = useState(true);
  const titles = { profile: "프로필 수정", help: "도움말" };
  // The default inherits Storybook's environment, so dark/large-text previews remain faithful.
  const themeOverride = theme === "dark" || theme === "light" ? { theme } as const : {};
  const settingsState: ScreenContentState = state.kind === "loading" ? { kind: "loading", title: "설정을 불러오고 있어요" }
    : state.kind === "error" ? { kind: "error", title: "설정을 불러오지 못했어요", description: "연결을 확인하고 다시 시도해 주세요." }
    : state.kind === "restricted" ? { kind: "restricted", title: "내 설정을 이어서 사용하세요", description: "로그인하면 계정에 저장한 설정을 가져올 수 있어요." } : state;
  const editProfile = () => { setDraftName(name); setPanel("profile"); };
  const profile = <Stack gap="md" align="center"><Avatar decorative name={name} size={avatarRecipe.sizes.xlarge}/><Text variant="title" emphasis="strong">{name}</Text><Button size="small" tone="secondary" onPress={editProfile}>프로필 수정</Button></Stack>;
  // Shared settings group ids, names and order (common-settings.md 설정 그룹 표준); groups without an item are left out.
  // Choice and navigation rows carry a leading icon, switch rows do not.
  const sections = [
      { id: "account", title: "계정", children: <ListRow title="연결한 계정" leading={<Icon name="user" />} trailingText="Apple" /> },
      // One-value settings (theme, language) use ChoiceRow: the row shows the confirmed value and owns its choice sheet.
      { id: "display", title: "화면", children: <Stack gap="xxs">
        <ChoiceRow title="화면 모드" leading={<Icon name="palette" />} trailing={<Icon name="next" />} items={themes} value={theme} onValueChange={setTheme} closeLabel="닫기" />
        <ChoiceRow title="언어" leading={<Icon name="language" />} trailing={<Icon name="next" />} items={languages} value={language} onValueChange={setLanguage} closeLabel="닫기" />
      </Stack> },
      { id: "sound", title: "소리와 진동", children: <ListRow title="효과음" trailing={<Switch label="효과음" labelVisibility="hidden" checked={sounds} onCheckedChange={setSounds} />} /> },
      { id: "notifications", title: "알림", children: <ListRow title="답글과 메시지" trailing={<Switch label="답글과 메시지 알림" labelVisibility="hidden" checked={replies} onCheckedChange={setReplies} />} /> },
      { id: "privacy", title: "개인정보", children: <ListRow title="활동 상태 공개" description="대화 상대가 접속 중인지 볼 수 있어요" trailing={<Switch label="활동 상태 공개" labelVisibility="hidden" checked={activityVisible} onCheckedChange={setActivityVisible} />} /> },
      { id: "support", title: "도움과 약관", children: <Stack gap="xxs"><ListRow title="도움말" leading={<Icon name="help" />} trailing={<Icon name="next" />} onPress={() => setPanel("help")} /><ListRow title="앱 버전" leading={<Icon name="info" />} trailingText="1.0.0" /></Stack> },
  ];
  return <HjmNativeProvider {...themeOverride}><SettingsScreen title="설정" exit={exit} state={settingsState} stateAction={stateAction} profile={profile} sections={sections} />
    <Sheet open={panel !== null} onOpenChange={open => { if (!open) setPanel(null); }} title={panel ? titles[panel] : "설정"} closeLabel="닫기"
      // Sheet actions live in the pinned footer, not at the end of the scrolling body (sheet usage guide).
      {...(panel === "profile" ? { footer: <Button disabled={!draftName.trim()} onPress={() => { setName(draftName.trim()); setPanel(null); }}>저장</Button> } : {})}>
      {panel === "profile" ? <TextField label="이름" value={draftName} onValueChange={setDraftName} /> : null}
      {panel === "help" ? <Stack gap="lg"><Stack gap="xs"><Heading level="level5">알림이 오지 않아요</Heading><Text tone="muted">기기의 알림 설정에서 앱의 알림이 허용되어 있는지 확인해 주세요.</Text></Stack><Stack gap="xs"><Heading level="level5">화면을 어둡게 하고 싶어요</Heading><Text tone="muted">화면 모드에서 라이트나 다크를 고르거나 기기 설정을 따를 수 있어요.</Text></Stack></Stack> : null}
    </Sheet></HjmNativeProvider>;
}
