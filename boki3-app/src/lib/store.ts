import { useSyncExternalStore } from 'react'
import { CH } from '../data/content'
import { today } from './date'
import { chp } from './plan'
import { nextState } from './srs'
import type { Key, State } from './types'

/* 保存形式は旧版（1ファイル版）と同じ。キーも同じなので記録はそのまま読める */
const LS='boki3-v1'
export const DEF:State={
  settings:{exam:'2027-01-29',planStart:'2026-12-12',skip:['c01','c02','c03','c04','c05'],rest:[],target:100,book:'みんなが欲しかった！簿記の教科書・問題集 日商3級（第14版）',examTime:'12:30',arrive:'12:00〜12:15',venue:'',after:'',busy:['2026-12-22','2026-12-26','2026-12-27','2027-01-11','2027-01-16']},
  chapters:{},cards:{},log:{},done:{},custom:[],mocks:[],
}
export const KEYS=Object.keys(DEF) as Key[]
const clone=<T,>(o:T):T=>JSON.parse(JSON.stringify(o))
export function fix(k:Key,v:any):any{
  if(v==null)return clone(DEF[k])
  if(k==='settings')return {...clone(DEF.settings),...v}
  if(Array.isArray(DEF[k]))return Array.isArray(v)?v:[]
  return typeof v==='object'&&!Array.isArray(v)?v:clone(DEF[k])
}

let S:State=(()=>{const o:any={};try{const j=JSON.parse(localStorage.getItem(LS)||'{}');for(const k of KEYS)o[k]=fix(k,j[k])}catch{for(const k of KEYS)o[k]=clone(DEF[k])}return o})()
let sync='この端末に保存'
const subs=new Set<()=>void>()
let snap={S,sync}
const emit=()=>{snap={S,sync};subs.forEach(f=>f())}
export const useStore=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},()=>snap)
export const getState=()=>S
const setSync=(t:string)=>{sync=t;emit()}

let db:any=null,uid:string|null=null,ft:any=null
const ready:Partial<Record<Key,boolean>>={},dirty=new Set<Key>(),busy:Partial<Record<Key,boolean>>={}
export const cloudOn=()=>!!db
const persist=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch{}}

/** 状態を更新して保存（端末とクラウド） */
export function update<K extends Key>(k:K,fn:(v:State[K])=>State[K]){
  S={...S,[k]:fn(clone(S[k]))};persist()
  if(db){dirty.add(k);flush()}
  emit()
}
function flush(){clearTimeout(ft);ft=setTimeout(async()=>{for(const k of [...dirty]){if(!ready[k]||busy[k])continue;dirty.delete(k);busy[k]=true;setSync('保存中…');try{await db.doc(`data/users/${uid}/${k}`).set({v:S[k]});setSync('クラウドに保存済み')}catch{dirty.add(k);setSync('クラウド保存に失敗（この端末には保存済み）')}busy[k]=false}},700)}

function migrate(){
  if((S.settings.mig||0)>=1)return
  update('chapters',c=>{['c01','c02','c03','c04','c05'].forEach(id=>{const p=chp(c,id);if(p.st<1){p.st=1;p.last=p.last||today()}c[id]=p});return c})
  update('settings',s=>({...s,mig:1,target:100,book:s.book||DEF.settings.book,planStart:today(),skip:[...new Set([...s.skip,'c01','c02','c03','c04','c05'])]}))
}

export async function initCloud(){
  const cl=(window as any).claude
  try{
    if(!cl){migrate();return}
    const u=await cl.use('user');db=await cl.use('db')
    if(!db||!u){db=null;migrate();return}
    uid=await u.id();if(!uid){db=null;migrate();return}
    setSync('同期中…')
    const to=setTimeout(()=>{if(!KEYS.some(k=>ready[k]))setSync('オフライン（この端末に保存）')},10000)
    for(const k of KEYS){
      db.doc(`data/users/${uid}/${k}`).onSnapshot((sn:any)=>{
        const cache=sn.metadata&&sn.metadata.fromCache
        if(!sn.exists&&cache)return
        clearTimeout(to)
        if(sn.exists){if(!(ready[k]&&dirty.has(k))){S={...S,[k]:fix(k,clone(sn.data().v))};if(!ready[k])dirty.delete(k)}}
        else if(JSON.stringify(S[k])!==JSON.stringify(DEF[k]))dirty.add(k)
        ready[k]=true;persist();sync='クラウドに保存済み';emit()
        if(ready.settings&&ready.chapters)migrate()
        flush()
      },()=>setSync('同期エラー（この端末に保存）'))
    }
  }catch{db=null;migrate()}
}

/* ===== 操作 ===== */
export function toggleTask(d:string,k:string,c?:string){
  const has=(S.done[d]||[]).includes(k)
  if(!has&&c)update('chapters',ch=>{const x=chp(ch,c);if(x.st<1)x.st=1;x.last=today();ch[c]=x;return ch})
  update('done',dn=>{const a=new Set(dn[d]||[]);has?a.delete(k):a.add(k);if(a.size)dn[d]=[...a];else delete dn[d];return dn})
}
export const addLog=(n:number)=>update('log',l=>{const t=today();l[t]=Math.max(0,(l[t]||0)+n);if(!l[t])delete l[t];return l})
export const gradeCard=(id:string,g:number)=>update('cards',c=>{c[id]=nextState(c[id],g,today());return c})
export function replan(){const done=CH.filter(c=>chp(S.chapters,c.id).st>=1).map(c=>c.id);update('settings',s=>({...s,planStart:today(),skip:done}))}
export const setChapter=(id:string,patch:Partial<{st:number;pg:string;memo:string}>)=>update('chapters',c=>{const p={...chp(c,id),...patch};if('st' in patch)p.last=today();c[id]=p;return c})
export function importAll(j:any){for(const k of KEYS){S={...S,[k]:fix(k,j[k])};if(db)dirty.add(k)}persist();flush();emit()}
