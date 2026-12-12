import { describe, expect, it } from 'vitest'
import { buildPlan, judgeDay, planStats } from './plan'
import { IV, mockRange, nextState } from './srs'
import type { Settings, State } from './types'

const S:Settings={exam:'2027-01-29',planStart:'2026-12-12',skip:['c01','c02','c03','c04','c05'],rest:[],target:100,book:'',examTime:'12:30',arrive:'12:00〜12:15',venue:'',after:'',busy:[]}
const st=(p:Partial<State>={}):State=>({settings:S,chapters:{},cards:{},log:{},done:{},custom:[],mocks:[],...p})

describe('buildPlan',()=>{
  const p=buildPlan(S)
  it('計画開始日から試験日まで毎日ある',()=>{
    expect(p[0].d).toBe('2026-12-12')
    expect(p[p.length-1]).toMatchObject({d:'2027-01-29',ph:3})
    expect(p.length).toBe(49)
  })
  it('外した章(c01〜c05)は出ない・残りの章は全部出る',()=>{
    const ch=new Set(p.flatMap(d=>d.t.map(t=>t.c).filter(Boolean)))
    expect([...ch].some(c=>['c01','c02','c03','c04','c05'].includes(c!))).toBe(false)
    expect(ch.size).toBe(9)
  })
  it('模擬試験が3回以上入る',()=>{
    expect(p.flatMap(d=>d.t).filter(t=>/模擬試験/.test(t.t)).length).toBeGreaterThanOrEqual(3)
  })
  it('前日は見直しと持ち物、判断日はチェック',()=>{
    expect(p.find(d=>d.d==='2027-01-28')!.t.map(t=>t.k)).toEqual(['eve','bag'])
    expect(p.find(d=>d.d===judgeDay(S.exam))!.t.some(t=>t.k==='chk')).toBe(true)
  })
  it('休む曜日は空の日になる',()=>{
    const q=buildPlan({...S,rest:[0]})
    expect(q.filter(d=>d.ph===-1).every(d=>new Date(d.d+'T00:00').getDay()===0)).toBe(true)
  })
  it('日付が不正なら空',()=>expect(buildPlan({...S,exam:'x'})).toEqual([]))
})

describe('judgeDay',()=>it('試験の9日前',()=>expect(judgeDay('2027-01-29')).toBe('2027-01-20')))

describe('planStats',()=>{
  const p=buildPlan(S)
  it('過ぎた日の章が未読なら遅れに入る',()=>{
    const r=planStats(p,st(),'2026-12-15')
    expect(r.late.length).toBeGreaterThan(0)
    expect(r.dn).toBe(0)
  })
  it('章を読み終えれば遅れは消える',()=>{
    const r0=planStats(p,st(),'2026-12-15')
    const chapters=Object.fromEntries(r0.late.map(c=>[c,{st:2}]))
    expect(planStats(p,st({chapters}),'2026-12-15').late).toEqual([])
  })
})

describe('nextState',()=>{
  it('○を続けると間隔が1→3→7→14→30日',()=>{
    let s=nextState(undefined,2,'2026-12-12');const gaps=[s.d]
    for(let i=0;i<5;i++){s=nextState(s,2,'2026-12-12');gaps.push(s.d)}
    expect(gaps).toEqual(['2026-12-13','2026-12-15','2026-12-19','2026-12-26','2027-01-11','2027-01-11'])
    expect(IV).toEqual([1,3,7,14,30])
  })
  it('×は翌日・段階リセット、△は2日後',()=>{
    const x=nextState({b:3,d:'',c:3,w:0},0,'2026-12-12')
    expect(x).toMatchObject({b:0,d:'2026-12-13',w:1,g:0})
    expect(nextState({b:3,d:'',c:3,w:0},1,'2026-12-12')).toMatchObject({b:3,d:'2026-12-14',c:4})
  })
})

describe('mockRange',()=>{
  it('記録なしは50〜100',()=>expect(mockRange([])).toEqual({lo:50,hi:100}))
  it('低い点に合わせて下限が下がる',()=>expect(mockRange([42,70])).toEqual({lo:30,hi:100}))
  it('高い点だけでも合格線60は見える',()=>expect(mockRange([90,95]).lo).toBeLessThan(60))
})

import { accountOptions, checkJournal, choiceOptions, parseAmt } from './answer'
import { Q } from '../data/content'
describe('解答の入力と採点',()=>{
  const q02=Q.find(x=>x.id==='q02')!
  it('勘定科目の選択肢に正解がすべて入り、毎回同じ並び',()=>{
    const o=accountOptions(q02)
    expect(o.length).toBe(8)
    expect(['売掛金','発送費','売上','現金'].every(a=>o.includes(a))).toBe(true)
    expect(accountOptions(q02)).toEqual(o)
  })
  it('金額はカンマや円記号があっても読める',()=>expect(parseAmt('¥80,000')).toBe(80000))
  it('行の順番が違っても正解',()=>{
    expect(checkJournal(q02,[{a:'発送費',m:'2000'},{a:'売掛金',m:'80,000'},{a:'',m:''}],[{a:'現金',m:'2000'},{a:'売上',m:'80000'}]).ok).toBe(true)
  })
  it('金額や科目が違えば不正解・どちら側かも分かる',()=>{
    const r=checkJournal(q02,[{a:'売掛金',m:'82000'}],[{a:'売上',m:'80000'},{a:'現金',m:'2000'}])
    expect(r).toEqual({ok:false,dr:false,cr:true})
  })
  it('文章問題はすべて4択',()=>{
    Q.filter(x=>!x.dr).forEach(x=>expect(choiceOptions(x)?.length).toBe(4))
  })
})
