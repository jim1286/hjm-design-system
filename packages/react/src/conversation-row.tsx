"use client";

import { IdentityAction } from "./internal/identity-action.js";
import type { ReactNode } from "react";
import { BellOff } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { conversationRowRecipe as recipe } from "@hjmds/design-contracts/conversation-row";
import { Text } from "./layout.js";

export type ConversationRowProps = Readonly<{
  title: string; preview: string; metadata: string; avatar: ReactNode; unread?: boolean;
  /** The viewer turned this conversation's notifications off: a crossed bell after the title. The host's name says it too. */
  muted?: boolean;
  /** Short count after the title ("3"): an unnamed group left with one other member reads exactly like the 1:1 with them. */
  titleBadge?: string;
  avatarAction?: Readonly<{label:string;onPress():void}>;
  /** Router host for the body, separate from the member avatar destination. */
  renderBody?: (body:ReactNode)=>ReactNode;
}>;

/** Presentation inside a router-owned link: the host supplies its full accessible name. */
export function ConversationRow({ title, preview, metadata, avatar, avatarAction, renderBody, unread = false, muted = false, titleBadge }: ConversationRowProps) {
  // Separators join visible fields; a missing preview must not leave a leading dot.
  const hasPreview = preview.trim().length > 0;
  const hasMetadata = metadata.trim().length > 0;
  const body = <span style={{display:"flex",alignItems:"center",gap:recipe.gap,flex:1,minWidth:0}}>
    <span style={{display:"flex",flexDirection:"column",gap:recipe.contentGap,flex:1,minWidth:0}}>
      <span style={{display:"flex",alignItems:"center",gap:recipe.mutedGap,minWidth:0}}>
        <Text style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:unread?recipe.unreadTitleWeight:recipe.titleWeight}}>{title}</Text>
        {titleBadge ? <Text as="span" variant="caption" tone="muted" style={{flexShrink:0}}>{titleBadge}</Text> : null}
        {muted ? <Text as="span" tone="subtle" style={{display:"flex",flexShrink:0}}><LucideGlyph node={BellOff} size={recipe.mutedSize}/></Text> : null}
      </span>
      <span style={{display:"flex",minWidth:0}}>
        {hasPreview ? <Text variant="label" tone={unread?"primary":"subtle"} style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:unread?recipe.unreadPreviewWeight:recipe.titleWeight}}>{preview}</Text> : null}
        {hasMetadata ? <Text variant="label" tone={unread?"primary":"subtle"} style={{flexShrink:0,/* "pre": flex items drop the leading space of " · " (2026-10-17 comparison); still no wrap. */whiteSpace:"pre",fontWeight:unread?recipe.unreadPreviewWeight:recipe.titleWeight}}>{hasPreview ? ` · ${metadata}` : metadata}</Text> : null}
      </span>
    </span>
    {unread?<span data-hjm-unread-dot="true" style={{width:recipe.unreadSize,height:recipe.unreadSize,flexShrink:0,borderRadius:"50%",background:"var(--hjm-color-content-brand)"}}/>:null}
  </span>;
  return <span aria-hidden={renderBody||avatarAction?undefined:true} data-hjm-conversation-row="true" data-unread={unread || undefined}
    style={{display:"flex",alignItems:"center",gap:recipe.gap,paddingInline:recipe.paddingInline,paddingBlock:recipe.paddingBlock,minWidth:0,width:"100%",boxSizing:"border-box"}}>
    {avatarAction?<IdentityAction action={avatarAction}><span aria-hidden="true" style={{display:"flex",alignItems:"center",justifyContent:"center",width:recipe.avatarSize,height:recipe.avatarSize,flexShrink:0,borderRadius:"50%",overflow:"hidden"}}>{avatar}</span></IdentityAction>:<span aria-hidden="true" style={{display:"flex",alignItems:"center",justifyContent:"center",width:recipe.avatarSize,height:recipe.avatarSize,flexShrink:0,borderRadius:"50%",overflow:"hidden"}}>{avatar}</span>}
    {renderBody?renderBody(body):body}
  </span>;
}
