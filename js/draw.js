/* The orbit map. */
import{S,cam,ctx,bodyPos,moonOffset,orbitPt,sunAU,maxExt,chosen,moonShown,blurred,plutoCentre}from'./state.js';
import{PL,SUN,HALLEY,ALLB}from'./bodies.js';
import{MOON_ORBITS,PLUTO_SHARE}from'./ephemeris.js';
import{SATURN_POLE}from'./places.js';
import{label,writeLabels,CHOSEN}from'./labels.js';
import{clock}from'./clock.js';
import{w2s,turn}from'./camera.js';
import{drawStars,starFade,drawDeep}from'./deep.js';
import{drawPaths,drawCraft}from'./craftmap.js';
import{drawMeasure}from'./measure.js';
import{drawSun,shade,rings,surface}from'./art.js';
import{realness,paint}from'./photo.js';
import{facing}from'./facing.js';
import{rate}from'./clock.js';
import{world}from'./worlds.js';
import{drawProbe}from'./probe.js';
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
if(chosen(HALLEY)){ctx.strokeStyle='rgba(242,194,114,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,r+5,0,6.283);ctx.stroke();}
if(HALLEY.apx*cam.z>18||chosen(HALLEY))label('Halley',s.x,s.y-r-8,NAME,chosen(HALLEY)?CHOSEN:11,{below:2*r+24});}
/* moons that can be clicked this frame */
export let moonHits=[];
/* the real thing, facing the way it does right now with the sun where it is. wp: where it is on the map */
function photo(p,wp,s,r,alpha){const f=facing(p.n,clock.d),v=q=>turn(q.x,q.y,q.z);paint(p,s.x,s.y,r,{pole:v(f.pole),prime:v(f.prime),east:v(f.east)},v({x:-wp.x,y:-wp.y,z:-wp.z}),{alpha,blur:Math.min(1,Math.max(0,Math.abs(rate())*24/world(p).h-1.2))});}
const NAME='rgba(206,214,232,.85)';
function drawMoon(m,wp,ang,behind){if(!moonShown(m))return;const r=m.r*cam.z,clear=m.a*cam.z>(m.far?120:26);if(r<=.55&&!clear&&!chosen(m))return;/* tiny moons show as a dot once they stand clear of their planet */
const o=moonOffset(m);if(turn(o.x,o.y,o.z).d<0!==behind)return;
const at=q=>w2s(wp.x+q.x,wp.y+q.y,wp.z+q.z),P=360/MOON_ORBITS[m.n].n,reach=m.a*cam.z*1.1+20,h=at({x:0,y:0,z:0}),pair=m.n==='Charon';
if(h.x<-reach||h.x>S.W+reach||h.y<-reach||h.y>S.H+reach)return;
/* one lap centred on now, so the line always runs through the moon */
if(clear&&m.a*cam.z<3e4){const lap=(c,k)=>{ctx.beginPath();for(let i=-48;i<=48;i++){const q=moonOffset(m,clock.d+P*i/96),w=w2s(c.x+q.x*k,c.y+q.y*k,c.z+q.z*k);if(i>-48)ctx.lineTo(w.x,w.y);else ctx.moveTo(w.x,w.y);}ctx.stroke();};
ctx.strokeStyle=chosen(m)?'rgba(165,190,240,.4)':'rgba(150,170,215,.13)';ctx.lineWidth=1;
if(pair){const c=plutoCentre(),b=w2s(c.x,c.y,c.z);lap(c,1-PLUTO_SHARE);if(!blurred(m)){lap(c,-PLUTO_SHARE);ctx.strokeStyle='rgba(242,194,114,.6)';ctx.beginPath();ctx.moveTo(b.x-4,b.y);ctx.lineTo(b.x+4,b.y);ctx.moveTo(b.x,b.y-4);ctx.lineTo(b.x,b.y+4);ctx.stroke();}}
else lap(wp,1);}
if(blurred(m)&&!chosen(m))return;
const s=at(o),real=realness(m,r);if(real<1){ctx.fillStyle=m.col;ctx.beginPath();ctx.arc(s.x,s.y,Math.max(r,1),0,6.283);ctx.fill();if(r>1.8)shade(s,r,ang);}if(real)photo(m,{x:wp.x+o.x,y:wp.y+o.y,z:wp.z+o.z},s,r,real);
if(chosen(m)&&!(real&&r>40)){ctx.strokeStyle='rgba(242,194,114,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,r+5,0,6.283);ctx.stroke();}
if(clear){moonHits.push({p:m,x:s.x,y:s.y,r:Math.max(r,8)});label(m.n,s.x,s.y-r-6,'rgba(200,208,226,.7)',chosen(m)?CHOSEN:m.dk/2,{below:2*r+22});}}
/* Saturn's rings lie in its equator, so how open they look depends on where we look from */
function saturnRings(s,r,near){const n=turn(SATURN_POLE.x,SATURN_POLE.y,SATURN_POLE.z),f=n.d<0?1:-1;
rings(s,r,near?0:Math.PI,near?Math.PI:2*Math.PI,Math.abs(n.d),Math.atan2(n.y*f,n.x*f)-Math.PI/2);}
/* how far above its middle the rings reach, so its name can clear them */
const ringTop=r=>{const n=turn(SATURN_POLE.x,SATURN_POLE.y,SATURN_POLE.z);return r*Math.max(1,2.3*Math.sqrt(Math.max(0,1-n.y*n.y)));};
/* where a planet with the right air could have liquid water: 0.95 to 1.67 AU */
function drawZone(){const px=au=>(S.dist==='true'?64*au:64*Math.sqrt(au))*cam.z,o=px(1.67),i=px(.95),c=w2s(0,0,0),ct=Math.max(Math.abs(S.cosT),.004);if(o<12||i>4e4)return;
ctx.save();ctx.translate(c.x,c.y);ctx.scale(1,ct);const g=ctx.createRadialGradient(0,0,i*.94,0,0,o*1.05);g.addColorStop(0,'rgba(110,200,140,0)');g.addColorStop(.12,'rgba(110,200,140,.2)');g.addColorStop(.8,'rgba(110,200,140,.13)');g.addColorStop(1,'rgba(110,200,140,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,o*1.05,0,6.283);ctx.arc(0,0,i*.94,0,6.283,true);ctx.fill();ctx.restore();
if(o>60)label('habitable zone',c.x,c.y+(o+i)/2*ct+4,'rgba(140,215,165,.9)',3);}
/* which way is north, once the view is tilted: from straight above, it points at you */
function drawNorth(ss,sr){if(S.sinT<.17||cam.z>2.5||cam.z<2e-3||S.poster&&!S.poster.names)return;const a=ss.y-sr*1.1-24,b=a-12-46*S.sinT;
ctx.strokeStyle=ctx.fillStyle='rgba(160,185,235,.75)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(ss.x,a);ctx.lineTo(ss.x,b);ctx.stroke();ctx.beginPath();ctx.moveTo(ss.x,b-7);ctx.lineTo(ss.x-4,b+1);ctx.lineTo(ss.x+4,b+1);ctx.fill();
label('north',ss.x,b-13,'rgba(160,185,235,.95)',SUN.d-1);}
export function drawMap(now,dt){const{W,H}=S;moonHits=[];ctx.fillStyle='#05070F';ctx.fillRect(0,0,W,H);drawStars(now,starFade());drawDeep();if(S.zone)drawZone();
if(maxExt()*cam.z>1.5)for(const p of ALLB){ctx.strokeStyle=chosen(p)?'rgba(165,190,240,.42)':(p===HALLEY?'rgba(170,205,230,.18)':'rgba(150,170,215,.16)');ctx.lineWidth=1;strokeOrbit(p);}
drawPaths();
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
const real=realness(p,r);
if(real<1){
if(p.n==='Saturn'&&r>3)saturnRings(s,r,false);
ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.fill();
if(r>15)surface(p,s,r);
if(r>2.5)shade(s,r,ang);
if(p.n==='Saturn'&&r>3)saturnRings(s,r,true);}
if(real)photo(p,wp,s,r,real);
if(p.moons)for(const m of p.moons)drawMoon(m,wp,ang,false);
if(chosen(p)&&!(real&&r>40)){ctx.strokeStyle='rgba(242,194,114,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,r+5,0,6.283);ctx.stroke();}
if(p.apx*cam.z>18||chosen(p))label(p.n,s.x,s.y-(p.n==='Saturn'&&r>8?ringTop(r):r)-8,NAME,chosen(p)?CHOSEN:p.d,{below:2*r+24});}
if(cam.z<2.5&&cam.z>2e-3)label('Sun',ss.x,ss.y-sr*1.1-8,NAME,SUN.d);
drawNorth(ss,sr);drawCraft();drawProbe();drawMeasure(dt);writeLabels();}
