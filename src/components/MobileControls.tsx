import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointer } from 'react';
import './mobile-controls.css';

const directions = ['KeyW','KeyA','KeyS','KeyD'];
const key = (code: string, down: boolean) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
function Hold({code,label}:{code:string;label:string}) {
  const active = useRef<number|null>(null);
  const [pressed,setPressed] = useState(false);
  const release = () => {if(active.current!==null){active.current=null;key(code,false);setPressed(false);}};
  useEffect(()=>{const reset=()=>release();window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);return()=>{window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);key(code,false);};},[code]);
  return <button type="button" aria-label={label} className={'touch-action'+(pressed?' pressed':'')} onPointerDown={e=>{e.preventDefault();if(active.current!==null)return;active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);setPressed(true);key(code,true);}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>{label}</button>;
}
export function MobileControls({onMove}:{onMove:()=>void}) {
  const active=useRef<number|null>(null), held=useRef(new Set<string>());
  const [knob,setKnob]=useState({x:0,y:0});
  const apply=(next:Set<string>)=>{for(const k of directions){if(held.current.has(k)!==next.has(k))key(k,next.has(k));}held.current=next;};
  const release=()=>{active.current=null;apply(new Set());setKnob({x:0,y:0});};
  useEffect(()=>{const reset=()=>release();window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);return()=>{for(const k of directions)key(k,false);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};},[]);
  function update(e:ReactPointer<HTMLDivElement>){
    const r=e.currentTarget.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    const radius=r.width*.34,mag=Math.hypot(dx,dy),factor=mag>radius?radius/mag:1;
    setKnob({x:dx*factor,y:dy*factor});
    const next=new Set<string>();
    if(mag>r.width*.12){
      const a=Math.atan2(dy,dx),sector=(Math.round(a/(Math.PI/4))+8)%8;
      const sectors=[['KeyD'],['KeyD','KeyS'],['KeyS'],['KeyS','KeyA'],['KeyA'],['KeyA','KeyW'],['KeyW'],['KeyW','KeyD']];
      for(const k of sectors[sector])next.add(k);
      onMove();
    }
    apply(next);
  }
  return <div className="touch-controls" aria-label="Controles de jogo">
    <div className="touch-stick" aria-label="Movimento" onPointerDown={e=>{e.preventDefault();if(active.current!==null)return;active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);update(e);}} onPointerMove={e=>{if(active.current===e.pointerId)update(e);}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><div className="touch-knob" style={{transform:'translate('+knob.x+'px,'+knob.y+'px)'}}/></div>
    <div className="touch-buttons"><Hold code="KeyE" label="Usar"/><Hold code="KeyF" label="Carro"/><Hold code="ShiftLeft" label="Correr"/><Hold code="Space" label="Atacar"/><Hold code="KeyR" label="Recarga"/></div>
  </div>;
}
