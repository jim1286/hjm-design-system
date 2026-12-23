import { useEffect, useRef } from "react";
import { validatePhotoSourceRemoval, type PhotoSource, type PhotoSourceLabels, type PhotoSourceSheetAppearance } from "@hjmds/design-contracts/screen-patterns";
// Lucide 1.x folded trash-2 into `trash` (same drawing, `trash-2` is its alias).
import Trash from "lucide-react-native/icons/trash";
import { List, ListRow } from "../data-display.js";
import { Sheet, type SheetProps } from "../overlays.js";
import { Stack } from "../primitives.js";
import { LucideGlyph } from "./lucide-glyph.js";
import { PhotoSourceGlyph, PhotoSourceIcon } from "./photo-source-icon.js";

/** Source choice only: permission, capture, decoding and draft persistence belong to the host. */
export type PhotoSourceSheetProps = Readonly<{
 open:boolean;onOpenChange(open:boolean):void;onSelect(source:PhotoSource):void;
 labels:PhotoSourceLabels;disabled?:boolean;cameraAvailable?:boolean;
 /**
  * Removing the current photo (2026-12-07 Utilverse profile photo: "choose a new photo / remove photo"). Pass it only while
  * there is a photo; it needs `labels.remove`. Like a source choice it runs after the sheet has closed, and the host
  * owns the removal request and its failure message.
  */
 onRemove?():void;
 /** `plain` (default): peer rows with source plates. `filled`: the action-sheet cards, removal alone in the last card. */
 appearance?:PhotoSourceSheetAppearance;
 /** Sheet paint, as Sheet `surface`: `elevated` over a canvas-coloured dark page. */
 surface?:SheetProps["surface"];
}>;
type Queued=PhotoSource|"remove";
export function PhotoSourceSheet({open,onOpenChange,onSelect,onRemove,labels,disabled=false,cameraAvailable=true,appearance="plain",surface}:PhotoSourceSheetProps){
 validatePhotoSourceRemoval(onRemove!==undefined,labels);
 const queued=useRef<Queued|null>(null);
 useEffect(()=>()=>{queued.current=null;},[]);
 // iOS cannot present a camera/picker over a dismissing Modal. Sheet owns the real
 // dismissal completion (including Android fallback), so a timer is not a safe substitute.
 const select=(choice:Queued)=>{if(disabled||queued.current)return;queued.current=choice;onOpenChange(false);};
 // `left`: the screen that asked is covered, and a picker would open over the one in front.
 const complete:NonNullable<SheetProps["onDismissComplete"]>=({left})=>{const choice=queued.current;queued.current=null;if(!choice||disabled||left)return;
  if(choice==="remove"){onRemove?.();return;}
  if(choice!=="camera"||cameraAvailable)onSelect(choice);};
 // A later close action is cancellation, even if the controlled owner previously
 // deferred closing after source selection. Do not launch that abandoned picker.
 const dismiss=(next:boolean)=>{if(!next)queued.current=null;onOpenChange(next);};
 const filled=appearance==="filled";
 // `filled` marks rows with the bare glyph (ListRow leadingIcon `glyph`); `plain` keeps the neutral source plates.
 const sourceMark=(source:PhotoSource)=>filled
  ?{leadingIcon:{presentation:"glyph" as const,render:({color,size}:{color:string;size:number})=><PhotoSourceGlyph source={source} color={color} size={size}/>}}
  :{leading:<PhotoSourceIcon source={source}/>};
 const sources=[
  <ListRow key="library" title={labels.library} {...sourceMark("library")} disabled={disabled} onPress={()=>select("library")}/>,
  ...(cameraAvailable?[<ListRow key="camera" title={labels.camera} {...sourceMark("camera")} disabled={disabled} onPress={()=>select("camera")}/>]:[]),
 ];
 const removeRow=onRemove&&labels.remove?<ListRow key="remove" title={labels.remove} tone="danger" disabled={disabled}
  leadingIcon={{presentation:"glyph",render:({color,size})=><LucideGlyph icon={Trash} size={size} color={color}/>}} onPress={()=>select("remove")}/>:null;
 // Source choices are peer list actions; the shared row owns touch geometry and label alignment. The destructive row
 // stands apart (its own card when filled), as iOS action sheets separate a destructive choice.
 return <Sheet open={open} onOpenChange={dismiss} title={labels.title} closeLabel={labels.cancel} onDismissComplete={complete} scrollable
  {...(surface===undefined?{}:{surface})}>
 {filled?<Stack gap="sm">
  <List label={labels.title} appearance="filled">{sources}</List>
  {removeRow?<List label={labels.remove!} appearance="filled">{removeRow}</List>:null}
 </Stack>:<Stack gap="xxs">{sources}{removeRow}</Stack>}
 </Sheet>;
}
