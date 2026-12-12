import { CH, SH, ST } from '../data/content'
import { add, mds, today } from '../lib/date'
import { chp } from '../lib/plan'
import { chAcc, mockRange } from '../lib/srs'
import type { Mock, State } from '../lib/types'

/** 模擬試験の折れ線。縦軸は点数に合わせて下限を決め、上の空白を減らす */
export function MockChart({mocks}:{mocks:Mock[]}){
  const m=mocks.slice(-8);if(!m.length)return null
  const {lo,hi}=mockRange(m.map(v=>v.s))
  const W=320,H=130,top=12,bot=100
  const y=(s:number)=>Math.round(bot-(Math.max(lo,Math.min(hi,s))-lo)/(hi-lo)*(bot-top))
  const x=(i:number)=>m.length===1?(W-60)/2:Math.round(22+i*(W-100)/(m.length-1))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={'模擬試験の点数 '+m.map(v=>`${mds(v.d)} ${v.s}点`).join('、')}>
      <line x1="0" y1={y(60)} x2={W} y2={y(60)} stroke="var(--c-danger)" strokeWidth="1.5" strokeDasharray="4 4"/>
      <line x1="0" y1={y(70)} x2={W} y2={y(70)} stroke="var(--c-success)" strokeWidth="1.5" strokeDasharray="4 4"/>
      <text x={W} y={y(60)+14} textAnchor="end" fontSize="11" fill="var(--c-danger-text)">60点</text>
      <text x={W} y={y(70)-4} textAnchor="end" fontSize="11" fill="var(--c-success-text)">70点 合格</text>
      {m.length>1&&<polyline points={m.map((v,i)=>`${x(i)},${y(v.s)}`).join(' ')} fill="none" stroke="var(--c-progress)" strokeWidth="2.5"/>}
      {m.map((v,i)=>(
        <g key={v.id}>
          <circle cx={x(i)} cy={y(v.s)} r="5" fill={v.s<60?'var(--c-danger)':v.s>=70?'var(--c-success)':'var(--c-progress)'}/>
          <text x={x(i)} y={y(v.s)-10} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--c-ink)">{v.s}</text>
          <text x={x(i)} y={H-2} textAnchor="middle" fontSize="11" fill="var(--c-sub)">{mds(v.d)}</text>
        </g>
      ))}
    </svg>
  )
}

const cellCls=['border-2 border-dashed border-pale bg-transparent text-mute font-medium','border-2 border-pale bg-bg text-ink','border-2 border-progress bg-progress text-white','border-2 border-success bg-success text-white']
/** 章マップ：色＝状態、赤枠＝正答率60%未満 */
export function ChapterMap({st,mini}:{st:State;mini?:boolean}){
  return (
    <div className={`grid grid-cols-7 text-center font-bold ${mini?'gap-[3px] text-[11px]':'gap-[5px] text-label'}`}>
      {CH.map(c=>{
        const p=chp(st.chapters,c.id),a=chAcc(st,c.id),weak=a!=null&&a<60&&p.st>0
        const label=`${c.t}：${ST[p.st]}${a!=null?'・正答率'+a+'%':''}`
        const cls=`block ${mini?'py-1':'py-[7px]'} no-underline ${cellCls[p.st]} ${weak?'!border-danger !border-solid':''}`
        return mini?<span key={c.id} className={cls} aria-label={label}>{SH[c.id]}</span>:<a key={c.id} href={`#learn-${c.id}`} className={cls} aria-label={label} style={{color:undefined}}>{SH[c.id]}</a>
      })}
    </div>
  )
}
export function MapLegend(){
  return (
    <div className="flex flex-wrap gap-3 text-label text-sub">
      <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-success align-[-1px]"/>完璧</span>
      <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-progress align-[-1px]"/>演習済</span>
      <span><i className="mr-1 inline-block h-2.5 w-2.5 border border-pale bg-bg align-[-1px]"/>読んだ</span>
      <span><i className="mr-1 inline-block h-2.5 w-2.5 border border-dashed border-mute align-[-1px]"/>未着手</span>
    </div>
  )
}
export const last14=()=>{const t=today();return Array.from({length:14},(_,i)=>add(t,i-13))}
export function timeStats(st:State){
  const t=today(),l=last14(),tot=Object.values(st.log).reduce((a,b)=>a+b,0),avg=Math.round(l.reduce((a,d)=>a+(st.log[d]||0),0)/14)
  let streak=0;for(let d=st.log[t]?t:add(t,-1);st.log[d];d=add(d,-1))streak++
  return {tot,avg,streak}
}
export function TimeBars({st}:{st:State}){
  const l=last14(),tg=st.settings.target,mx=Math.max(tg*1.2,...l.map(d=>st.log[d]||0))
  return (
    <>
      <div className="relative flex h-[60px] items-end gap-1 border-b border-mute" role="img" aria-label="直近14日の学習時間">
        <u className="absolute inset-x-0 border-t-[1.5px] border-dashed border-ink" style={{bottom:`${tg/mx*100}%`}}/>
        {l.map((d,i)=><i key={d} className={`flex-1 ${i===13?'bg-danger':'bg-progress'}`} style={{height:`${(st.log[d]||0)/mx*100}%`}}/>)}
      </div>
      <div className="flex justify-between text-note text-mute"><span>{mds(l[0])}</span><span>破線＝目標{tg}分</span><span>今日</span></div>
    </>
  )
}
