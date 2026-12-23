import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LoadMore } from "../src/supplemental-navigation.js";
import { HjmProvider } from "../src/provider.js";
let host:HTMLDivElement,root:Root;
beforeEach(()=>{(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement("div");document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
const labels={loadMore:"More",loading:"Loading",retry:"Retry",complete:"Done"};
it.each([false,true])("does not notify a retired footer after unmount (failure=%s)",async failure=>{
 let resolve!:()=>void,reject!:(error:Error)=>void; const pending=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});
 const outcome=vi.fn(),error=vi.fn();
 await act(async()=>root.render(<HjmProvider><LoadMore mode="manual" descriptor={{state:{status:"ready",requestKey:"a"},labels}} onLoadMore={()=>pending} onRequestOutcome={outcome} onRequestError={error}/></HjmProvider>));
 await act(async()=>host.querySelector("button")!.click());
 await act(async()=>root.render(null));
 await act(async()=>{failure?reject(new Error("late")):resolve();await Promise.resolve();});
 expect(outcome).not.toHaveBeenCalled();expect(error).not.toHaveBeenCalled();
});
it("ignores queued observer callbacks after the footer unmounts",async()=>{
 let notify!:IntersectionObserverCallback;const error=vi.fn(),load=vi.fn(async()=>{});
 vi.stubGlobal("IntersectionObserver",class{constructor(cb:IntersectionObserverCallback){notify=cb;}observe(){}disconnect(){}});
 await act(async()=>root.render(<HjmProvider><LoadMore descriptor={{state:{status:"ready",requestKey:"a"},labels}} onLoadMore={load} onRequestError={error}/></HjmProvider>));
 await act(async()=>root.render(null));
 await act(async()=>notify([{isIntersecting:true} as IntersectionObserverEntry],{} as IntersectionObserver));
 expect(load).not.toHaveBeenCalled();expect(error).not.toHaveBeenCalled();
});
it("asks again on every press of Retry and Load more, even when the last request settled without moving the cursor",async()=>{
 // TanStack's fetchNextPage resolves on failure too, so a second failure comes back as the same error(k).
 const load=vi.fn(async(_request:{reason:string})=>{});
 const state=async(status:"ready"|"error"|"loading")=>act(async()=>root.render(<HjmProvider><LoadMore mode="manual" descriptor={{state:status==="loading"?{status,requestKey:"k"}:status==="error"?{status,requestKey:"k",message:"Failed"}:{status,requestKey:"k"},labels}} onLoadMore={load}/></HjmProvider>));
 for(const status of ["error","ready"] as const){
  load.mockClear();
  for(let press=1;press<=3;press+=1){
   await state(status);await act(async()=>host.querySelector("button")!.click());expect(load).toHaveBeenCalledTimes(press);
   await state("loading");
  }
  expect(load.mock.calls.map(([request])=>request.reason)).toEqual(Array(3).fill(status==="error"?"retry":"manual"));
 }
});
it("does not ask twice for a page that arrived while its next cursor is still being committed",async()=>{
 const load=vi.fn(async(_request:{requestKey:string})=>{});
 const show=async(requestKey:string)=>act(async()=>root.render(<HjmProvider><LoadMore mode="manual" descriptor={{state:{status:"ready",requestKey},labels}} onLoadMore={load}/></HjmProvider>));
 const press=async()=>act(async()=>host.querySelector("button")!.click());
 await show("1");await press();await press();
 // An unrelated render of the same state offers nothing new.
 await show("1");await press();
 expect(load).toHaveBeenCalledTimes(1);
 await show("2");await press();
 expect(load.mock.calls.map(([request])=>request.requestKey)).toEqual(["1","2"]);
});
it("asks again when the failure is already shown as the request settles",async()=>{
 let fail!:()=>void;const load=vi.fn(()=>new Promise<void>(resolve=>{fail=resolve;}));
 const show=async(status:"error"|"loading")=>act(async()=>root.render(<HjmProvider><LoadMore mode="manual" descriptor={{state:status==="loading"?{status,requestKey:"k"}:{status,requestKey:"k",message:"Failed"},labels}} onLoadMore={load}/></HjmProvider>));
 const press=async()=>act(async()=>host.querySelector("button")!.click());
 await show("error");await press();await show("loading");await show("error");await act(async()=>fail());
 await press();expect(load).toHaveBeenCalledTimes(2);
});
