import { renderWindow } from './product-window.mjs';
import { icon, tones } from './product-art.mjs';
// Reuse the same glyph in the map, directory and preview toolbar.
export function projectArt(project) {
  const art=project.story?.art||'map', tone=project.story?.tone||'lime';
  return `<span class="project-emblem" style="--tint:${tones[tone]}">${icon(art,24)}</span>`;
}
export const renderGallery=renderWindow;

export function renderAtlas(projects, owner, esc) {
  if (!projects.length) return '';
  const groups = [...new Set(projects.map(p=>p.group || 'Projects'))];
  const groupsHTML = groups.map((group,i)=>`<section class="atlas-lane tone-${i % 3}" data-lane>
    <h3>${esc(group)}</h3><ul>${projects.filter(p=>(p.group || 'Projects') === group).map(p=>`<li><a id="atlas-${p.id}"${p.map ? ` data-legacy-id="${esc(p.map)}"` : ''} data-station="${p.id}" href="projects/${p.id}/"><span class="station-art">${projectArt(p)}</span><span>${esc(p.title)}</span></a></li>`).join('')}</ul></section>`).join('');
  const edges = projects.flatMap(p=>(p.mapLinks || []).map(edge=>({...edge,from:p.id})));
  const panels = projects.map((p,i)=>{
    const related = edges.filter(e=>e.from===p.id || e.to===p.id).map(e=>{
      const other = projects.find(item=>item.id===(e.from===p.id ? e.to : e.from));
      return `<a data-linked-station="${other.id}" href="#atlas-${other.id}">${esc(e.label)} · ${esc(other.title)}</a>`;
    });
    return `<article class="atlas-detail" data-atlas-panel="${p.id}"${i?' hidden':''}>
      <div class="atlas-thumbnail" aria-hidden="true">${projectArt(p)}</div>
      <div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>${related.length?`<div class="atlas-related">${related.join('')}</div>`:''}</div>
      <a class="atlas-open" href="projects/${p.id}/" aria-label="Open ${esc(p.title)} project page">Open project</a></article>`;
  }).join('');
  return `<div class="atlas" data-atlas><div class="atlas-canvas">
    <div class="atlas-root">${esc(owner)}</div><div class="atlas-lanes">${groupsHTML}</div>
    <svg class="atlas-wires" aria-hidden="true" focusable="false"></svg></div>
    <div class="atlas-panels">${panels}</div><p class="sr-only" aria-live="polite" data-atlas-status></p></div>`;
}

