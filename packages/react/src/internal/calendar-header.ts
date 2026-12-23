"use client";

import { createContext, type ReactNode } from "react";

/** DatePicker puts its close button on the month row; Calendar's public API has no slot for it. */
export const CalendarHeaderEndContext = createContext<ReactNode>(null);
