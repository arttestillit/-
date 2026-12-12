import { CH } from '../data/content'
import { diff, md, mds, today } from '../lib/date'
import { PHASES, buildPlan, chp, firstMockDay, isDone, planStats } from '../lib/plan'
import { todayCount } from '../lib/srs'
import { replan, toggleTask, useStore } from '../lib/store'
import { ChapterMap, timeStats } from '../components/charts'
import { Gear, Ring, TaskRow } from '../components/ui'

export function Home({onReview}:{onReview:(mode:string)=>void}){
  const {S}=useStore(),s=S.settings,t=today()
  const p=buildPlan(s),st=planStats(p,S,t),day=p.find(x=>x.d===t),n=diff(t,s.exam),lg=S.log[t]||0
  const cnt=[0,1,2].map(i=>p.filter(x=>x.ph===i).length)
  const pos=Math.max(0,Math.min(1,diff(s.planStart,t)/Math.max(1,diff(s.planStart,s.exam))))
  const cur=day?Math.max(0,day.ph):t<s.planStart?0:2
  const nextPh=[1,2].find(i=>i>cur&&p.some(x=>x.ph===i)),nextD=nextPh!=null?p.find(x=>x.ph===nextPh)!.d:''
  const inEnd=[...p].reverse().find(x=>x.ph===0)
  const unread=CH.filter(c=>!s.skip.includes(c.id)&&chp(S.chapters,c.id).st<1).length
  const tasks=day?.t||[],dn=tasks.filter(k=>isDone(S.done,t,k.k)).length
  const ms=[...S.mocks].sort((a,b)=>a.d.localeCompare(b.d)),lm=ms[ms.length-1],ts=timeStats(S),fm=firstMockDay(p)
  const paceMsg=cur===0&&unread&&inEnd?`残り${unread}章を${mds(inEnd.d)}までに読む`:cur===1?'演習期：模試の点数を記録していこう':cur===2?'総仕上げ：新しいことより見直し':'予定どおり'
  return (
    <>
      <div className="safe-top mb-4 flex flex-col gap-2.5 border-b border-rule pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="bg-danger px-2.5 py-0.5 text-note font-bold text-white">日商簿記3級 CBT</span>
          <div className="flex items-center gap-2"><span className="text-note text-mute">{md(s.exam)} {s.examTime}</span><Gear/></div>
        </div>
        <div className="flex items-baseline gap-1.5 text-xl font-bold">{n>0?<>あと<b className="font-display text-hero text-danger">{n}</b>日</>:'試験は終了しました'}</div>
        <div className="relative flex h-2 gap-[3px]" aria-hidden="true">
          {cnt.map((c,i)=><i key={i} className={i<=cur?'bg-progress':'bg-pale'} style={{flex:c||0.01}}/>)}
          <i className="bg-danger" style={{flex:1.2}}/>
          <u className="absolute -top-1 h-4 w-[3px] bg-ink" style={{left:`calc(${(pos*100).toFixed(1)}% - 1px)`}}/>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-note text-mute"><b className="text-ink">▲今日 {PHASES[cur]}</b><span>{nextD?`${PHASES[nextPh!]} ${mds(nextD)}〜・`:''}本番 {mds(s.exam)}</span></div>
      </div>
      <main className="flex flex-col gap-3.5">
        {st.late.length?(
          <div className="flex flex-wrap items-center gap-2.5 border-2 border-danger px-3.5 py-2.5 text-sm">
            <b className="text-danger">{st.late.length}章の遅れ</b><span className="flex-1">予定の多い日の分は、残りの日に配り直せます</span>
            <button className="btn btn-sm btn-danger" onClick={replan}>今日から引き直す</button>
          </div>
        ):(
          <div className="flex items-center gap-2.5 bg-success-bg px-3.5 py-2.5 text-sm text-success-text">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
            <b className="text-[15px]">順調</b><span>{paceMsg}</span>
          </div>
        )}
        <section className="boxed">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div><h1 className="font-display text-title">今日やること</h1><p className="mt-1 text-note text-mute">{md(t)}{tasks.length?`・${tasks.length}件中${dn}件完了`:''}</p></div>
            <Ring v={lg} t={s.target}/>
          </div>
          {tasks.length?tasks.map(k=>(
            <TaskRow key={k.k} task={k.k==='cards'?{...k,t:`${k.t} ${todayCount(S,t)}枚`}:k} done={isDone(S.done,t,k.k)} onToggle={()=>toggleTask(t,k.k,k.c)}
              extra={k.c?<a href={`#learn-${k.c}`} className="btn btn-sm flex-none">解説</a>:undefined}/>
          )):<p className="my-2 text-note text-mute">{day?'今日は休みの日です。余力があれば復習カードだけでも。':t<s.planStart?`計画は ${md(s.planStart)} から始まります。`:'今日の予定はありません。'}</p>}
          <button className="btn btn-danger mt-2 w-full" onClick={()=>onReview('due')}>復習カードを始める（{todayCount(S,t)}枚）</button>
        </section>
        <div className="flex items-baseline justify-between"><h2 className="text-body font-bold">記録</h2><span className="text-note text-mute">横にスワイプ</span></div>
        <div className="swipe">
          <a href="#record" className="panel text-ink no-underline"><b>模擬試験</b>
            {lm?<><div className="stat">{lm.s}<small>点（{mds(lm.d)}）</small></div><span className="text-note text-sub">{ms.length}回・{lm.s>=70?'合格ライン超え':lm.s>=60?'あと少しで70点':'60点未満'}</span></>
              :<span className="text-sm text-sub">{fm?`最初の模試は ${md(fm)}。`:''}点数はここに記録して、60点・70点のラインと比べます。</span>}
          </a>
          <a href="#record" className="panel text-ink no-underline"><b>章マップ</b><ChapterMap st={S} mini/></a>
          <a href="#record" className="panel text-ink no-underline"><b>学習時間</b>
            <div className="flex gap-4"><div className="stat">{(ts.tot/60).toFixed(1)}<small>時間</small></div><div className="stat">{ts.streak}<small>日連続</small></div></div>
            <span className="text-note text-sub">14日平均 {ts.avg}分</span>
          </a>
        </div>
      </main>
    </>
  )
}
