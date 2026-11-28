import { clamp, intersects, formatScore, approach, isPressed } from "./game-core.mjs";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d", { alpha: false });
const $ = id => document.getElementById(id);
const ui = {
  overlay:$("overlay"), end:$("endPanel"), score:$("score"), best:$("best"),
  distance:$("distance"), distanceFill:$("distanceFill"), health:$("healthFill"),
  healthText:$("healthText"), oxygen:$("oxygenFill"), oxygenText:$("oxygenText"),
  objective:$("objectiveText"), toast:$("toast")
};
const W = { width:0, height:0, dpr:1 };
let state = "ready", lastTime = 0, elapsed = 0, distance = 4200, score = 0;
let health = 100, oxygen = 100, shake = 0, flash = 0, spawnTimer = 0, cellTimer = 4;
let best = Number(localStorage.getItem("redlineMarsBest") || 0);
let muted = false, audio = null, audioReady = false;
let player, enemies = [], cells = [], particles = [], stars = [], rocks = [], keys = {};
const groundY = () => W.height * .82;
ui.best.textContent = formatScore(best);

function resize(){
  const rect = canvas.getBoundingClientRect();
  W.width = Math.max(320, rect.width); W.height = Math.max(480, rect.height);
  W.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(W.width * W.dpr); canvas.height = Math.floor(W.height * W.dpr);
  ctx.setTransform(W.dpr,0,0,W.dpr,0,0);
  seedScenery();
}
function seedScenery(){
  stars = Array.from({length:100},()=>({x:Math.random()*W.width,y:Math.random()*W.height*.57,r:Math.random()*1.3+.25,a:Math.random()*.6+.2}));
  rocks = Array.from({length:22},(_,i)=>({x:i*W.width/12+Math.random()*100,y:groundY()+Math.random()*55,size:Math.random()*38+8,depth:Math.random()*.7+.3}));
}
function reset(){
  state="playing"; elapsed=0; distance=4200; score=0; health=100; oxygen=100; shake=0; flash=0; spawnTimer=1.8; cellTimer=4;
  enemies=[];cells=[];particles=[];
  player={x:W.width*.22,y:groundY()-58,w:36,h:58,vy:0,vx:0,grounded:true,boost:0,invuln:0,anim:0};
  ui.overlay.classList.add("hidden");ui.end.classList.add("hidden");$("pauseBtn").textContent="Ⅱ";
  toast("RUN STARTED // EXTRACTION 4.2 KM");
  updateHud();
}
function toast(message){
  ui.toast.textContent=message;ui.toast.classList.add("show");
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>ui.toast.classList.remove("show"),1500);
}
function unlockAudio(){
  if(audioReady)return;
  try{audio=new (window.AudioContext||window.webkitAudioContext)();audioReady=true;}catch{}
}
function tone(freq=440,duration=.12,type="sine",volume=.035){
  if(muted||!audioReady)return;
  const osc=audio.createOscillator(), gain=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,audio.currentTime);
  gain.gain.setValueAtTime(volume,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);
}
function burst(x,y,color,count=12,power=180){
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=Math.random()*power+35;
    particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35+Math.random()*.55,max:.9,size:Math.random()*3+1,color});}
}
function spawnEnemy(){
  const type=Math.random()<.68?"crawler":"drone";
  const y=type==="drone"?groundY()-105-Math.random()*100:groundY()-38;
  enemies.push({type,x:W.width+50,y,w:type==="drone"?40:45,h:type==="drone"?32:31,speed:(type==="drone"?180:230)+Math.min(elapsed*3,100),phase:Math.random()*6.28,hit:false});
}
function spawnCell(){
  const y=groundY()-90-Math.random()*115;
  cells.push({x:W.width+30,y,w:22,h:28,phase:Math.random()*6.28});
}
function hurt(){
  if(player.invuln>0)return;
  health=Math.max(0,health-22);player.invuln=1.25;shake=13;flash=.18;
  burst(player.x+20,player.y+25,"#ff6b3d",20,230);tone(110,.25,"sawtooth",.05);
  toast("SUIT IMPACT // INTEGRITY REDUCED");
  if(health<=0)finish(false);
}
function finish(win){
  state=win?"won":"over";
  if(score>best){best=score;localStorage.setItem("redlineMarsBest",String(best));ui.best.textContent=formatScore(best);}
  $("endKicker").textContent=win?"BEACON ACQUIRED":"SIGNAL LOST";
  $("endTitle").innerHTML=win?"MISSION<br><em>COMPLETE</em>":"MISSION<br><em>FAILED</em>";
  $("endCopy").textContent=win?"You made it out of the canyon. Astra Corps has your signal.":"The red planet keeps its secrets. Another run is waiting.";
  $("finalScore").textContent=formatScore(score);ui.end.classList.remove("hidden");
  tone(win?880:95,.65,win?"sine":"triangle",.06);
}
function updateHud(){
  ui.score.textContent=formatScore(score);ui.distance.textContent=Math.max(0,Math.ceil(distance)).toLocaleString("en-US");
  ui.distanceFill.style.width=`${100-distance/4200*100}%`;
  ui.health.style.width=health+"%";ui.healthText.textContent=health+"%";
  ui.oxygen.style.width=oxygen+"%";ui.oxygenText.textContent=Math.ceil(oxygen)+"%";
}
function update(dt){
  elapsed+=dt;distance=Math.max(0,distance-(player.boost>0?118:82)*dt);
  score+=Math.floor(dt*24)+(player.boost>0?Math.floor(dt*12):0);
  oxygen=Math.max(0,oxygen-dt*(player.boost>0?2.4:.75));
  if(oxygen<=0){health=Math.max(0,health-dt*9);if(health<=0){finish(false);return;}}
  const left=isPressed(keys,"ArrowLeft","a","A","left"), right=isPressed(keys,"ArrowRight","d","D","right");
  const boost=isPressed(keys,"Shift","shift","boost");
  player.vx=approach(player.vx,(right?260:0)-(left?260:0),dt*1050);
  player.x=clamp(player.x+player.vx*dt,12,W.width-player.w-12);
  player.anim+=dt*(Math.abs(player.vx)>5?13:4);
  if(isPressed(keys,"Space","ArrowUp","w","W","jump")&&player.grounded){player.vy=-590;player.grounded=false;burst(player.x+18,groundY()-8,"#d8c5a6",8,100);tone(260,.1,"triangle");keys.Space=false;keys.ArrowUp=false;keys.w=false;keys.W=false;keys.jump=false;}
  player.boost=boost?Math.min(1,player.boost+dt*3):Math.max(0,player.boost-dt*2.5);
  if(player.boost>0&&Math.random()<.85)particles.push({x:player.x+3,y:player.y+43,vx:-120-Math.random()*150,vy:(Math.random()-.5)*80,life:.25,max:.25,size:Math.random()*4+2,color:"#70e8e0"});
  player.vy+=1450*dt;player.y+=player.vy*dt;
  if(player.y+player.h>=groundY()){player.y=groundY()-player.h;player.vy=0;player.grounded=true;}
  player.invuln=Math.max(0,player.invuln-dt);
  spawnTimer-=dt;if(spawnTimer<=0){spawnEnemy();spawnTimer=Math.max(.72,1.75-elapsed*.008)+Math.random()*.55;}
  cellTimer-=dt;if(cellTimer<=0){spawnCell();cellTimer=5+Math.random()*3;}
  enemies.forEach(e=>{e.x-=(e.speed+(player.boost?45:0))*dt;e.phase+=dt*4;if(e.type==="drone")e.y+=Math.sin(e.phase)*.7;});
  enemies=enemies.filter(e=>e.x>-80);
  cells.forEach(c=>{c.x-=155*dt;c.phase+=dt*3;});
  cells=cells.filter(c=>c.x>-40);
  const pbox={x:player.x+7,y:player.y+7,w:player.w-14,h:player.h-9};
  for(const e of enemies){if(intersects(pbox,{x:e.x+6,y:e.y+5,w:e.w-12,h:e.h-7})){e.x=-100;hurt();}}
  for(const c of cells){if(!c.taken&&intersects(pbox,c)){c.taken=true;oxygen=clamp(oxygen+23,0,100);score+=250;burst(c.x,c.y,"#70e8e0",18,150);tone(740,.16,"sine");toast("O₂ CELL SECURED +250");}}
  cells=cells.filter(c=>!c.taken);
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.1,dt);p.vy+=220*dt;p.life-=dt;}
  particles=particles.filter(p=>p.life>0);
  shake=Math.max(0,shake-dt*25);flash=Math.max(0,flash-dt);
  if(distance<=0){score+=1000;finish(true);return;}
  updateHud();
}
function polygon(points,fill,stroke=null,width=1){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function drawBackground(t){
  const sky=ctx.createLinearGradient(0,0,0,W.height);sky.addColorStop(0,"#101b2a");sky.addColorStop(.48,"#49313a");sky.addColorStop(1,"#b65b39");ctx.fillStyle=sky;ctx.fillRect(0,0,W.width,W.height);
  const sunX=W.width*.77,sunY=W.height*.34,rad=W.height*.19;
  const glow=ctx.createRadialGradient(sunX,sunY,5,sunX,sunY,rad*1.6);glow.addColorStop(0,"rgba(255,164,103,.5)");glow.addColorStop(1,"rgba(255,117,67,0)");ctx.fillStyle=glow;ctx.fillRect(sunX-rad*2,sunY-rad*2,rad*4,rad*4);
  ctx.beginPath();ctx.arc(sunX,sunY,rad,0,Math.PI*2);ctx.fillStyle="#e98760";ctx.fill();
  ctx.save();ctx.globalAlpha=.35;for(const s of stars){ctx.globalAlpha=s.a*(.6+.4*Math.sin(t*1.3+s.x));ctx.fillStyle="#e9f2f2";ctx.fillRect(s.x,s.y,s.r,s.r);}ctx.restore();
  // distant canyon silhouettes
  const par=t*18;
  polygon([[-100,W.height*.65],[W.width*.08,W.height*.43],[W.width*.2,W.height*.58],[W.width*.36,W.height*.38],[W.width*.52,W.height*.6],[W.width*.72,W.height*.4],[W.width*1.1,W.height*.62],[W.width+100,W.height*.76],[W.width+100,W.height],[ -100,W.height]],"#482d32");
  ctx.save();ctx.translate(-(par*.35%W.width),0);
  for(let k=0;k<2;k++){polygon([[0,W.height*.73],[W.width*.12,W.height*.58],[W.width*.23,W.height*.71],[W.width*.4,W.height*.52],[W.width*.57,W.height*.7],[W.width*.74,W.height*.54],[W.width*.94,W.height*.72],[W.width*1.1,W.height*.63],[W.width*1.1,W.height],[0,W.height]],"#6d3b39");ctx.translate(W.width,0);}ctx.restore();
  const g=groundY();const floor=ctx.createLinearGradient(0,g,0,W.height);floor.addColorStop(0,"#a94f37");floor.addColorStop(1,"#321d22");ctx.fillStyle=floor;ctx.fillRect(0,g,W.width,W.height-g);
  ctx.strokeStyle="rgba(255,185,132,.18)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,g);ctx.lineTo(W.width,g);ctx.stroke();
  for(const r of rocks){let x=(r.x-(t*45*r.depth)%(W.width+100)+W.width+100)%(W.width+100)-40;ctx.fillStyle=`rgba(44,24,26,${.25+r.depth*.35})`;ctx.beginPath();ctx.ellipse(x,r.y,r.size,r.size*.28,0,0,Math.PI*2);ctx.fill();}
  // ground streaks
  ctx.strokeStyle="rgba(255,195,150,.12)";for(let i=0;i<22;i++){let x=((i*103-t*210)%(W.width+120)+W.width+120)%(W.width+120)-60;let y=g+14+(i*17%Math.max(20,W.height-g-18));ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+18+i%30,y-1);ctx.stroke();}
}
function drawAstronaut(t){
  const p=player,blink=p.invuln>0&&Math.floor(t*18)%2===0;if(blink)return;
  const run=Math.sin(p.anim)*5, x=p.x,y=p.y;
  ctx.save();ctx.translate(x,y);
  // shadow + jetpack
  ctx.fillStyle="rgba(12,9,12,.42)";ctx.beginPath();ctx.ellipse(18,p.h+5,27,7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#667780";ctx.fillRect(-3,17,12,26);ctx.fillStyle="#9caeb0";ctx.fillRect(-1,20,8,19);
  if(p.boost>0){ctx.globalAlpha=.8;polygon([[0,39],[-7,61+Math.random()*9],[6,45]],"#70e8e0");polygon([[5,40],[6,58+Math.random()*7],[11,43]],"#ff9a56");ctx.globalAlpha=1;}
  // legs
  ctx.strokeStyle="#d5d6ce";ctx.lineWidth=8;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(15,42);ctx.lineTo(12+run,54);ctx.lineTo(8-run,57);ctx.stroke();
  ctx.beginPath();ctx.moveTo(24,42);ctx.lineTo(26-run,53);ctx.lineTo(31+run,57);ctx.stroke();
  ctx.strokeStyle="#29343b";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(8-run,57);ctx.lineTo(2-run,57);ctx.moveTo(31+run,57);ctx.lineTo(36+run,57);ctx.stroke();
  // torso suit
  ctx.fillStyle="#e8e5d9";ctx.strokeStyle="#9ca9a8";ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(7,18,23,28,6);ctx.fill();ctx.stroke();
  ctx.fillStyle="#e45f3f";ctx.fillRect(9,28,19,5);ctx.fillStyle="#27343c";ctx.fillRect(16,21,7,5);ctx.fillStyle="#70e8e0";ctx.fillRect(18,22,3,2);
  // arm swing
  ctx.strokeStyle="#d9d8ce";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(10,23);ctx.lineTo(3,34+run);ctx.stroke();ctx.beginPath();ctx.moveTo(28,23);ctx.lineTo(34,33-run);ctx.stroke();
  // helmet
  ctx.fillStyle="#e7e4da";ctx.beginPath();ctx.arc(19,12,14,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#8d9a9d";ctx.lineWidth=2;ctx.stroke();
  const visor=ctx.createLinearGradient(8,3,28,22);visor.addColorStop(0,"#9cece4");visor.addColorStop(.45,"#193e51");visor.addColorStop(1,"#08131d");
  ctx.fillStyle=visor;ctx.beginPath();ctx.ellipse(20,12,10,8.5,-.12,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.65)";ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(14,7);ctx.lineTo(20,5);ctx.stroke();
  ctx.restore();
}
function drawEnemy(e,t){
  ctx.save();ctx.translate(e.x,e.y);
  if(e.type==="crawler"){
    ctx.shadowColor="#ff583d";ctx.shadowBlur=13;ctx.fillStyle="#342329";ctx.strokeStyle="#d85b43";ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(22,15,20,12,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
    for(let i=0;i<4;i++){const leg=Math.sin(t*13+i)*5;ctx.strokeStyle="#8d4940";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(8+i*9,20);ctx.lineTo(4+i*9,27+leg);ctx.lineTo(i*10+2,29+leg);ctx.stroke();}
    ctx.fillStyle="#ffb17c";ctx.shadowColor="#ff5a3e";ctx.shadowBlur=9;ctx.fillRect(9,11,5,3);ctx.fillRect(29,11,5,3);
  }else{
    ctx.shadowColor="#70e8e0";ctx.shadowBlur=17;ctx.fillStyle="#1c3941";ctx.strokeStyle="#70e8e0";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(39,14);ctx.lineTo(31,28);ctx.lineTo(9,28);ctx.lineTo(1,14);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;
    ctx.fillStyle="#ff6b3d";ctx.beginPath();ctx.arc(20,14,5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(112,232,224,.55)";ctx.beginPath();ctx.moveTo(3,14);ctx.lineTo(-7,20);ctx.moveTo(37,14);ctx.lineTo(47,20);ctx.stroke();
  }
  ctx.restore();
}
function drawCell(c,t){
  ctx.save();ctx.translate(c.x,c.y+Math.sin(c.phase)*5);ctx.shadowColor="#70e8e0";ctx.shadowBlur=18;
  ctx.fillStyle="#12383b";ctx.strokeStyle="#70e8e0";ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(2,4,18,23,4);ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;ctx.fillStyle="#b8fff1";ctx.fillRect(8,9,6,12);ctx.fillStyle="#70e8e0";ctx.fillRect(5,0,12,5);ctx.restore();
}
function render(t){
  ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  drawBackground(t);
  for(const c of cells)drawCell(c,t);
  for(const e of enemies)drawEnemy(e,t);
  if(player)drawAstronaut(t);
  for(const p of particles){ctx.globalAlpha=clamp(p.life/(p.max||1),0,1);ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;ctx.shadowBlur=0;
  // extraction beacon
  const bx=W.width*.93,by=groundY()-85;
  ctx.globalAlpha=.55+.25*Math.sin(t*4);ctx.strokeStyle="#70e8e0";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx,by-80);ctx.lineTo(bx,groundY());ctx.stroke();ctx.beginPath();ctx.arc(bx,by-80,8,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  ctx.restore();
  if(flash>0){ctx.fillStyle=`rgba(255,83,50,${flash*1.5})`;ctx.fillRect(0,0,W.width,W.height);}
}
function frame(now){
  const dt=Math.min((now-lastTime)/1000||0,.033);lastTime=now;
  if(state==="playing")update(dt);
  render(now/1000);
  requestAnimationFrame(frame);
}
function togglePause(){
  if(state==="playing"){state="paused";$("pauseBtn").textContent="▶";toast("MISSION PAUSED");}
  else if(state==="paused"){state="playing";$("pauseBtn").textContent="Ⅱ";lastTime=performance.now();}
}
$("startBtn").addEventListener("click",()=>{unlockAudio();reset();});
$("retryBtn").addEventListener("click",()=>{unlockAudio();reset();});
$("pauseBtn").addEventListener("click",()=>{if(state==="playing"||state==="paused")togglePause();});
$("soundBtn").addEventListener("click",()=>{muted=!muted;$("soundBtn").textContent=muted?"×":"♫";toast(muted?"AUDIO MUTED":"AUDIO ENABLED");if(!muted){unlockAudio();tone(520,.1);}});
window.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();keys[e.key]=true;if(e.key==="Escape")togglePause();if(state==="ready"&&e.key==="Enter"){$("startBtn").click();}});
window.addEventListener("keyup",e=>{keys[e.key]=false;});
document.querySelectorAll("[data-control]").forEach(btn=>{
  const name=btn.dataset.control;
  const down=e=>{e.preventDefault();keys[name]=true;if(name==="jump")keys.jump=true;};
  const up=e=>{e.preventDefault();keys[name]=false;};
  btn.addEventListener("pointerdown",down);btn.addEventListener("pointerup",up);btn.addEventListener("pointercancel",up);btn.addEventListener("pointerleave",up);
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="playing")togglePause();});
window.addEventListener("resize",resize);
resize();player={x:W.width*.22,y:groundY()-58,w:36,h:58,vy:0,vx:0,grounded:true,boost:0,invuln:0,anim:0};
requestAnimationFrame(frame);
