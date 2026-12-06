import {useEffect,useRef,useState} from "react";
import {amount,metric} from "./types";
import type {Inputs,Model} from "./types";
import {area,check} from "./common";
import {trackEvent} from "./lib/track";
const tau=2*Math.PI;
const decks={
 "What to eat tonight":["Dosa","Noodles","Biryani","Tacos","Homemade pasta","Falafel"],
 "Weekend getaway":["Nature trail","Museum","Lakeside picnic","Nearby old town","Staycation"],
 "Movie genre":["Mystery","Comedy","Drama","Animation","Science fiction"],
 "Team standup order":["Design","Engineering","Support","Product","Operations"]
};
const fromLink=new URLSearchParams(location.search).get("items");
function read(raw:string){
 const rows=raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!rows.length||rows.length>24)throw Error("Enter between 1 and 24 wheel options.");
 return rows.map(line=>{
  const [title,weight="1",...rest]=line.split("|");
  if(rest.length||!title.trim()||title.length>60)throw Error("Use one short option per line, optionally followed by |weight.");
  return {title:title.trim(),weight:amount(weight.trim(),.1,100)};
 });
}
const defaults=decks["What to eat tonight"].join("\n");
function initialItems(){if(fromLink&&fromLink.length<2000){try{read(fromLink);return fromLink;}catch{/* use preset */}}return defaults;}
function Wheel({inputs,update,notify}:{inputs:Inputs;update:(n:Inputs)=>void;notify:(s:string)=>void}){
 const canvas=useRef<HTMLCanvasElement|null>(null),rotation=useRef(0),frame=useRef(0),audio=useRef<AudioContext|null>(null),running=useRef(false);
 const latest=useRef(inputs);latest.current=inputs;
 const [winner,setWinner]=useState(""),[eliminate,setEliminate]=useState(false);
 useEffect(()=>()=>{cancelAnimationFrame(frame.current);if(audio.current)void audio.current.close();},[]);
 function tick(){
  if(inputs.sound!=="true")return;
  try{
   const ctx=audio.current??(audio.current=new AudioContext()),osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
   if(ctx.state==="suspended")void ctx.resume();
   osc.frequency.setValueAtTime(490,now);gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.001,now+.032);
   osc.connect(gain).connect(ctx.destination);osc.start(now);osc.stop(now+.034);
  }catch{/* sound is optional */}
 }
 function paint(angle:number,confetti=false){
  const element=canvas.current,ctx=element?.getContext("2d");
  if(!element||!ctx)return;
  let items:ReturnType<typeof read>;try{items=read(inputs.items);}catch{ctx.clearRect(0,0,560,560);return;}
  const style=getComputedStyle(document.documentElement),accent=style.getPropertyValue("--accent"),ink=style.getPropertyValue("--text-primary"),bg=style.getPropertyValue("--bg-surface"),fg=style.getPropertyValue("--accent-fg");
  const total=items.reduce((n,x)=>n+x.weight,0);let offset=angle;
  ctx.clearRect(0,0,560,560);
  for(const [i,item] of items.entries()){
   const length=item.weight/total*tau;
   ctx.beginPath();ctx.moveTo(280,280);ctx.arc(280,280,240,offset,offset+length);ctx.closePath();
   ctx.globalAlpha=i%2===0?1:.74;ctx.fillStyle=i%2===0?accent:bg;ctx.fill();ctx.globalAlpha=1;
   ctx.strokeStyle=ink;ctx.stroke();
   if(length>.10){
    ctx.save();ctx.translate(280,280);ctx.rotate(offset+length/2);
    ctx.fillStyle=i%2===0?fg:ink;ctx.textAlign="right";ctx.font="600 16px system-ui";ctx.fillText(item.title,218,5,160);
    ctx.restore();
   }
   offset+=length;
  }
  ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(258,15);ctx.lineTo(302,15);ctx.lineTo(280,55);ctx.fill();
  if(confetti){for(let i=0;i<36;i++){const a=i*2.39996,r=75+(i*57)%196;ctx.fillStyle=i%2?accent:ink;ctx.fillRect(280+r*Math.cos(a),280+r*Math.sin(a),4,9);}}
 }
 useEffect(()=>{if(!running.current)paint(rotation.current);},[inputs.items]);
 function spin(){
  if(running.current)return;
  let items:ReturnType<typeof read>;try{items=read(inputs.items);}catch(e){notify(String(e));return;}
  const total=items.reduce((s,x)=>s+x.weight,0),pick=Math.random()*total;
  let lo=0,chosen=0;
  for(let i=0;i<items.length;i++){if(pick<lo+items[i].weight){chosen=i;break;}lo+=items[i].weight;}
  const mid=(lo+items[chosen].weight/2)/total*tau,from=rotation.current,target=-Math.PI/2-mid;
  const delta=tau*5+((target-from)%tau+tau)%tau,start=performance.now();
  let last=-1;setWinner("");setEliminate(false);running.current=true;tick();
  const step=(now:number)=>{
   const p=Math.min(1,(now-start)/3600),current=from+delta*(1-(1-p)**3),peg=Math.floor(current/(tau/24));
   if(peg!==last){last=peg;if(p>.12)tick();}
   paint(current,p===1);
   if(p<1)frame.current=requestAnimationFrame(step);else{
    rotation.current=current%tau;running.current=false;setWinner(items[chosen].title);trackEvent("activate");
    if(inputs.eliminate==="true"&&items.length>1&&latest.current.items===inputs.items){update({...latest.current,items:items.filter((_,i)=>i!==chosen).map(x=>x.title+"|"+x.weight).join("\n")});setEliminate(true);}
   }
  };
  frame.current=requestAnimationFrame(step);
 }
 const share=async()=>{try{read(inputs.items);const url=new URL(location.href);url.searchParams.set("items",inputs.items);await navigator.clipboard.writeText(url.href);notify("Wheel link copied.");trackEvent("share");}catch{notify("Check the options and clipboard permissions.");}};
 return <section className="bench-label"><canvas className="bench-chart" ref={canvas} width="560" height="560" style={{width:"100%"}} aria-label="Weighted decision wheel"/>
  <div className="tool-actions"><button type="button" className="ui-btn-primary" onClick={spin}>Spin wheel</button><button type="button" className="button-outline" onClick={()=>void share()}>Copy wheel link</button></div>
  {winner&&<p role="status"><strong>{winner}</strong>{eliminate?" · removed for the next spin":""}</p>}</section>;
}
export const model:Model={initial:{items:initialItems(),eliminate:"false",sound:"false"},extra:Wheel,
 presets:Object.fromEntries(Object.entries(decks).map(([name,items])=>[name,{items:items.join("\n")}])),
 fields:[area("items","Options, one per line · optional |weight",1900),check("eliminate","Eliminate winner after spin"),check("sound","Wheel ticks")],
 run(v){const items=read(v.items),sum=items.reduce((n,x)=>n+x.weight,0);
  return{metrics:[metric("Wheel options",items.length),metric("Total weight",sum)],table:{headers:["Option","Selection chance"],rows:items.map(x=>[x.title,Intl.NumberFormat("en",{style:"percent",maximumFractionDigits:1}).format(x.weight/sum)])}};}
};
