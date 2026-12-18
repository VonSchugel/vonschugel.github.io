// Geometry is shared by the full preview and the small catalog emblems.
// Each illustration is drawn in a 240 × 210 field. The active step lights a different layer.
const productPaths = {
  browser:'M4 5h16M12 5v14m-4-4 4 4 4-4',
  archive:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  voice:'M5 4v16m4-9 7-7h3l-8 8 8 8h-3l-7-7',
  orbit:'m12 2 7 3 3 7-3 7-7 3-7-3-3-7 3-7zM5 5l14 14M5 19 19 5M2 12h20',
  phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 5h4M9 13l2 2 4-5M11 19h2',
  book:'M3 4q4-1 9 2 5-3 9-2v15q-5-1-9 2-4-3-9-2zM12 6v15M6 9l3 1M15 10l3-1M6 13l3 1',
  shop:'M4 10v11h16V10M2 9l3-6h14l3 6q-2 5-5 0-2 5-5 0-2 5-5 0-3 5-5 0ZM9 21v-6h6v6M9 3 7 9m8-6 2 6',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  swarm:'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4m-7 4v-4h14v4',
  evidence:'M14 14l7 7M4 4a7 7 0 1 1 10 10A7 7 0 0 1 4 4ZM6 9l2 2 4-4',
  support:'M3 14v-3a9 9 0 0 1 18 0v6q0 4-5 4h-4M3 11h4v7H4q-1 0-1-2ZM21 11h-4v7h4M10 13h4',
  gateway:'M3 6h18v13H3zm5-3v6m8-6v6M5 14h3l2-3 3 6 2-3h4',
};
const paths = {
  ...productPaths,
  pause:'M9 5v14m6-14v14',play:'M7 4v16l12-8z',
  next:'M6 5v14l10-7zM19 5v14',prev:'M18 5v14L8 12zM5 5v14',
  check:'m4 12 5 5L20 6',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20 15a9 9 0 1 1-11-11 9 9 0 0 0 11 11Z',
  code:'m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',down:'m6 9 6 6 6-6',
  why:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 16l3-6 6-3-3 6z',
  how:'M3 3h7v6H3zM14 15h7v6h-7zM6 9v6q0 3 3 3h5M10 6h5q3 0 3 3v2',
  know:'M3 4q5-1 9 2 4-3 9-2v15q-4-1-9 2-4-3-9-2zM12 6v15M6 9l3 1M15 10l3-1',
  grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6',plus:'M4 12h16M12 4v16',
  file:'M6 2h8l5 5v15H5V2zM13 2v6h6M8 13h8M8 17h5',
  person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2Z',
  agent:'M5 6h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3ZM12 3v3M8 11v3m8-3v3M10 17h4',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3'
};
export const tones = {lime:'#c3f781',ice:'#97d5ff',pearl:'#f0efeb',aqua:'#79ebd0',violet:'#d1baff',apricot:'#ffcd92'};
export const products = Object.keys(productPaths);
const line=(d,w=1.7)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const icon=(key,size=20)=>`<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24">${line(paths[key]||paths.grid,key==='browser'?2.3:1.75)}</svg>`;
const dots = [0,1,2].map(i=>`<circle cx="${12+9*i}" cy="11" r="2.2" fill="currentColor"/>`).join('');
const cursor = `<g class="pointer"><path d="m144 109 41 25-18 4 10 20-11 6-10-21-12 13z" stroke="#111a1c" stroke-width="5" fill="currentColor" stroke-linejoin="round"/><path d="m144 109 41 25-18 4 10 20-11 6-10-21-12 13z" fill="currentColor" stroke="white" stroke-linejoin="round"/></g>`;
function browser(id) {
  return [0,1,2].map(i=>`<g transform="translate(${33+18*i} ${68+15*i}) skewY(-22)">
    <rect x="-4" width="130" height="104" rx="10" fill="url(#${id}-edge)" opacity="${.3+i*.2}"/>
    <rect width="130" height="104" rx="10" fill="url(#${id}-glass)" stroke="currentColor" stroke-opacity="${.45+i*.25}"/>
    ${dots}${line('M0 22h130',.7)}
    <g opacity=".74">${line('M47 11h65',3)}</g>
    ${i===2?`<path fill="currentColor" opacity=".16" d="M12 33h106v31H12z"/>
    <g class="entry-lines">${line('M20 43h31M20 54h65',3)}</g>
    <rect x="12" y="75" width="51" height="15" rx="4" fill="currentColor"/>
    <path d="M21 82h32" stroke="#152a22" stroke-width="2" stroke-linecap="round"/>`:''}</g>`).join('')+cursor;
}
function plates(id) {
  return [0,1,2].map(i=>`<g transform="translate(120 ${142-i*36})">
    <path d="M-86 0v8q0 4 7 8L-9 51q9 5 18 0l70-35q7-4 7-8V0" fill="url(#${id}-edge)" stroke="currentColor" stroke-opacity=".65"/>
    <path d="M-80-6 -10-42Q0-48 10-42L80-6Q92 0 80 6L10 42Q0 48-10 42L-80 6Q-92 0-80-6Z" fill="url(#${id}-glass)" stroke="currentColor"/>
    <g class="plate-${i}" transform="matrix(.97 .5 -1 .5 0 -29)" fill="currentColor">
    ${[0,1,2,3].map(n=>`<rect x="4" y="${n*13+4}" width="${46-n%2*14}" height="5.5" rx="2"/>`).join('')}</g></g>`).join('')+
    `<g class="lens"><path d="M162 116l32 33" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>
    <circle cx="142" cy="94" r="31" fill="#13232c" fill-opacity=".85" stroke="currentColor" stroke-width="5"/>
    ${line('M124 88q5-13 18-13',3)}<g class="finish">${line('m130 95 9 9 17-20',5)}</g></g>`;
}
function voice(){
  return `<g transform="translate(120 105)">${[.84,1,1.18].map((s,i)=>`<ellipse rx="${s*76}" ry="${s*64}" stroke="currentColor" stroke-opacity="${.27-i*.075}" stroke-dasharray="${i===2?'1 5':'none'}" fill="none"/>`).join('')}
    ${Array.from({length:37},(_,i)=>{
      const height = 4+Math.abs(Math.sin(i*9.3)*Math.cos(i*.23)*Math.sin(i*Math.PI/36))*92;
      return `<rect class="wave-bar" style="--beat:-${i*79}ms" x="${(i-18)*5-1.55}" y="${-height/2}" width="3.1" height="${height}" rx="1.55" fill="currentColor"/>`;
    }).join('')}</g>`;
}
function glyph(key,id){
  if(key==='browser') return browser(id);
  if(key==='archive') return plates(id);
  if(key==='voice') return voice();
  if(key==='orbit') return [0,1].map(i=>`<g transform="translate(${85+i*69} ${89+i*37}) rotate(22.5)">
    <polygon points="-25,-60 25,-60 60,-25 60,25 25,60 -25,60 -60,25 -60,-25" fill="url(#${id}-glass)" stroke="currentColor"/>
    ${Array.from({length:8},(_,j)=>`<circle transform="rotate(${j*45})" cx="25" cy="-60" r="6" fill="${[0,6].includes(j)?'#ffce92':'currentColor'}"/>`).join('')}${line('M25-60Q0 0-60-25',2)}</g>`).join('');
  const phone=key==='phone';
  return `<g transform="translate(${phone?68:45} ${phone?46:66}) skewY(-20)">
    ${[0,1,2].map(i=>`<g transform="translate(${i*9} ${i*9})">
      <rect width="${phone?87:133}" height="${phone?145:113}" rx="16" fill="url(#${id}-glass)" stroke="currentColor" stroke-opacity="${.3+i*.33}" />
      ${i===2?`<g transform="translate(${phone?13:32} ${phone?40:22}) scale(${phone?2.6:2.9})">${line(paths[key],1.3)}</g>
      ${phone?line('M33 12h21M31 133h25',4):''}`:''}</g>`).join('')}
    </g>`;
}
export function illustration(key,id){
  return `<svg class="model" viewBox="0 0 240 210" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}-glass" x2=".8" y2="1">
        <stop stop-color="#13211f"/><stop stop-color="currentColor" stop-opacity=".36" offset=".46"/>
        <stop offset=".48" stop-color="#263333"/><stop offset="1" stop-color="#111819"/>
      </linearGradient>
      <linearGradient id="${id}-edge"><stop stop-color="currentColor"/><stop offset=".5" stop-color="#1a2121"/><stop offset="1" stop-color="currentColor"/></linearGradient>
    </defs>
    <g opacity=".22" stroke="currentColor" stroke-width=".6" fill="none">
      <path d="m0 133 151 76M34 112l190 95M0 169l80 40m160-68L104 209m136-108L24 209m216-68L104 209M0 181l195-98"/>
      <path d="M120 8V202M16 105h208" stroke-dasharray="2 6"/>
      ${[32,84,158,203].map((x,i)=>line(`M${x-3} ${[45,187,24,167][i]}h6m-3-3v6`,1)).join('')}
    </g>
    <g class="object">${glyph(key,id)}</g>
    <g class="finish seal"><circle cx="186" cy="152" r="23" stroke="#16221e" stroke-width="4" fill="currentColor"/><path d="m177 152 6 6 12-13" fill="none" stroke="#16221e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
  </svg>`;
}

