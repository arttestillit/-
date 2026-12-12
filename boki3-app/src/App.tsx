import { useEffect, useState } from 'react'
import { today } from './lib/date'
import { buildQueue } from './lib/srs'
import { addLog, getState, useStore } from './lib/store'
import { Home } from './views/Home'
import { Exam } from './views/Exam'
import { Plan } from './views/Plan'
import { Review, type Session } from './views/Review'
import { Record } from './views/Record'
import { Chapters, Learn } from './views/Learn'
import { Settings } from './views/Settings'

const ROUTES=/^(home|plan|review|record|learn|text|settings)(?:-(c\d\d))?$/
function useHash(){
  const read=()=>{const m=(location.hash.slice(1)||'home').match(ROUTES);return {view:m?m[1]:'home',sub:m?.[2]||''}}
  const [r,setR]=useState(read)
  useEffect(()=>{const f=()=>{setR(read());window.scrollTo(0,0)};window.addEventListener('hashchange',f);return()=>window.removeEventListener('hashchange',f)},[])
  return r
}

const TABS=[
  {t:'home',l:'今日',d:<><path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/></>},
  {t:'plan',l:'計画',d:<><rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/></>},
  {t:'review',l:'復習',d:<><rect x="4" y="3" width="16" height="18"/><path d="M8 8h8M8 12h8M8 16h5"/></>},
  {t:'record',l:'記録',d:<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>},
]

export default function App(){
  const {view,sub}=useHash()
  const {S}=useStore()
  const [ses,setSes]=useState<Session|null>(null)
  const [sheet,setSheet]=useState(false)
  const [small,setSmall]=useState(false)
  useEffect(()=>{const f=()=>setSmall(window.scrollY>40);window.addEventListener('scroll',f,{passive:true});return()=>window.removeEventListener('scroll',f)},[])
  useEffect(()=>{setSheet(false)},[view])
  const start=(mode:string,ch?:string)=>{const q=buildQueue(getState(),mode,ch||'',today());if(!q.length)return;setSes({q,i:0,open:false,ai:''});if(view!=='review')location.hash='review';else window.scrollTo(0,0)}
  const examDay=today()===S.settings.exam
  const tab=({learn:'review',text:'record',settings:''} as Record<string,string>)[view]??view
  const lg=S.log[today()]||0
  return (
    <>
      <div className="app">
        {view==='home'&&(examDay?<Exam/>:<Home onReview={start}/>)}
        {view==='plan'&&<Plan/>}
        {view==='review'&&<Review ses={ses} setSes={setSes} start={start}/>}
        {view==='record'&&<Record openSheet={()=>setSheet(true)}/>}
        {view==='learn'&&<Learn sub={sub} start={start}/>}
        {view==='text'&&<Chapters/>}
        {view==='settings'&&<Settings/>}
      </div>
      {view==='home'&&!examDay&&(
        <button className={`fab fixed z-[6] flex items-center justify-center rounded-full bg-ink text-bg shadow-[0_4px_12px_rgba(0,0,0,.25)] ${small?'h-12 w-12':'h-[60px] w-[60px]'}`} onClick={()=>setSheet(true)} aria-label="学習時間を記録">
          <svg width={small?22:28} height={small?22:28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>
      )}
      {sheet&&(
        <div className="fixed inset-0 z-20 flex items-end bg-black/35" onClick={e=>{if(e.target===e.currentTarget)setSheet(false)}}>
          <div role="dialog" aria-label="学習時間を記録" className="sheet-body mx-auto flex w-full max-w-[480px] flex-col gap-3.5 bg-bg px-5 pt-5">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">学習時間を記録</h2><button className="btn btn-sm" onClick={()=>setSheet(false)}>閉じる</button></div>
            <div className="stat">{lg}<small>分 今日（目標{S.settings.target}分）</small></div>
            <div className="grid grid-cols-4 gap-2">{[15,30,60,-15].map(n=><button key={n} className="btn" onClick={()=>addLog(n)}>{n>0?'＋'+n:'−'+(-n)}</button>)}</div>
          </div>
        </div>
      )}
      <nav aria-label="メインメニュー" className="tabbar fixed inset-x-0 bottom-0 z-10 border-t border-rule bg-bg">
        <div className="mx-auto grid max-w-[480px] grid-cols-4">
          {TABS.map(x=>(
            <a key={x.t} href={'#'+x.t} aria-current={tab===x.t?'page':undefined} className={`flex h-[60px] flex-col items-center justify-center gap-0.5 text-label no-underline ${tab===x.t?'font-bold text-danger':'text-mute'}`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{x.d}</svg>{x.l}
            </a>
          ))}
        </div>
      </nav>
    </>
  )
}
