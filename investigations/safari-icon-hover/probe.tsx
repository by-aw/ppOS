import React from 'react'
import { createRoot } from 'react-dom/client'
import HomeGrid from '../../src/os/system/home/home-grid'
import '../../src/index.css'
import './style.css'

const variants = ['current', 'promoted', 'no-filters', 'no-transitions']
function Probe() {
  return <><header><button onClick={() => run('minimal')}>minimal reversal</button><button onClick={() => run('rest')}>rest</button><button onClick={() => run('step')}>step</button><button onClick={() => run('sweep')}>sweep</button><button onClick={() => run('reverse')}>reverse</button><button onClick={() => composite()}>composite at rest</button><span>{navigator.userAgent}</span></header><section>{variants.map(v => <article key={v} data-variant={v}><h2>{v}</h2><div className="viewport"><div className="stage"><HomeGrid onOpen={() => {}} /></div></div></article>)}</section><pre id="results">ready</pre></>
}
let generation = 0
function run(mode: string) {
 const runId=++generation
 document.getAnimations().forEach(a=>a.cancel())
 const grids=variants.map(v=>document.querySelector(`[data-variant="${v}"] [data-icon]`)!.parentElement!.parentElement!)
 if(mode==='minimal')grids.splice(1)
 grids.forEach(g=>g.dispatchEvent(new PointerEvent('pointerout',{bubbles:true,pointerType:'mouse',relatedTarget:document.body})))
 if(mode==='rest') return
 setTimeout(()=>{
  const samples:any[]=[]
  const centers=grids.map(g=>{const n=g.querySelector<HTMLElement>('[data-icon="phone"]')!,r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,size:r.width}})
  let start:number|undefined, next=0
  function frame(t:number) {
   if(runId!==generation)return
   start??=t
   const elapsed=t-start
   const dx=mode==='step'?0:(mode==='reverse'||mode==='minimal')?(elapsed<450?Math.min(elapsed/3,130):Math.max(0,130-(elapsed-450)/3)):65+65*Math.sin(elapsed/160-Math.PI/2)
   grids.forEach((g,i)=>g.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:centers[i].x+dx*centers[i].size/130,clientY:centers[i].y})))
   if(elapsed>=next){
    const row={ms:Math.round(elapsed),focus:document.hasFocus(),dx:Math.round(dx),variants:grids.map(g=>{const n=g.querySelector<HTMLElement>('[data-icon="phone"]')!,s=n.firstElementChild as HTMLElement;const animation=s.getAnimations().find(a=>(a as CSSTransition).transitionProperty==='transform');const keys=animation?.effect?.getKeyframes();return {from:keys?.[0]?.transform,to:keys?.[keys.length-1]?.transform,scale:+new DOMMatrix(getComputedStyle(s).transform).a.toFixed(4),target:+(s.style.transform.match(/scale\((.*)\)/)?.[1]??0),x:+new DOMMatrix(getComputedStyle(n).transform).e.toFixed(3)}})}
    samples.push(row);next+=100
   }
   if(elapsed<1500)requestAnimationFrame(frame)
   else {document.querySelector('#results')!.replaceChildren(...samples.map(row=>{const p=document.createElement('div');p.textContent=JSON.stringify(row);return p})); console.log(JSON.stringify({mode,samples}))}
  }
  requestAnimationFrame(frame)
 },800)
}
createRoot(document.querySelector('#root')!).render(<Probe />)

function composite(){
 for(const el of document.querySelectorAll<HTMLElement>('[data-variant="current"] [data-icon], [data-variant="current"] [data-icon] *')){
 const transform=getComputedStyle(el).transform
 el.animate([{transform},{transform}],{duration:10000,iterations:Infinity})
 }
}

