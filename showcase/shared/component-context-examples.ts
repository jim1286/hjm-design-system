/** Copy of the component states that need surrounding content: a footer with context, a list in a card, a sheet's buttons, notice tones. */
export const bottomCtaContextExample = {
  total: { label: "받을 분", value: "서연 외 2명" },
  primary: "초대장 보내기", later: "나중에 보낼게요",
} as const;

export const cardListExample = {
  title: "이번 주 산책", label: "산책 기록",
  rows: [
    { id: "mon", title: "강변 길", value: "42분" },
    { id: "wed", title: "뒷산 둘레길", value: "1시간 5분" },
    { id: "sat", title: "동네 한 바퀴", value: "28분" },
  ],
} as const;

export const sheetActionsExample = {
  close: "닫기",
  one: { trigger: "버튼 하나 시트", title: "알림을 켰어요", body: "답장이 오면 바로 알려 드려요.", primary: "확인" },
  two: { trigger: "버튼 둘 시트", title: "임시 저장할까요?", body: "적던 글은 나중에 이어서 쓸 수 있어요.", primary: "저장하기", secondary: "계속 쓰기" },
} as const;

export const noticeTonesExample = [
  { tone: "info", title: "오후 6시에 접수를 마감해요" },
  { tone: "success", title: "사진 3장을 올렸어요" },
  { tone: "warning", title: "저장 공간이 거의 찼어요" },
  { tone: "attention", title: "초대 2건에 아직 답하지 않았어요" },
  { tone: "danger", title: "결제하지 못했어요", description: "카드 정보를 확인해 주세요." },
] as const;
