/* Everything beyond the planets: background stars, Kuiper belt, heliopause, Oort cloud, nearby stars, galaxies.
   Each layer fades in and out by zoom depth, see band(). */
import{S,cam,ctx,rad}from'./state.js';
import{w2s}from'./camera.js';
let STARS=[];
export function genStars(){const{W,H}=S;STARS=[];const n=Math.round(W*H/1300);const cols=['#ffffff','#ffffff','#cfe0ff','#ffe9c9'];for(let i=0;i<n;i++){STARS.push({x:Math.random()*W,y:Math.random()*H,r:.3+Math.random()*1.1,a:.12+Math.random()*.7,tw:Math.random()*6,c:cols[Math.floor(Math.random()*4)]});}}
export function drawStars(now){for(const s of STARS){ctx.globalAlpha=s.a*(.82+.18*Math.sin(now/900+s.tw));ctx.fillStyle=s.c;ctx.fillRect(s.x,s.y,s.r,s.r);}ctx.globalAlpha=1;}
const PXLY=64*63241;
const L10=z=>Math.log(z)/Math.LN10;
function band(z,a,b,c,d){const l=L10(z);if(l<=a||l>=d)return 0;if(l<b)return(l-a)/(b-a);if(l>c)return(d-l)/(d-c);return 1;}
const KUIPER=[];for(let i=0;i<260;i++)KUIPER.push({au:30+Math.random()*20,th:Math.random()*6.283,s:Math.random()<.5?1:1.5,al:.1+Math.random()*.25});
const OORT=[];for(let i=0;i<420;i++)OORT.push({r:(2000+Math.pow(Math.random(),1.7)*98000)*64,th:Math.random()*6.283,al:.08+Math.random()*.2});
const NEAR=[['Alpha Centauri',4.37,33,'#FFE9B5'],['Proxima Centauri',4.25,48,'#FFB07A'],['Barnard\u2019s Star',5.96,80,'#FF9E6B'],['Wolf 359',7.86,130,'#FF8E5E'],['Lalande 21185',8.31,165,'#FFC894'],['Sirius',8.60,235,'#CFE2FF'],['Luyten 726-8',8.73,280,'#FF9E6B'],['Ross 154',9.71,318,'#FFA478'],['Epsilon Eridani',10.45,255,'#FFD9A0'],['Tau Ceti',11.90,205,'#FFE9B5']].map(s=>({n:s[0],d:s[1],x:Math.cos(rad(s[2]))*s[1]*PXLY,y:Math.sin(rad(s[2]))*s[1]*PXLY,col:s[3]}));
const GC={x:Math.cos(rad(200))*26000*PXLY,y:Math.sin(rad(200))*26000*PXLY},GALR=50000*PXLY;
const GSTARS=[];(function(){const cols=['#ffffff','#cfe0ff','#ffe9c9','#ffd9a0'];
for(let i=0;i<1500;i++){let rly,a;const u=Math.random();
if(u<.2){rly=Math.pow(Math.random(),2)*8000;a=Math.random()*6.283;}
else if(u<.85){const arm=Math.random()<.5?0:Math.PI,th=Math.random()*9.7;rly=Math.min(49000,2600*Math.exp(.3*th)*(0.88+Math.random()*.24));a=arm+th+(Math.random()-.5)*.5;}
else{rly=Math.sqrt(Math.random())*47000;a=Math.random()*6.283;}
GSTARS.push({x:GC.x+Math.cos(a)*rly*PXLY,y:GC.y+Math.sin(a)*rly*PXLY,s:Math.random()<.75?1.2:1.9,al:.18+Math.random()*.42,c:cols[Math.floor(Math.random()*4)]});}})();
const LG=[{n:'Large Magellanic Cloud',sub:'160,000 ly',D:160000,ang:150,r:7000,ry:.75,tl:.4},
{n:'Small Magellanic Cloud',sub:'200,000 ly',D:200000,ang:140,r:3800,ry:.8,tl:-.3},
{n:'Triangulum \u00b7 M33',sub:'2.7 million ly',D:2.73e6,ang:-8,r:30000,ry:.7,tl:-.45},
{n:'Andromeda \u00b7 M31',sub:'2.5 million ly \u00b7 inbound, merges with us in ~4.5B yr',D:2.5e6,ang:-32,r:110000,ry:.32,tl:.55}];
LG.forEach(g=>{g.x=Math.cos(rad(g.ang))*g.D*PXLY;g.y=Math.sin(rad(g.ang))*g.D*PXLY;g.rp=g.r*PXLY;});
export function drawDeep(){const{W,H,cosT}=S,z=cam.z,ct=Math.max(Math.abs(cosT),.05);
const ga=band(z,-10.9,-9.9,-7.2,-6.0);
if(ga>0){const c=w2s(GC.x,GC.y,0),R=GALR*z;
if(c.x>-R-W&&c.x<W+R+W){ctx.save();ctx.translate(c.x,c.y);ctx.scale(1,ct);
let g=ctx.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,'rgba(255,236,205,'+(.32*ga)+')');g.addColorStop(.14,'rgba(228,228,250,'+(.15*ga)+')');g.addColorStop(.65,'rgba(192,200,242,'+(.05*ga)+')');g.addColorStop(1,'rgba(192,200,242,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,6.283);ctx.fill();ctx.restore();
for(const st of GSTARS){const s=w2s(st.x,st.y,0);if(s.x<-3||s.x>W+3||s.y<-3||s.y>H+3)continue;ctx.globalAlpha=st.al*ga;ctx.fillStyle=st.c;ctx.fillRect(s.x,s.y,st.s,st.s);}ctx.globalAlpha=1;
if(R>30&&R<H*3){ctx.textAlign='center';ctx.fillStyle='rgba(206,214,232,'+(.8*ga)+')';ctx.font='11px "Space Grotesk",sans-serif';ctx.fillText('Milky Way',c.x,c.y-R*ct-10);}
const o=w2s(0,0,0);if(o.x>-40&&o.x<W+40&&o.y>-40&&o.y<H+40){ctx.strokeStyle='rgba(242,194,114,'+(.85*ga)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(o.x,o.y,6,0,6.283);ctx.stroke();ctx.textAlign='center';ctx.fillStyle='rgba(242,194,114,'+(.85*ga)+')';ctx.font='11px "Space Grotesk",sans-serif';ctx.fillText('You are here \u00b7 Sun',o.x,o.y-13);}}}
for(const g of LG){const s=w2s(g.x,g.y,0),R=g.rp*z;if(R<1.4||s.x<-R-220||s.x>W+R+220||s.y<-R-220||s.y>H+R+220)continue;const al=Math.min(1,(R-1.2)/8);
ctx.save();ctx.translate(s.x,s.y);ctx.rotate(g.tl);ctx.scale(1,g.ry);
const gg=ctx.createRadialGradient(0,0,0,0,0,R);gg.addColorStop(0,'rgba(255,240,216,'+(.5*al)+')');gg.addColorStop(.25,'rgba(222,226,250,'+(.2*al)+')');gg.addColorStop(1,'rgba(202,208,246,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(0,0,R,0,6.283);ctx.fill();ctx.restore();
if(R>6){ctx.textAlign='center';ctx.fillStyle='rgba(206,214,232,'+(.9*al)+')';ctx.font='11px "Space Grotesk",sans-serif';ctx.fillText(g.n,s.x,s.y+R*g.ry+16);ctx.fillStyle='rgba(170,180,205,'+(.7*al)+')';ctx.font='10.5px "IBM Plex Mono",monospace';ctx.fillText(g.sub,s.x,s.y+R*g.ry+30);}}
const na=band(z,-6.3,-5.6,-4.3,-3.6);
if(na>0){ctx.textAlign='center';ctx.font='10.5px "IBM Plex Mono",monospace';
for(const st of NEAR){const s=w2s(st.x,st.y,0);if(s.x<-80||s.x>W+80||s.y<-30||s.y>H+30)continue;ctx.globalAlpha=na;ctx.fillStyle=st.col;ctx.beginPath();ctx.arc(s.x,s.y,1.8,0,6.283);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='rgba(206,214,232,'+(.85*na)+')';ctx.fillText(st.n+' \u00b7 '+st.d+' ly',s.x,s.y-9);}
const o=w2s(0,0,0);ctx.fillStyle='rgba(242,194,114,'+(.9*na)+')';ctx.beginPath();ctx.arc(o.x,o.y,1.8,0,6.283);ctx.fill();ctx.fillText('Sun',o.x,o.y-9);}
const oa=band(z,-6.1,-5.4,-3.9,-3.1);
if(oa>0){ctx.fillStyle='#9FB0CC';for(const d of OORT){const s=w2s(d.r*Math.cos(d.th),d.r*Math.sin(d.th),0);if(s.x<-2||s.x>W+2||s.y<-2||s.y>H+2)continue;ctx.globalAlpha=d.al*oa;ctx.fillRect(s.x,s.y,1.2,1.2);}ctx.globalAlpha=1;
const lb=w2s(Math.cos(-.8)*64*6e4,Math.sin(-.8)*64*6e4,0);if(lb.x>0&&lb.x<W&&lb.y>0&&lb.y<H){ctx.textAlign='center';ctx.fillStyle='rgba(159,176,204,'+(.6*oa)+')';ctx.font='10.5px "IBM Plex Mono",monospace';ctx.fillText('Oort cloud',lb.x,lb.y);}}
const ha=band(z,-3.1,-2.5,-1.5,-1.0);
if(ha>0){const r=(S.dist==='true'?64*120:64*Math.sqrt(120))*z,o=w2s(0,0,0);ctx.setLineDash([6,6]);ctx.strokeStyle='rgba(150,190,230,'+(.3*ha)+')';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(o.x,o.y,r,r*ct,0,0,6.283);ctx.stroke();ctx.setLineDash([]);ctx.textAlign='center';ctx.fillStyle='rgba(170,200,230,'+(.55*ha)+')';ctx.font='10.5px "IBM Plex Mono",monospace';ctx.fillText('heliopause \u00b7 ~120 AU',o.x,o.y-r*ct-8);}
const ka=band(z,-2.9,-2.3,-1.0,-.5);
if(ka>0){ctx.fillStyle='#8E9AB5';for(const k of KUIPER){const rr=S.dist==='true'?64*k.au:64*Math.sqrt(k.au);const s=w2s(rr*Math.cos(k.th),rr*Math.sin(k.th),0);if(s.x<-2||s.x>W+2||s.y<-2||s.y>H+2)continue;ctx.globalAlpha=k.al*ka;ctx.fillRect(s.x,s.y,k.s,k.s);}ctx.globalAlpha=1;
const kl=w2s(Math.cos(2.4)*(S.dist==='true'?64*42:64*Math.sqrt(42)),Math.sin(2.4)*(S.dist==='true'?64*42:64*Math.sqrt(42)),0);if(kl.x>0&&kl.x<W&&kl.y>0&&kl.y<H){ctx.textAlign='center';ctx.fillStyle='rgba(142,154,181,'+(.55*ka)+')';ctx.font='10.5px "IBM Plex Mono",monospace';ctx.fillText('Kuiper belt',kl.x,kl.y);}}}
