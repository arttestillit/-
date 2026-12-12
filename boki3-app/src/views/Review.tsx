import { useRef, useState } from 'react'
import { CH } from '../data/content'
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
  const {S}=useStore(),ai=useClaudeAvailable()
  const [dx,setDx]=useState(0);const sx=useRef<number|null>(null)
  if(ses.i>=ses.q.length)return (
    <><PageHeader title="復習"/><main><section className="boxed flex flex-col gap-3"><h2 className="text-xl font-bold">おつかれさまでした</h2><p>{ses.q.length}枚を復習しました。×をつけたカードは明日また出てきます。</p><button className="btn btn-ink w-full" onClick={()=>setSes(null)}>復習メニューへ</button></section></main></>
  )
  const c=allCards(S).find(x=>x.id===ses.q[ses.i])
  if(!c){setTimeout(()=>setSes({...ses,i:ses.i+1}));return null}
  const s=S.cards[c.id],ch=CH.find(x=>x.id===c.c)
  const next=(g:number)=>{gradeCard(c.id,g);setSes({...ses,i:ses.i+1,open:false,ai:''});window.scrollTo(0,0)}
  const end=(e:React.PointerEvent)=>{if(sx.current==null)return;const d=e.clientX-sx.current;sx.current=null;setDx(0);if(Math.abs(d)>90)next(d>0?2:0)}
  return (
    <>
      <div className="safe-top flex flex-col gap-2 pb-2.5">
        <div className="flex items-center justify-between">
          <button className="-ml-3 flex h-11 w-11 items-center justify-center" onClick={()=>setSes(null)} aria-label="復習をやめる"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          <b>{ses.i+1} / {ses.q.length}枚</b><span className="w-11 text-right text-note text-mute">残り{ses.q.length-ses.i-1}</span>
        </div>
        <div className="h-1 bg-surface"><i className="meter block h-full bg-danger" style={{width:`${ses.i/ses.q.length*100}%`}}/></div>
      </div>
      <main className="swipe-card flex touch-pan-y flex-col gap-3.5 pb-32" style={{transform:dx?`translateX(${dx*.6}px)`:undefined}}
        onPointerDown={e=>{if(ses.open&&!(e.target as HTMLElement).closest('button,a,textarea'))sx.current=e.clientX}}
        onPointerMove={e=>{if(sx.current!=null)setDx(e.clientX-sx.current)}} onPointerUp={end} onPointerCancel={()=>{sx.current=null;setDx(0)}}>
        <div className="flex flex-wrap gap-1.5"><span className="chip">{ch?.t}</span>{c.u&&<span className="chip">間違いノート</span>}<span className="chip">{s?`前回 ${['×','△','○'][s.g??2]}`:'初めて'}</span></div>
        <p className="text-[19px] leading-[1.7]">{c.q}</p>
        {ses.open?(
          <section className="flex flex-col gap-2.5 border-t-2 border-dashed border-pale pt-3.5">
            <Journal c={c}/>
            {ai&&<><button className="btn btn-link" onClick={()=>askClaude(`次の問題と正解について、なぜこの仕訳（答え）になるのかを解説してください。\n問題：${c.q}\n正解：${jeText(c)}`,txt=>setSes({...ses,ai:txt}))}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01"/></svg>なぜこうなる？ Claudeに聞く</button>
              {ses.ai&&<div className="whitespace-pre-wrap bg-surface p-3 text-[15px]">{ses.ai}</div>}</>}
          </section>
        ):<p className="text-note text-mute">{c.dr?'頭の中か紙に仕訳を書いてから、答えを見ましょう。':'答えを思い浮かべてから、答えを見ましょう。'}</p>}
      </main>
      <div className="dock pointer-events-none fixed inset-x-0 z-[5]"><div className="pointer-events-auto mx-auto max-w-[480px] bg-bg px-5 pb-2.5 pt-1.5">
        {ses.open?<>
          <p className="mb-1.5 text-center text-note text-mute">左右にスワイプでも採点　← × ｜ ○ →</p>
          <div className="grid grid-cols-3 gap-2">
            <button className="btn btn-danger min-h-16 flex-col !gap-0 text-lg leading-tight" onClick={()=>next(0)}>×<small className="text-label font-medium">明日また</small></button>
            <button className="btn min-h-16 flex-col !gap-0 text-lg leading-tight" onClick={()=>next(1)}>△<small className="text-label font-medium">2日後</small></button>
            <button className="btn btn-ink min-h-16 flex-col !gap-0 text-lg leading-tight" onClick={()=>next(2)}>○<small className="text-label font-medium">{IV[Math.min(s?s.b:0,4)]}日後</small></button>
          </div>
        </>:<button className="btn btn-ink min-h-[60px] w-full" onClick={()=>setSes({...ses,open:true})}>答えを見る</button>}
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
