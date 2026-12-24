// Values stay as local wall-clock keys; time zone and scheduling belong to a product.
export const hourOptions = Array.from({ length: 24 }, (_, hour) => ({ id: String(hour).padStart(2, "0"), label: `${hour}시`, textValue: `${hour}시` }));
export const minuteOptions = Array.from({ length: 60 }, (_, minute) => ({ id: String(minute).padStart(2, "0"), label: `${minute}분`, textValue: `${minute}분` }));
export function selectedTime(hour: string | null, minute: string | null): string | null {
  return hour !== null && minute !== null ? `${hour}:${minute}` : null;
}

export const timePickerWheelExample = {
  value: "14:30",
  minuteStep: 5,
  labels: { label: "시간", hour: "시", minute: "분", placeholder: "시간 선택", confirm: "선택 완료", cancel: "취소" },
  // An unavailable hour and minute make the skip behavior directly explorable.
  isTimeUnavailable: (value: string) => value.startsWith("03:") || value === "14:35",
} as const;

/** 12-hour reading. The value stays HH:mm; 11:45 crosses noon with the shortcuts. */
export const timePickerDayPeriodExample = { label: "오전·오후", am: "오전", pm: "오후" } as const;

/**
 * A form around an inline wheel: it owns the save button (`settle()`) and shortcuts that set the time from outside.
 * Counted from the example's 14:30, so every visit shows the same times. The hour-long one keeps the minute.
 */
export const timePickerFormExample = {
  picker: { ...timePickerWheelExample, minuteStep: 1 },
  presets: [{ label: "30분 뒤", value: "15:00" }, { label: "1시간 뒤", value: "15:30" }],
  confirm: "완료",
  saved: (time: string | null) => time === null ? "아직 저장하지 않았어요" : `저장한 시각 ${time}`,
} as const;
