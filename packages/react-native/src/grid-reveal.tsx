import { useEffect, useRef, type ReactNode } from "react";
import { Animated, AppState, View } from "react-native";
import { gridRevealTiles, gridRevealDuration } from "@hjmds/design-contracts/grid-reveal";
import { HeldPictureContext } from "./internal/held-picture.js";
import { useHjmNativeTheme } from "./provider.js";
import { settleValue } from "./internal/settle-value.js";
export type GridRevealProps=Readonly<{ready:boolean;active?:boolean;children:ReactNode}>;
/**
 * Decorative mask only; the host Image owns load/error and the accessible description.
 * @deprecated Use `Image` alone (2027-01-01): tiles say nothing about the picture. Kept until the next major.
 */
export function GridReveal({ready,active=true,children}:GridRevealProps){
 const{colors,environment}=useHjmNativeTheme();const values=useRef(gridRevealTiles.map(()=>new Animated.Value(1))).current;
 const armed=active&&!environment.reducedMotion,playing=armed&&ready;
 useEffect(()=>{
  const clear=()=>values.forEach(value=>{value.stopAnimation();value.setValue(0);});
  // The tiles wait opaque inside a transparent mask, so the commit that uncovers the picture already shows them.
  if(!playing){values.forEach(value=>settleValue(value,1));return;}
  if(AppState.currentState!=="active"){clear();return;}
  const animations:ReturnType<typeof Animated.timing>[]=[];
  const stop=()=>{animations.forEach(animation=>animation.stop());clear();};
  // Clear every mask even when only part of the host animation was created.
  try{values.forEach((value,index)=>{settleValue(value,1);animations.push(Animated.timing(value,{toValue:0,duration:gridRevealDuration,delay:gridRevealTiles[index]!.delay,useNativeDriver:true}));});animations.forEach(animation=>animation.start());}
  catch{stop();return;}
  const subscription=AppState.addEventListener("change",state=>{if(state!=="active")stop();});return()=>{stop();subscription.remove();};
 },[playing,values]);
 return <View style={{position:"relative"}}><HeldPictureContext.Provider value={armed&&!ready}>{children}</HeldPictureContext.Provider><View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:"absolute",top:0,right:0,bottom:0,left:0,opacity:playing?1:0}}>{gridRevealTiles.map(tile=><Animated.View key={tile.id} style={{position:"absolute",top:`${tile.row*25}%`,left:`${tile.column*25}%`,width:"25%",height:"25%",opacity:values[tile.id],backgroundColor:colors.bg}}/>)}</View></View>;
}
