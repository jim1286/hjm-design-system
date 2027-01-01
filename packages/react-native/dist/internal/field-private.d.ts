/**
 * Renderer-private TextArea input, kept out of the public `TextAreaProps`.
 * MessageComposer starts at one control row (Web does the same by overriding
 * `--hjm-field-multiline-min-height` inside `.hjm-message-composer`). Lowering the public
 * `minVisibleLines` floor instead shrank existing 2-line product fields from 80pt to 64pt
 * (2026-10-06 review), so public callers keep the `multilineMinHeight` floor.
 *
 * `hjmHeld` keeps the editor focused and its keyboard up while the value may not change (a message being sent): what is
 * typed meanwhile is put back, also when its report arrives after the hold ended. `editable={false}` is the public lock, but it takes the focus away on both platforms
 * (UITextView resigns first responder, Android disables the view). Web uses `readOnly` for the same state.
 *
 * `hjmLabelAbove` keeps a visible label over the frame instead of inside it: ColorPicker's hex code is one short line of
 * a panel, beside a 44 swatch.
 */
export type FieldPrivateProps = Readonly<{
    hjmCompactMultiline?: boolean;
    hjmHeld?: boolean;
    hjmDescriptionAlign?: "start" | "end";
    hjmLabelAbove?: boolean;
}>;
//# sourceMappingURL=field-private.d.ts.map