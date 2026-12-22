import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { Progress } from "../src/feedback.js";
import { HjmProvider } from "../src/provider.js";
import { ScrollProgress } from "../src/scroll-progress.js";
import "../src/styles.css";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
it("keeps the real fraction and accessible value when a count already appears in its label", async () => {
  const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
  try {
    await act(async()=>root.render(<HjmProvider><Progress label="Friends met 1/30" value={1} max={30} showValue={false}/></HjmProvider>));
    const progress=host.querySelector("progress")!;
    expect(host.textContent).toBe("Friends met 1/30");expect(progress.value/progress.max).toBeCloseTo(1/30);
    expect(progress.getAttribute("aria-valuetext")).toBe("3%");expect(progress.getAttribute("aria-labelledby")).toBeTruthy();
  } finally {await act(async()=>root.unmount());host.remove();}
});
it.each(['ltr','rtl'] as const)('paints fractional segments in %s while retaining one semantic progress target', async direction => {
  const host=document.createElement('div');host.style.width='300px';document.body.append(host);const root=createRoot(host);
  try {
    await act(async()=>root.render(<HjmProvider direction={direction}><Progress label="Activity days 2.5/5" value={2.5} max={5} segments={5} showValue={false}/></HjmProvider>));
    const progress=host.querySelector('progress')!;const tracks=[...host.querySelectorAll<HTMLElement>('.hjm-progress__segments > span')];
    expect(progress.value).toBe(2.5);expect(progress.max).toBe(5);expect(progress.getAttribute('aria-valuetext')).toBe('50%');
    expect(getComputedStyle(progress).display).not.toBe('none');expect(tracks).toHaveLength(5);
    const filled=tracks.map(node=>node.firstElementChild!.getBoundingClientRect().width/node.getBoundingClientRect().width);
    [1,1,.5,0,0].forEach((share,index)=>expect(filled[index]).toBeCloseTo(share,2));
    expect(getComputedStyle(tracks[0]!.parentElement!).direction).toBe(direction);
    expect(tracks[0]!.parentElement!.getAttribute('aria-hidden')).toBe('true');
    expect(tracks[0]!.getBoundingClientRect().width).toBeCloseTo(tracks[4]!.getBoundingClientRect().width,0);
  } finally {await act(async()=>root.unmount());host.remove();}
});
it('keeps the circular native progress available to accessibility', async()=>{
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  try {
    await act(async()=>root.render(<HjmProvider><Progress label="Complete" shape="circular" value={100}/></HjmProvider>));
    expect(getComputedStyle(host.querySelector('progress')!).display).not.toBe('none');
  } finally {await act(async()=>root.unmount());host.remove();}
});
it("keeps ring content visible: the ring mask belongs to its paint, not to the children", async () => {
  const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
  try {
    await act(async()=>root.render(<HjmProvider><Progress label="Goal" value={80} shape="circular" size="large" showValue={false}>80%</Progress></HjmProvider>));
    const ring=host.querySelector<HTMLElement>(".hjm-progress__ring")!;
    expect(getComputedStyle(ring).maskImage).toBe("none");
    expect(getComputedStyle(ring,"::before").maskImage).toContain("radial-gradient");
    expect(host.querySelector(".hjm-progress__ring-content")!.textContent).toBe("80%");
  } finally {await act(async()=>root.unmount());host.remove();}
});
const next=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(null)));
const transitions=(host:HTMLElement)=>host.getAnimations({subtree:true}).filter((animation):animation is CSSTransition=>animation instanceof CSSTransition).map(animation=>animation.transitionProperty);
const sweep=(host:HTMLElement)=>parseFloat(getComputedStyle(host.querySelector('.hjm-progress')!).getPropertyValue('--hjm-progress-sweep'));
it.each(['circular','segments'] as const)('moves a changed value from the drawn one, and draws the first known value at once (%s)',async kind=>{
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  const draw=(value:number|undefined,reducedMotion=false)=>act(async()=>root.render(<HjmProvider reducedMotion={reducedMotion}><Progress label="Goal" {...(value===undefined?{}:{value})} {...(kind==='circular'?{shape:'circular' as const}:value===undefined?{}:{segments:4})}/></HjmProvider>));
  try {
    await draw(undefined);await next();
    await draw(20);await next();
    expect(sweep(host)).toBe(20);expect(transitions(host)).not.toContain('--hjm-progress-sweep');
    await draw(80);
    expect(sweep(host)).toBeLessThan(80);expect(transitions(host)).toContain('--hjm-progress-sweep');
    expect(host.querySelector('progress')!.value).toBe(80);
    await Promise.all(host.getAnimations({subtree:true}).map(animation=>animation.finished.catch(()=>undefined)));
    expect(sweep(host)).toBe(80);
    await draw(30,true);
    expect(sweep(host)).toBe(30);
  } finally {await act(async()=>root.unmount());host.remove();}
});
it('does not ease a scroll-driven value behind the scroll',async()=>{
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  const draw=(offset:number)=>act(async()=>root.render(<HjmProvider reducedMotion={false}><ScrollProgress label="Reading" shape="circular" metrics={{offset,contentSize:300,viewportSize:100}}/></HjmProvider>));
  try {await draw(0);await next();await draw(100);expect(sweep(host)).toBe(50);}
  finally {await act(async()=>root.unmount());host.remove();}
});
