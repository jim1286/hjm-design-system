"use client";

import { useCallback, useLayoutEffect, useRef, type ReactNode } from "react";
import { resolveDocumentResourceControls, type DocumentResourceControls } from "@hjmds/design-contracts/document-resource";
import { Button } from "../actions.js";
import { ActionRow } from "./action-row.js";
import { Stack, Surface, Text } from "../layout.js";

export type DocumentResourceProps = DocumentResourceControls & Readonly<{ preview?: ReactNode; moreAction?: ReactNode }>;

/** Rendering a host result never initiates file access or transfer. */
export function DocumentResource({ preview, moreAction, ...props }: DocumentResourceProps) {
  const resource = resolveDocumentResourceControls(props);
  const { labels } = props;
  const previewFailed = resource.preview.status === "error";
  const saveFailed = resource.save.status === "error";
  const previewButton = useRef<HTMLButtonElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const retryButton = useRef<HTMLButtonElement | null>(null);
  const previousId = useRef(resource.id);
  const detachedFocus = useRef<Document | null>(null);
  const attachRetry = useCallback((node: HTMLButtonElement | null) => {
    const old = retryButton.current;
    // Capture before removal: after commit the browser has already dropped focus to body.
    if (!node && old && old.ownerDocument.activeElement === old) detachedFocus.current = old.ownerDocument;
    retryButton.current = node;
  }, []);
  useLayoutEffect(() => {
    const owner = detachedFocus.current;
    detachedFocus.current = null;
    // Only recover our removed control; never move focus across file identities or from another control.
    if (owner && previousId.current === resource.id && owner.activeElement === owner.body) {
      const target = [previewButton.current, saveButton.current].find(button =>
        button && !button.disabled && button.getAttribute("aria-disabled") !== "true");
      target?.focus();
    }
    previousId.current = resource.id;
  });
  return <Surface tone="raised" padding="md" role="group" aria-label={resource.name}>
    <Stack gap="sm">
      {/* A file name is not automatically a page heading. Keep it readable when the preview fails. */}
      <Stack axis="inline" gap="xs" align="start" justify="between"><Stack gap="xxs" layoutStyle={{ flex: 1, minInlineSize: 0 }}>
        <Text variant="bodyLarge" emphasis="medium" style={{ overflowWrap: "anywhere" }}>{resource.name}</Text>
        {resource.metadata.map((label, index) => <Text key={index} variant="caption" tone="muted">{label}</Text>)}
      </Stack>{moreAction}</Stack>
      {resource.description ? <Text>{resource.description}</Text> : null}
      {/* Center each state with its own actions without moving the document metadata. */}
      {resource.preview.status !== "ready" || preview != null ? <Stack gap="sm" justify="center">
        {resource.preview.status === "ready" ? preview : null}
        {resource.preview.status === "none" ? <Text tone="muted" style={{ textAlign: "center" }}>{labels.previewUnavailable}</Text> : null}
        {resource.preview.status === "loading" ? <Text role="status" style={{ textAlign: "center" }}>{labels.previewLoading}</Text> : null}
        {previewFailed ? <Text tone="danger" role="alert" style={{ textAlign: "center" }}>{resource.preview.status === "error" ? resource.preview.message : ""}</Text> : null}
      </Stack> : null}
      <Stack gap="sm" justify="center">
        {/* Independent buttons prevent preview navigation from swallowing save/menu interaction. */}
        <ActionRow confirmFirst>
          {props.onPreview ? <Button ref={previewButton} tone="secondary" disabled={!resource.canPreview} onClick={props.onPreview}>{labels.preview}</Button> : null}
          {previewFailed && resource.preview.retryable ? <Button ref={attachRetry} tone="secondary" disabled={!resource.canRetryPreview} onClick={props.onRetryPreview}>{labels.retryPreview}</Button> : null}
          <Button ref={saveButton} disabled={saveFailed ? !resource.canRetrySave : !resource.canSave}
            loading={resource.save.status === "pending"}
            onClick={saveFailed ? props.onRetrySave : props.onSave}>
            {saveFailed ? labels.retrySave : resource.save.status === "pending" ? labels.saving : labels.save}
          </Button>
        </ActionRow>
        {saveFailed ? <Text tone="danger" role="alert" style={{ textAlign: "center" }}>{resource.save.status === "error" ? resource.save.message : ""}</Text> : null}
        {resource.save.status === "started" || resource.save.status === "saved" || resource.save.status === "cancelled"
          ? <Text role="status" style={{ textAlign: "center" }}>{labels[resource.save.status]}</Text> : null}
      </Stack>
    </Stack>
  </Surface>;
}
