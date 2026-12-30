// Presentation fixtures only. Each product owns its data, wording and pictures.
type Row = Readonly<{ id: string; name: string; low: number; high: number; marker?: number }>;

const days: readonly Row[] = [
  { id: "wed", name: "오늘", low: -4, high: 3, marker: 1 },
  { id: "thu", name: "목", low: -7, high: -1 },
  { id: "fri", name: "금", low: -9, high: -5 },
  { id: "sat", name: "토", low: -3, high: 6 },
  { id: "sun", name: "일", low: 2, high: 9 },
];
const pressures: readonly Row[] = [
  { id: "morning", name: "아침", low: 78, high: 124 },
  { id: "noon", name: "점심", low: 82, high: 131 },
  { id: "night", name: "저녁", low: 75, high: 118 },
];
const edges: readonly Row[] = [
  { id: "same", name: "최저와 최고가 같음", low: 5, high: 5 },
  { id: "over", name: "눈금보다 넓음", low: -5, high: 15 },
  { id: "above", name: "눈금보다 위", low: 12, high: 15 },
  { id: "marker", name: "지금 값이 눈금 밖", low: 3, high: 7, marker: 20 },
  { id: "outside", name: "지금 값이 막대 밖", low: 5, high: 8, marker: 2 },
];
const degrees = (value: number) => `${value}°`;
const plain = (value: number) => `${value}`;

export const rangeBarExample = {
  week: { rows: days, domain: { min: -9, max: 9 }, format: degrees, speak: ({ name, low, high, marker }: Row) => `${name}, 최저 ${low}도, 최고 ${high}도${marker === undefined ? "" : `, 지금 ${marker}도`}` },
  pressure: { rows: pressures, domain: { min: 60, max: 140 }, format: plain, speak: ({ name, low, high }: Row) => `${name}, 위 ${high}, 아래 ${low}` },
  edges: { rows: edges, domain: { min: 0, max: 10 }, format: plain, speak: ({ name, low, high, marker }: Row) => `${name}, ${low}부터 ${high}까지${marker === undefined ? "" : `, 지금 ${marker}`}` },
} as const;
export type RangeBarExample = (typeof rangeBarExample)[keyof typeof rangeBarExample];
