import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { Tabs } from "../src/navigation.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const items = [{ id: "one", label: "One", panel: "First" }, { id: "disabled", label: "Disabled", disabled: true }, { id: "two", label: "Second long label", panel: "Second" }];
it("keeps keyboard selection and panels canonical while animating only the indicator", async () => {
 const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
 const render=(reduced=false)=>root.render(<HjmProvider reducedMotion={reduced}><Tabs label="Sections" appearance="gooey" items={items}/></HjmProvider>);
 try{await act(()=>render());await new Promise(resolve=>requestAnimationFrame(resolve));const tabs=host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
 await act(()=>{tabs[0]!.focus();tabs[0]!.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));});
 expect(document.activeElement).toBe(tabs[2]);
 await act(()=>tabs[2]!.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})));
 expect(tabs[2]!.getAttribute("aria-selected")).toBe("true");expect(document.activeElement).toBe(tabs[2]);expect(host.querySelector('[role="tabpanel"]')?.textContent).toBe("Second");
 expect(host.getAnimations({subtree:true})).toHaveLength(1);
 await act(()=>render(true));expect(host.getAnimations({subtree:true})).toHaveLength(0);
 expect(host.querySelector('.hjm-tabs__gooey')?.getAttribute('aria-hidden')).toBe('true');
 }finally{await act(()=>root.unmount());host.remove();}
});
it.each(["gooey","slide"] as const)("keeps the %s mark travelling when a tab is resized on the way", async (appearance) => {
 const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
 try{await act(()=>root.render(<HjmProvider><Tabs label="Sections" appearance={appearance} items={items}/></HjmProvider>));
 const tabs=host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
 await act(()=>tabs[2]!.click());
 const [first]=host.getAnimations({subtree:true});first!.pause();first!.currentTime=60;
 const mark=(first!.effect as KeyframeEffect).target as HTMLElement;
 // The right edge travels in both appearances; gooey keeps its left edge until the bridge spans both tabs.
 const right=()=>{const style=getComputedStyle(mark);return Number.parseFloat(style.left)+Number.parseFloat(style.width);};
 const seen=right();
 tabs[2]!.style.width=`${tabs[2]!.offsetWidth+60}px`;
 const goal=tabs[2]!.offsetLeft+tabs[2]!.offsetWidth;
 expect(goal-seen).toBeGreaterThan(20);
 // The observer replaces the paused animation; hold the new one at its start to read where it set off.
 await expect.poll(()=>host.getAnimations({subtree:true}).filter(animation=>animation!==first).length).toBe(1);
 const next=host.getAnimations({subtree:true})[0]!;next.pause();next.currentTime=0;
 expect(Math.abs(right()-seen)).toBeLessThanOrEqual(2);
 next.finish();expect(right()).toBeCloseTo(goal,0);
 }finally{await act(()=>root.unmount());host.remove();}
});
