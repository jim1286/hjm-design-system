import { segmentedControlRecipe } from "@hjmds/design-contracts/recipes";
import { useState } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, AppState, Pressable, ScrollView } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { SegmentedControl } from "../src/inputs.js";
import { HjmNativeProvider } from "../src/provider.js";
import { startedAnimatedTimings } from "./react-native.mock.js";
(globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let tree:ReactTestRenderer|undefined;
afterEach(()=>{act(()=>tree?.unmount());tree=undefined;AppState.currentState="active";});
const items=[{value:"day",label:"하루"},{value:"month",label:"한 달"}];
const trackBorder=segmentedControlRecipe.container.borderWidth;
function Fixture({reduced=false,slide=true}:{reduced?:boolean;slide?:boolean}){const[value,set]=useState("day");return <HjmNativeProvider theme="dark" direction="rtl" textScale={1} reducedMotion={reduced}><SegmentedControl label="기간" items={items} value={value} onValueChange={set} selectionMotion={slide?"slide":"none"}/></HjmNativeProvider>;}
function mount(reduced=false){act(()=>{tree=create(<Fixture reduced={reduced}/>);});const radios=tree!.root.findAllByType(Pressable);act(()=>radios.forEach((node,i)=>node.props.onLayout({nativeEvent:{layout:{x:4,y:4+i*64,width:240,height:60}}})));return radios;}
it("keeps radio states and fixed host geometry while only selection artwork animates",()=>{
 const radios=mount();const springs=vi.spyOn(Animated,"spring");act(()=>radios[1]!.props.onPress());
 // One interruptible spring per edge (spring.move, 2026-12-23); a relayout at rest places the mark at once.
 // Items report from the track's outer edge while the absolute mark starts inside the track border.
 expect(tree!.root.findAllByType(Pressable)).toHaveLength(2);expect(radios[1]!.props.accessibilityState.checked).toBe(true);expect(springs.mock.calls.map(([,config])=>config.toValue)).toEqual([4-trackBorder,68-trackBorder,240,60]);
 const marker=tree!.root.findByType(Animated.View);expect(marker.props.pointerEvents).toBe("none");expect(marker.props.accessible).toBe(false);
 springs.mockClear();act(()=>radios[1]!.props.onLayout({nativeEvent:{layout:{x:4,y:100,width:260,height:90}}}));expect(springs).not.toHaveBeenCalled();expect(marker.props.style.left.current).toBe(4-trackBorder);expect(marker.props.style.top.current).toBe(100-trackBorder);springs.mockRestore();
});
it("settles selection immediately for reduced motion and inactive apps",()=>{
 const springs=vi.spyOn(Animated,"spring");const radios=mount(true);act(()=>radios[1]!.props.onPress());expect(springs).not.toHaveBeenCalled();
 act(()=>tree!.update(<Fixture/>));AppState.currentState="background";act(()=>radios[0]!.props.onPress());expect(springs).not.toHaveBeenCalled();springs.mockRestore();
});
it("measures the default scrolling rail to reveal selection without moving artwork",()=>{
 const scrollTo=vi.fn();
 act(()=>{tree=create(<Fixture slide={false}/>,{createNodeMock:node=>node.type==="ScrollView"?{scrollTo}:{}});});
 const rail=tree!.root.findByType(ScrollView), radios=tree!.root.findAllByType(Pressable);
 startedAnimatedTimings.length=0;
 // Layout is required for scrolling even with selectionMotion="none"; only animated artwork is opt-in.
 act(()=>{
  rail.props.onLayout({nativeEvent:{layout:{width:120}}});rail.props.onContentSizeChange(190,44);
  radios.forEach((node,index)=>node.props.onLayout({nativeEvent:{layout:{x:index*100,y:0,width:90,height:44}}}));
 });
 act(()=>radios[1]!.props.onPress());
 expect(scrollTo).toHaveBeenLastCalledWith({x:70,animated:false});
 expect(radios[1]!.props.accessibilityState.checked).toBe(true);
 expect(tree!.root.findAllByType(Animated.View)).toHaveLength(0);
 expect(startedAnimatedTimings).toHaveLength(0);
});
it("offsets connected indicator coordinates by the track border so top and bottom insets stay symmetric",()=>{
 const padding=segmentedControlRecipe.container.padding;
 const inset=trackBorder+padding;
 const itemHeight=segmentedControlRecipe.sizes.medium.minHeight;
 act(()=>{tree=create(<HjmNativeProvider><SegmentedControl label="크기" items={[{value:"s",label:"작게"},{value:"m",label:"가로로"},{value:"l",label:"크게"}]} value="m" onValueChange={()=>{}}/></HjmNativeProvider>);});
 const radios=tree!.root.findAllByType(Pressable);
 act(()=>radios.forEach((node,index)=>node.props.onLayout({nativeEvent:{layout:{x:inset+index*104,y:inset,width:100,height:itemHeight}}})));
 const marker=tree!.root.findByType(Animated.View);
 // Inside PhysicalLayer (the track's padding box), y=padding leaves equal top and bottom padding.
 expect(marker.props.style.left.current).toBe(padding+104);
 expect(marker.props.style.top.current).toBe(padding);
 expect(marker.props.style.width.current).toBe(100);
 expect(marker.props.style.height.current).toBe(itemHeight);
});
