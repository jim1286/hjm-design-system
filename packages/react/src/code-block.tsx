import type {ReactNode} from 'react';
import {resolveCodeBlock,type CodeBlockDescriptor} from '@hjmds/design-contracts/code-block';
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type CodeBlockProps=CodeBlockDescriptor & Readonly<{
  copyAction?:ReactNode;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
const colors={plain:'var(--hjm-color-text)',keyword:'var(--hjm-color-content-brand)',string:'var(--hjm-color-text)',comment:'var(--hjm-color-text-muted)',number:'var(--hjm-color-content-brand)'};
/** Token text is rendered as React text, never executable HTML. */
// Theme the complete selectable source once; nested syntax spans inherit its metrics.
// Code syntax stays LTR even in an RTL shell, which otherwise moves trailing punctuation ahead of the statement.
export function CodeBlock({copyAction,layoutStyle,...descriptor}:CodeBlockProps){const spec=resolveCodeBlock(descriptor);return <section aria-label={spec.label} style={{minWidth:0,borderRadius:'var(--hjm-radius-lg)',border:'1px solid var(--hjm-color-border)',background:'var(--hjm-color-bg)',color:'var(--hjm-color-text)',overflow:'hidden',...layoutStyle}}><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'var(--hjm-space-sm)',padding:'var(--hjm-space-md)'}}><span>{spec.language??spec.label}</span>{copyAction}</div><pre className="hjm-code-block__source" dir="ltr" tabIndex={0} aria-label={spec.label} style={{margin:0,padding:'0 var(--hjm-space-md) var(--hjm-space-md)',fontFamily:'var(--hjm-font-family-code, ui-monospace, monospace)',fontSize:'var(--hjm-type-body-size)',lineHeight:'var(--hjm-type-body-line-height)',overflowX:'auto',whiteSpace:spec.wrap?'pre-wrap':'pre',overflowWrap:spec.wrap?'anywhere':undefined}}><code style={{fontFamily:'inherit',fontSize:'inherit',lineHeight:'inherit'}}>{spec.tokens.map((token,index)=><span key={index} style={{color:colors[token.tone??'plain']}}>{token.text}</span>)}</code></pre></section>;}
