// Vector sketches depict each project's public purpose. THESUS uses its own demo artwork.
const R = (x,y,w,h,r,fill,cls='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" class="${cls}"/>`;
const circle = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d,color,width=2,cls='') => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linejoin="round" stroke-linecap="round" class="${cls}"/>`;
const label = (x,y,txt,size=14,color='currentColor',cls='') => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" class="${cls}">${txt}</text>`;
const bars = (x,y,widths,color) => widths.map((w,i)=>R(x,y+i*12,w,4,2,color)).join('');
const sceneTypes = {'thesus':'browser','eidos':'alignment','pappap-2':'phone','marqicci-take':'paper','data-osint':'data','marketplace':'shop','personal-web':'web','swarm-studio':'swarm','astig':'evidence','support-studio':'support','phone-gateway':'gateway'};
const art = {
  alignment() {
    // In EIDOS examples/alignment.json, operation 2 maps 0 to 6 in Origin and 4 to 5 in Mirror.
    const ink='#0e2832', accent='#ffcc8c';
    const ring=(cx,name,labels,color)=>{
      const nodes=[[0,-72],[51,-51],[72,0],[51,51],[0,72],[-51,51],[-72,0],[-51,-51]];
      const edge=path('M0 -57 Q0 0 -53 0 M-44 -8 L-54 0 L-44 7',accent,3);
      return `<g transform="translate(${cx} 134)" text-anchor="middle">` +
        label(0,-102,name,17,color) + path('M'+nodes.map(p=>p.join(' ')).join(' L')+' Z',color,2) + edge +
        nodes.map(([x,y],i)=>circle(x,y,14,i===0||i===6?accent:color) + label(x,y+5,labels[i],15,ink)).join('') + '</g>';
    };
    return R(0,0,480,240,0,ink) + ring(116,'Origin',[0,1,2,3,4,5,6,7],'#92e2cb') +
      path('M218 134H262 M252 124L262 134L252 144','#e0f6eb',3) +
      ring(364,'Mirror',[4,7,6,0,3,1,5,2],'#a5bff9');
  },
  phone() {
    const ink='#362e52', purple='#7964a6';
    return R(0,0,480,240,0,'#e8e3f3') + R(67,14,122,219,19,ink) + R(73,20,110,207,14,'#fbf8ff') + R(105,23,48,6,3,ink) +
      label(84,59,'Today',19,ink) + bars(84,69,[65,43],'#c8bedc') + [0,1,2].map((n)=>R(83,96+n*32,90,25,5,n===1?'#dfd5ef':'#f0ebf6')+circle(94,108+n*32,3,purple)+R(103,106+n*32,45-n*7,4,2,purple)).join('') +
      path('M190 124 H222 Q232 124 232 114 V87 H251',purple,2,'draw-trace') + R(248,53,170,122,12,'#fff') + label(264,81,'Daily routine',16,ink) + [0,1,2].map(n=>circle(270,100+24*n,5,'#d5c9eb')+path('M267 '+(100+n*24)+'l2 2 4-5',purple,2,'check-step step-'+n)+R(283,98+n*24,98-n*15,5,2,'#a99ac0','check-step step-'+n)).join('');
  },
  paper() {
    return R(0,0,480,240,0,'#e9d9bf') + '<g transform="rotate(-5 220 145)">'+R(89,24,275,210,3,'#c3ae8d')+'</g><g transform="rotate(2 244 116)"><g class="paper-sheet">'+R(112,10,275,226,3,'#fff8e9')+label(133,42,'MARQICCI TAKE',13,'#8a482b','scene-mono')+path('M133 54H365','#ac8f72',1)+label(132,96,'Deceptive',33,'#382b25','scene-serif')+label(132,132,'Discourse',33,'#382b25','scene-serif')+path('M134 141Q199 136 274 140','#cd7655',3,'draw-trace')+bars(134,162,[205,189,210,164],'#c0ad95')+'</g></g>';
  },
  data() {
    return R(0,0,480,240,0,'#152d35') + label(37,44,'Session archive',17,'#e4f1ee') + label(313,44,'Review set',17,'#e4f1ee') +
      [0,1,2,3].map(n=>R(35,65+33*n,166,25,5,n===1?'#325762':'#25424c')+circle(51,77+33*n,3,'#86d6c9')+bars(64,74+33*n,[96-11*n],'#a3bebc')).join('') +
      path('M203 111H228 Q235 111 235 118V130 Q235 137 242 137H306','#67b4b0',2,'draw-trace')+
      R(306,83,140,80,8,'#2a555b')+R(301,89,140,80,8,'#345f60')+'<g class="review-card">'+R(296,95,140,80,8,'#d2ece4')+label(310,123,'Example',15,'#264746')+bars(311,138,[93,63],'#85aba6')+path('M401 116l4 4 9-10','#397e67',3,'check-step')+'</g>';
  },
  shop() {
    return R(0,0,480,240,0,'#f0ddc4')+R(52,38,191,155,9,'#fff7e9')+R(52,38,191,24,5,'#b75c3a')+
      label(68,95,'Service request',19,'#54382a')+bars(69,112,[124,95],'#c4a583')+R(69,149,79,23,10,'#ebd2af')+label(81,165,'Repair',12,'#63422e')+
      '<g class="float-card">'+R(244,90,165,106,9,'#345b48')+label(262,122,'Quote',19,'#fff7e9')+bars(263,139,[101,72],'#a4b5a4')+path('M378 171l5 5 11-13','#eac995',3,'check-step')+'</g>';
  },
  web() {
    return R(0,0,480,240,0,'#cde1cf')+R(49,28,383,184,9,'#f7faf3')+R(49,28,383,23,7,'#2b493c')+circle(64,39,3,'#cce5bc')+circle(74,39,3,'#85b39a')+circle(84,39,3,'#609077')+
      label(76,112,'Marqicci.',38,'#183328')+bars(77,128,[132,109],'#94aa98')+R(77,165,84,17,8,'#30553f')+
      path('M259 114H289 Q294 114 294 109V85H340 M294 114V151H340','#82a88c',2,'draw-trace')+circle(259,114,13,'#426850')+R(339,72,60,26,6,'#9bbfa1','node-signal')+R(339,138,60,26,6,'#7ca989','node-signal step-2');
  },
  swarm() {
    return R(0,0,480,240,0,'#292a3c')+label(34,41,'Research plan',18,'#f0e8ed')+
      path('M149 128H212 Q221 128 221 119V72Q221 63 230 63H295 M212 128H295 M211 128Q221 128 221 138V180Q221 189 232 189H295','#c8a9d1',2,'draw-trace')+
      R(45,96,108,64,11,'#c8a6d6')+label(67,134,'Mission',17,'#30273c')+
      [0,1,2].map(n=>R(295,44+n*63,137,38,7,'#6e5c78','node-signal step-'+n)+circle(313,63+n*63,5,'#e7c998')+R(328,59+n*63,70-n*9,5,2,'#b8abc1')).join('');
  },
  evidence() {
    return R(0,0,480,240,0,'#dde5e8')+R(167,26,146,50,6,'#344851')+label(212,58,'Claim',20,'#f0f6f6')+
      path('M240 78V103 M134 123V109 Q134 103 141 103H339 Q346 103 346 110V123','#567984',2,'draw-trace')+
      [61,272].map((x,i)=>'<g class="evidence-card step-'+i+'">'+R(x,124,147,77,8,'#fcffff')+label(x+15,151,'Source '+(i?'B':'A'),16,'#36515a')+bars(x+15,165,[90,69],'#a0b6bd')+'</g>').join('');
  },
  support() {
    return R(0,0,480,240,0,'#dae9e2')+R(54,30,372,179,10,'#f8fcf9')+R(54,30,76,179,8,'#30584d')+
      [0,1,2,3].map(n=>R(68,57+31*n,46-n*4,5,2,'#94b2a4')).join('')+label(148,60,'Case review',18,'#2d493c')+
      R(148,78,144,39,10,'#e1eae2')+bars(162,91,[92,68],'#8fa89c')+
      '<g class="float-card">'+R(223,129,177,45,10,'#c3dccb')+bars(237,144,[112,86],'#6f9986')+'</g>';
  },
  gateway() {
    return R(0,0,480,240,0,'#172d37')+label(34,41,'Phone gateway',18,'#ecf2eb')+
      R(49,83,68,109,12,'#bad3d6')+R(56,90,54,86,7,'#32515e')+circle(83,183,3,'#476674')+
      path('M121 137H164l8-25 11 50 13-69 15 77 11-33H267','#b3e4c7',3,'draw-trace')+
      R(271,78,147,101,8,'#b9cdd3')+R(279,86,131,82,4,'#2e4a57')+path('M343 180v13 M317 194h52','#b9cdd3',4)+'<g class="signal-readout">'+bars(298,108,[71,91,50],'#91bfb1')+'</g>';
  },
};
function sketch(project, esc) {
  return art[sceneTypes[project.id]]?.() || R(0,0,480,240,0,'#243d30') + label(36,136,esc(project.title),28,'#e1efdc');
}
export function projectArt(project, esc, thumbnail=false) {
  if (project.preview) {
    const motion = project.id === 'thesus' ? ' data-motion-src="projects/thesus/assets/handoff.gif"' : '';
    return `<img class="gallery-poster" src="${esc(project.preview)}"${motion} alt="" width="960" height="488">`;
  }
  const content = thumbnail ? `<use href="#art-${project.id}"/>` : sketch(project,esc);
  return `<svg class="gallery-art" viewBox="0 0 480 240" aria-hidden="true" focusable="false">${content}</svg>`;
}
export function renderGallery(projects, esc) {
  if (!projects.length) return '';
  const slides = projects.map((p,i)=>`<a class="gallery-stage" data-slide="${p.id}" href="projects/${p.id}/" aria-label="Open ${esc(p.title)}" title="${esc(p.title)}"${i ? ' hidden' : ''}>${projectArt(p,esc)}</a>`).join('');
  return `<section class="gallery" data-gallery aria-label="Project previews">${slides}</section>`;
}

export function renderAtlas(projects, owner, esc) {
  if (!projects.length) return '';
  const groups = [...new Set(projects.map(p=>p.group || 'Projects'))];
  const symbols = projects.filter(p=>!p.preview).map(p=>`<symbol id="art-${p.id}" viewBox="0 0 480 240">${sketch(p,esc)}</symbol>`).join('');
  const groupsHTML = groups.map((group,i)=>`<section class="atlas-lane tone-${i % 3}" data-lane>
    <h3>${esc(group)}</h3><ul>${projects.filter(p=>(p.group || 'Projects') === group).map(p=>`<li><a id="atlas-${p.id}"${p.map ? ` data-legacy-id="${esc(p.map)}"` : ''} data-station="${p.id}" href="projects/${p.id}/"><span class="station-art">${projectArt(p,esc,true)}</span><span>${esc(p.title)}</span></a></li>`).join('')}</ul></section>`).join('');
  const edges = projects.flatMap(p=>(p.mapLinks || []).map(edge=>({...edge,from:p.id})));
  const panels = projects.map((p,i)=>{
    const related = edges.filter(e=>e.from===p.id || e.to===p.id).map(e=>{
      const other = projects.find(item=>item.id===(e.from===p.id ? e.to : e.from));
      return `<a data-linked-station="${other.id}" href="#atlas-${other.id}">${esc(e.label)} · ${esc(other.title)}</a>`;
    });
    return `<article class="atlas-detail" data-atlas-panel="${p.id}"${i?' hidden':''}>
      <div class="atlas-thumbnail" aria-hidden="true">${projectArt(p,esc,true)}</div>
      <div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>${related.length?`<div class="atlas-related">${related.join('')}</div>`:''}</div>
      <a class="atlas-open" href="projects/${p.id}/" aria-label="Open ${esc(p.title)} project page">Open project</a></article>`;
  }).join('');
  return `<div class="atlas" data-atlas><svg width="0" height="0" class="atlas-defs" aria-hidden="true" focusable="false"><defs>${symbols}</defs></svg><div class="atlas-canvas">
    <div class="atlas-root">${esc(owner)}</div><div class="atlas-lanes">${groupsHTML}</div>
    <svg class="atlas-wires" aria-hidden="true" focusable="false"></svg></div>
    <div class="atlas-panels">${panels}</div><p class="sr-only" aria-live="polite" data-atlas-status></p></div>`;
}

