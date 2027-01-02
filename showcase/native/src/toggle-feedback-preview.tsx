import { useState } from "react";
import { LikeButton } from "@hjmds/react-native/like-button";
import { ToggleFeedbackButton } from "@hjmds/react-native/toggle-feedback";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { resolveToggleFeedbackProposal } from "@hjmds/design-contracts/toggle-feedback";
import { toggleFeedbackExample as copy } from "../../shared/toggle-feedback-example";
import { PreviewTools, PreviewToolButton } from "./preview-tools";
function Choice({ fail }: { fail: boolean }) {
 const [state,setState]=useState({selected:false,count:copy.seed});
 return <ToggleFeedbackButton entityId="post" effect="burst" state={state} locale="ko-KR" labels={{...copy.labels,pending:copy.pending,error:copy.error}}
  onSelectedChange={async selected=>{if(fail)throw new Error("fixture failure");setState(previous=>resolveToggleFeedbackProposal(previous,selected));}} />;
}
export function ToggleFeedbackPreview() {
 const [fail,setFail]=useState(false);
 const [liked,setLiked]=useState(false);
 return <Stack gap="sm"><Text tone="muted">{copy.hint}</Text>
  <Choice fail={fail}/>
  <LikeButton liked={liked} onLikedChange={setLiked} label={copy.iconOnly} edge="start" layoutStyle={{alignSelf:"flex-start"}}/>
  <PreviewTools><PreviewToolButton selected={fail} onPress={()=>setFail(value=>!value)}>{copy.failTool}</PreviewToolButton></PreviewTools>
 </Stack>;
}
