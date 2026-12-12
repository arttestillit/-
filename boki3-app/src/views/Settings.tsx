import { useState } from 'react'
import { CH, WD } from '../data/content'
import { isDate } from '../lib/date'
import { cloudOn, getState, importAll, update, useStore } from '../lib/store'
import type { Settings as St } from '../lib/types'
import { PageHeader } from '../components/ui'

export function Settings(){
  const {S,sync}=useStore(),s=S.settings
  const [msg,setMsg]=useState(''),[imp,setImp]=useState(''),[arm,setArm]=useState(false),[imsg,setImsg]=useState('')
  const set=(patch:Partial<St>)=>update('settings',x=>({...x,...patch}))
  const F=({id,f,l,type,ph,val,onSave}:{id:string;f:keyof St;l:string;type?:string;ph?:string;val?:string;onSave?:(v:string)=>void})=>(
    <><label className="field-label" htmlFor={id}>{l}</label>
    <input id={id} key={String(val??s[f])} type={type} inputMode={type==='number'?'numeric':undefined} defaultValue={val??String(s[f]??'')} placeholder={ph}
      onBlur={e=>{const v=e.target.value.trim();if(v===(val??String(s[f]??'')))return;onSave?onSave(v):set({[f]:v} as Partial<St>)}}/></>
  )
  return (
    <>
      <PageHeader title="設定"/>
      <main className="flex flex-col gap-4">
        <section>
          <F id="sx" f="exam" l="試験日" type="date" onSave={v=>isDate(v)&&set({exam:v})}/>
          <F id="se" f="examTime" l="開始時刻" ph="12:30"/>
          <F id="sa" f="arrive" l="会場に着く時間" ph="12:00〜12:15"/>
          <F id="sv" f="venue" l="会場（試験当日の画面に出ます）" ph="テストセンター名と住所"/>
          <F id="sf" f="after" l="試験のあとの予定（任意）" ph="例：15:00 サークル"/>
          <F id="ss" f="planStart" l="計画の開始日" type="date" onSave={v=>isDate(v)&&set({planStart:v})}/>
          <F id="st" f="target" l="1日の目標学習時間（分）" type="number" onSave={v=>Number(v)>0&&set({target:Number(v)})}/>
          <F id="sb" f="book" l="使っている教材"/>
          <F id="sy" f="busy" l="予定の多い日（計画表に「予定あり」と出ます）" val={(s.busy||[]).join(', ')} ph="2027-01-11, 2027-01-16" onSave={v=>set({busy:v.split(/[\s,、]+/).filter(isDate)})}/>
          <p className="mb-1 mt-4 font-bold">休む曜日</p>
          <div className="flex flex-wrap">{[...WD].map((w,i)=>(
            <label key={w} className="flex min-h-11 items-center gap-2 pr-3"><input type="checkbox" className="!min-h-0 !w-6 h-6 accent-danger" checked={s.rest.includes(i)} onChange={()=>set({rest:s.rest.includes(i)?s.rest.filter(x=>x!==i):[...s.rest,i]})}/>{w}</label>
          ))}</div>
          <p className="mb-1 mt-4 font-bold">計画から外す章</p>
          {CH.map(c=>(
            <label key={c.id} className="flex min-h-11 items-center gap-3 border-t border-rule py-2"><input type="checkbox" className="!min-h-0 !w-6 h-6 flex-none accent-danger" checked={s.skip.includes(c.id)} onChange={()=>set({skip:s.skip.includes(c.id)?s.skip.filter(x=>x!==c.id):[...s.skip,c.id]})}/>{c.t}</label>
          ))}
        </section>
        <section className="panel">
          <h2 className="text-body font-bold">保存とバックアップ</h2>
          <p className="text-note text-sub">{sync}</p>
          <p className="text-sm">{cloudOn()?'記録はあなたのアカウントに保存されます。':'記録はこの端末に保存されています。'}念のため、ときどきコピーして保管してください。</p>
          <button className="btn" onClick={()=>navigator.clipboard.writeText(JSON.stringify(getState())).then(()=>setMsg('コピーしました'),()=>{setImp(JSON.stringify(getState()));setMsg('下の欄に表示しました。手動でコピーしてください')})}>記録をコピー</button>
          {msg&&<span className="text-note text-mute">{msg}</span>}
          <label className="field-label" htmlFor="imp">コピーした記録を貼り付けて復元</label>
          <textarea id="imp" value={imp} onChange={e=>{setImp(e.target.value);setArm(false)}}/>
          <button className="btn" onClick={()=>{let j;try{j=JSON.parse(imp)}catch{setImsg('読み込めない形式です');return}if(!arm){setArm(true);setImsg('もう一度押すと、今の記録を上書きします');return}importAll(j);setArm(false);setImsg('復元しました')}}>{arm?'本当に上書きする':'復元する'}</button>
          {imsg&&<span className="text-note text-mute">{imsg}</span>}
        </section>
      </main>
    </>
  )
}
