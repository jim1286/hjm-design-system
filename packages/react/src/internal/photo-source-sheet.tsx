"use client";


import { validatePhotoSourceRemoval, type PhotoSource, type PhotoSourceLabels, type PhotoSourceSheetAppearance } from "@hjmds/design-contracts/screen-patterns";
import { Trash } from "lucide";
import { List } from "../advanced-display.js";
import { ListRow } from "../display.js";
import { Stack } from "../layout.js";
import { Sheet, type SheetProps } from "../overlays.js";
import { LucideGlyph } from "./lucide-glyph.js";
import { PhotoSourceGlyph, PhotoSourceIcon } from "./photo-source-icon.js";

/** Source choice only: permission, capture, decoding and draft persistence belong to the host. */
export type PhotoSourceSheetProps = Readonly<{
 open:boolean;onOpenChange(open:boolean):void;onSelect(source:PhotoSource):void;
 labels:PhotoSourceLabels;disabled?:boolean;cameraAvailable?:boolean;
 /**
  * Removing the current photo (2026-12-07 Utilverse profile photo), as Native. Pass it only while there is a photo; it
  * needs `labels.remove`. The host owns the removal request and its failure message.
  */
 onRemove?():void;
 /** `plain` (default): peer rows with source plates. `filled`: the action-sheet cards, removal alone in the last card. */
 appearance?:PhotoSourceSheetAppearance;
 /** Sheet paint, as Sheet `surface`. */
 surface?:SheetProps["surface"];
}>;
export function PhotoSourceSheet({open,onOpenChange,onSelect,onRemove,labels,disabled=false,cameraAvailable=true,appearance="plain",surface}:PhotoSourceSheetProps){
 validatePhotoSourceRemoval(onRemove!==undefined,labels);
 // File-input click must stay in the user's activation stack. Deferring until the
 // sheet animation ends can cause browsers to reject camera/album selection.
 const select=(source:PhotoSource)=>{if(disabled)return;onOpenChange(false);onSelect(source);};
 const remove=()=>{if(disabled)return;onOpenChange(false);onRemove?.();};
 const filled=appearance==="filled";
 // `filled` marks rows with the bare glyph (ListRow leadingIcon `glyph`); `plain` keeps the neutral source plates.
 const sourceMark=(source:PhotoSource)=>filled
  ?{leadingIcon:{presentation:"glyph" as const,render:({size,strokeWidth}:{size:number;strokeWidth:number})=><PhotoSourceGlyph source={source} size={size} strokeWidth={strokeWidth}/>}}
  :{leading:<PhotoSourceIcon source={source}/>};
 const sources=[
  <ListRow key="library" title={labels.library} {...sourceMark("library")} disabled={disabled} onClick={()=>select("library")}/>,
  ...(cameraAvailable?[<ListRow key="camera" title={labels.camera} {...sourceMark("camera")} disabled={disabled} onClick={()=>select("camera")}/>]:[]),
 ];
 const removeRow=onRemove&&labels.remove?<ListRow key="remove" title={labels.remove} tone="danger" disabled={disabled}
  leadingIcon={{presentation:"glyph",render:({size,strokeWidth})=><LucideGlyph node={Trash} size={size} strokeWidth={strokeWidth}/>}} onClick={remove}/>:null;
 // Same peer list actions as Native, without changing the browser activation stack. The destructive row stands apart
 // (its own card when filled), as action sheets separate a destructive choice.
 return <Sheet open={open} onOpenChange={onOpenChange} title={labels.title} closeLabel={labels.cancel} {...(surface===undefined?{}:{surface})}>
 {filled?<Stack gap="sm">
  <List label={labels.title} appearance="filled">{sources}</List>
  {removeRow?<List label={labels.remove!} appearance="filled">{removeRow}</List>:null}
 </Stack>:<Stack gap="xxs">{sources}{removeRow}</Stack>}
 </Sheet>;
}
