import { Profiler } from 'react'
import { createRoot } from 'react-dom/client'
import App from '../../src/App'
import '../../src/index.css'

let commits = 0, renderMs = 0, styles = 0, rects = 0, measuring = false
const readStyle = window.getComputedStyle.bind(window)
window.getComputedStyle = (...args) => { if (measuring) styles++; return readStyle(...args) }
const readRect = Element.prototype.getBoundingClientRect
Element.prototype.getBoundingClientRect = function () { if (measuring) rects++; return readRect.call(this) }
function Probe() {
 return <><Profiler id="app" onRender={(_, __, ms) => { if (measuring) { commits++; renderMs += ms } }}><App /></Profiler><aside style={{position:'fixed',left:10,top:10,zIndex:99999,background:'white',padding:12,font:'12px monospace',maxWidth:300}}><button onClick={() => run('hover')}>measure hover</button> <button onClick={() => run('launch')}>measure open / close</button> <button onClick={() => run('idle')}>measure idle</button> <button onClick={() => run('calendar')}>measure calendar</button><pre id="result" style={{whiteSpace:'pre-wrap'}}>ready</pre></aside></>
}
async function run(mode: 'hover' | 'launch' | 'idle' | 'calendar') {
 if(measuring) return
 const grid = document.querySelector<HTMLElement>('.icon-grid-motion')!
 const icon = grid.querySelector<HTMLElement>(mode==='calendar'?'[data-icon="calendar"]':'[data-icon="phone"]')!
 const box = icon.getBoundingClientRect()
 const x = box.x + box.width / 2, y = box.y + box.height / 2
 commits=renderMs=styles=rects=0
 const intervals:number[]=[]
 let last=0, start=0, opened=false, closed=false, maskMismatches=0
 const glyph=grid.querySelector<HTMLImageElement>('[data-icon="calendar"] img[src*="glyph"]')!
 const mask=grid.querySelector<SVGElement>('[data-calendar-mask]')!
 measuring=true
 document.querySelector('#result')!.textContent='running'
 function frame(now:number) {
  start ||= now
  if(last) intervals.push(now-last)
  last=now
  const elapsed=now-start
  if((mode==='hover'||mode==='calendar') && elapsed<2000) grid.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:x+box.width*(.5+.5*Math.sin(elapsed/130-Math.PI/2)),clientY:y}))
  if((mode==='hover'||mode==='calendar') && elapsed>=2000) grid.dispatchEvent(new PointerEvent('pointerout',{bubbles:true,pointerType:'mouse',relatedTarget:document.body}))
  if(mode==='launch' && !opened) {opened=true; icon.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:0,clientX:x,clientY:y}));icon.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'mouse',button:0,clientX:x,clientY:y}));icon.click()}
  if(mode==='launch' && elapsed>1400 && !closed) {const home=document.querySelector<HTMLElement>('[aria-label="Go home"]'); if(home) {home.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter'}));closed=true}}
  if(glyph.style.transform!==mask.style.transform) maskMismatches++
  if(elapsed<3000) requestAnimationFrame(frame)
  else {
   measuring=false
   const sorted=[...intervals].sort((a,b)=>a-b)
   document.querySelector('#result')!.textContent=JSON.stringify({mode,focus:document.hasFocus(),visibility:document.visibilityState,maskMismatches,commits,renderMs:+renderMs.toFixed(2),styles,rects,frames:intervals.length,p50:+sorted[Math.floor(sorted.length*.5)].toFixed(2),p95:+sorted[Math.floor(sorted.length*.95)].toFixed(2),max:+Math.max(...intervals).toFixed(2),over25:intervals.filter(n=>n>25).length,phase:document.querySelector('.app-layer')?.getAttribute('data-phase')??'home'},null,2)
  }
 }
 requestAnimationFrame(frame)
}
createRoot(document.querySelector('#root')!).render(<Probe />)
