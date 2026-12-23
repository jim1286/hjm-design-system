import{act}from"react";import{createRoot}from"react-dom/client";import{expect,it}from"vitest";import{GridReveal}from"../src/grid-reveal.js";import{Image}from"../src/supplemental-display.js";import{HjmProvider}from"../src/provider.js";import{useState}from"react";import{hydrateRoot}from"react-dom/client";import{renderToString}from"react-dom/server";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
it("starts only on ready and cancels masks on reduced motion or inactivity",async()=>{
 const host=document.createElement("div");document.body.append(host);const root=createRoot(host);const render=(ready:boolean,reduced=false,active=true)=>root.render(<HjmProvider reducedMotion={reduced}><GridReveal ready={ready} active={active}><img alt="Landscape"/></GridReveal></HjmProvider>);
 try{await act(()=>render(false));expect(host.getAnimations({subtree:true})).toHaveLength(0);await act(()=>render(true));expect(host.getAnimations({subtree:true})).toHaveLength(16);expect(host.querySelector('[aria-hidden="true"]')?.getAttribute('style')).toContain('pointer-events: none');expect(host.querySelector('img')!.alt).toBe("Landscape");await act(()=>render(true,true));expect(host.getAnimations({subtree:true})).toHaveLength(0);await act(()=>render(true,false,false));expect(host.getAnimations({subtree:true})).toHaveLength(0);}finally{await act(()=>root.unmount());host.remove();}
});
it("covers only a loading picture and shows a failure at once",async()=>{
 const host=document.createElement("div");document.body.append(host);const root=createRoot(host);const hold=()=>host.querySelector('[data-slot="hold"]');
 function Preview(){const[ready,setReady]=useState(false);return <GridReveal ready={ready}><Image src="https://example.com/a.png" width={320} height={200} fallback="failed" renderImage={({onLoad,onError})=><button onClick={onLoad as never} onDoubleClick={onError as never}>picture</button>} onLoadStatusChange={status=>setReady(status==="loaded")}/></GridReveal>;}
 const show=(key:string,reduced=false)=>act(async()=>root.render(<HjmProvider reducedMotion={reduced}><Preview key={key}/></HjmProvider>));const send=(type:string)=>act(async()=>{host.querySelector("button")!.dispatchEvent(new MouseEvent(type,{bubbles:true}));});
 try{await show("load");expect(hold()).not.toBeNull();await send("click");expect(hold()).toBeNull();expect(host.getAnimations({subtree:true})).toHaveLength(16);
  await show("fail");expect(hold()).not.toBeNull();await send("dblclick");expect(hold()).toBeNull();expect(host.textContent).toContain("failed");expect(host.getAnimations({subtree:true})).toHaveLength(0);
  await show("reduced",true);expect(hold()).toBeNull();}finally{await act(async()=>root.unmount());host.remove();}
});
it("does not cover a server-rendered picture, whose load event may already be gone",async()=>{
 const ui=<HjmProvider reducedMotion={false}><GridReveal ready={false}><Image src="https://example.com/a.png" width={320} height={200} renderImage={()=><i/>}/></GridReveal></HjmProvider>;
 const host=document.createElement("div");host.innerHTML=renderToString(ui);document.body.append(host);expect(host.querySelector('[data-slot="hold"]')).toBeNull();let root!:ReturnType<typeof hydrateRoot>;
 try{await act(async()=>{root=hydrateRoot(host,ui);});expect(host.querySelector('[data-slot="hold"]')).toBeNull();}finally{await act(async()=>root.unmount());host.remove();}
});
