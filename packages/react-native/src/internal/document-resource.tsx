import type { ReactNode } from "react";
import { resolveDocumentResourceControls, type DocumentResourceControls } from "@hjmds/design-contracts/document-resource";
import { Button } from "../actions.js";
import { ActionRow } from "./action-row.js";
import { Stack, Surface, Text } from "../primitives.js";

export type DocumentResourceProps = DocumentResourceControls & Readonly<{ preview?: ReactNode; moreAction?: ReactNode }>;

/** The native file/share host stays product-owned. */
export function DocumentResource({ preview, moreAction, ...props }: DocumentResourceProps) {
  const resource = resolveDocumentResourceControls(props);
  const { labels } = props;
  const previewFailed = resource.preview.status === "error";
  const saveFailed = resource.save.status === "error";
  return <Surface tone="raised" padding="md" accessible={false}>
    <Stack gap="sm">
      <Stack axis="inline" gap="xs" align="start" justify="between"><Stack gap="xxs" layoutStyle={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyLarge" emphasis="medium">{resource.name}</Text>
        {resource.metadata.map((label, index) => <Text key={index} variant="caption" tone="muted">{label}</Text>)}
      </Stack>{moreAction}</Stack>
      {resource.description ? <Text>{resource.description}</Text> : null}
      {/* Center each state with its own actions without moving the document metadata. */}
      {resource.preview.status !== "ready" || preview != null ? <Stack gap="sm" justify="center">
        {resource.preview.status === "ready" ? preview : null}
        {resource.preview.status === "none" ? <Text tone="muted" align="center">{labels.previewUnavailable}</Text> : null}
        {resource.preview.status === "loading" ? <Text accessibilityLiveRegion="polite" align="center">{labels.previewLoading}</Text> : null}
        {previewFailed ? <Text tone="danger" accessibilityRole="alert" align="center">{resource.preview.status === "error" ? resource.preview.message : ""}</Text> : null}
      </Stack> : null}
      <Stack gap="sm" justify="center">
        <ActionRow confirmFirst>
          {props.onPreview ? <Button growWithContent tone="secondary" disabled={!resource.canPreview} onPress={props.onPreview}>{labels.preview}</Button> : null}
          {previewFailed && resource.preview.retryable ? <Button growWithContent tone="secondary" disabled={!resource.canRetryPreview} onPress={props.onRetryPreview}>{labels.retryPreview}</Button> : null}
          <Button growWithContent disabled={saveFailed ? !resource.canRetrySave : !resource.canSave}
            loading={resource.save.status === "pending"}
            onPress={saveFailed ? props.onRetrySave : props.onSave}>
            {saveFailed ? labels.retrySave : resource.save.status === "pending" ? labels.saving : labels.save}
          </Button>
        </ActionRow>
        {saveFailed ? <Text tone="danger" accessibilityRole="alert" align="center">{resource.save.status === "error" ? resource.save.message : ""}</Text> : null}
        {resource.save.status === "started" || resource.save.status === "saved" || resource.save.status === "cancelled"
          ? <Text accessibilityLiveRegion="polite" align="center">{labels[resource.save.status]}</Text> : null}
      </Stack>
    </Stack>
  </Surface>;
}
