export function selection(rows, query) {
  const term=query.trim().toLowerCase();
  const visible=rows.map(r=>[r.prompt,r.answer].join(' ').toLowerCase().includes(term));
  const included=rows.filter(r=>r.selected).map(({prompt,answer})=>({prompt,answer}));
  return {visible,included};
}
export function jsonl(included) {
  return included.map(row=>JSON.stringify(row)+'\n').join('');
}
function initArchive(lab) {
  const search=lab.querySelector('[type=search]');
  const rows=[...lab.querySelectorAll('fieldset label')];
  const download=lab.querySelector('button');
  const status=lab.querySelector('[role=status]');
  function update(){
    const {visible,included}=selection(rows.map(row=>({
      prompt:row.querySelector('b').textContent,answer:row.querySelector('span span').textContent,
      selected:row.querySelector('input').checked
    })),search.value);
    rows.forEach((row,i)=>row.hidden=!visible[i]);
    const count=visible.filter(Boolean).length;
    status.textContent=`${count} ${count===1?'match':'matches'} · ${included.length} selected in total`;
    download.disabled=!included.length;
    return included;
  }
  lab.addEventListener('input',update);
  download.addEventListener('click',()=>{
    const included=update();
    if(!included.length) return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([jsonl(included)],{type:'application/x-ndjson'}));
    link.download='capitals.v1.jsonl';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  update();
}
function initCall(lab) {
  const buttons=[...lab.querySelectorAll('button')];
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
    lab.querySelectorAll('[data-private]').forEach(note=>note.hidden=i===0);
  }));
}
if (typeof document!=='undefined'){
  document.querySelectorAll('[data-archive]').forEach(initArchive);
  document.querySelectorAll('[data-call]').forEach(initCall);
}

