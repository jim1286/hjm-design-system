import{act,create,type ReactTestRenderer}from"react-test-renderer";import{expect,it}from"vitest";import{GridReveal}from"../src/grid-reveal.js";import{HjmNativeProvider}from"../src/provider.js";import{Image}from"../src/data-display.js";import{Text}from"../src/primitives.js";import{Image as HostImage,startedAnimatedTimings}from"./react-native.mock.js";import{useState}from"react";import{AppState,StyleSheet}from"react-native";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
it("keeps motion bounded and bypasses masks for reduced motion and inactive hosts",()=>{
 let tree!:ReactTestRenderer;const element=(ready:boolean,reduced=false,active=true)=><HjmNativeProvider reducedMotion={reduced}><GridReveal ready={ready} active={active}><Text>Image host</Text></GridReveal></HjmNativeProvider>;
 try{startedAnimatedTimings.length=0;act(()=>{tree=create(element(false));});expect(startedAnimatedTimings).toHaveLength(0);act(()=>tree.update(element(true)));expect(startedAnimatedTimings).toHaveLength(16);startedAnimatedTimings.length=0;act(()=>tree.update(element(true,true)));act(()=>tree.update(element(true,false,false)));expect(startedAnimatedTimings).toHaveLength(0);expect(tree.root.findAll(node=>node.props.importantForAccessibility==="no-hide-descendants").length).toBeGreaterThan(0);}finally{act(()=>tree.unmount());}
});
it("covers only a loading picture, and never one that failed, loaded or may not animate",()=>{
 let tree!:ReactTestRenderer;
 function Preview({attempt,active=true,connected=true}:Readonly<{attempt:string;active?:boolean;connected?:boolean}>){const[ready,setReady]=useState(false);
  return <GridReveal ready={ready} active={active}><Text>설명</Text><Image src={attempt} width={320} height={200} fallback={<Text>불러오지 못했어요</Text>} onLoadStatusChange={status=>{if(connected)setReady(status==="loaded");}}/></GridReveal>;}
 const show=(props:Parameters<typeof Preview>[0],reduced=false)=>act(()=>{tree=create(<HjmNativeProvider reducedMotion={reduced}><Preview {...props}/></HjmNativeProvider>);});
 const hosts=(test:(props:Record<string,unknown>)=>boolean)=>tree.root.findAll(node=>typeof node.type==="string"&&test(node.props));
 const holds=()=>hosts(props=>props.testID==="hjm-image-hold").length;
 const maskOpacity=()=>(StyleSheet.flatten(hosts(props=>props.importantForAccessibility==="no-hide-descendants"&&props.pointerEvents==="none")[0]!.props.style as never) as {opacity:number}).opacity;
 const finish=(event:"onLoad"|"onError")=>act(()=>tree.root.findByType(HostImage).props[event]({nativeEvent:{}}));
 const end=()=>act(()=>tree.unmount());
 show({attempt:"https://example.com/a.png"});expect([holds(),maskOpacity()]).toEqual([1,0]);startedAnimatedTimings.length=0;
 // The commit that uncovers the picture also shows the mask.
 finish("onLoad");expect([holds(),maskOpacity()]).toEqual([0,1]);expect(startedAnimatedTimings).toHaveLength(16);end();
 show({attempt:"https://example.com/a.png"});finish("onError");expect([holds(),maskOpacity()]).toEqual([0,0]);expect(tree.root.findAllByType(Text).some(node=>node.props.children==="불러오지 못했어요")).toBe(true);end();
 // A product that never sets ready still gets its picture.
 show({attempt:"https://example.com/a.png",connected:false});finish("onLoad");expect([holds(),maskOpacity()]).toEqual([0,0]);end();
 show({attempt:"https://example.com/a.png"},true);expect(holds()).toBe(0);end();
 show({attempt:"https://example.com/a.png",active:false});expect(holds()).toBe(0);end();
 const state=AppState.currentState;
 try{AppState.currentState="background";startedAnimatedTimings.length=0;show({attempt:"https://example.com/a.png"});finish("onLoad");expect(holds()).toBe(0);expect(startedAnimatedTimings).toHaveLength(0);end();}finally{AppState.currentState=state;}
});
