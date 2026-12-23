// Presentation fixtures only. Each product owns its data, wording and pictures.
export const proportionBarExample = {
  label: "이동 구간",
  emptyLabel: "아직 이동 기록이 없어요",
  legs: [
    { id: "walk", label: "걷기", value: 8, valueLabel: "8분" },
    { id: "bus", label: "버스", value: 21, valueLabel: "21분" },
    { id: "subway", label: "지하철", value: 34, valueLabel: "34분" },
    { id: "wait", label: "갈아타며 기다리기", value: 3, valueLabel: "3분" },
  ],
  teamsLabel: "승리 예상",
  shares: [
    { id: "home", label: "홈팀", value: 62, color: "#ffffff" },
    { id: "away", label: "원정팀", value: 38, color: "#1d4ed8" },
  ],
  uneven: [
    { id: "main", label: "가장 많이 쓴 곳", value: 990 },
    { id: "small", label: "아주 조금 쓴 곳", value: 1 },
    { id: "none", label: "쓰지 않은 곳", value: 0 },
  ],
} as const;

export const journeyProgressExample = {
  label: "서울에서 리스본까지",
  start: { label: "서울", caption: "12월 21일 출발" },
  end: { label: "리스본", caption: "12월 24일 도착 예정" },
  initial: 0.42,
  estimated: { progress: 0.68, valueText: "약 68%, 시간으로 계산한 위치", valueLabel: "약 68% · 예상" },
  unknown: { valueText: "위치를 확인하는 중", valueLabel: "위치를 확인하는 중" },
  stopped: { progress: 0.3, valueText: "30%에서 잠시 멈춤", valueLabel: "잠시 멈췄어요" },
  arrived: { end: { label: "리스본", caption: "12월 24일 도착" }, valueLabel: "도착했어요" },
  waypoints: [{ id: "delhi", progress: 0.35 }, { id: "istanbul", progress: 0.7 }],
  advanceLabel: "조금 더 가기",
} as const;

export const refreshingContentExample = {
  refreshingLabel: "순위를 새로 받는 중",
  asOf: "오전 10:20 기준",
  listLabel: "오늘의 순위",
  rows: ["1위 잠실", "2위 광주", "3위 대구"],
  refreshLabel: "새로 받기",
  doneLabel: "다 받은 상태로",
} as const;

export const sheetStepsExample = {
  openLabel: "손글씨 넣기",
  closeLabel: "닫기",
  backLabel: "이전 단계",
  steps: [
    { id: "method", title: "어떻게 쓸까요?" },
    { id: "write", title: "문장 쓰기", description: "편지에 들어갈 짧은 문장을 적어요." },
    { id: "done", title: "편지에 넣었어요" },
  ],
  methods: ["직접 쓰기", "글꼴로 쓰기"],
  fieldLabel: "문장",
  nextLabel: "편지에 넣기",
  doneText: "보내기 전까지 언제든 바꿀 수 있어요.",
  finishLabel: "확인",
} as const;
export type SheetStepsExampleId = (typeof sheetStepsExample.steps)[number]["id"];

export const completionScreenExample = {
  screenTitle: "편지 보내기",
  title: "편지가 길을 떠났어요",
  description: "리스본에 도착하면 알림으로 알려 드릴게요.",
  primaryLabel: "여정 보기",
  secondaryLabel: "홈으로",
  failure: { title: "편지를 보내지 못했어요", description: "쓴 내용은 그대로 있어요. 연결을 확인하고 다시 보내 주세요.", primaryLabel: "다시 보내기" },
} as const;

export const listMotionExample = {
  label: "타순",
  rows: [
    { id: "a", name: "1번 김하늘" },
    { id: "b", name: "2번 이바다" },
    { id: "c", name: "3번 박노을" },
    { id: "d", name: "4번 최구름" },
  ],
  addedNames: ["정새벽", "한여름", "오솔길"],
  addLabel: "선수 넣기",
  removeLabel: "빼기",
  upLabel: "위로",
  after: "타순 아래에 이어지는 내용이에요.",
} as const;

export const iconTransitionExample = { copyLabel: "주소 복사", copiedLabel: "주소를 복사했어요" } as const;
