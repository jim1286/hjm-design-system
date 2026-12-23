/** Content of the screen-frame examples: enough of a real screen to judge the frame's spacing and fixed regions. */
export const walkPlaces = ["강변 길", "뒷산 둘레길", "호수 공원", "벚꽃 언덕", "시장 골목", "등대 산책로"] as const;

export const chatScreenExample = {
  title: "서연",
  dateLabel: "10월 18일 토요일",
  messages: [
    { id: "m1", mine: false, text: "내일 산책 갈래요?", timestamp: "오후 2:30" },
    { id: "m2", mine: true, text: "좋아요! 몇 시가 편해요?", timestamp: "오후 2:32" },
    { id: "m3", mine: false, text: "3시에 호수 공원 입구에서 만나요", timestamp: "오후 2:33" },
    { id: "m4", mine: true, text: "네, 그때 봐요", timestamp: "오후 2:34" },
  ],
  inputLabel: "메시지 보내기",
  sendLabel: "전송",
  sentTimestamp: "지금",
} as const;

export const commentScreenExample = {
  title: "댓글",
  replyLabel: "답글 달기",
  comments: [
    { id: "c1", parentId: null, author: "서연", body: "여기 노을이 정말 예뻐요", timeLabel: "2시간", likes: 12 },
    { id: "c2", parentId: "c1", author: "하린", body: "다음엔 같이 가요!", timeLabel: "1시간", likes: 3 },
    { id: "c3", parentId: null, author: "민준", body: "주차할 곳도 있나요?", timeLabel: "40분", likes: 0 },
    { id: "c4", parentId: null, author: "유나", body: "저장해 뒀다가 주말에 가 볼게요", timeLabel: "방금", likes: 1 },
  ],
} as const;
