import { icon, illustration, products, tones } from './product-art.mjs';

export function validateStory(story, label) {
  if (story === undefined) return;
  const check = (obj,keys) => {
    for (const k of keys) if(typeof obj?.[k] !== 'string' || !obj[k].trim())
      throw new Error(`${label}.story needs a nonempty ${k}.`);
  };
  check(story, ['art','tone','task','kind','why','how','know']);
  if (!products.includes(story.art) || !Object.hasOwn(tones,story.tone))
    throw new Error(`${label}.story needs a known illustration and tone.`);
  if (!Array.isArray(story.steps) || story.steps.length !== 3)
    throw new Error(`${label}.story needs three preview steps.`);
  for (const step of story.steps) check(step, ['label','actor','title','value','result']);
}

// An ordinary catalog entry remains readable even while its bespoke story is being written.
export function storyFor(p) {
  return p.story ?? {
    art:'map', tone:'lime', kind:p.group || 'Project', task:p.title, why:p.description,
    how:p.notes?.[0]?.description, know:p.notes?.[1]?.description,
    steps:[{label:'Overview',actor:p.group || 'Project',title:p.title,value:p.tags.join(' · '),result:p.year || ''}]
  };
}

const actions = {
  thesus: ['Take control','Submit & return','Start again'],
  'data-osint':['Review match','Approve example','Start again'],
  kerys:['Show reply','See private note','Start again']
};

function frame(step, i, art, esc, id) {
  const actor = step.actor === 'Agent' ? 'agent' : step.actor === 'You' || step.actor === 'Caller' ? 'person' : step.actor === 'Private observer' ? 'lock' : art;
  const edit = id==='thesus' && i===1;
  const labels = Object.hasOwn(actions,id) && actions[id];
  return `<div class="scene" data-frame="${i}"${i?' hidden':''}>
    <span class="scene-owner">${icon(actor,16)}${esc(step.actor)}</span>
    <strong>${esc(step.title)}</strong>
    ${edit?`<input class="scene-value" aria-label="Sample attendee" autocomplete="off" maxlength="32" data-name value="${esc(step.value)}">`:
      `<span class="scene-value"${id==='thesus' && i===2?' data-receipt':''}>${esc(step.value)}</span>`}
    <span class="scene-result">${i===2?icon('check',16):''}${esc(step.result)}</span>
    ${labels?`<button type="button" class="scene-action" data-act>${esc(labels[i])}</button>`:''}
  </div>`;
}

function slide(p,i,esc,home) {
  const {art,kind,steps,tone,task}=storyFor(p);
  const name=esc(p.title);
  const mark=`<span class="mini-mark">${icon(art,19)}</span>${name}`;
  const target=`projects/${p.id}/`;
  const title=home?`<a class="scene-brand" data-slide="${p.id}" href="${target}" aria-label="Open ${name}">${mark}</a>`:`<span class="scene-brand">${mark}</span>`;
  const interactive=steps.length>1;
  return `<div class="sequence" data-product="${p.id}" data-phase="0" style="--tint:${tones[tone]}"${i?' hidden':''}>
    <div class="window-top">${title}<span class="window-kind">${esc(kind)}</span></div>
    <div class="window-view">
      <div class="stage-art">${illustration(art,'stage-'+p.id)}</div>
      <div class="scene-stack">${steps.map((s,n)=>frame(s,n,art,esc,p.id)).join('')}</div>
      <span class="sample-caption">Preview · ${esc(task)}</span>
    </div>
    ${interactive?`<div class="trace-bar" role="group" aria-label="${name} preview steps">
      ${steps.map((s,n)=>`<button type="button" data-step="${n}" aria-pressed="${n===0}"><i></i>${esc(s.label)}</button>`).join('')}
    </div>`:''}
  </div>`;
}

export function renderWindow(projects, esc, home = true) {
  if (!projects.length) return '';
  const multi = projects.length>1;
  const items=projects.map((p,i)=>slide(p,i,esc,home)).join('');
  const pick=multi?`<div class="window-pick">
    <div class="window-choose">${icon('grid',16)}<select aria-label="Preview a project">${projects.map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select>${icon('down',16)}</div>
    <button type="button" data-prev aria-label="Previous project">${icon('prev',18)}</button>
    <button type="button" data-next aria-label="Next project">${icon('next',18)}</button>
    <a class="window-open" data-open href="projects/${projects[0].id}/">Open project</a>
  </div>`:'';
  return `<section class="showcase" data-window aria-label="${home?'Project previews':'Product preview'}">
    <div class="window-shell">
      ${items}
      <button type="button" class="transport" aria-label="Play preview" data-transport hidden>${icon('pause',18)}${icon('play',18)}</button>
    </div>
    ${pick}<span class="sr-only" role="status" data-window-status></span>
  </section>`;
}

