export const paperPieceExample = {
  head: "산책 기록표", title: "숲길 산책", detail: "3.2 km · 48분", stub: "참여 번호 A-12", open: "숲길 산책 기록 열기", more: "공유",
  tear: "절취하기", join: "다시 붙이기", torn: (times: number) => `절취 ${times}번`,
  stamp: "도장 찍기", stamped: "확인", landed: (times: number) => `찍힘 ${times}번`,
} as const;
