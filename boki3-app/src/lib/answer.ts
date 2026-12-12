import { Q, type Card, type Entry } from '../data/content'

/** 文章問題の選択肢（正解＋まぎらわしい誤答） */
export const CHOICES:Record<string,{ok:string;ng:string[]}>={
  t01:{ok:'期首商品棚卸高 ＋ 当期商品仕入高 － 期末商品棚卸高',ng:['期末商品棚卸高 ＋ 当期商品仕入高 － 期首商品棚卸高','当期商品仕入高 － 期首商品棚卸高','売上高 － 当期商品仕入高']},
  t02:{ok:'①取引を分解する ②全額をいったん掛け取引として振替伝票に書く',ng:['①全額を入金伝票に書く ②全額を出金伝票に書く','①振替伝票だけに書く ②仕訳帳に直接書く','①取引を分解する ②全額を現金取引とみなして入金・出金伝票に書く']},
  t03:{ok:'仕入帳・買掛金元帳・商品有高帳',ng:['仕入帳・売掛金元帳・商品有高帳','仕入帳・買掛金元帳・現金出納帳','売上帳・買掛金元帳・商品有高帳']},
  t04:{ok:'仕訳そのものの漏れや、同じ仕訳の二重記帳',ng:['借方の金額だけを誤って転記した','貸方の勘定への転記だけを忘れた','借方と貸方で異なる金額を記入した']},
  t05:{ok:'貸借対照表の資産の部で、対応する資産から控除する形',ng:['貸借対照表の負債の部','損益計算書の費用','貸借対照表の純資産の部']},
  t06:{ok:'貸倒引当金 ／ 貸倒引当金戻入',ng:['貸倒引当金繰入 ／ 貸倒引当金','貸倒引当金 ／ 償却債権取立益','貸倒損失 ／ 貸倒引当金']},
  t07:{ok:'仕入れのたびに平均単価を計算し直し、その単価で払い出す',ng:['先に仕入れたものから先に払い出したとみなす','期末にまとめて1年分の平均単価を計算する','払出しを売価で記入する']},
  t08:{ok:'¥30,000',ng:['¥60,000','¥15,000','¥36,000']},
}

/** 決まった順に並べるための乱数（同じカードなら毎回同じ並び） */
function rng(seed:string){let h=2166136261;for(const ch of seed)h=Math.imul(h^ch.charCodeAt(0),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296}}
function seeded<T>(a:T[],seed:string){const r=rng(seed),b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}

const names=(c:Card)=>[...(c.dr||[]),...(c.cr||[])].map(e=>e[0])
export const ACCOUNTS=[...new Set(Q.flatMap(names))]

/** 勘定科目の選択肢：正解の科目＋同じ章などから誤答を足して8つ */
export function accountOptions(c:Card,n=8){
  const ok=[...new Set(names(c))]
  const near=[...new Set(Q.filter(x=>x.c===c.c&&x.id!==c.id).flatMap(names))].filter(a=>!ok.includes(a))
  const far=ACCOUNTS.filter(a=>!ok.includes(a)&&!near.includes(a))
  const extra=[...seeded(near,c.id),...seeded(far,c.id+'f')].slice(0,Math.max(0,n-ok.length))
  return seeded([...ok,...extra],c.id+'o')
}

export function choiceOptions(c:Card){const x=CHOICES[c.id];return x?seeded([x.ok,...x.ng],c.id):null}

export const parseAmt=(s:string)=>{const d=s.replace(/[^\d]/g,'');return d?Number(d):0}

export type Row={a:string;m:string}
const norm=(rows:Row[])=>{const o:Record<string,number>={};rows.forEach(r=>{if(r.a)o[r.a]=(o[r.a]||0)+parseAmt(r.m)});return o}
const same=(x:Record<string,number>,y:Record<string,number>)=>{const k=Object.keys(x);return k.length===Object.keys(y).length&&k.every(a=>x[a]===y[a])}
const toRec=(e:Entry[])=>norm(e.map(([a,m])=>({a,m:String(m)})))

/** 仕訳の採点：行の順番は問わず、同じ科目は合算して比べる */
export function checkJournal(c:Card,dr:Row[],cr:Row[]){
  const d=same(norm(dr),toRec(c.dr||[])),k=same(norm(cr),toRec(c.cr||[]))
  return {ok:d&&k,dr:d,cr:k}
}
