import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, View, Pressable } from "react-native";
import { expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { Rating } from "../src/rating.js";
import { ImageComparison } from "../src/image-comparison.js";
import { ContentTransition } from "../src/content-transition.js";
import { Slider } from "../src/slider.js";
import { HjmNativeProvider } from "../src/provider.js";
import { startedAnimatedTimings } from "./react-native.mock.js";
function render(child:ReactNode,reducedMotion=false){let tree:ReactTestRenderer;act(()=>{tree=create(<HjmNativeProvider theme="dark" direction="rtl" textScale={1} reducedMotion={reducedMotion}>{child}</HjmNativeProvider>);});return tree!;}
const label=(n:number|null)=>n===null?"미평가":`${n}점`;
it("exposes native radio states, forwards a score and prevents disabled activation",()=>{
 const change=vi.fn();const tree=render(<Rating label="평가" value={2} getValueLabel={label} onValueChange={change}/>);
 const radio=tree.root.findAllByType(Pressable).find(n=>n.props.accessibilityLabel==="3점")!;
 act(()=>radio.props.onPress());expect(change).toHaveBeenCalledExactlyOnceWith(3);
 act(()=>tree.update(<HjmNativeProvider><Rating label="평가" value={2} getValueLabel={label} onValueChange={change} disabled/></HjmNativeProvider>));
 change.mockClear();act(()=>tree.root.findAllByType(Pressable)[0]!.props.onPress());expect(change).not.toHaveBeenCalled();act(()=>tree.unmount());
});
it("renders average as one named image without interactive stars",()=>{const tree=render(<Rating label="평균" value={3.5} getValueLabel={label} readOnly/>);expect(tree.root.findAllByType(Pressable)).toHaveLength(0);expect(tree.root.findAllByType(View).some(v=>v.props.accessibilityLabel==="평균: 3.5점")).toBe(true);act(()=>tree.unmount());});
it("reuses adjustable slider host actions and preserves full image geometry",()=>{
 const change=vi.fn();const image={src:"photo.jpg",width:640,height:360,label:"사진"};const tree=render(<ImageComparison label="비교" before={image} after={image} value={50} onValueChange={change} getValueText={n=>`${n}%`} decrementLabel="줄이기" incrementLabel="늘리기"/>);
 const captions=tree.root.findAllByType(View).find(v=>v.props.style?.justifyContent==="space-between")!;expect(captions.props.style.direction).toBe("ltr");
 const stage=tree.root.findAllByType(View).find(v=>v.props.style?.aspectRatio)!;act(()=>stage.props.onLayout({nativeEvent:{layout:{width:320,height:180}}}));
 const slider=tree.root.findByType(Slider);expect(slider.props.decrementLabel).toBe("줄이기");act(()=>slider.props.onValueChange(100));expect(change).toHaveBeenCalledWith(100);
 expect(tree.root.findAllByType(View).some(v=>v.props.style?.width===160&&v.props.style?.overflow==="hidden")).toBe(true);act(()=>tree.unmount());
});
it("reserves first height without animation, animates later layout and honors reduced motion",()=>{
 const tree=render(<ContentTransition stateKey="a" animateHeight><View/></ContentTransition>);
 const measure=()=>tree.root.findAllByType(View).find(v=>v.props.onLayout)!;
 startedAnimatedTimings.length=0;act(()=>measure().props.onLayout({nativeEvent:{layout:{height:60}}}));expect(startedAnimatedTimings).toHaveLength(0);
 act(()=>measure().props.onLayout({nativeEvent:{layout:{height:180}}}));expect(startedAnimatedTimings.length).toBeGreaterThan(0);
 const outer=tree.root.findAllByType(Animated.View)[0]!;expect(outer.props.style.overflow).toBe("hidden");
 act(()=>tree.update(<HjmNativeProvider reducedMotion><ContentTransition stateKey="a" animateHeight><View/></ContentTransition></HjmNativeProvider>));startedAnimatedTimings.length=0;
 act(()=>measure().props.onLayout({nativeEvent:{layout:{height:90}}}));expect(startedAnimatedTimings).toHaveLength(0);act(()=>tree.unmount());
});
it("hides the value text on request, keeps it in the name and draws the small row size",()=>{
 // 2026-12-13 Utilverse QA: "4점" beside the stars repeated the row's own score text.
 const texts=(tree:ReactTestRenderer)=>tree.root.findAll(n=>typeof n.props.children==="string"&&n.props.children==="4점");
 const stars=(tree:ReactTestRenderer)=>tree.root.findAll(n=>n.props.icon!==undefined&&typeof n.props.size==="number").map(n=>n.props.size as number);
 const shown=render(<Rating label="평균" value={4} getValueLabel={label} readOnly/>);
 expect(texts(shown).length).toBeGreaterThan(0);expect(new Set(stars(shown))).toEqual(new Set([28]));act(()=>shown.unmount());
 const row=render(<Rating label="평균" value={4} getValueLabel={label} readOnly size="small" valueLabelVisibility="hidden"/>);
 expect(texts(row)).toHaveLength(0);expect(row.root.findAllByType(View).some(v=>v.props.accessibilityLabel==="평균: 4점")).toBe(true);
 expect(new Set(stars(row))).toEqual(new Set([14]));
 expect(row.root.findAllByType(View).find(v=>v.props.accessibilityLabel==="평균: 4점")!.props.style).toEqual([expect.objectContaining({gap:4}),{alignItems:"center"}]);act(()=>row.unmount());
 const input=render(<Rating label="평가" value={4} getValueLabel={label} onValueChange={()=>{}} valueLabelVisibility="hidden"/>);
 expect(texts(input).filter(n=>n.props.accessibilityLiveRegion==="polite")).toHaveLength(0);
 expect(input.root.findAllByType(Pressable).find(n=>n.props.accessibilityLabel==="4점")!.props.accessibilityState.checked).toBe(true);act(()=>input.unmount());
});
