import {createRoot} from 'react-dom/client'
import {useEffect,useRef} from 'react'
import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {createWorld} from './world'
import './styles.css'
import Music from './Music'
gsap.registerPlugin(ScrollTrigger)

const notes=[
['Just a little reminder that you deserve all the happiness in the world. ❤️','#fff3dc','✿',{x:-500,rotation:-30}],
['May your days be filled with unexpected smiles and beautiful little surprises.','#ffd9e4','✦',{y:400,scale:.4}],
['may hanuMAN bless both of us in this year as well','#ffe9b5','🪔',{scale:.7,y:120},true],
['Never stop being the adorable person you are. The world needs more smiles like yours.','#e8dcff','☾',{rotationY:100,x:300}],
["Here's to more laughter, more adventures and a thousand beautiful memories.",'#fff3dc','❀',{y:-450,rotation:25}]]
const wish='Happy New Year to my cutiepie ❤️'

function App(){
 const canvas=useRef(), root=useRef()
 useEffect(()=>{
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  const p={hole:0,notes:0,fly:0,wish:0,bloom:0}
  const world=createWorld(canvas.current,p,still)
  const ctx=gsap.context(()=>{
   Object.keys(p).forEach(k=>ScrollTrigger.create({trigger:'#'+k,start:'top top',end:'bottom bottom',onUpdate:s=>p[k]=s.progress}))
   if(still)return
   gsap.utils.toArray('.slot').forEach((el,i)=>{
    gsap.timeline({scrollTrigger:{trigger:el,start:'top 85%',end:'bottom 15%',scrub:.8}})
     .from(el.querySelector('.note'),{...notes[i][3],autoAlpha:0,ease:'back.out(1.3)'})
     .to({}, {duration:.6})
     .to(el.querySelector('.note'),{y:-160,autoAlpha:0})
   })
   gsap.from('.ch',{autoAlpha:0,y:40,rotationX:-90,stagger:.04,scrollTrigger:{trigger:'#wish',start:'top 40%',end:'35% top',scrub:1}})
   gsap.from('.line',{autoAlpha:0,y:30,scrollTrigger:{trigger:'#bloom',start:'62% top',end:'72% top',scrub:1}})
  },root)
  return()=>{ctx.revert();world?.dispose()}
 },[])
 return <main ref={root}>
  <canvas ref={canvas} aria-hidden="true"/>
  <section id="hole" aria-label="A black hole. Scroll to begin."/>
  <section id="notes">{notes.map(([text,color,mark,,special])=>
   <div className="slot" key={text}><article className={special?'note special':'note'} style={{'--paper':color}}><span aria-hidden="true">{mark}</span><p>{text}</p></article></div>)}</section>
  <section id="fly" aria-label="Butterflies"/>
  <section id="wish"><div className="stick"><h1 aria-label={wish}>{wish.split(' ').map((w,i)=>
   <span className="word" aria-hidden="true" key={i}>{Array.from(w==='❤️'?[w]:w).map((c,j)=><span className="ch" key={j}>{c}</span>)}</span>)}</h1></div></section>
  <section id="bloom"><div className="stick low"><p className="line">A little bouquet, just for you. ❤️</p></div></section>
 <Music/>
 </main>
}
createRoot(document.getElementById('root')).render(<App/>)
