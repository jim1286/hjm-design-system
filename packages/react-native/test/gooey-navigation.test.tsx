import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Pressable } from "react-native";
import { sampleTabIndicator } from "@hjmds/design-contracts/gooey-navigation";
import { afterEach, expect, it } from "vitest";
import { Tabs } from "../src/navigation.js";
import { HjmNativeProvider } from "../src/provider.js";
import { startedAnimatedTimings } from "./react-native.mock.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("measures real tab bounds and retains selection semantics under reduced motion", () => {
 let tree!: ReactTestRenderer;
 const items=[{id:"one",label:"One"},{id:"two",label:"Two"}];
 const render=(reduced=false)=><HjmNativeProvider reducedMotion={reduced}><Tabs label="Sections" appearance="gooey" items={items}/></HjmNativeProvider>;
 try{
  act(()=>{tree=create(render());});
  const buttons=()=>tree.root.findAllByType(Pressable);
  act(()=>buttons().forEach((button,index)=>button.props.onLayout({nativeEvent:{layout:{x:index*90,width:90}}})));
  startedAnimatedTimings.length=0;
  act(()=>buttons()[1]!.props.onPress());expect(buttons()[1]!.props.accessibilityState.selected).toBe(true);expect(startedAnimatedTimings).toHaveLength(1);
  act(()=>tree.update(render(true)));startedAnimatedTimings.length=0;
  act(()=>buttons()[0]!.props.onPress());expect(buttons()[0]!.props.accessibilityState.selected).toBe(true);expect(startedAnimatedTimings).toHaveLength(0);
 }finally{act(()=>tree.unmount());}
});

import { ScrollView } from 'react-native';
import { vi } from 'vitest';
it.each(['standard','gooey'] as const)('reveals selected overflowing %s tabs after RTL layout and controlled changes',appearance=>{
 let tree!:ReactTestRenderer;const scrollTo=vi.fn();
 const items=[{id:'first',label:'First'},{id:'last',label:'Last'}];
 const render=(value:string)=><HjmNativeProvider textScale={1}><Tabs label="Sections" items={items} value={value} onValueChange={()=>{}} direction="rtl" appearance={appearance}/></HjmNativeProvider>;
 try{
  act(()=>{tree=create(render('first'),{createNodeMock:()=>({scrollTo})});});
  const scroll=tree.root.findByType(ScrollView);
  act(()=>{scroll.props.onLayout({nativeEvent:{layout:{width:200}}});scroll.props.onContentSizeChange(320,48);
   tree.root.findAllByType(Pressable).forEach((button,index)=>button.props.onLayout({nativeEvent:{layout:{x:index===0?160:0,width:160}}}));});
  expect(scrollTo).toHaveBeenLastCalledWith({x:120,animated:false});
  act(()=>tree.update(render('last')));
  expect(scrollTo).toHaveBeenLastCalledWith({x:0,animated:false});
  expect(tree.root.findAllByType(Pressable)[1]!.props.accessibilityState.selected).toBe(true);
  act(()=>scroll.props.onLayout({nativeEvent:{layout:{width:400}}}));
  expect(scrollTo).toHaveBeenLastCalledWith({x:0,animated:false});
 }finally{act(()=>tree.unmount());}
});

afterEach(()=>{vi.restoreAllMocks();});
type Mapping=Readonly<{__animatedValue:{current:number;setValue:(value:number)=>void};configuration:{inputRange:number[];outputRange:number[]}}>;
/** Three 90-wide tabs with a mark whose travel never finishes by itself. */
function travelling(run:(tools:{press:(index:number)=>void;layout:(index:number,x:number,width?:number)=>void;mark:()=>Record<'left'|'width',Mapping>;timing:ReturnType<typeof vi.spyOn>})=>void){
 const timing=vi.spyOn(Animated,'timing').mockImplementation(()=>({start:vi.fn(),stop:vi.fn(),reset:vi.fn()}) as never);
 let tree!:ReactTestRenderer;
 const items=['one','two','three'].map(id=>({id,label:id}));
 try{
  act(()=>{tree=create(<HjmNativeProvider reducedMotion={false}><Tabs label="Sections" appearance="gooey" items={items}/></HjmNativeProvider>);});
  const buttons=()=>tree.root.findAllByType(Pressable);
  const layout=(index:number,x:number,width=90)=>act(()=>buttons()[index]!.props.onLayout({nativeEvent:{layout:{x,y:0,width,height:44}}}));
  [0,1,2].forEach(index=>layout(index,index*90));
  timing.mockClear();
  run({layout,timing,press:index=>act(()=>buttons()[index]!.props.onPress()),mark:()=>tree.root.find(node=>typeof node.type==='string'&&!!node.props.style?.left?.__animatedValue).props.style});
 }finally{act(()=>tree.unmount());}
}
const recipeOf=({left,width}:Record<'left'|'width',Mapping>)=>({duration:320,input:left.configuration.inputRange,x:left.configuration.outputRange,width:width.configuration.outputRange}) as unknown as Parameters<typeof sampleTabIndicator>[0];
it('starts a second journey from the mark on screen without writing to the mapping still shown',()=>travelling(({press,mark})=>{
 press(2);
 const first=mark();first.left.__animatedValue.setValue(0.7);
 const seen=sampleTabIndicator(recipeOf(first),0.7);
 const written=vi.spyOn(first.left.__animatedValue,'setValue');
 press(1);
 expect(written).not.toHaveBeenCalled();
 expect(mark().left.__animatedValue).not.toBe(first.left.__animatedValue);
 expect(mark().left.configuration.outputRange[0]).toBeCloseTo(seen.x);
 expect(mark().width.configuration.outputRange[0]).toBeCloseTo(seen.width);
}));
it('keeps travelling when the chosen tab is measured again on the way',()=>travelling(({press,layout,mark,timing})=>{
 press(2);
 mark().left.__animatedValue.setValue(0.7);
 const seen=sampleTabIndicator(recipeOf(mark()),0.7);
 layout(2,180.33,89.67);
 expect(mark().left.configuration.outputRange[0]).toBeCloseTo(seen.x);
 expect(mark().left.configuration.outputRange.at(-1)).toBe(180.33);
 expect(timing).toHaveBeenCalledTimes(2);
}));
it('follows a relayout at once when the mark is at rest',()=>travelling(({layout,mark,timing})=>{
 layout(0,4);
 expect(mark().left.configuration.outputRange).toEqual([4,4,4]);
 expect(timing).not.toHaveBeenCalled();
}));
