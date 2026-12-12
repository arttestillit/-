import { useState } from 'react'
import { CH, Q, ST, type Chapter } from '../data/content'
import { md } from '../lib/date'
import { chp } from '../lib/plan'
import { allCards, chAcc } from '../lib/srs'
import { setChapter, useStore } from '../lib/store'
import { askClaude, useClaudeAvailable } from '../lib/claude'
import { Journal, PageHeader } from '../components/ui'

export function ChapterEdit({c}:{c:Chapter}){
  const {S}=useStore(),p=chp(S.chapters,c.id)
  return (
    <>
      <label className="field-label !mt-0" htmlFor={`st-${c.id}`}>状態</label>
      <select id={`st-${c.id}`} value={p.st} onChange={e=>setChapter(c.id,{st:Number(e.target.value)})}>{ST.map((s,i)=><option key={i} value={i}>{s}</option>)}</select>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
        <div><label className="field-label" htmlFor={`pg-${c.id}`}>ページ</label><input id={`pg-${c.id}`} defaultValue={p.pg} placeholder="p.120-150" onBlur={e=>e.target.value!==p.pg&&setChapter(c.id,{pg:e.target.value})}/></div>
        <div><label className="field-label" htmlFor={`mm-${c.id}`}>メモ</label><input id={`mm-${c.id}`} defaultValue={p.memo} placeholder="つまずいた点" onBlur={e=>e.target.value!==p.memo&&setChapter(c.id,{memo:e.target.value})}/></div>
      </div>
    </>
  )
}

export function Learn({sub,start}:{sub:string;start:(mode:string,ch?:string)=>void}){
  const {S}=useStore(),ai=useClaudeAvailable(),[q,setQ]=useState(''),[out,setOut]=useState('')
  const c=CH.find(x=>x.id===sub)
  if(c){
    const p=chp(S.chapters,c.id),a=chAcc(S,c.id),k=allCards(S).filter(x=>x.c===c.id).length
    return (
      <>
        <PageHeader title={c.t} back={{href:'#review',label:'復習へ'}}/>
        <p className="-mt-1 mb-3 text-note text-mute">{ST[p.st]}{a!=null?`・正答率${a}%`:''}{p.last?`・最終 ${md(p.last)}`:''}</p>
        <main className="flex flex-col gap-3.5">
          <button className="btn btn-danger w-full" disabled={!k} onClick={()=>start('ch',c.id)}>この章の問題を解く（{k}問）</button>
          <section><h2 className="text-body font-bold">要点</h2><ul className="m-0 list-disc pl-5">{c.pts.map(x=><li key={x} className="my-1.5">{x}</li>)}</ul></section>
          <div className="border-2 border-danger px-3.5 py-2.5"><b>ひっかけ注意</b><br/>{c.trap}</div>
          <section className="panel"><ChapterEdit c={c}/></section>
          {ai&&<section className="panel">
            <h2 className="text-body font-bold">Claudeに質問する</h2>
            <label className="field-label !mt-0" htmlFor="aiq">分からないところ</label>
            <textarea id="aiq" value={q} onChange={e=>setQ(e.target.value)} placeholder="例：前払費用と前受収益の違いがよく分かりません"/>
            <div className="flex gap-2">
              <button className="btn btn-ink flex-1" onClick={()=>q.trim()?askClaude(`章「${c.t}」の要点：\n${c.pts.join('\n')}\n\n学習者の質問：${q}`,setOut):setOut('質問を入力してください。')}>質問する</button>
              <button className="btn btn-sm" onClick={()=>askClaude(`章「${c.t}」の要点：\n${c.pts.join('\n')}\n\nこの章の内容を、身近な例えを使ってかみ砕いて説明してください。`,setOut)}>かみ砕いて</button>
            </div>
            {out&&<div className="whitespace-pre-wrap bg-bg p-3 text-[15px]">{out}</div>}
          </section>}
          <section><h2 className="text-body font-bold">例題と仕訳</h2>
            {Q.filter(x=>x.c===c.id).map(x=><details key={x.id} className="border-b border-rule py-2.5"><summary className="min-h-11 cursor-pointer leading-relaxed">{x.q}</summary><div className="flex flex-col gap-2 pt-2"><Journal c={x}/></div></details>)}
          </section>
        </main>
      </>
    )
  }
  return (
    <>
      <PageHeader title="解説"/>
      <main className="flex flex-col gap-3.5">
        <section className="panel">
          <h2 className="text-body font-bold">試験の形（60分・70点以上で合格）</h2>
          {([['第1問 仕訳15問',45,'bg-danger'],['第3問 決算（精算表・財務諸表）',35,'bg-progress'],['第2問 勘定記入・補助簿など',20,'bg-mute']] as const).map(([a,b,cl])=>(
            <div key={a}><div className="flex justify-between text-sm"><span>{a}</span><b>{b}点</b></div><div className="h-2 bg-bg"><div className={`h-full ${cl}`} style={{width:`${b/45*100}%`}}/></div></div>
          ))}
          <p className="text-sm">配点の8割を占める第1問と第3問を確実に取るのが近道。</p>
        </section>
        <div>{CH.map(x=>{const p=chp(S.chapters,x.id);return <a key={x.id} href={`#learn-${x.id}`} className="flex min-h-14 items-center justify-between gap-2.5 border-b border-rule py-2 text-ink no-underline"><span>{x.t}</span><span className={`flex-none text-note ${['text-mute','text-progress','text-progress','text-success'][p.st]}`}>{ST[p.st]}</span></a>})}</div>
      </main>
    </>
  )
}

export function Chapters(){
  const {S}=useStore()
  return (
    <>
      <PageHeader title="章の進み具合" back={{href:'#record',label:'記録へ'}}/>
      <p className="-mt-1 mb-3 text-note text-mute">{S.settings.book}</p>
      <main className="flex flex-col gap-3.5">
        {CH.map(c=>{const a=chAcc(S,c.id);return <section key={c.id} className="panel"><div className="flex items-baseline justify-between gap-2"><a href={`#learn-${c.id}`}><b>{c.t}</b></a><span className="flex-none text-note text-mute">{a==null?'未回答':`正答率${a}%`}</span></div><ChapterEdit c={c}/></section>})}
      </main>
    </>
  )
}
