import { useMemo, useRef, useState } from 'react'
import { CH, type Card } from '../data/content'
import { CHOICES, accountOptions, checkJournal, choiceOptions, type Row } from '../lib/answer'
import { today } from '../lib/date'
import { IV, allCards, chAcc, todayCount } from '../lib/srs'
import { gradeCard, update, useStore } from '../lib/store'
import { askClaude, useClaudeAvailable } from '../lib/claude'
import { Journal, PageHeader, jeText } from '../components/ui'

export interface Session{q:string[];i:number;open:boolean;ai:string}

export function Review({ses,setSes,start}:{ses:Session|null;setSes:(s:Session|null)=>void;start:(mode:string,ch?:string)=>void}){
  const {S}=useStore(),t=today()
  if(ses&&ses.q.length)return <Run ses={ses} setSes={setSes}/>
  return <Menu S={S} t={t} start={start}/>
}

function Run({ses,setSes}:{ses:Session;setSes:(s:Session|null)=>void}){
  const {S}=useStore()
  if(ses.i>=ses.q.length)return (
    <><PageHeader title="復習"/><main><section className="boxed flex flex-col gap-3"><h2 className="text-xl font-bold">おつかれさまでした</h2><p>{ses.q.length}枚を復習しました。×をつけたカードは明日また出てきます。</p><button className="btn btn-ink w-full" onClick={()=>setSes(null)}>復習メニューへ</button></section></main></>
  )
  const c=allCards(S).find(x=>x.id===ses.q[ses.i])
  if(!c){setTimeout(()=>setSes({...ses,i:ses.i+1}));return null}
  return <CardRun key={c.id+ses.i} c={c} ses={ses} setSes={setSes}/>
}

type Res={ok:boolean|null;dr?:boolean;cr?:boolean;pick?:string}
const rows=(n:number):Row[]=>Array.from({length:Math.max(3,n)},()=>({a:'',m:''}))
const Mark=({ok}:{ok?:boolean})=>ok==null?null:<b className={ok?'text-success-text':'text-danger-text'}>{ok?'○ 正解':'× ちがう'}</b>

function CardRun({c,ses,setSes}:{c:Card;ses:Session;setSes:(s:Session|null)=>void}){
  const {S}=useStore(),ai=useClaudeAvailable()
  const s=S.cards[c.id],ch=CH.find(x=>x.id===c.c)
  const isJE=!!(c.dr&&c.cr),opts=choiceOptions(c)
  const [dr,setDr]=useState(()=>rows(c.dr?.length||0)),[cr,setCr]=useState(()=>rows(c.cr?.length||0))
  const [txt,setTxt]=useState(''),[res,setRes]=useState<Res|null>(null)
  const [dx,setDx]=useState(0);const sx=useRef<number|null>(null)
  const accs=useMemo(()=>isJE?accountOptions(c):[],[c,isJE])
  const next=(g:number)=>{gradeCard(c.id,g);setSes({...ses,i:ses.i+1,open:false,ai:''});window.scrollTo(0,0)}
  const resRef=useRef<HTMLElement>(null)
  const done=(r:Res)=>{setRes(r);setSes({...ses,open:true});setTimeout(()=>resRef.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}),50)}
  const check=()=>{
    if(isJE){const r=checkJournal(c,dr,cr);done(r)}
    else done({ok:null})
  }
  const end=(e:React.PointerEvent)=>{if(sx.current==null)return;const d=e.clientX-sx.current;sx.current=null;setDx(0);if(Math.abs(d)>90)next(d>0?2:0)}
  const side=(label:string,list:Row[],set:(r:Row[])=>void,ok?:boolean)=>(
    <fieldset className={`flex flex-col gap-1.5 border-2 p-2.5 ${ok==null?'border-rule':ok?'border-success':'border-danger'}`}>
      <legend className="flex gap-2 px-1 font-bold">{label}<Mark ok={ok}/></legend>
      {list.map((r,i)=>(
        <div key={i} className="flex gap-1.5">
          <select aria-label={`${label}${i+1}行目の勘定科目`} disabled={!!res} value={r.a} onChange={e=>set(list.map((x,j)=>j===i?{...x,a:e.target.value}:x))} className="min-w-0 flex-1 !px-2">
            <option value="">勘定科目</option>{accs.map(a=><option key={a} value={a}>{a}</option>)}
          </select>
          <input aria-label={`${label}${i+1}行目の金額`} disabled={!!res} inputMode="numeric" placeholder="金額" value={r.m} onChange={e=>{const v=e.target.value.replace(/[^\d]/g,'');set(list.map((x,j)=>j===i?{...x,m:v?Number(v).toLocaleString('ja-JP'):''}:x))}} className="!w-[38%] flex-none text-right tabular-nums"/>
        </div>
      ))}
    </fieldset>
  )
  const rec=res?.ok===true?2:res?.ok===false?0:-1
  const G=({g,l,sub,big}:{g:number;l:string;sub:string;big?:boolean})=>(
    <button className={`btn min-h-16 flex-col !gap-0 text-lg leading-tight ${big?(g===0?'btn-danger':'btn-ink'):''}`} onClick={()=>next(g)}>{l}<small className="text-label font-medium">{sub}</small></button>
  )
  const iv=IV[Math.min(s?s.b:0,4)]+'日後'
  return (
    <>
      <div className="safe-top flex flex-col gap-2 pb-2.5">
        <div className="flex items-center justify-between">
          <button className="-ml-3 flex h-11 w-11 items-center justify-center" onClick={()=>setSes(null)} aria-label="復習をやめる"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          <b>{ses.i+1} / {ses.q.length}枚</b><span className="w-11 text-right text-note text-mute">残り{ses.q.length-ses.i-1}</span>
        </div>
        <div className="h-1 bg-surface"><i className="meter block h-full bg-danger" style={{width:`${ses.i/ses.q.length*100}%`}}/></div>
      </div>
      <main className="swipe-card flex touch-pan-y flex-col gap-3.5 pb-40" style={{transform:dx?`translateX(${dx*.6}px)`:undefined}}
        onPointerDown={e=>{if(res&&res.ok===null&&!(e.target as HTMLElement).closest('button,a,textarea,input,select'))sx.current=e.clientX}}
        onPointerMove={e=>{if(sx.current!=null)setDx(e.clientX-sx.current)}} onPointerUp={end} onPointerCancel={()=>{sx.current=null;setDx(0)}}>
        <div className="flex flex-wrap gap-1.5"><span className="chip">{ch?.t}</span>{c.u&&<span className="chip">間違いノート</span>}<span className="chip">{s?`前回 ${['×','△','○'][s.g??2]}`:'初めて'}</span></div>
        <p className="text-[19px] leading-[1.7]">{c.q}</p>
        {isJE&&<>{side('借方',dr,setDr,res?.dr)}{side('貸方',cr,setCr,res?.cr)}{!res&&<p className="text-note text-mute">科目を選んで金額を入力。行の順番は自由、使わない行は空のままでOK。</p>}</>}
        {opts&&<div role="group" aria-label="選択肢" className="flex flex-col gap-2">{opts.map((o,i)=>{
          const right=o===CHOICES[c.id].ok,picked=res?.pick===o
          const cls=!res?'border-ink':right?'border-success bg-success-bg':picked?'border-danger':'border-rule opacity-60'
          return <button key={o} disabled={!!res} onClick={()=>done({ok:right,pick:o})} className={`flex min-h-14 w-full items-start gap-2.5 border-2 bg-bg px-3 py-2.5 text-left text-ink ${cls}`}>
            <b className="w-5 flex-none">{'ABCD'[i]}</b><span className="flex-1">{o}</span>{res&&right&&<b className="text-success-text">○</b>}{res&&picked&&!right&&<b className="text-danger-text">×</b>}
          </button>})}</div>}
        {!isJE&&!opts&&<><label className="field-label" htmlFor="my">自分の答え</label><textarea id="my" value={txt} disabled={!!res} onChange={e=>setTxt(e.target.value)} placeholder="思い出せるだけ書いてみる"/></>}
        {res&&(
          <section ref={resRef} className="scroll-mt-24 flex flex-col gap-2.5 border-t-2 border-dashed border-pale pt-3.5" aria-live="polite">
            {res.ok!==null&&<p className={`text-xl font-bold ${res.ok?'text-success-text':'text-danger-text'}`}>{res.ok?'正解！':'不正解'}</p>}
            {res.ok!==true&&isJE&&<p className="text-note font-bold">正しい仕訳</p>}
            {res.ok===null&&<p className="text-note font-bold">答え</p>}
            {isJE||res.ok===null?<Journal c={c}/>:<p className="whitespace-pre-wrap">{c.h}</p>}
            {ai&&<><button className="btn btn-link" onClick={()=>askClaude(`次の問題と正解について、なぜこの仕訳（答え）になるのかを解説してください。\n問題：${c.q}\n正解：${jeText(c)}`,t=>setSes({...ses,open:true,ai:t}))}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01"/></svg>なぜこうなる？ Claudeに聞く</button>
              {ses.ai&&<div className="whitespace-pre-wrap bg-surface p-3 text-[15px]">{ses.ai}</div>}</>}
          </section>
        )}
      </main>
      <div className="dock pointer-events-none fixed inset-x-0 z-[5]"><div className="pointer-events-auto mx-auto max-w-[480px] bg-bg px-5 pb-2.5 pt-1.5">
        {!res?(opts?<button className="btn min-h-[52px] w-full" onClick={()=>done({ok:false})}>わからない（答えを見る）</button>:
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <button className="btn min-h-[60px] whitespace-nowrap !px-2" onClick={()=>done(isJE?{ok:false,dr:false,cr:false}:{ok:null})}>わからない</button>
            <button className="btn btn-ink min-h-[60px]" onClick={check}>答え合わせ</button>
          </div>)
        :rec===2?<div className="grid grid-cols-2 gap-2"><G g={1} l="△ 自信なし" sub="2日後"/><G g={2} l="○ 次へ" sub={iv} big/></div>
        :rec===0?<div className="grid grid-cols-2 gap-2"><G g={1} l="△ おしい" sub="2日後"/><G g={0} l="× 次へ" sub="明日また" big/></div>
        :<><p className="mb-1.5 text-center text-note text-mute">自分で採点（左右スワイプでも）　← × ｜ ○ →</p>
          <div className="grid grid-cols-3 gap-2"><G g={0} l="×" sub="明日また" big/><G g={1} l="△" sub="2日後"/><G g={2} l="○" sub={iv} big/></div></>}
      </div></div>
    </>
  )
}

function Menu({S,t,start}:{S:ReturnType<typeof useStore>['S'];t:string;start:(mode:string,ch?:string)=>void}){
  const [q,setQ]=useState(''),[a,setA]=useState(''),[c,setC]=useState('c01')
  const all=allCards(S)
  return (
    <>
      <PageHeader title="復習" right={<span className="text-note text-mute">全{all.length}枚</span>}/>
      <main className="flex flex-col gap-3.5">
        <button className="btn btn-danger min-h-[60px] w-full" onClick={()=>start('due')}>今日の復習（{todayCount(S,t)}枚）</button>
        <div className="grid grid-cols-3 gap-2">
          <button className="btn btn-sm" onClick={()=>start('weak')}>苦手だけ</button>
          <button className="btn btn-sm" onClick={()=>start('note')}>ノート {S.custom.length}</button>
          <button className="btn btn-sm" onClick={()=>start('all')}>全部</button>
        </div>
        <p className="text-note text-mute">○は1→3→7→14→30日後、△は2日後、×は翌日に再出題。</p>
        <section>
          <div className="flex items-baseline justify-between"><h2 className="text-body font-bold">章ごとに解く</h2><a href="#learn" className="text-note">解説の一覧</a></div>
          {CH.map(ch=>{const acc=chAcc(S,ch.id),k=all.filter(x=>x.c===ch.id).length;return (
            <button key={ch.id} disabled={!k} onClick={()=>start('ch',ch.id)} className="flex min-h-14 w-full items-center justify-between gap-2.5 border-b border-rule bg-transparent py-2 text-left text-ink disabled:opacity-45">
              <span>{ch.t}<br/><span className="text-note text-mute">{k}問</span></span><b className={acc!=null&&acc<60?'text-danger':''}>{acc==null?'—':acc+'%'}</b>
            </button>)})}
        </section>
        <section className="panel">
          <h2 className="text-body font-bold">間違いノートに追加</h2>
          <p className="text-note text-sub">教科書や問題集で間違えた問題を登録すると、復習カードに混ざって出ます。</p>
          <label className="field-label" htmlFor="nq">問題</label><textarea id="nq" value={q} onChange={e=>setQ(e.target.value)} placeholder="例：決算で当座預金が貸方残高¥30,000のとき"/>
          <label className="field-label" htmlFor="na">答え・ポイント</label><textarea id="na" value={a} onChange={e=>setA(e.target.value)} placeholder="例：当座預金 30,000 ／ 当座借越 30,000"/>
          <label className="field-label" htmlFor="nc">章</label><select id="nc" value={c} onChange={e=>setC(e.target.value)}>{CH.map(x=><option key={x.id} value={x.id}>{x.t}</option>)}</select>
          <button className="btn btn-ink mt-1.5 w-full" onClick={()=>{if(!q.trim()||!a.trim())return;update('custom',l=>[...l,{id:'u'+Date.now(),c,q:q.trim(),a:a.trim()}]);setQ('');setA('')}}>追加する</button>
        </section>
        {S.custom.length>0&&<section><h2 className="text-body font-bold">登録した問題</h2>
          {S.custom.map(x=><div key={x.id} className="flex min-h-14 items-center justify-between gap-2.5 border-b border-rule py-2"><div><div>{x.q}</div><div className="whitespace-pre-wrap text-note text-mute">{x.a}</div></div><button className="btn btn-sm" onClick={()=>update('custom',l=>l.filter(y=>y.id!==x.id))}>削除</button></div>)}
        </section>}
      </main>
    </>
  )
}
