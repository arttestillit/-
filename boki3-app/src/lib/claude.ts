import { useEffect, useState } from 'react'

let sample:any=null,loaded=false
const subs=new Set<()=>void>()
;(async()=>{try{const cl=(window as any).claude;sample=cl?await cl.use('sample'):null}catch{sample=null}loaded=true;subs.forEach(f=>f())})()

/** Claudeの解説が使えるか（使えない環境ではボタンを出さない） */
export function useClaudeAvailable(){
  const [,set]=useState(0)
  useEffect(()=>{const f=()=>set(x=>x+1);subs.add(f);return()=>{subs.delete(f)}},[])
  return loaded&&!!sample
}

let busy=false
export async function askClaude(prompt:string,onText:(t:string)=>void){
  if(!sample||busy)return
  busy=true;onText('考え中…')
  try{
    const r=await sample('あなたは日商簿記3級の講師です。初学者向けに、日本語で、400字以内で分かりやすく解説してください。Markdown記号（#や**）は使わず、仕訳は「借方 科目 金額 ／ 貸方 科目 金額」の形で書いてください。\n\n'+prompt,{onText:({text}:{text:string})=>onText(text)})
    onText(r.text)
  }catch(e:any){onText(e&&e.code==='rate_limited'?'混み合っています。少し待ってからもう一度押してください。':'解説を取得できませんでした。')}
  busy=false
}
