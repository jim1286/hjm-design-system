import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { HjmProvider } from '@hjmds/react/provider';
import { ChatScreenPreview, SettingsScreenPreview } from './common-screen-previews';
import '@hjmds/react/styles.css';
import '../showcase.css';
let host:HTMLDivElement,root:Root;
beforeEach(async()=>{(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;await page.viewport(1280,800);host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();await page.viewport(414,896);});
const render=(ui:ReactNode)=>act(async()=>root.render(<HjmProvider reducedMotion>{ui}</HjmProvider>));
const click=(element:Element)=>act(async()=>(element as HTMLElement).click());
// The media query reports the new width on the next frame.
const resize=(width:number,height:number)=>act(async()=>{await page.viewport(width,height);await new Promise(resolve=>setTimeout(resolve,100));});
const split=()=>host.querySelector('.hjm-showcase-split')!;
it('shows the settings list beside the open group from the expanded width',async()=>{
 await render(<SettingsScreenPreview/>);const [list,detail]=[...split().children];expect(detail!.getBoundingClientRect().left).toBeGreaterThanOrEqual(list!.getBoundingClientRect().right-1);
 await click([...list!.querySelectorAll('a,button')].find(item=>item.textContent==='알림')!);expect(detail!.textContent).toContain('답글과 메시지');expect(detail!.textContent).not.toContain('연결한 계정');
 await resize(414,896);expect(host.querySelector('.hjm-showcase-split')).toBeNull();expect(host.textContent).toContain('연결한 계정');
});
it('keeps the chat draft across the breakpoint and swaps the conversation beside the list',async()=>{
 await render(<ChatScreenPreview/>);expect(split().children).toHaveLength(2);const input=host.querySelector('textarea')!;
 await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(input,'이어 쓸 답장');input.dispatchEvent(new Event('input',{bubbles:true}));});
 await resize(414,896);expect(host.querySelector('.hjm-showcase-split')).toBeNull();expect(host.querySelector('textarea')!.value).toBe('이어 쓸 답장');
 await resize(1280,800);await click([...host.querySelectorAll('.hjm-showcase-conversation')].find(row=>row.textContent!.includes('민준'))!);
 expect(split().children[1]!.textContent).toContain('사진 고마워요!');expect(split().children[1]!.textContent).not.toContain('오늘 날씨 정말 좋네요.');
});
