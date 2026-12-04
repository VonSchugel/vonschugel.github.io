function initGallery(gallery) {
  const slides = [...gallery.querySelectorAll('[data-slide]')];
  const controls = gallery.querySelector('.gallery-controls');
  if (!slides.length || !controls) return;
  const select = controls.querySelector('select');
  const play = controls.querySelector('[data-play]');
  const position = controls.querySelector('.gallery-position');
  const status = gallery.querySelector('[data-gallery-status]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const poster = gallery.querySelector('[data-motion-src]');
  const still = poster?.getAttribute('src');
  let current = 0, timer, visible = true, hovered = false, playing = !motion.matches;

  function schedule() {
    clearTimeout(timer);
    const running = playing && visible && !hovered && !document.hidden;
    gallery.toggleAttribute('data-running', running);
    play.textContent = playing ? 'Pause' : 'Play';
    play.setAttribute('aria-label', playing ? 'Pause previews' : 'Play previews');
    if (poster) {
      const src = running && !motion.matches && slides[current].contains(poster) ? poster.dataset.motionSrc : still;
      if (poster.getAttribute('src') !== src) poster.setAttribute('src', src);
    }
    if (running) timer = setTimeout(() => show(current + 1, false), 6500);
  }
  function show(index, manual) {
    current = (index + slides.length) % slides.length;
    gallery.toggleAttribute('data-manual-preview', manual);
    for (const [n, slide] of slides.entries()) slide.hidden = n !== current;
    select.value = slides[current].dataset.slide;
    position.textContent = (current + 1) + ' / ' + slides.length;
    if (manual) {
      playing = false;
      status.textContent = select.selectedOptions[0].textContent + ', preview ' + position.textContent;
    }
    schedule();
  }
  controls.hidden = false;
  controls.querySelector('[data-back]').addEventListener('click', () => show(current - 1, true));
  controls.querySelector('[data-forward]').addEventListener('click', () => show(current + 1, true));
  select.addEventListener('change', () => show(select.selectedIndex, true));
  play.addEventListener('click', () => { gallery.removeAttribute('data-manual-preview'); playing = !playing; schedule(); });
  gallery.addEventListener('focusin', event => {
    if (event.target !== play && event.target.matches(':focus-visible')) { playing = false; schedule(); }
  });
  gallery.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = true; schedule(); } });
  gallery.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  motion.addEventListener('change', () => { if (motion.matches) playing = false; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }).observe(gallery);
  show(0, false);
}

function initAtlas(atlas) {
  const canvas = atlas.querySelector('.atlas-canvas');
  const svg = atlas.querySelector('.atlas-wires');
  const stations = [...atlas.querySelectorAll('[data-station]')];
  const panels = [...atlas.querySelectorAll('[data-atlas-panel]')];
  const status = atlas.querySelector('[data-atlas-status]');
  const lanes = [...atlas.querySelectorAll('[data-lane]')];
  if (!stations.length) return;
  let active = stations[0].dataset.station;
  const mobile = matchMedia('(max-width: 660px)');
  function draw() {
    const origin = canvas.getBoundingClientRect();
    if (!origin.width || !origin.height) return;
    const box = el => {
      const r = el.getBoundingClientRect();
      return {x:r.left-origin.left, y:r.top-origin.top, w:r.width, h:r.height};
    };
    const root = box(canvas.querySelector('.atlas-root'));
    svg.setAttribute('viewBox', `0 0 ${origin.width} ${origin.height}`);
    const paths = document.createDocumentFragment();
    function wire(d, tone, selected, relationship=false) {
      const p = document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('d',d);
      p.setAttribute('class', relationship ? 'wire-relationship' : 'tone-' + tone + (selected ? ' wire-active' : ''));
      paths.append(p);
    }
    lanes.forEach((lane,i) => {
      const head = box(lane.querySelector('h3'));
      const nodes = [...lane.querySelectorAll('[data-station]')];
      const tone = i % 3, selectedGroup = nodes.some(n=>n.dataset.station === active);
      const hx = head.x + head.w/2, ry = root.y + root.h, rx = root.x + root.w/2;
      if (mobile.matches) {
        const trunk = head.x - 11;
        wire(`M ${root.x+9} ${ry} V ${ry+7} H ${trunk} V ${head.y+head.h/2} H ${head.x}`,tone,selectedGroup);
      } else {
        const mid = (ry + head.y)/2;
        wire(`M ${rx} ${ry} V ${mid} H ${hx} V ${head.y}`,tone,selectedGroup);
      }
      for (const n of nodes) {
        const r = box(n);
        if (mobile.matches) {
          const col = r.x - 8, junction = head.y + head.h + 6;
          wire(`M ${head.x+12} ${head.y+head.h} V ${junction} H ${col} V ${r.y+r.h/2} H ${r.x}`,tone,n.dataset.station === active);
        } else {
          const rail = head.x + 11;
          wire(`M ${rail} ${head.y+head.h} V ${r.y+r.h/2} H ${r.x}`,tone,n.dataset.station === active);
        }
      }
    });
    if (!mobile.matches) {
      const source = stations.find(n=>n.dataset.station === active);
      const start = box(source);
      const header = box(source.closest('[data-lane]').querySelector('h3'));
      const x1 = start.x + start.w, y1 = start.y + start.h / 2;
      for (const related of stations.filter(n=>n.hasAttribute('data-related'))) {
        const end = box(related);
        const x2 = end.x + end.w, y2 = end.y + end.h / 2;
        const sameLane = source.closest('[data-lane]') === related.closest('[data-lane]');
        const route = sameLane ? `H ${x1+9} V ${y2}` : `H ${x1+14} V ${header.y-8} H ${x2+14} V ${y2}`;
        wire(`M ${x1} ${y1} ${route} H ${x2}`, 0, false, true);
      }
    }
    svg.replaceChildren(paths);
  }
  function choose(id, announce=false) {
    const panel = panels.find(p=>p.dataset.atlasPanel === id);
    if (!panel) return;
    active = id;
    const related = new Set([...panel.querySelectorAll('[data-linked-station]')].map(a=>a.dataset.linkedStation));
    for (const n of stations) {
      n.setAttribute('aria-pressed',String(n.dataset.station === id));
      n.toggleAttribute('data-related',related.has(n.dataset.station));
    }
    for (const p of panels) p.hidden = p !== panel;
    draw();
    if (announce) status.textContent = panel.querySelector('h3').textContent + ' selected. Project preview is below the map.';
  }
  function fromHash() {
    if (location.hash.startsWith('#atlas-')) {
      choose(location.hash.slice(7));
    } else if (location.hash.startsWith('#map-detail-')) {
      const node = stations.find(n=>n.dataset.legacyId === location.hash.slice('#map-detail-'.length));
      if (node) {
        choose(node.dataset.station);
        node.scrollIntoView({block:'center', behavior:'instant'});
      }
    } else if (['#project-network','#project-compatibility'].includes(location.hash)) {
      atlas.scrollIntoView({block:'start', behavior:'instant'});
    }
  }
  stations.forEach(n => {
    n.setAttribute('role','button');
    n.addEventListener('keydown', e => {
      if (e.key === ' ') { e.preventDefault(); n.click(); }
      if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const i = stations.indexOf(n);
      const next = e.key==='Home' ? 0 : e.key==='End' ? stations.length-1 : (i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+stations.length)%stations.length;
      stations[next].focus(); choose(stations[next].dataset.station,true);
    });
  });
  atlas.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const target = e.target.closest('[data-station],[data-linked-station]');
    if (!target) return;
    e.preventDefault();
    choose(target.dataset.station || target.dataset.linkedStation, true);
    if (target.hasAttribute('data-linked-station')) stations.find(s=>s.dataset.station === active)?.focus({preventScroll:true});
    if (mobile.matches) panels.find(p=>!p.hidden).scrollIntoView({block:'nearest',behavior:'instant'});
  });
  choose(active);
  fromHash();
  window.addEventListener('hashchange',fromHash);
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  lanes.forEach(lane=>observer.observe(lane));
  document.fonts.ready.then(draw);
}

export function initProjectGallery() {
  document.querySelectorAll('[data-gallery]').forEach(initGallery);
  document.querySelectorAll('[data-atlas]').forEach(initAtlas);
}

