/** Beats of the example: the slip comes out, its stub is torn, and the rest is time to read. */
export const scriptedSceneExample = {
  durationMs: 2600,
  beats: { out: 900, torn: 1200 },
  announcement: "산책 기록표가 나왔어요",
  close: "닫기",
  play: "다시 보기",
  ground: "rgba(0, 0, 0, 0.56)",
  title: "숲길 산책",
  detail: "3.2 km",
  stub: "오늘의 기록",
  cued: (beats: readonly string[]) => `지난 순간: ${beats.join(", ") || "없음"}`,
} as const;
