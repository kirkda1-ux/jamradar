const { chromium } = require('playwright');
const fs = require('fs');
const F = '/tmp/merch/node_modules/@fontsource';
const ff = `@font-face{font-family:Shrikhand;src:url(file://${F}/shrikhand/files/shrikhand-latin-400-normal.woff2)}
@font-face{font-family:DMS;font-weight:700;src:url(file://${F}/dm-sans/files/dm-sans-latin-700-normal.woff2)}
@font-face{font-family:DMS;font-weight:800;src:url(file://${F}/dm-sans/files/dm-sans-latin-800-normal.woff2)}`;
const C = {sun:'#ffc94d',tan:'#ff7f3f',mint:'#6fe3bf',pink:'#ff5fa2',bg:'#1c1029'};
// deterministic dots
const dots = [[-0.62,-0.55,'mint'],[-0.2,-0.78,'mint'],[0.35,-0.72,'mint'],[0.05,-0.5,'sun'],[-0.28,-0.27,'tan'],[0.4,-0.3,'tan'],[-0.55,-0.12,'tan'],
 [0.2,-0.25,'mint'],[0.75,-0.2,'mint'],[-0.75,0.3,'mint'],[-0.38,0.3,'sun'],[0.02,0.33,'sun'],[0.25,0.15,'mint'],[0.6,0.28,'mint'],[0.33,0.48,'mint'],[-0.18,0.62,'mint'],[0.22,0.82,'mint'],[0.45,-0.05,'pink'],[-0.6,0.62,'pink']];
function radar(R, ink, center, big=false){
  let s='';
  s+=`<defs><linearGradient id="sw" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="${C.mint}" stop-opacity="0.05"/><stop offset="1" stop-color="${C.mint}" stop-opacity="0.55"/></linearGradient></defs>`;
  // sweep wedge from angle 0 to 40deg (svg angles clockwise)
  const a0=-5*Math.PI/180,a1=38*Math.PI/180;
  s+=`<path d="M0 0 L${R*Math.cos(a0)} ${R*Math.sin(a0)} A${R} ${R} 0 0 1 ${R*Math.cos(a1)} ${R*Math.sin(a1)} Z" fill="url(#sw)"/>`;
  for (const f of [1,0.75,0.5,0.25]) s+=`<circle r="${R*f}" fill="none" stroke="${ink}" stroke-opacity="0.55" stroke-width="${R*0.012}" stroke-dasharray="${R*0.035} ${R*0.03}"/>`;
  s+=`<line x1="${-R}" y1="0" x2="${R}" y2="0" stroke="${ink}" stroke-opacity="0.35" stroke-width="${R*0.01}"/><line y1="${-R}" x1="0" y2="${R}" x2="0" stroke="${ink}" stroke-opacity="0.35" stroke-width="${R*0.01}"/>`;
  s+=`<line x1="${big?R*0.34*Math.cos(a1):0}" y1="${big?R*0.34*Math.sin(a1):0}" x2="${R*Math.cos(a1)}" y2="${R*Math.sin(a1)}" stroke="${C.mint}" stroke-width="${R*0.022}" stroke-linecap="round"/>`;
  for(const [x,y,c] of dots){ if(big && Math.hypot(x,y)<0.42) continue; const r=R*(0.045+((x*7+y*3)%1+1)%1*0.025);
    s+=`<circle cx="${x*R}" cy="${y*R}" r="${r*1.9}" fill="${C[c]}" fill-opacity="0.28"/><circle cx="${x*R}" cy="${y*R}" r="${r}" fill="${C[c]}"/>`;}
  if(big){ const light = ink==='#1c1029';
    s+=`<defs><radialGradient id="disc" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="${light?'#ffffff':'#4a2f6b'}"/><stop offset="1" stop-color="${light?'#f3e6d2':'#24153a'}"/></radialGradient></defs>`;
    s+=`<circle r="${R*0.34}" fill="url(#disc)" stroke="${C.mint}" stroke-width="${R*0.018}"/>`;
    s+=`<g transform="scale(0.72)">${center(R)}</g>`; } else s+=center(R);
  return s;
}
const arch = ink => Object.assign(R => { const w=R*0.34,h=R*0.36; return `<path d="M${-w} ${h*0.35} C${-w*0.85} ${-h*1.2}, ${w*0.85} ${-h*1.2}, ${w} ${h*0.35}" fill="none" stroke="${ink}" stroke-width="${R*0.06}" stroke-linecap="round"/><path d="M${-w*0.72} ${h*0.35} C${-w*0.6} ${-h*0.82}, ${w*0.6} ${-h*0.82}, ${w*0.72} ${h*0.35}" fill="none" stroke="${C.mint}" stroke-width="${R*0.025}" stroke-linecap="round"/>`;},{big:true});
const fountain = ink => Object.assign(R => { const k=R*0.32; const blue='#7cc4f0';
  return `<g stroke-linecap="round" fill="none" stroke="${blue}" stroke-width="${k*0.09}">
  <line x1="0" y1="${k*0.55}" x2="0" y2="${-k*0.9}"/><circle cx="0" cy="${-k*0.98}" r="${k*0.1}" fill="${blue}"/>
  <path d="M0 ${-k*0.6} C${-k*0.5} ${-k*0.85}, ${-k*0.75} ${-k*0.2}, ${-k*0.8} ${k*0.45}"/><path d="M0 ${-k*0.6} C${k*0.5} ${-k*0.85}, ${k*0.75} ${-k*0.2}, ${k*0.8} ${k*0.45}"/>
  <path d="M0 ${-k*0.3} C${-k*0.3} ${-k*0.5}, ${-k*0.45} ${-k*0.1}, ${-k*0.45} ${k*0.4}"/><path d="M0 ${-k*0.3} C${k*0.3} ${-k*0.5}, ${k*0.45} ${-k*0.1}, ${k*0.45} ${k*0.4}"/></g>
  <rect x="${-k*0.3}" y="${-k*0.05}" width="${k*0.6}" height="${k*0.14}" rx="${k*0.05}" fill="${ink}"/>
  <path d="M${-k*1.1} ${k*0.55} H${k*1.1} L${k*0.85} ${k*0.85} H${-k*0.85} Z" fill="${ink}"/>`;},{big:true});
const dotC = ink => R => `<circle r="${R*0.07}" fill="${C.sun}" stroke="${ink}" stroke-width="${R*0.02}"/>`;

function badge({ink, center, top, sub}){
  const R=560;
  return `<html><head><style>${ff} body{margin:0;background:transparent} .w{width:1500px;height:1800px;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .t{font-family:Shrikhand;font-size:250px;line-height:1;margin-top:10px;letter-spacing:-2px}
  .s{font-family:DMS;font-weight:800;font-size:${sub.length>14?78:92}px;letter-spacing:14px;color:${ink};margin-top:28px;text-transform:uppercase}
  .top{font-family:DMS;font-weight:800;font-size:70px;letter-spacing:22px;color:${ink};margin-bottom:24px;opacity:.9}</style></head><body><div class="w">
  ${top?`<div class="top">${top}</div>`:''}
  <svg width="${2*R+40}" height="${2*R+40}" viewBox="${-R-20} ${-R-20} ${2*R+40} ${2*R+40}">${radar(R,ink,center,center.big)}</svg>
  <div class="t"><span style="color:${ink==='#1c1029'?'#f29a12':C.sun}">Jam</span> <span style="color:${ink==='#1c1029'?'#e8541c':C.tan}">Radar</span></div>
  <div class="s">${sub}</div></div></body></html>`;
}
function banner(){
  const R=470, ink='#fbf2e4';
  return `<html><head><style>${ff} body{margin:0} .w{width:1800px;height:1200px;background:radial-gradient(circle at 30% 50%,#3a2356 0,#1c1029 70%);display:flex;align-items:center;justify-content:center;gap:60px}
  .t{font-family:Shrikhand;font-size:190px;line-height:.95} .q{font-family:Shrikhand;color:${ink};font-size:96px;line-height:1.05;margin-bottom:30px}
  .s{font-family:DMS;font-weight:800;font-size:58px;letter-spacing:10px;color:${C.mint};margin-top:36px}
  .c{font-family:DMS;font-weight:700;font-size:40px;letter-spacing:6px;color:#c8b6d8;margin-top:18px}</style></head><body><div class="w">
  <svg width="${2*R+40}" height="${2*R+40}" viewBox="${-R-20} ${-R-20} ${2*R+40} ${2*R+40}">${radar(R,ink,dotC(ink))}</svg>
  <div><div class="q">What's<br>jamming?</div><div class="t"><span style="color:${C.sun}">Jam</span><br><span style="color:${C.tan}">Radar</span></div>
  <div class="s">JAMRADAR.LIVE</div><div class="c">ST. LOUIS · KANSAS CITY</div></div></div></body></html>`;
}
(async()=>{
  const b = await chromium.launch(); 
  const jobs=[];
  for (const [mode,ink] of [['dark','#fbf2e4'],['light','#1c1029']]) {
    jobs.push([`logo-${mode}`, badge({ink,center:dotC(ink),sub:'jamradar.live'}),1500,1800]);
    jobs.push([`stl-${mode}`, badge({ink,center:arch(ink),top:'WHAT\'S JAMMING IN',sub:'St. Louis'}),1500,1800]);
    jobs.push([`kc-${mode}`, badge({ink,center:fountain(ink),top:'WHAT\'S JAMMING IN',sub:'Kansas City'}),1500,1800]);
  }
  jobs.push(['banner', banner(),1800,1200]);
  for (const [name,html,w,h] of jobs){
    const p = await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:3});
    fs.writeFileSync(`/tmp/merch/${name}.html`,html);
    await p.goto(`file:///tmp/merch/${name}.html`); await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:`/tmp/merch/out/${name}.png`, omitBackground: name!=='banner'});
    await p.close();
  }
  await b.close();
})();
