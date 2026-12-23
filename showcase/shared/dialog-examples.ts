// Presentation fixtures only. Products own the copy, the fields and what the actions do.
/** Taller than a phone on its side: fields between paragraphs, the last one at the very end. */
export const dialogLongFormExample = {
  trigger: "산책 모임 신청하기",
  title: "토요일 산책 모임 신청",
  closeLabel: "신청 닫기",
  intro: [
    "이번 주 토요일 오전 9시에 서울숲 2번 출구 앞에서 만나요. 한 시간 반쯤 천천히 걷고, 끝나면 근처 카페에서 잠깐 쉬었다가 헤어져요.",
    "비가 조금 오면 그대로 걷고, 많이 오면 금요일 저녁 8시까지 취소 소식을 알려 드려요.",
  ],
  name: { label: "이름" },
  notes: [
    "걷는 길은 4km 정도이고 대부분 평지예요. 편한 운동화와 마실 물을 챙겨 주세요. 반려견과 함께 와도 괜찮지만 목줄은 꼭 매 주세요.",
    "연락처는 모임 당일에 길을 못 찾거나 늦을 때만 써요. 모임이 끝나면 바로 지워요.",
  ],
  phone: { label: "연락처" },
  start: { label: "출발하는 동네" },
  closing: "처음 오는 분도 많으니 부담 없이 신청해 주세요. 궁금한 점이나 미리 알려 주고 싶은 점이 있으면 아래에 적어 주세요.",
  message: { label: "전하고 싶은 말" },
  cancel: "취소",
  save: "저장",
  idle: "아직 신청하지 않았어요.",
  saved: "신청 내용을 저장했어요.",
} as const;

/** A title of two lines and two actions, nothing between them. */
export const dialogTitleOnlyExample = {
  trigger: "사진 모두 저장하기",
  title: "주말 산책 앨범의 사진 128장을 모두 저장할까요?",
  closeLabel: "닫기",
  cancel: "취소",
  save: "모두 저장",
  idle: "사진 128장이 앨범에 있어요.",
  saved: "사진 128장을 저장했어요.",
} as const;
