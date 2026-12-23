import { MemberProfilePreview } from "./member-profile-preview";
import type { ComponentRef } from "react";
import { CommentThreadScreen } from "@hjmds/react-native/screen-flows";
import { useRef, useState } from "react";
import { ScreenLayout, MessageComposer } from "@hjmds/react-native/screens";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { Avatar } from "@hjmds/react-native/data-display";
import { Button, } from "@hjmds/react-native/actions";
import { Notice } from "@hjmds/react-native/feedback";
import { PatternStatus } from "./pattern-status";
import { PreviewRoute, PreviewTools, PreviewToolButton } from "./preview-tools";
import { Heart, ArrowUp, Reply, MessageSquareWarning } from "lucide-react-native";
import { KeyboardAvoiding } from "@hjmds/react-native/keyboard";
import type { ScreenContentState } from "@hjmds/design-contracts/screen-patterns";
import type { TextInput } from "react-native";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";

type Comment = {id:number;parentId:number|null;user:string;body:string;time:string;likes:number};
const initial:Comment[] = [
 {id:1,parentId:null,user:"seoyeon",body:"여기 분위기 너무 좋다 🌿 다음에 같이 가요!",time:"2시간",likes:24},
 {id:2,parentId:1,user:"harin",body:"@seoyeon 좋아요! 해 질 때가 정말 예뻐요",time:"1시간",likes:3},
 {id:3,parentId:1,user:"seoyeon",body:"@harin 벌써 기대된다 🤍",time:"45분",likes:1},
 {id:4,parentId:null,user:"minjun",body:"사진만 봐도 마음이 편안해지네요",time:"3시간",likes:12},
 {id:5,parentId:null,user:"jiwoo",body:"이런 작은 순간들이 제일 오래 기억에 남는 것 같아요 ✨",time:"4시간",likes:8},
 {id:6,parentId:null,user:"yuna",body:"저장해두고 주말에 가봐야겠어요 ☕️",time:"5시간",likes:5},
];
type Props={stateKind?:"ready"|"loading"|"empty"|"error"|"restricted";tools?:boolean};
export function InstagramCommentsPreview({stateKind="ready",tools=false}:Props){
 const [member,setMember]=useState<string|null>(null);
 // Demo failure toggle: a failed send keeps the draft and says so next to the composer.
 const [failNext,setFailNext]=useState(false),[sendFailed,setSendFailed]=useState(false);
 const {colors,tokens}=useHjmNativeTheme();
 const [comments,setComments]=useState<Comment[]>(stateKind==="empty"?[]:initial);
 const [liked,setLiked]=useState<number[]>([]);
 // 2026-10-16: long-press opens the action menu only (reply, report), like the Instagram comment sheet;
 // emoji belong to the composer, not to the hold menu.
 const [reported,setReported]=useState<string|null>(null);
 // 2026-10-17: the trailing vertical-dots menu is HJM's commentMenu; the product only lists items per comment.
 // Delete appears on the viewer's own comments and HJM places it last in the danger tone.
 const [deleted,setDeleted]=useState(false);
 const removeComment=(id:number)=>{setComments(items=>items.filter(item=>item.id!==id&&item.parentId!==id));setDeleted(true);setReported(null);};
 const [expanded,setExpanded]=useState<number[]>([]);
 const [reply,setReply]=useState<Comment|null>(null);
 const [draft,setDraft]=useState("");
 const [closed,setClosed]=useState(false);
 const [recovered,setRecovered]=useState(false);
 const input=useRef<ComponentRef<typeof TextInput>>(null);
 const kind=recovered?"ready":stateKind;
 const state:ScreenContentState=kind==="loading"?{kind:"loading",title:"댓글을 불러오고 있어요"}:kind==="error"?{kind:"error",title:"댓글을 불러오지 못했어요",description:"연결을 확인하고 다시 시도해 주세요."}:kind==="restricted"?{kind:"restricted",title:"로그인하고 대화에 참여하세요"}:comments.length===0?{kind:"empty",title:"아직 댓글이 없어요",description:"첫 댓글을 남겨보세요."}:{kind:"ready"};
 const focus=()=>input.current?.focus();
 const replyTo=(comment:Comment)=>{setReply(comment);setDraft(`@${comment.user} `);focus();};
 const toggleLike=(id:number)=>setLiked(ids=>ids.includes(id)?ids.filter(value=>value!==id):[...ids,id]);
 const send=()=>{if(!draft.trim())return;if(failNext){setFailNext(false);setSendFailed(true);return;}setSendFailed(false);const parentId=reply?(reply.parentId??reply.id):null;setComments(items=>[...items,{id:Date.now(),parentId,user:"harin",body:draft,time:"방금",likes:0}]);if(parentId)setExpanded(ids=>[...ids,parentId]);setDraft("");setReply(null);setRecovered(true);focus();};
 // User-supplied screenshot takes precedence: white ArrowUp in a blue circle; latest instruction places it inside the input.
 // Share the DM field and send transition; comments intentionally have no photo actions.
 // The avatar sits beside the input only; the emoji row spans the full composer (Instagram comment sheet).
 const composer=<>
  <MessageComposer leading={<Avatar name="harin" size={32} decorative action={{label:"harin 프로필 보기",onPress:()=>setMember("harin")}}/>} quickInserts={{label:"이모지 빠른 입력",items:[{id:"heart",emoji:"❤️",label:"하트 입력"},{id:"raise",emoji:"🙌",label:"만세 입력"},{id:"fire",emoji:"🔥",label:"불꽃 입력"},{id:"clap",emoji:"👏",label:"박수 입력"},{id:"sad",emoji:"😢",label:"눈물 입력"},{id:"love",emoji:"😍",label:"하트 눈 입력"},{id:"wow",emoji:"😮",label:"놀람 입력"},{id:"laugh",emoji:"😂",label:"웃음 입력"}]}} context={sendFailed?<PatternStatus announceOnMount tone="danger">댓글을 보내지 못했어요. 작성한 내용은 남아 있어요.</PatternStatus>:null} inputRef={input} label={reply?`${reply.user}님에게 답글`:"댓글 달기"} sendLabel="댓글 전송" value={draft} onValueChange={setDraft} onSend={send} sendPresentation="circle" sendIcon={<ArrowUp size={20} strokeWidth={2} color={colors.onPrimary}/>}
   {...(reply ? {replyTo:{author:`${reply.user}님에게 답글`,excerpt:reply.body,cancelLabel:"답글 취소",onCancel:()=>{setReply(null);focus();}}} : {})}/>
 </>;

 if(member)return <MemberProfilePreview self={member==="harin"} name={member} avatar={<Avatar name={member} size="large" decorative/>} onBack={()=>setMember(null)}/>;
 const reportNotice=reported?<Notice tone="success" announcement="polite" title={`${reported}님의 댓글 신고를 접수했어요.`}/>:deleted?<Notice tone="success" announcement="polite" title="댓글을 삭제했어요."/>:null;
 return <PreviewRoute before={tools||reportNotice?<Stack gap="sm">{tools?<PreviewTools><PreviewToolButton selected={failNext} onPress={()=>setFailNext(v=>!v)}>{failNext?"전송 실패 예약됨":"다음 전송 실패"}</PreviewToolButton></PreviewTools>:null}{reportNotice}</Stack>:null}>{/* The story host owns keyboard avoidance (ChatScreen/CommentThreadScreen contract); without it the composer sat under the keyboard. */}<KeyboardAvoiding style={{flex:1}}>{closed?<ScreenLayout title="게시물"><Text>산책길에서 찾은 작은 여유</Text><Button onPress={()=>setClosed(false)}>댓글 보기</Button></ScreenLayout>:<CommentThreadScreen  title="댓글" threadHeader={<Stack axis="inline" gap="xs" align="start"><Avatar decorative name="harin" size={32} action={{label:"harin 프로필 보기",onPress:()=>setMember("harin")}}/><Stack gap="xxs"><Text emphasis="strong">harin</Text><Text>산책길에서 찾은 작은 여유.</Text><Text variant="caption" tone="muted">오늘 · 게시물</Text></Stack></Stack>} exit={{kind:"close",label:"댓글 닫기",onPress:()=>setClosed(true)}} state={state} stateAction={kind==="error"||kind==="restricted"?<Button onPress={()=>setRecovered(true)}>{kind==="error"?"다시 시도":"로그인"}</Button>:null} composer={kind==="ready"||kind==="empty"?composer:null}
 items={comments.map(comment=>({id:String(comment.id),parentId:comment.parentId===null?null:String(comment.parentId),author:comment.user,avatarAction:{label:`${comment.user} 프로필 보기`,onPress:()=>setMember(comment.user)},body:<Text>{comment.body}</Text>,timeLabel:comment.time,likeCountLabel:(()=>{const count=comment.likes+(liked.includes(comment.id)?1:0);return count?String(count):"";})(),avatar:<Avatar name={comment.user} size={32} decorative />,likeLabel:`${comment.user} 댓글 ${liked.includes(comment.id)?"좋아요 취소":"좋아요"}, 좋아요 ${comment.likes+(liked.includes(comment.id)?1:0)}개`,reactions:{label:`${comment.user} 댓글 메뉴`,closeLabel:"닫기",options:[],value:null,onValueChange:()=>{},reportAction:{label:"신고",icon:<MessageSquareWarning size={20} color={colors.danger}/>,onPress:()=>setReported(comment.user)},replyIcon:<Reply size={20} color={colors.text}/>},likeIcon:<Heart size={16} color={liked.includes(comment.id)?colors.danger:colors.textMuted} fill={liked.includes(comment.id)?colors.danger:"none"}/>}))}
 expandedIds={expanded.map(String)} onExpandedChange={id=>setExpanded(ids=>ids.includes(Number(id))?ids.filter(value=>value!==Number(id)):[...ids,Number(id)])}
 onLike={id=>toggleLike(Number(id))}
 commentMenu={{label:item=>`${item.author} 댓글 더 보기`,dismissLabel:"닫기",
  items:item=>[...(item.parentId===null?[{id:"reply",label:"답글 달기"}]:[]),...(item.author==="harin"?[{id:"delete",label:"삭제",tone:"danger" as const}]:[{id:"report",label:"신고"}])],
  onAction:(item,id)=>{const comment=comments.find(entry=>String(entry.id)===item.id);if(!comment)return;if(id==="reply")replyTo(comment);else if(id==="report"){setDeleted(false);setReported(comment.user);}else if(id==="delete")removeComment(comment.id);}}}
 onReply={id=>replyTo(comments.find(item=>String(item.id)===id)!)} replyLabel="답글 달기" moreRepliesLabel={count=>`답글 ${count}개 더 보기`} repliesLabel={(count,open)=>open?"답글 숨기기":`— 답글 ${count}개 보기`} />}</KeyboardAvoiding></PreviewRoute>;
}
