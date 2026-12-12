import { CH, PR, FN } from '../data/content'
import { add, isDate, pd } from './date'
import type { Settings, State, ChapterProgress } from './types'

export interface Task{k:string;t:string;c?:string;sub?:string}
export interface Day{d:string;ph:number;t:Task[]}
export const PHASES=['インプット期','演習期','総仕上げ'] as const

export const chp=(chapters:State['chapters'],id:string):ChapterProgress=>({st:0,pg:'',memo:'',last:'',...(chapters[id]||{})})
export const judgeDay=(exam:string)=>add(exam,-9)

/** 試験日から逆算した日別計画（設定だけで決まる純粋関数） */
export function buildPlan(s:Settings):Day[]{
  const out:Day[]=[]
  if(!isDate(s.exam)||!isDate(s.planStart))return out
  const days:string[]=[];for(let d=s.planStart;d<s.exam;d=add(d,1))days.push(d)
  const study=days.filter(d=>!s.rest.includes(pd(d).getDay()))
  const n=study.length
  if(!n){out.push({d:s.exam,ph:3,t:[{k:'exam',t:'試験本番'}]});return out}
  const chs=CH.filter(c=>!s.skip.includes(c.id))
  const fin=Math.min(5,Math.max(1,Math.floor(n*0.12)))
  let inp=chs.length?Math.max(1,Math.round(n*0.5)):0
  if(inp+fin>n)inp=Math.max(0,n-fin)
  const tot=chs.reduce((a,c)=>a+c.w,0);let cum=0
  const byDay:Record<number,{c:typeof CH[number];p:number;n:number}[]>={}
  chs.forEach(c=>{const a=Math.floor(cum/tot*inp+1e-9);cum+=c.w;const b=Math.min(Math.max(a+1,Math.round(cum/tot*inp)),inp);for(let i=a;i<b;i++)(byDay[i]=byDay[i]||[]).push({c,p:i-a+1,n:b-a})})
  let pi=0,fi=0
  days.forEach(d=>{
    const i=study.indexOf(d)
    if(i<0){out.push({d,ph:-1,t:[]});return}
    const t:Task[]=[];let ph:number
    if(i<inp){
      ph=0
      ;(byDay[i]||[]).forEach(({c,p,n})=>t.push({k:'ch-'+c.id+(n>1?'-'+p:''),c:c.id,t:n>1?`教科書「${c.t}」${p===1?'を読み始める':'の続き'}`:`教科書「${c.t}」を読む`,sub:n>1?`${p}/${n}日目${p===n?'・最後に問題集の該当問題を解く':''}`:'問題集の該当問題も解く'}))
      if(!byDay[i])t.push({k:'rv',t:'これまでの章の問題を解き直す'})
      if(i>0)t.push({k:'cards',t:'復習カード（期日の分）'})
    }else if(i<n-fin){ph=1;t.push({k:'pr',t:PR[pi++%PR.length]});t.push({k:'cards',t:'復習カード（期日の分）'})}
    else if(d===add(s.exam,-1)){ph=2;t.push({k:'eve',t:'新しいことはやらず、間違いノートと復習カードの見直しだけ'});t.push({k:'bag',t:'持ち物準備：本人確認書類・電卓'})}
    else{ph=2;t.push({k:'fn',t:FN[fi++%FN.length]});t.push({k:'cards',t:'復習カード（期日の分）'})}
    if(d===judgeDay(s.exam))t.push({k:'chk',t:'判断日：模擬試験が60点未満なら、残りの日は第3問と仕訳に集中する'})
    out.push({d,ph,t})
  })
  out.push({d:s.exam,ph:3,t:[{k:'exam',t:`試験本番（${s.arrive}に会場着）`}]})
  return out
}

export const isDone=(done:State['done'],d:string,k:string)=>(done[d]||[]).includes(k)

/** 今日までの消化率と、遅れている章 */
export function planStats(p:Day[],st:State,t:string){
  let due=0,dn=0;const late:string[]=[]
  p.forEach(x=>{if(x.d>t)return;x.t.forEach(k=>{due++;if(isDone(st.done,x.d,k.k))dn++;else if(k.c&&x.d<t&&chp(st.chapters,k.c).st<1)late.push(k.c)})})
  return {due,dn,late:[...new Set(late)]}
}
export const firstMockDay=(p:Day[])=>p.find(x=>x.t.some(k=>/模擬試験/.test(k.t)))?.d||''
