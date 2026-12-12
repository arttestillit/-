import { md, today } from '../lib/date'
import { buildPlan, isDone, planStats } from '../lib/plan'
import { replan, toggleTask, useStore } from '../lib/store'
import { PageHeader, TaskRow } from '../components/ui'

const NAMES=['インプット期：教科書を読み切る','演習期：問題集と模擬試験','総仕上げ：模試と弱点つぶし','試験']

export function Plan(){
  const {S}=useStore(),t=today(),p=buildPlan(S.settings),st=planStats(p,S,t),busy=S.settings.busy||[]
  let ph:number|null=null
  return (
    <>
      <PageHeader title="学習計画"/>
      <main className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-sm" onClick={()=>document.getElementById('pt')?.scrollIntoView({block:'center'})}>今日へ</button>
          <button className="btn btn-sm" onClick={replan}>今日から引き直す</button>
          {st.late.length>0&&<b className="text-danger">遅れ {st.late.length}章</b>}
        </div>
        <p className="text-note text-mute">「予定あり」の日は進まなくても大丈夫。遅れたら「今日から引き直す」で残りの日に配り直します。</p>
        <div>
          {p.map(x=>{
            const head=x.ph>=0&&x.ph!==ph?(ph=x.ph,<div className="mt-4 bg-ink px-2.5 py-1.5 text-[15px] font-bold text-bg">{NAMES[x.ph]}</div>):null
            const isT=x.d===t
            return (
              <div key={x.d}>
                {head}
                <div id={isT?'pt':undefined} className={`grid grid-cols-[5.6em_minmax(0,1fr)] gap-2.5 border-b border-rule py-2.5 ${isT?'-mx-2.5 border-l-[5px] border-l-danger bg-surface px-2.5':''} ${x.d<t?'opacity-60':''}`}>
                  <div><b>{md(x.d)}</b>{isT&&<><br/><span className="chip !bg-danger !text-white">今日</span></>}{busy.includes(x.d)&&<><br/><span className="chip">予定あり</span></>}</div>
                  <div>{x.ph<0?<span className="text-note text-mute">休み</span>:x.t.map(k=><TaskRow key={k.k} compact task={{...k,k:`${x.d}-${k.k}`}} done={isDone(S.done,x.d,k.k)} onToggle={()=>toggleTask(x.d,k.k,k.c)}/>)}</div>
                </div>
              </div>
            )
          })}
        </div>
      </main>
    </>
  )
}
