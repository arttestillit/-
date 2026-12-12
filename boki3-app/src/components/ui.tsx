import type { ReactNode } from 'react'
import type { Card } from '../data/content'
import { yen } from '../lib/date'
import type { Task } from '../lib/plan'

export const GearIcon=()=>(
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
)
export const Gear=({light}:{light?:boolean})=>(
  <a href="#settings" aria-label="設定" className={`-mr-2.5 flex h-11 w-11 items-center justify-center ${light?'text-white':'text-ink'}`}><GearIcon/></a>
)
export function PageHeader({title,right,back}:{title:string;right?:ReactNode;back?:{href:string;label:string}}){
  return (
    <div className="safe-top flex flex-col gap-1.5 pb-3">
      <div className="flex items-center justify-between gap-2">
        {back?<a href={back.href} className="flex min-h-11 items-center">← {back.label}</a>:<h1 className="font-display text-title">{title}</h1>}
        <div className="flex items-center gap-2">{right}<Gear/></div>
      </div>
      {back&&<h1 className="font-display text-title">{title}</h1>}
    </div>
  )
}
export function Ring({v,t}:{v:number;t:number}){
  const C=169.6,p=Math.min(1,v/t)
  return (
    <div className="relative h-16 w-16 flex-none">
      <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`学習時間 ${v}分／目標${t}分`}>
        <circle cx="32" cy="32" r="27" fill="none" stroke="var(--c-surface)" strokeWidth="7"/>
        <circle cx="32" cy="32" r="27" fill="none" stroke="var(--c-progress)" strokeWidth="7" strokeDasharray={`${(C*p).toFixed(1)} ${C}`} transform="rotate(-90 32 32)"/>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight"><b>{v}</b><span className="text-label text-mute">/{t}分</span></div>
    </div>
  )
}
export function TaskRow({task,done,onToggle,extra,compact}:{task:Task;done:boolean;onToggle:()=>void;extra?:ReactNode;compact?:boolean}){
  return (
    <div className={`task ${done?'done':''}`} style={compact?{minHeight:44,padding:'6px 0',border:0}:undefined}>
      <input type="checkbox" checked={done} onChange={onToggle} aria-label={task.t} id={`t-${task.k}`}/>
      <label htmlFor={`t-${task.k}`} className="flex-1 cursor-pointer">
        <span className="task-text">{task.t}</span>
        {task.sub&&<span className="block text-note text-mute">{task.sub}</span>}
      </label>
      {extra}
    </div>
  )
}
export function Journal({c}:{c:Card}){
  if(!c.dr||!c.cr)return <p className="whitespace-pre-wrap text-[19px] leading-[1.7]">{c.u?c.a:c.h}</p>
  const n=Math.max(c.dr.length,c.cr.length)
  return (
    <>
      <table className="je">
        <thead><tr><th>借方</th><th className="n">金額</th><th>貸方</th><th className="n">金額</th></tr></thead>
        <tbody>{Array.from({length:n},(_,i)=>{const a=c.dr![i],b=c.cr![i];return <tr key={i}><td>{a?.[0]}</td><td className="n">{a?yen(a[1]):''}</td><td>{b?.[0]}</td><td className="n">{b?yen(b[1]):''}</td></tr>})}</tbody>
      </table>
      <p className="text-[15px] text-sub">{c.h}</p>
    </>
  )
}
export const jeText=(c:Card)=>c.dr&&c.cr?`借方：${c.dr.map(x=>x[0]+' '+yen(x[1])).join('、')} ／ 貸方：${c.cr.map(x=>x[0]+' '+yen(x[1])).join('、')}`:(c.u?c.a!:c.h)
