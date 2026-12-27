import React from 'react'
import { createRoot } from 'react-dom/client'
import TextBubble, { BubbleSurface } from '../../src/os/apps/messages/text-bubble'
import '../../src/index.css'
import '../../src/os/apps/messages/messages.css'

const cases = [
    { name: 'short', width: 209.155, text: 'Wish us luck!!!', height: 72.623 },
    { name: 'long', width: 447.5, text: 'Let’s meet this weekend... Same place as last friday?', height: 129.528 },
]

createRoot(document.getElementById('root')!).render(<>
    <style>{`body { margin: 24px; background:#f4f4f5; overflow:auto; font-family:'TASA Explorer Variable',sans-serif; } h1 {font-size:22px;margin:0 0 12px} h2 {font-size:16px;margin:20px 0 8px} .comparison{display:flex;gap:28px;align-items:flex-end}.case{position:relative}.reference{display:block}.actual{position:relative}.actual .bubble-surface{left:0;top:0}.message-bubble {margin:0} .diff{display:block;margin-top:10px;image-rendering:auto} .label{font-size:13px;color:#555;margin:6px 0}.small-samples{display:flex;gap:20px;align-items:flex-end;margin-top:25px}`}</style>
    <h1>Figma / shared surface / difference</h1>
    {cases.map(c => <section key={c.name} data-case={c.name}>
        <h2>{c.name}</h2><div className='comparison'>
            <div><img className='reference' src={`/assets/system/figma-bubble-${c.name}.svg`} /><p className='label'>figma</p></div>
            <div><div className='actual' style={{width:c.width + 1,height:c.height + (c.name === 'short' ? 12.693 : 12.956)}}><BubbleSurface width={c.width} height={c.height} id={`comparison-${c.name}`} /></div><p className='label'>shared surface</p></div>
        </div>
        <canvas className='diff' /><p className='label metric'>waiting for fonts…</p>
    </section>)}
    <div className='small-samples'><TextBubble text='3r' outgoing /><TextBubble text='34' outgoing /><TextBubble text='What time are you going?' outgoing /><TextBubble text='Just looking is free Luca' /></div>
</>)

async function imageOf(url: string) {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
}
async function compare() {
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    for (const c of cases) {
        const section = document.querySelector(`[data-case=${c.name}]`)!
        const svg = section.querySelector('svg')!
        const reference = section.querySelector<HTMLImageElement>('.reference')!
        await reference.decode()
        const actual = await imageOf(URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], {type:'image/svg+xml'})))
        const width = Math.ceil(reference.naturalWidth * 3)
        const height = Math.ceil(reference.naturalHeight * 3)
        const draw = (img: HTMLImageElement) => {
            const canvas = document.createElement('canvas');canvas.width=width;canvas.height=height
            const ctx=canvas.getContext('2d')!;ctx.scale(3,3);ctx.drawImage(img,0,0)
            return ctx.getImageData(0,0,width,height)
        }
        const expected=draw(reference), rendered=draw(actual)
        const diff = section.querySelector('canvas')!
        diff.width=width;diff.height=height;diff.style.width=`${reference.naturalWidth}px`;diff.style.height=`${reference.naturalHeight}px`
        const pixels=new ImageData(width,height)
        let error=0, mismatched=0
        for(let i=0;i<pixels.data.length;i+=4){
            let delta=0
            for(let k=0;k<3;k++){const bg=k===2?245:244;const a=expected.data[i+k]*expected.data[i+3]/255+bg*(1-expected.data[i+3]/255);const b=rendered.data[i+k]*rendered.data[i+3]/255+bg*(1-rendered.data[i+3]/255);const d=Math.abs(a-b);delta=Math.max(delta,d);error+=d}
            if(delta>16)mismatched++
            pixels.data[i]=delta;pixels.data[i+1]=0;pixels.data[i+2]=delta;pixels.data[i+3]=255
        }
        diff.getContext('2d')!.putImageData(pixels,0,0)
        section.querySelector('.metric')!.textContent=`mean channel error ${(error/(width*height*3)).toFixed(4)} / 255 · pixels differing >16: ${(100*mismatched/(width*height)).toFixed(3)}%`
    }
    document.body.dataset.ready='true'
}
void compare()
