export function createJoystick(elArea, elStick){
  let active = false, startX=0, startY=0, dx=0, dy=0;
  const maxR = elArea.clientWidth*0.5 - 5;

  function start(e){
    active = true;
    const t = e.touches? e.touches[0] : e;
    const rect = elArea.getBoundingClientRect();
    startX = t.clientX - rect.left - rect.width/2;
    startY = t.clientY - rect.top - rect.height/2;
    move(e);
  }
  function move(e){
    if(!active) return;
    const t = e.touches? e.touches[0] : e;
    const rect = elArea.getBoundingClientRect();
    dx = t.clientX - rect.left - rect.width/2;
    dy = t.clientY - rect.top - rect.height/2;
    const mag = Math.hypot(dx,dy) || 1;
    if(mag>maxR){ dx*=maxR/mag; dy*=maxR/mag; }
    elStick.style.transform = \`translate(\${dx}px,\${dy}px)\`;
  }
  function end(){
    active=false; dx=0; dy=0; elStick.style.transform='translate(-50%,-50%)';
  }
  elArea.addEventListener('touchstart', start, {passive:true});
  elArea.addEventListener('touchmove', move, {passive:true});
  elArea.addEventListener('touchend', end, {passive:true});
  elArea.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);

  return {
    getVec(){ return { x: dx/maxR, y: dy/maxR }; }
  };
}
