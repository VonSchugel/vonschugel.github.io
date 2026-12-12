import {templates, createMission, findings, duration, updateMission, handoff} from './model.js';

const el = id => document.getElementById(id);
const prefix = 'swarm-studio-demo:v1:';
const missions = new Map();
let selected;
let clock;
let persistent = true;
function restore() {
  try {
    for (const key of Object.keys(localStorage).filter(key=>key.startsWith(prefix))) {
      try {
        const m = JSON.parse(localStorage.getItem(key));
        if (key !== prefix + m.id || typeof m.id !== 'string' || !Number.isFinite(m.created)) continue;
        createMission(m,m.id,m.created);
        if (!['ready','running','review','approved'].includes(m.phase) || typeof m.text !== 'string' || !Number.isInteger(m.version)) continue;
        if (m.phase === 'running' && !Number.isFinite(m.started)) continue;
        if (m.phase === 'approved' && !Number.isFinite(m.approvedAt)) continue;
        missions.set(m.id,m);
      } catch { /* Skip a damaged record and retain the other missions. */ }
    }
  } catch { persistent = false; }
}
function save(m) {
  missions.set(m.id,m);
  try {localStorage.setItem(prefix+m.id,JSON.stringify(m));} catch {persistent=false;}
}
function message(text='') {
  el('notice').textContent = [text, persistent ? '' : 'Browser storage is unavailable. Keep this tab open and download your approved handoff.'].filter(Boolean).join(' ');
}
const phases = {ready:'Ready to run', running:'Workers running', review:'Awaiting review', approved:'Approved'};
function historyList() {
  const buttons = [...missions.values()].sort((a,b)=>b.created-a.created).map(m=>{
    const button=document.createElement('button'), status=document.createElement('small');
    button.type='button'; button.textContent=m.title; status.textContent=phases[m.phase]; button.append(status);
    if (m.id===selected) button.setAttribute('aria-current','true');
    button.onclick=()=>openMission(m.id);
    return button;
  });
  el('history').replaceChildren(...buttons);
}
function showForm() {
  clearTimeout(clock); selected=null; historyList(); message();
  el('compose').hidden=false; el('mission').hidden=true;
  el('create').elements.title.focus();
}
function fillForm() {
  const fields=el('create').elements, example=templates[fields.workflow.value];
  for (const name of ['title','owner','question','evidence']) fields[name].value=example[name];
}
function openMission(id) {
  clearTimeout(clock); selected=id;
  let m=missions.get(id);
  if (m.phase==='running') {
    const settled=updateMission(m,'finish',Date.now());
    if (settled!==m) {save(settled); m=settled;}
    else clock=setTimeout(()=>openMission(id),Math.max(1,m.started+duration-Date.now()));
  }
  historyList(); message(); el('compose').hidden=true; el('mission').hidden=false;
  el('kind').textContent=templates[m.workflow].label; el('name').textContent=m.title;
  el('brief').textContent=m.evidence; el('status').textContent=phases[m.phase];
  const reportsReady=m.phase==='review'||m.phase==='approved';
  const board=el('board'); board.replaceChildren();
  function row(role,status,report='') {
    const item=document.createElement('li'), label=document.createElement('strong'), state=document.createElement('small');
    label.textContent=role; state.textContent=status; item.append(label,state);
    if (report) {const p=document.createElement('p'); p.textContent=report; item.append(p);}
    board.append(item);
  }
  for (const f of findings(m)) row(f.role,reportsReady?'Filed':m.phase==='running'?'Running':'Planned',reportsReady?f.report:'');
  row('Synthesis',reportsReady?'Draft '+m.version:'Waiting for the three workers');
  row('Shift handoff',m.phase==='approved'?'Released':'Waiting for approval');
  el('review-heading').textContent=m.phase==='approved'?'Approved handoff':reportsReady?'Review draft '+m.version:'Run control';
  el('instruction').textContent={ready:'Launch the three scripted workers to prepare a first draft.',running:'The workers are processing the mission brief.',review:'Edit the draft and save a revision, or approve the current text.',approved:'The handoff is ready to download with its findings and approval record.'}[m.phase];
  el('draft-wrap').hidden=!reportsReady; el('draft').value=m.text; el('draft').readOnly=m.phase==='approved';
  for (const [key,visible] of Object.entries({run:m.phase==='ready',approve:m.phase==='review',revise:m.phase==='review',export:m.phase==='approved'})) el(key).hidden=!visible;
  editState();
}
function editState() {
  const m=missions.get(selected); if (!m) return;
  const value=el('draft').value.trim();
  el('approve').disabled=!value || value!==m.text;
  el('revise').disabled=!value || value===m.text;
}
el('new').onclick=showForm;
el('create').elements.workflow.onchange=fillForm;
el('create').onsubmit=event=>{
  event.preventDefault();
  try {
    const m=createMission(Object.fromEntries(new FormData(event.target)),crypto.randomUUID(),Date.now());
    save(m); openMission(m.id); el('run').focus(); fillForm();
  } catch(error) {message(error.message);}
};
el('draft').oninput=editState;
for (const action of ['run','revise','approve']) el(action).onclick=()=>{
  const m=missions.get(selected), next=updateMission(m,action,Date.now(),el('draft').value);
  if (next===m) return;
  save(next); openMission(next.id);
  message(phases[next.phase] + (next.version ? ' · Revision '+next.version : ''));
};
el('export').onclick=()=>{
  const m=missions.get(selected);
  const url=URL.createObjectURL(new Blob([JSON.stringify(handoff(m),null,2)],{type:'application/json'}));
  const link=document.createElement('a'); link.href=url; link.download='swarm-handoff-'+m.id+'.json';
  document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
};
restore(); fillForm();
if (!missions.size) save(createMission({...templates.repair,workflow:'repair'},'sample-repair',Date.now()));
openMission([...missions.values()].sort((a,b)=>b.created-a.created)[0].id);
