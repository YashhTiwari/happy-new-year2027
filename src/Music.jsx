import {useEffect,useRef,useState} from 'react'
// Official YouTube embed; one player for the whole visit
const ID='JgDNFQ2RaLQ'
export default function Music(){
 const host=useRef(),yt=useRef(),timer=useRef()
 const [ready,setReady]=useState(false),[entered,setEntered]=useState(false),[on,setOn]=useState(false),[muted,setMuted]=useState(false),[vol,setVol]=useState(60),[failed,setFailed]=useState(false)
 useEffect(()=>{
  const make=()=>{if(yt.current||!host.current)return
   const el=host.current.appendChild(document.createElement('div'))
   yt.current=new YT.Player(el,{width:200,height:200,videoId:ID,playerVars:{playsinline:1,loop:1,playlist:ID,rel:0},
    events:{onReady:()=>setReady(true),onStateChange:e=>setOn(e.data===1),onError:()=>setFailed(true)}})}
  if(window.YT?.Player)make()
  else{window.onYouTubeIframeAPIReady=make;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>setFailed(true);document.head.append(s)}
  return()=>{clearInterval(timer.current);yt.current?.destroy?.();yt.current=null}
 },[])
 const fade=(to,done)=>{clearInterval(timer.current);let v=yt.current.getVolume()
  timer.current=setInterval(()=>{v+=Math.sign(to-v)*Math.min(4,Math.abs(to-v));yt.current.setVolume(v);if(v===to){clearInterval(timer.current);done?.()}},50)}
 const play=()=>{yt.current.setVolume(0);yt.current.playVideo();fade(vol)}
 return <>
  {!entered&&<div className="gate">
   <button disabled={!ready} onClick={()=>{setEntered(true);play()}}>{ready?'Enter the experience 🎵':'Loading music…'}</button>
   <button className="quiet" onClick={()=>setEntered(true)}>Continue without music</button></div>}
  <aside className={'player'+(entered?'':' away')} aria-label="Music player">
   <div ref={host}/>
   <p><small>NOW PLAYING</small>Sapphire — Ed Sheeran</p>
   {failed?<p>The video couldn’t load here.</p>:<div>
    <button disabled={!ready} onClick={()=>on?fade(0,()=>yt.current.pauseVideo()):play()}>{on?'Pause':'Play'}</button>
    <button disabled={!ready} onClick={()=>{muted?yt.current.unMute():yt.current.mute();setMuted(!muted)}}>{muted?'Unmute':'Mute'}</button>
    <span className={'bars'+(on&&!muted?' go':'')} aria-hidden="true"><i/><i/><i/><i/></span>
    <input type="range" aria-label="Volume" value={vol} onChange={e=>{clearInterval(timer.current);setVol(+e.target.value);yt.current?.setVolume?.(+e.target.value)}}/>
   </div>}
  </aside></>
}
