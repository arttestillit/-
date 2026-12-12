import { useState } from 'react'
import { diff, isDate, md, mds, today } from '../lib/date'
import { judgeDay } from '../lib/plan'
import { update, useStore } from '../lib/store'
import { ChapterMap, MapLegend, MockChart, TimeBars, timeStats } from '../components/charts'
import { PageHeader } from '../components/ui'

const PRESETS=[50,55,60,65,70,75,80,85,90]

export function Record({openSheet}:{openSheet:()=>void}){
  const {S}=useStore(),s=S.settings,t=today(),jd=judgeDay(s.exam),n=diff(t,s.exam),ts=timeStats(S)
  const ms=[...S.mocks].sort((a,b)=>a.d.localeCompare(b.d)),lm=ms[ms.length-1]
  const [form,setForm]=useState(false),[d,setD]=useState(t),[sc,setSc]=useState('')
  const saveMock=()=>{const v=Number(sc);if(!isDate(d)||sc===''||!(v>=0&&v<=100))return;update('mocks',l=>[...l,{id:'m'+Date.now(),d,s:Math.round(v)}]);setForm(false);setSc('')}
  return (
    <>
      <PageHeader title="記録" right={<span className="text-note text-mute">{md(t)}{n>0?`・あと${n}日`:''}</span>}/>
      <main className="flex flex-col gap-3.5">
        <div className="boxed px-3.5 py-2.5">
          {t>=jd&&t<s.exam?<>
            <b className="text-note text-danger">{t===jd?'今日は判断日':`判断日（${mds(jd)}）を過ぎました`}</b>
            <div className="text-[15px]">{lm?(lm.s<60?`直近の模試は${lm.s}点。残りの日は第3問と仕訳に集中する`:`直近の模試は${lm.s}点。60点を超えているので、全範囲の仕上げを続ける`):'模試の点数がまだありません。まず1回解いて記録しよう'}</div>
          </>:<>
            <b className="text-note">判断日は {md(jd)}</b>
            <div className="text-[15px]">そこまでに模試を2回以上。60点を超えていれば全範囲で仕上げる</div>
          </>}
        </div>
        <section className="panel">
          <div className="flex items-baseline justify-between"><h2 className="text-body font-bold">模擬試験</h2><span className="text-note text-sub">{ms.length?`${ms.length}回・最高${Math.max(...ms.map(x=>x.s))}点`:'まだ記録なし'}</span></div>
          {ms.length?<MockChart mocks={ms}/>:<p className="text-sm text-sub">テキスト付属の模擬試験をパソコンで解いたら、点数を記録しよう。60点と70点のラインと比べられます。</p>}
          {form?(
            <div className="flex flex-col gap-1.5 border border-rule bg-bg p-3">
              <label className="field-label !mt-0" htmlFor="md">解いた日</label><input id="md" type="date" value={d} onChange={e=>setD(e.target.value)}/>
              <span className="field-label">点数</span>
              <div className="grid grid-cols-5 gap-1.5">{PRESETS.map(v=><button key={v} className={`btn btn-sm ${String(v)===sc?'btn-ink':''}`} onClick={()=>setSc(String(v))}>{v}</button>)}</div>
              <input id="ms" type="number" inputMode="numeric" min={0} max={100} placeholder="細かい点数は入力" aria-label="点数" value={sc} onChange={e=>setSc(e.target.value)}/>
              <div className="flex gap-2"><button className="btn btn-ink flex-1" onClick={saveMock}>保存</button><button className="btn btn-sm" onClick={()=>setForm(false)}>やめる</button></div>
            </div>
          ):<button className="btn w-full" onClick={()=>{setD(t);setForm(true)}}>点数を記録する</button>}
          {ms.length>0&&<details><summary className="min-h-11 cursor-pointer text-note text-mute">記録の一覧・削除</summary>
            {[...ms].reverse().map(m=><div key={m.id} className="flex min-h-11 items-center justify-between border-b border-rule"><span>{md(m.d)}　<b>{m.s}点</b></span><button className="btn btn-sm" onClick={()=>update('mocks',l=>l.filter(x=>x.id!==m.id))}>削除</button></div>)}
          </details>}
        </section>
        <section className="panel">
          <div className="flex items-baseline justify-between"><h2 className="text-body font-bold">章マップ</h2><span className="text-note text-sub">赤枠＝正答率60%未満</span></div>
          <ChapterMap st={S}/><MapLegend/>
          <a href="#text" className="text-sm">章ごとの状態・ページ・メモを編集</a>
        </section>
        <section className="panel">
          <div className="flex items-baseline justify-between"><h2 className="text-body font-bold">学習時間 14日</h2><span className="text-note text-sub">平均{ts.avg}分・累計{(ts.tot/60).toFixed(1)}時間</span></div>
          <TimeBars st={S}/>
          <button className="btn btn-sm" onClick={openSheet}>今日の時間を記録</button>
        </section>
      </main>
    </>
  )
}
