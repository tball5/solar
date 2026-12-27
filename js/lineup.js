/* True size view: every body side by side at one scale. */
import{S,ctx}from'./state.js';
import{PL,SUN}from'./bodies.js';
import{freeH,phone}from'./camera.js';
import{drawStars}from'./deep.js';
import{rings,surface,shade}from'./art.js';
import{realness,paint,posed,SIDE}from'./photo.js';
import{world}from'./worlds.js';
export let trueHits=[];export const tc={x:0,y:0,z:1};let tgoal=null;const K=110/142984;
function layoutTrue(){const items=[];let x=150;for(const p of PL){const pr=Math.max(p.d/2*K,1.2),slot=Math.max(pr,4);x+=slot;items.push({p:p,x:x,pr:pr});x+=slot+36;}return{items:items,width:x,sunCx:-SUN.d/2*K+96,sunR:SUN.d/2*K};}
const TL=layoutTrue();
const FACE={Earth:-.3,Mars:1.2,Jupiter:.9}; /* which side to show: Africa, the great canyon, the Red Spot */
export function fitTrue(){const{W,H,VX,VY}=S;tgoal=null;tc.z=Math.min(1.6,(W-24)/TL.width);tc.x=TL.width/2;tc.y=0;}
export function centerTrue(p){const{W,H,VX,VY}=S;if(p===SUN){tgoal={x:TL.sunCx,y:0,z:Math.max(.15,Math.min(W,freeH())*.42/TL.sunR)};return;}
const it=TL.items.find(i=>i.p===p);if(it)tgoal={x:it.x,y:0,z:Math.min(40,Math.min(W,freeH())*.2/it.pr)};}
export function setZoomT(nz,mx,my){const{W,H,VX,VY}=S;tgoal=null;nz=Math.min(40,Math.max(.15,nz));const wx=(mx-VX)/tc.z+tc.x,wy=(my-VY)/tc.z+tc.y;tc.x=wx-(mx-VX)/nz;tc.y=wy-(my-VY)/nz;tc.z=nz;}
export function drawTrue(now){const{W,H,VX,VY}=S;ctx.fillStyle='#05070F';ctx.fillRect(0,0,W,H);drawStars(now);
const z=tc.z,y0=(0-tc.y)*z+VY;
const scx=(TL.sunCx-tc.x)*z+VX,sR=TL.sunR*z;
if(scx+sR*1.06>0&&scx-sR*1.06<W){const g=ctx.createRadialGradient(scx,y0,sR*.85,scx,y0,sR*1.06);g.addColorStop(0,'#FFCF7A');g.addColorStop(.85,'#FFC468');g.addColorStop(1,'rgba(255,170,80,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(scx,y0,sR*1.06,0,6.283);ctx.fill();}
const plain=S.poster&&!S.poster.names;ctx.textAlign='left';ctx.fillStyle='rgba(206,214,232,.85)';ctx.font='12px "IBM Plex Mono",monospace';/* a saved picture has it beside the sun, not across it */
if(!plain){const ty=S.poster?26:S.headH+18,up=y0-ty;ctx.fillText('Sun \u00b7 1,392,700 km',S.poster?Math.max(26,scx+Math.sqrt(Math.max(0,sR*sR*1.12-up*up))+12):14,ty);}
ctx.textAlign='center';trueHits=[];const ends=[]; /* how far right each row of names reaches */
for(const it of TL.items){const p=it.p,r=Math.max(it.pr*z,1),s={x:(it.x-tc.x)*z+VX,y:y0};
if(s.x<-r-90||s.x>W+r+90)continue;
const real=realness(p,r);
if(real<1){if(p.n==='Saturn'&&r>2)rings(s,r,Math.PI,6.283);
ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.fill();
if(r>15)surface(p,s,r);if(r>2.5)shade(s,r,0);
if(p.n==='Saturn'&&r>2)rings(s,r,0,Math.PI);}
if(real)paint(p,s.x,s.y,r,posed(world(p).tilt||0,FACE[p.n]||0),SIDE,{alpha:real});
if(plain)continue;
const km=z>.75||S.sel===p,text=p.d.toLocaleString()+' km',kmFont='10.5px "IBM Plex Mono",monospace',nameFont='11px "Space Grotesk",sans-serif';
let half=0;if(km){ctx.font=kmFont;half=ctx.measureText(text).width/2;}ctx.font=nameFont;half=Math.max(half,ctx.measureText(p.n).width/2)+4;
/* each name goes in the first row with room, and big planets push theirs down */
const step=z>.75?28:16,base=Math.max(r,6)+18;let row=Math.max(0,Math.ceil((base-24)/step));while(row<12&&ends[row]>s.x-half)row++;ends[row]=s.x+half;if(km&&step<28)ends[row+1]=Math.max(ends[row+1]||-1e9,s.x+half);
const ly=y0+24+row*step;
ctx.fillStyle=S.sel===p?'#F2C272':'rgba(206,214,232,.85)';ctx.fillText(p.n,s.x,ly);
ctx.fillStyle='rgba(170,180,205,.6)';ctx.font=kmFont;if(km)ctx.fillText(text,s.x,ly+14);
trueHits.push({x:s.x,y:y0,r:Math.max(r,12),p:p});}
if(S.poster)return;
ctx.fillStyle='rgba(170,180,205,.55)';ctx.font='11px "Space Grotesk",sans-serif';if(phone()){ctx.textAlign='left';ctx.fillText('Sizes at true ratio \u00b7 distances not to scale',14,S.headH+36);}else ctx.fillText('Sizes at true ratio \u00b7 distances not to scale',W/2,H-14);}
export function panTrue(dx,dy){tgoal=null;tc.x-=dx/tc.z;tc.y-=dy/tc.z;}
export function stepTrue(ez){if(!tgoal)return;tc.x+=(tgoal.x-tc.x)*ez;tc.y+=(tgoal.y-tc.y)*ez;tc.z*=Math.pow(tgoal.z/tc.z,ez);}
