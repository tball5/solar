/* How a single body looks. */
import{ctx}from'./state.js';
export function drawSun(s,r){const g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r*1.175);g.addColorStop(0,'#FFF6DC');g.addColorStop(.62,'#FFD98F');g.addColorStop(.83,'rgba(255,180,90,.4)');g.addColorStop(.93,'rgba(255,150,60,.08)');g.addColorStop(1,'rgba(255,140,50,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(s.x,s.y,r*1.175,0,6.283);ctx.fill();}
/* the night side. light: toward the sun, as {x, y, d} with d toward us, so a world with the sun behind it is dark and one with the sun behind us is bright */
export function shade(s,r,light){const l=Math.hypot(light.x,light.y,light.d)||1,m=Math.hypot(light.x,light.y),d=light.d/l,k=m/l,ux=m?light.x/m:-1,uy=m?light.y/m:0,g=ctx.createLinearGradient(s.x+ux*r,s.y+uy*r,s.x-ux*r,s.y-uy*r);
for(let i=0;i<=10;i++){const t=i/5-1,b=-k*t+d*(k*Math.sqrt(1-t*t)+(1-k)*.9);g.addColorStop(i/10,`rgba(3,5,14,${(b>.1?.06*(1-b)/.9:.06+.74*(.1-b)/1.1).toFixed(3)})`);}
ctx.fillStyle=g;ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.fill();}
/* q: how open the rings look (0 edge-on, 1 face-on), rot: their angle on screen. Half 0..PI is the near side. */
function rings(s,r,a0,a1,q=.42,rot=0){const k=Math.max(q,.012);
for(const[i,o,c]of[[1.61,1.95,'rgba(198,182,140,.55)'],[2.13,2.23,'rgba(160,145,108,.35)']]){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(s.x,s.y,r*o,r*o*k,rot,a0,a1);ctx.ellipse(s.x,s.y,r*i,r*i*k,rot,a1,a0,true);ctx.fill();}}
/* Saturn's: they lie around its equator, so its pole says how open they look. near: the half in front of it */
export function ringsAround(pole,s,r,near){const f=pole.d<0?1:-1;rings(s,r,near?0:Math.PI,near?Math.PI:2*Math.PI,Math.abs(pole.d),Math.atan2(pole.y*f,pole.x*f)-Math.PI/2);}
