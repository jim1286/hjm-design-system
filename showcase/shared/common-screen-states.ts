import type { ScreenContentState } from "@hjmds/design-contracts/screen-patterns";

export type CommonScreenStateKind = "ready" | "loading" | "empty" | "error" | "restricted";
type ScreenStates = Readonly<Record<CommonScreenStateKind, ScreenContentState>>;

// Each screen owns its state copy: one shared set told an empty conversation "모두 확인했어요" (2026-12-23 screen review).
// Login has no content state.
const notifications: ScreenStates = {
  ready: { kind: "ready" },
  loading: { kind: "loading", title: "알림을 불러오고 있어요" },
  empty: { kind: "empty", title: "모두 확인했어요", description: "새로운 소식이 도착하면 여기서 알려드릴게요." },
  error: { kind: "error", title: "알림을 불러오지 못했어요", description: "연결을 확인하고 다시 시도해 주세요." },
  restricted: { kind: "restricted", title: "내 이야기로 이어가기", description: "로그인하고 나에게 온 소식을 확인해 보세요." },
};
const chat: ScreenStates = {
  ...notifications,
  loading: { kind: "loading", title: "대화를 불러오고 있어요" },
  empty: { kind: "empty", title: "첫 메시지를 보내 보세요" },
  error: { kind: "error", title: "대화를 불러오지 못했어요", description: "연결을 확인하고 다시 시도해 주세요." },
  restricted: { kind: "restricted", title: "대화를 이어가려면 로그인해 주세요" },
};
const shell: ScreenStates = {
  ...notifications,
  loading: { kind: "loading", title: "소식을 불러오고 있어요" },
  error: { kind: "error", title: "소식을 불러오지 못했어요", description: "연결을 확인하고 다시 시도해 주세요." },
  empty: { kind: "empty", title: "아직 도착한 이야기가 없어요", description: "이야기를 남기면 친구들의 답글을 여기서 볼 수 있어요." },
};

// Settings are never empty: opened from an empty inbox, the screen told it "모두 확인했어요" (2026-12-24 capture review).
const settings: ScreenStates = {
  ready: { kind: "ready" },
  loading: { kind: "loading", title: "설정을 불러오고 있어요" },
  empty: { kind: "ready" },
  error: { kind: "error", title: "설정을 불러오지 못했어요", description: "연결을 확인하고 다시 시도해 주세요." },
  restricted: { kind: "restricted", title: "내 설정을 이어서 사용하세요", description: "로그인하면 계정에 저장한 설정을 가져올 수 있어요." },
};

/** Screens reached by local navigation inside the preview keep their own copy. */
export function commonScreenState(screen: string, kind: CommonScreenStateKind): ScreenContentState {
  return (screen === "chat" ? chat : screen === "shell" ? shell : screen === "settings" ? settings : notifications)[kind];
}
