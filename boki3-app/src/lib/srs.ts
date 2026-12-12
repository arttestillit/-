import { Q, type Card } from '../data/content'
import { add } from './date'
import type { CardState, State } from './types'

export const IV=[1,3,7,14,30]
export const allCards=(st:State):Card[]=>Q.concat(st.custom.map(c=>({id:c.id,c:c.c,q:c.q,a:c.a,dr:null,cr:null,h:c.a,u:true})))
export const dueList=(st:State,t:string)=>allCards(st).filter(c=>{const s=st.cards[c.id];return s&&s.d<=t})
export const newList=(st:State)=>allCards(st).filter(c=>!st.cards[c.id])
export const todayCount=(st:State,t:string)=>dueList(st,t).length+Math.min(10,newList(st).length)
/** 0=× 1=△ 2=○ */
export function nextState(prev:CardState|undefined,g:number,t:string):CardState{
  const s:CardState={b:0,d:t,c:0,w:0,...(prev||{})}
  if(g===2){s.c++;s.d=add(t,IV[Math.min(s.b,4)]);s.b=Math.min(s.b+1,4)}
  else if(g===1){s.c++;s.d=add(t,2)}
  else{s.w++;s.b=0;s.d=add(t,1)}
  s.g=g;s.t=t;return s
}
export function chAcc(st:State,cid:string){let c=0,w=0;allCards(st).filter(x=>x.c===cid).forEach(x=>{const s=st.cards[x.id];if(s){c+=s.c;w+=s.w}});return c+w?Math.round(c/(c+w)*100):null}
export function shuffle<T>(a:T[]){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function buildQueue(st:State,mode:string,ch:string,t:string):string[]{
  let q:Card[]
  if(mode==='due')q=dueList(st,t).concat(newList(st).slice(0,10))
  else if(mode==='ch')q=shuffle(allCards(st).filter(c=>c.c===ch))
  else if(mode==='weak')q=shuffle(allCards(st).filter(c=>{const s=st.cards[c.id];return s&&(s.g===0||s.w>=s.c)}))
  else if(mode==='note')q=shuffle(allCards(st).filter(c=>c.u))
  else q=shuffle(allCards(st))
  return q.map(c=>c.id)
}
/** 直前に見る3つ：×の多い順 */
export const worst=(st:State,n=3)=>allCards(st).map(c=>({c,s:st.cards[c.id]})).filter(x=>x.s&&x.s.w>0).sort((a,b)=>b.s.w-a.s.w||((a.s.g===0?0:1)-(b.s.g===0?0:1))).slice(0,n)
/** 模試グラフの縦軸：点数に合わせて下限を決める */
export const mockRange=(scores:number[])=>{const lo=Math.min(60,...scores);return {lo:Math.max(0,Math.floor((lo-5)/10)*10),hi:100}}
