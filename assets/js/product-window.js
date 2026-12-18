// The same player drives both the profile and the single-project pages.
export const STEP_MS = 3100;
export function advance(index, step, length, total, rotate) {
  if (step + 1 < length) return [index, step + 1, true];
  return rotate && total > 1 ? [(index+1)%total, 0, true] : [index,step,false];
}

export function initWindow(root) {
  const scenes = Array.from(root.querySelectorAll('[data-product]'), el => ({
    el, link:el.querySelector('[data-slide]'), frames:[...el.querySelectorAll('[data-frame]')],
    tabs:[...el.querySelectorAll('[data-step]')]
  }));
  if (!scenes.length) return;
  const toggle=root.querySelector('[data-transport]');
  const open=root.querySelector('[data-open]');
  const menu=root.querySelector('select');
  const status=root.querySelector('[data-window-status]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0, step=0, visible=false, playing=!motion.matches, rotate=!!menu;
  let timer, finished=false, hovered=false;
  root.classList.add('ready');
  function schedule(){
    clearTimeout(timer);
    const scene=scenes[index];
    toggle.hidden=scene.frames.length<2 && !rotate;
    toggle.setAttribute('aria-label',finished?'Replay preview':playing?'Pause preview':'Play preview');
    toggle.title=toggle.getAttribute('aria-label');
    root.toggleAttribute('data-playing',playing);
    const active=visible && playing && !document.hidden;
    root.toggleAttribute('data-running',active);
    if (!active || scene.el.querySelector('.scene-stack:focus-within')) return;
    timer=setTimeout(()=>{
      const end=step+1===scene.frames.length;
      if(end && rotate && (hovered || root.matches(':focus-within'))){
        schedule();
        return;
      }
      const [next,frame,continues]=advance(index,step,scene.frames.length,scenes.length,rotate);
      finished=!continues;
      playing=continues;
      show(next,frame);
    },STEP_MS);
  }
  function show(next,frame,announce=false) {
    if(index!==next) scenes[index].el.hidden=true;
    index=next; step=frame;
    const {el,tabs,frames,link}=scenes[index];
    const input=el.querySelector('[data-name]');
    if(input && step===2) el.querySelector('[data-receipt]').textContent=input.value.trim() || input.defaultValue;
    if(input && step===0) input.value=input.defaultValue;
    el.hidden=false;
    el.dataset.phase=String(step);
    frames.forEach((node,i)=>node.hidden=i!==step);
    tabs.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===step));
      button.toggleAttribute('data-complete',i<step);
    });
    if(menu) menu.value=el.dataset.product;
    if(open) open.href=link.href;
    if(announce) status.textContent=el.querySelector('.scene-brand').textContent.trim()+' · '+frames[step].innerText.replace(/\n/g,' · ');
    schedule();
  }
  function select(next) {
    finished=false;
    rotate=false;
    playing=!motion.matches;
    show((next+scenes.length)%scenes.length,0,true);
  }
  menu?.addEventListener('change',()=>select(menu.selectedIndex));
  root.querySelector('[data-prev]')?.addEventListener('click',()=>select(index-1));
  root.querySelector('[data-next]')?.addEventListener('click',()=>select(index+1));
  if(root.closest('#preview')){
    document.querySelector('a[href="#preview"]')?.addEventListener('click',()=>{
      manual(0);
      scenes[0].tabs[0]?.focus({preventScroll:true});
    });
  }
  function manual(frame){
    playing=false; rotate=false;
    finished=frame===scenes[index].frames.length-1;
    show(index,frame,true);
  }
  root.addEventListener('focusin',event=>{
    if(event.target.closest('.scene-stack')) {
      playing=false; rotate=false;
      finished=step===scenes[index].frames.length-1;
      schedule();
    }
  });
  root.addEventListener('keydown',event=>{
    if(event.key==='Enter' && event.target.matches('[data-name]')){
      event.preventDefault();
      event.target.closest('[data-frame]').querySelector('[data-act]').click();
    }
  });
  root.addEventListener('click',event=>{
    if(event.target.closest('[data-act]')){
      manual((step+1)%scenes[index].frames.length);
      scenes[index].frames[step].querySelector('[data-name],[data-act]')?.focus({preventScroll:true});
      return;
    }
    const button=event.target.closest('[data-step]');
    if (!button) return;
    manual(Number(button.dataset.step));
  });
  toggle.addEventListener('click',()=>{
    playing=!playing;
    if (finished && playing) {
      finished=false;
      show(index,0,true);
    } else schedule();
  });
  root.addEventListener('pointerenter',event=>{hovered=event.pointerType==='mouse'});
  root.addEventListener('pointerleave',()=>{hovered=false});
  motion.addEventListener('change',()=>{if(motion.matches){playing=false; schedule()}});
  document.addEventListener('visibilitychange',schedule);
  if (typeof IntersectionObserver!=='undefined') {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; schedule()},{threshold:0.15}).observe(root);
  } else visible=true;
  show(0,0);
}

if (typeof document!=='undefined') {
  document.querySelectorAll('[data-window]').forEach(initWindow);
  const theme=document.querySelector('[data-project-theme]');
  if(theme){
    const html=document.documentElement;
    const sync=()=>theme.setAttribute('aria-label',html.dataset.theme==='dark'?'Switch to light theme':'Switch to dark theme');
    sync();
    theme.hidden=false;
    theme.addEventListener('click',()=>{
      html.dataset.theme=html.dataset.theme==='dark'?'light':'dark';
      try { localStorage.setItem('marqicci-theme',html.dataset.theme) } catch { /* Session-only fallback. */ }
      sync();
    });
  }
}

