/* The orbit map. */
import{S,cam,ctx,bodyPos,moonOffset,orbitPt,sunAU,maxExt}from'./state.js';
import{PL,SUN,HALLEY,ALLB}from'./bodies.js';
import{MOON_ORBITS}from'./ephemeris.js';
import{SATURN_POLE}from'./places.js';
import{label,writeLabels,CHOSEN}from'./labels.js';
import{clock,rate}from'./clock.js';
import{w2s,turn}from'./camera.js';
import{drawStars,starFade,drawDeep}from'./deep.js';
import{drawSun,shade,rings,surface}from'./art.js';
const BELT=[];for(let i=0;i<650;i++){const au=2.1+Math.random()*1.2;BELT.push({au:au,th:Math.random()*6.283,per:Math.pow(au,1.5),up:(Math.random()-.5)*.3,s:Math.random()*1.1+.5,al:.12+Math.random()*.33});}
const minR=()=>S.unified?.5:1.6-1.1*S.sizeS;
/* Stroke an orbit, splitting only the on-screen arcs until they sit within .2px of the true curve. */
function strokeOrbit(b){const{W,H}=S,R=b.apx*cam.z,at=E=>{const o=orbitPt(b,E);return w2s(o.x,o.y,o.z);};let pen=false;
function arc(E0,a,E1,c){const dE=E1-E0,sag=R*dE*dE/8,m=sag+4;
if(Math.max(a.x,c.x)<-m||Math.min(a.x,c.x)>W+m||Math.max(a.y,c.y)<-m||Math.min(a.y,c.y)>H+m){pen=false;return;}
if(sag>.2&&dE>1e-9){const Em=(E0+E1)/2,p=at(Em);arc(E0,a,Em,p);arc(Em,p,E1,c);return;}
if(!pen)ctx.moveTo(a.x,a.y);ctx.lineTo(c.x,c.y);pen=true;}
ctx.beginPath();const N=48;let a=at(0);for(let k=1;k<=N;k++){const c=at(k/N*2*Math.PI);arc((k-1)/N*2*Math.PI,a,k/N*2*Math.PI,c);a=c;}ctx.stroke();}
function drawComet(wp){if(cam.z<5e-4)return;const s=w2s(wp.x,wp.y,wp.z),so=w2s(0,0,0),rau=sunAU(HALLEY),r=Math.max(HALLEY.vr*cam.z,1.3);
if(rau<6.5){let dx=s.x-so.x,dy=s.y-so.y;const dl=Math.hypot(dx,dy)||1;dx/=dl;dy/=dl;const L=Math.min(85,110/Math.max(rau,.45)),al=Math.min(.75,1.3/Math.max(rau,.5)),g=ctx.createLinearGradient(s.x,s.y,s.x+dx*L,s.y+dy*L);g.addColorStop(0,'rgba(175,215,255,'+al+')');g.addColorStop(1,'rgba(175,215,255,0)');ctx.strokeStyle=g;ctx.lineWidth=Math.max(r*1.1,2);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+dx*L,s.y+dy*L);ctx.stroke();ctx.lineCap='butt';}
ctx.fillStyle='#DCEAF8';ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.fill();
if(S.sel===HALLEY){ctx.strokeStyle='rgba(242,194,114,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,r+5,0,6.283);ctx.stroke();}
if(HALLEY.apx*cam.z>18||S.sel===HALLEY)label('Halley',s.x,s.y-r-8,NAME,S.sel===HALLEY?CHOSEN:11,{below:2*r+24});}
/* moons that can be clicked this frame */
export let moonHits=[];
const NAME='rgba(206,214,232,.85)';
function drawMoon(m,wp,ang,behind){const r=m.r*cam.z,clear=m.a*cam.z>22;if(r<=.55&&!clear)return;/* tiny moons show as a dot once they stand clear of their planet */
const o=moonOffset(m);if(turn(o.x,o.y,o.z).d<0!==behind)return;
const at=q=>w2s(wp.x+q.x,wp.y+q.y,wp.z+q.z),P=360/MOON_ORBITS[m.n].n;
/* one lap centred on now, so the line always runs through the moon */
if(clear){ctx.strokeStyle='rgba(150,170,215,.13)';ctx.lineWidth=1;ctx.beginPath();for(let k=-48;k<=48;k++){const q=at(moonOffset(m,clock.d+P*k/96));if(k>-48)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.stroke();}
if(Math.abs(rate())/60>P/3&&S.sel!==m)return;/* too fast to follow: it would only flicker */
const s=at(o);ctx.fillStyle=m.col;ctx.beginPath();ctx.arc(s.x,s.y,Math.max(r,1),0,6.283);ctx.fill();if(r>1.8)shade(s,r,ang);
if(S.sel===m){ctx.strokeStyle='rgba(242,194,114,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,r+5,0,6.283);ctx.stroke();}
if(clear){moonHits.push({p:m,x:s.x,y:s.y,r:Math.max(r,8)});label(m.n,s.x,s.y-r-6,'rgba(200,208,226,.7)',S.sel===m?CHOSEN:m.dk/2,{below:2*r+22});}}
/* Saturn's rings lie in its equator, so how open they look depends on where we look from */
function saturnRings(s,r,near){const n=turn(SATURN_POLE.x,SATURN_POLE.y,SATURN_POLE.z),f=n.d<0?1:-1;
rings(s,r,near?0:Math.PI,near?Math.PI:2*Math.PI,Math.abs(n.d),Math.atan2(n.y*f,n.x*f)-Math.PI/2);}
export function drawMap(now){const{W,H}=S;moonHits=[];ctx.fillStyle='#05070F';ctx.fillRect(0,0,W,H);drawStars(now,starFade());drawDeep();
if(maxExt()*cam.z>1.5)for(const p of ALLB){ctx.strokeStyle=S.sel===p?'rgba(165,190,240,.42)':(p===HALLEY?'rgba(170,205,230,.18)':'rgba(150,170,215,.16)');ctx.lineWidth=1;strokeOrbit(p);}
const yr=clock.d/365.25;ctx.fillStyle='#9aa0b4';if(cam.z>2e-3)for(const b of BELT){const a=b.th+6.283*yr/b.per,br=S.dist==='true'?64*b.au:64*Math.sqrt(b.au),s=w2s(br*Math.cos(a),-br*Math.sin(a),br*b.up*Math.sin(a+b.up*40));if(s.x<-4||s.x>W+4||s.y<-4||s.y>H+4)continue;ctx.globalAlpha=b.al;const sz=Math.max(b.s*Math.min(cam.z,2),.6);ctx.fillRect(s.x,s.y,sz,sz);}ctx.globalAlpha=1;
const ss=w2s(0,0,0),sr=Math.max(SUN.vr*cam.z,cam.z<1e-4?1.7:5);
ctx.textAlign='center';
const list=[{zd:0,sun:true}];
for(const p of PL){const wp=bodyPos(p);list.push({zd:turn(wp.x,wp.y,wp.z).d,p:p,wp:wp});}
const hw=bodyPos(HALLEY);list.push({zd:turn(hw.x,hw.y,hw.z).d,c:true,wp:hw});
list.sort((a,b)=>a.zd-b.zd);
for(const it of list){
if(it.sun){drawSun(ss,sr);continue;}
if(it.c){drawComet(it.wp);continue;}
const p=it.p,wp=it.wp;if(cam.z<5e-4&&p.vr*cam.z<.25)continue;const s=w2s(wp.x,wp.y,wp.z),r=Math.max(p.vr*cam.z,minR());const ang=Math.atan2(s.y-ss.y,s.x-ss.x),off=s.x<-r-300||s.x>W+r+300||s.y<-r-300||s.y>H+r+300;
/* a moon can be in view when its planet isn't */
if(p.moons)for(const m of p.moons)drawMoon(m,wp,ang,true);
if(off){if(p.moons)for(const m of p.moons)drawMoon(m,wp,ang,false);continue;}
if(p.n==='Saturn'&&r>3)saturnRings(s,r,false);
ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.fill();
if(r>15)surface(p,s,r);
if(r>2.5)shade(s,r,ang);
if(p.n==='Saturn'&&r>3)saturnRings(s,r,true);
if(p.moons)for(const m of p.moons)drawMoon(m,wp,ang,false);
if(S.sel===p){ctx.strokeStyle='rgba(242,194,114,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,r+5,0,6.283);ctx.stroke();}
if(p.apx*cam.z>18||S.sel===p)label(p.n,s.x,s.y-r-8,NAME,S.sel===p?CHOSEN:p.d,{below:2*r+24});}
if(cam.z<2.5&&cam.z>2e-3)label('Sun',ss.x,ss.y-sr*1.1-8,NAME,SUN.d);
writeLabels();}
