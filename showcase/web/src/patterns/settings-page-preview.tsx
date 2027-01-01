import { useState, type ReactNode } from "react";
import { ScreenLayout, SettingsScreen, type ScreenLayoutProps } from "@hjmds/react/screens";
import { Button, IconButton } from "@hjmds/react/actions";
import { Stack, Text } from "@hjmds/react/layout";
import { Avatar, List, ListRow, type ListRowLeadingIconRenderProps } from "@hjmds/react/display";
import { Sheet } from "@hjmds/react/overlays";
import { Bell, ChevronLeft, Globe2, HelpCircle, Info, ShieldCheck, Volume2, Palette, UserRound } from "lucide-react";
import type { ScreenContentState } from "@hjmds/design-contracts/screen-patterns";
import { HjmProvider } from "@hjmds/react/provider";
import { Switch } from "@hjmds/react/selection";
import { ChoiceRow } from "@hjmds/react/choice-row";
import { TextField } from "@hjmds/react/forms";
import { Heading } from "@hjmds/react/heading";
import { Sidebar } from "@hjmds/react/sidebar";
import { useExpanded } from "../runtime/use-expanded.js";

const icons = { bell: Bell, back: ChevronLeft, language: Globe2, help: HelpCircle, shield: ShieldCheck, sound: Volume2, palette: Palette, user: UserRound, info: Info };
const mark = (name: keyof typeof icons) => ({ render: (props: ListRowLeadingIconRenderProps) => { const Glyph = icons[name]; return <Glyph {...props} />; } });
const sectionIcons: Readonly<Record<string, keyof typeof icons>> = { account: "user", display: "palette", sound: "sound", notifications: "bell", privacy: "shield", support: "help" };
function Icon({ name }: { name: keyof typeof icons }) {
  const Component = icons[name];
  
  return <Component size={20} strokeWidth={1.8} color={"currentColor"} />;
}
type Props = { exit: NonNullable<ScreenLayoutProps["exit"]>; state: ScreenContentState; stateAction: ReactNode };
type Panel = "profile" | "help" | null;
const themes = [{ value: "system", label: "기기 설정 따르기" }, { value: "light", label: "라이트 모드" }, { value: "dark", label: "다크 모드" }];
const languages = [{ value: "ko", label: "한국어" }, { value: "en", label: "English" }, { value: "ja", label: "日本語" }];

/** Local fixture state models product-owned settings; it never writes an account or OS permission. */
export function SettingsPagePreview({ exit, state, stateAction }: Props) {
  const expanded = useExpanded();
  const [sectionId, setSectionId] = useState("account");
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
  const editProfile = () => { setDraftName(name); setPanel("profile"); };
  // Shared settings group ids, names and order (common-settings.md 설정 그룹 표준); groups without an item are left out.
  // `rows` makes each group one card (2026-12-31). The person is the account card's first row, not a block above the groups.
  // Choice and navigation rows carry a leading icon, switch rows do not.
  const sections = [
      { id: "account", title: "계정", rows: [
        <ListRow key="profile" title={name} description="프로필 수정" leading={<Avatar decorative name={name} />} leadingShape="circle" leadingSize="default" trailingAccessory="disclosure" onClick={editProfile} />,
        <ListRow key="linked" title="연결한 계정" leadingIcon={mark("user")} trailing="Apple" />,
      ] },
      // One-value settings (theme, language) use ChoiceRow: the row shows the confirmed value and owns its choice sheet.
      { id: "display", title: "화면", rows: [
        <ChoiceRow key="theme" title="화면 모드" leadingIcon={mark("palette")} items={themes} value={theme} onValueChange={setTheme} closeLabel="닫기" />,
        <ChoiceRow key="language" title="언어" leadingIcon={mark("language")} items={languages} value={language} onValueChange={setLanguage} closeLabel="닫기" />,
      ] },
      { id: "sound", title: "소리와 진동", rows: <ListRow title="효과음" trailing={<Switch label="효과음" labelVisibility="hidden" checked={sounds} onCheckedChange={setSounds} />} /> },
      { id: "notifications", title: "알림", rows: <ListRow title="답글과 메시지" trailing={<Switch label="답글과 메시지 알림" labelVisibility="hidden" checked={replies} onCheckedChange={setReplies} />} /> },
      { id: "privacy", title: "개인정보", rows: <ListRow title="활동 상태 공개" description="대화 상대가 접속 중인지 볼 수 있어요" trailing={<Switch label="활동 상태 공개" labelVisibility="hidden" checked={activityVisible} onCheckedChange={setActivityVisible} />} /> },
      { id: "support", title: "도움과 약관", rows: <ListRow title="도움말" leadingIcon={mark("help")} trailingAccessory="disclosure" onClick={() => setPanel("help")} /> },
  ];
  const current = sections.find(section => section.id === sectionId) ?? sections[0]!;
  // Desktop: the group list stays beside the open group. Loading, error and signed-out states replace the whole screen.
  const wide = expanded && state.kind === "ready";
  // host="contents": a provider box has no height of its own, so the screen's 100% did not resolve and its loading/error
  // states sat under the title instead of in the middle (2026-12-23 capture review).
  return <HjmProvider {...themeOverride} host="contents">{wide
    ? <div className="hjm-showcase-split" data-list="menu">
        <Sidebar descriptor={{ accessibilityLabel: "설정 항목", currentId: current.id, groups: [{ id: "settings", items: sections.map(({ id, title }) => ({ id, label: title })) }] }}
          // The split has no top bar, so the way back stands with the list's title. The title keeps its line beside the
          // section's: the taller button does not push it down.
          header={<Stack axis="inline" gap="xxs" align="center"><IconButton label={exit.label} tone="ghost" size="small" edge="start" layoutStyle={{ marginBlock: "calc(-1 * var(--hjm-space-xs))" }} onClick={exit.onClick}><Icon name="back" /></IconButton><Heading level="level4" semanticLevel={1}>설정</Heading></Stack>} renderIcon={item => <Icon name={sectionIcons[item.id] ?? "info"} />} onNavigate={setSectionId} />
        <ScreenLayout as="section" title={current.title} headerAlignment="start"><Stack gap="xs"><List label={current.title}>{current.rows}</List></Stack></ScreenLayout>
      </div>
    : <SettingsScreen title="설정" exit={exit} state={state} stateAction={stateAction} sections={sections} footnote="앱 버전 1.0.0" />}
    <Sheet open={panel !== null} onOpenChange={open => { if (!open) setPanel(null); }} title={panel ? titles[panel] : "설정"} closeLabel="닫기"
      // Sheet actions live in the pinned footer, not at the end of the scrolling body (sheet usage guide).
      {...(panel === "profile" ? { footer: <Button disabled={!draftName.trim()} onClick={() => { setName(draftName.trim()); setPanel(null); }}>저장</Button> } : {})}>
      {panel === "profile" ? <TextField label="이름" value={draftName} onValueChange={setDraftName} /> : null}
      {panel === "help" ? <Stack gap="lg"><Stack gap="xs"><Heading level="level5" semanticLevel={3}>알림이 오지 않아요</Heading><Text tone="muted">기기의 알림 설정에서 앱의 알림이 허용되어 있는지 확인해 주세요.</Text></Stack><Stack gap="xs"><Heading level="level5" semanticLevel={3}>화면을 어둡게 하고 싶어요</Heading><Text tone="muted">화면 모드에서 라이트나 다크를 고르거나 기기 설정을 따를 수 있어요.</Text></Stack></Stack> : null}
    </Sheet></HjmProvider>;
}
