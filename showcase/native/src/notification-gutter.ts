import { spacing } from "@hjmds/design-contracts/foundations";
import { notificationRowRecipe } from "@hjmds/design-contracts/screen-patterns";

/** NotificationItem's list gutter on top of the 16 the frame already gives (notification-item.md). */
export const notificationGutter = { marginHorizontal: notificationRowRecipe.paddingInline - spacing.md } as const;
