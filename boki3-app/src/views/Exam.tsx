import { SH } from '../data/content'
import { md } from '../lib/date'
import { isDone } from '../lib/plan'
import { worst } from '../lib/srs'
import { toggleTask, useStore } from '../lib/store'
import { Gear } from '../components/ui'

/** 試験当日モード：時刻・会場・持ち物・直前の3項目だけ */
export function Exam(){
  const {S}=useStore(),s=S.settings,t=s.exam,top=worst(S)
  const Check=({k,l,req}:{k:string;l:string;req?:boolean})=>(
    <div className={`task items-center ${isDone(S.done,t,k)?'done':''}`} style={{minHeight:52}}>
      <input id={`ex-${k}`} type="checkbox" checked={isDone(S.done,t,k)} onChange={()=>toggleTask(t,k)}/>
      <label htmlFor={`ex-${k}`} className="flex-1 cursor-pointer"><span className="task-text">{l}</span>{req&&<b className="text-note text-danger">（必須）</b>}</label>
    </div>
  )
  return (
    <>
      <div className="safe-top -mx-5 mb-4 bg-danger px-5 pb-[18px] text-white">
        <div className="flex items-center justify-between"><span className="text-sm font-bold">{md(t)} 日商簿記3級 CBT</span><Gear light/></div>
        <h1 className="font-display text-[40px] leading-[1.05]">今日は本番</h1>
        <div className="mt-2 flex flex-wrap gap-6">
          <div><div className="text-note">会場に着く</div><div className="stat text-[28px]">{s.arrive}</div></div>
          <div><div className="text-note">開始</div><div className="stat text-[28px]">{s.examTime}</div></div>
        </div>
      </div>
      <main className="flex flex-col gap-3.5">
        <section>
          <h2 className="text-[15px] text-mute">会場</h2>
          {s.venue?<p className="mt-1 whitespace-pre-wrap text-[17px] font-bold">{s.venue}</p>:<a href="#settings">設定で会場を入力する</a>}
          <p className="mt-1 text-note text-mute">早く着きすぎると入れない場合があります</p>
        </section>
        <section className="boxed px-3.5 py-1"><h2 className="mb-0.5 mt-2.5 text-body font-bold">持ち物</h2><Check k="id" l="本人確認証" req/><Check k="calc" l="電卓"/></section>
        <section className="panel">
          <h2 className="text-body font-bold">直前に見るのはこの3つだけ</h2>
          {top.length?top.map(x=><p key={x.c.id} className="text-[15px]"><b>{SH[x.c.c]}</b>　{x.c.u?x.c.a:x.c.h}</p>):<p className="text-[15px]">各章の「ひっかけ注意」を見直す</p>}
          <span className="text-note text-sub">間違いの多い順</span>
        </section>
        {s.after&&<section className="flex items-baseline gap-2.5"><span className="flex-none text-note text-mute">試験のあと</span><span className="text-[15px]">{s.after}</span></section>}
      </main>
    </>
  )
}
