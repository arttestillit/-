import { WD } from '../data/content'
export const ymd=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
export const pd=(s:string)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
export const add=(s:string,n:number)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)}
export const diff=(a:string,b:string)=>Math.round((pd(b).getTime()-pd(a).getTime())/864e5)
export const today=()=>ymd(new Date())
export const md=(s:string)=>{const d=pd(s);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`}
export const mds=(s:string)=>{const d=pd(s);return `${d.getMonth()+1}/${d.getDate()}`}
export const isDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)
export const yen=(n:number)=>Number(n).toLocaleString('ja-JP')
