/* How a single body looks. */
import{ctx}from'./state.js';
export function drawSun(s,r){const g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r*1.175);g.addColorStop(0,'#FFF6DC');g.addColorStop(.62,'#FFD98F');g.addColorStop(.83,'rgba(255,180,90,.4)');g.addColorStop(.93,'rgba(255,150,60,.08)');g.addColorStop(1,'rgba(255,140,50,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(s.x,s.y,r*1.175,0,6.283);ctx.fill();}
export function shade(s,r,ang){const g=ctx.createLinearGradient(s.x-Math.cos(ang)*r,s.y-Math.sin(ang)*r,s.x+Math.cos(ang)*r,s.y+Math.sin(ang)*r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,'rgba(3,5,14,.06)');g.addColorStop(1,'rgba(3,5,14,.8)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.fill();}
/* q: how open the rings look (0 edge-on, 1 face-on), rot: their angle on screen. Half 0..PI is the near side. */
export function rings(s,r,a0,a1,q=.42,rot=0){const k=Math.max(q,.012);
for(const[i,o,c]of[[1.61,1.95,'rgba(198,182,140,.55)'],[2.13,2.23,'rgba(160,145,108,.35)']]){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(s.x,s.y,r*o,r*o*k,rot,a0,a1);ctx.ellipse(s.x,s.y,r*i,r*i*k,rot,a1,a0,true);ctx.fill();}}
export function surface(p,s,r){ctx.save();ctx.beginPath();ctx.arc(s.x,s.y,r,0,6.283);ctx.clip();
if(p.n==='Jupiter'){const b=[[-.55,.13,'rgba(125,88,58,.38)'],[-.22,.1,'rgba(245,230,205,.3)'],[.05,.12,'rgba(125,88,58,.32)'],[.38,.1,'rgba(125,88,58,.28)']];for(const bb of b){ctx.fillStyle=bb[2];ctx.fillRect(s.x-r,s.y+bb[0]*r,2*r,bb[1]*2*r);}ctx.fillStyle='rgba(165,82,52,.6)';ctx.beginPath();ctx.ellipse(s.x+r*.3,s.y+r*.32,r*.17,r*.1,0,0,6.283);ctx.fill();}
if(p.n==='Saturn'){ctx.fillStyle='rgba(150,125,85,.25)';for(const o of[-.4,-.05,.32])ctx.fillRect(s.x-r,s.y+o*r,2*r,.2*r);}
if(p.n==='Earth'){ctx.fillStyle='rgba(98,132,76,.9)';ctx.beginPath();ctx.ellipse(s.x-r*.32,s.y-r*.18,r*.42,r*.28,-.5,0,6.283);ctx.fill();ctx.beginPath();ctx.ellipse(s.x+r*.38,s.y+r*.3,r*.3,r*.2,.6,0,6.283);ctx.fill();ctx.beginPath();ctx.ellipse(s.x+r*.1,s.y-r*.5,r*.22,r*.13,.2,0,6.283);ctx.fill();ctx.fillStyle='rgba(238,243,248,.8)';ctx.beginPath();ctx.ellipse(s.x,s.y-r*.93,r*.5,r*.14,0,0,6.283);ctx.fill();ctx.beginPath();ctx.ellipse(s.x,s.y+r*.95,r*.45,r*.12,0,0,6.283);ctx.fill();}
if(p.n==='Mars'){ctx.fillStyle='rgba(80,42,26,.3)';ctx.beginPath();ctx.ellipse(s.x-r*.2,s.y+r*.15,r*.4,r*.2,.4,0,6.283);ctx.fill();ctx.fillStyle='rgba(240,243,246,.8)';ctx.beginPath();ctx.ellipse(s.x+r*.05,s.y-r*.92,r*.3,r*.1,0,0,6.283);ctx.fill();}
if(p.n==='Mercury'){ctx.fillStyle='rgba(60,55,52,.3)';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(s.x+Math.cos(i*2.4)*r*.5,s.y+Math.sin(i*1.7)*r*.5,r*.1,0,6.283);ctx.fill();}}
if(p.n==='Venus'){ctx.fillStyle='rgba(245,235,215,.3)';ctx.beginPath();ctx.ellipse(s.x-r*.1,s.y-r*.25,r*.7,r*.16,.3,0,6.283);ctx.fill();ctx.beginPath();ctx.ellipse(s.x+r*.15,s.y+r*.3,r*.6,r*.13,-.25,0,6.283);ctx.fill();}
ctx.restore();
if(p.n==='Earth'){ctx.strokeStyle='rgba(150,195,255,.4)';ctx.lineWidth=Math.max(r*.045,1);ctx.beginPath();ctx.arc(s.x,s.y,r*.99,0,6.283);ctx.stroke();}}
