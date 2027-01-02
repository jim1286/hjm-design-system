import { useState } from "react";
import { Avatar } from "@hjmds/react/display";
import { SearchField } from "@hjmds/react/forms";
import { ConversationRow } from "@hjmds/react/conversation-row";
import { ConversationListScreen } from "@hjmds/react/screens";
import { conversationListCopy as copy, conversationRowSummary, filterConversations } from "../../../shared/conversation-list.js";

/** The list half of the desktop chat: choosing a row swaps the conversation beside it. */
export function ConversationPane({ selected, onSelect }: { selected: string; onSelect(id: string): void }) {
  const [query, setQuery] = useState("");
  const rows = filterConversations(query);
  return <ConversationListScreen title={copy.title} as="section" headerAlignment="start"
    search={<SearchField aria-label={copy.search} clearLabel={copy.clearSearch} placeholder={copy.searchPlaceholder} value={query} onValueChange={setQuery} />}
    state={rows.length ? { kind: "ready" } : { kind: "empty", title: copy.noMatch }}>
    {rows.map(row => <a key={row.id} className="hjm-showcase-conversation" href={`#${row.id}`} aria-current={row.id === selected ? "true" : undefined}
      aria-label={conversationRowSummary(row)} onClick={event => { event.preventDefault(); onSelect(row.id); }}>
      <ConversationRow title={row.name} preview={row.preview} metadata={row.time} muted={row.muted} unread={row.unread && row.id !== selected} avatar={<Avatar name={row.name} size="large" decorative src={row.photo} />} />
    </a>)}
  </ConversationListScreen>;
}
