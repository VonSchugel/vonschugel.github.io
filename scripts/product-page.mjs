import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { icon } from './product-art.mjs';
import { renderWindow, storyFor } from './product-window.mjs';

function fragment(source, start, end) {
  const first=source.indexOf(start), last=source.indexOf(end, first+start.length);
  if (first<0 || last<0) throw new Error(`Missing demo boundary: ${start} … ${end}`);
  return source.slice(first,last);
}

// Dedicated demos stay in their original directories. Preserve deep links, scripts,
// relative assets and the recorded EIDOS panel without duplicating its data.
async function existingDemo(root,id) {
  const load=file=>readFile(path.join(root,'projects',id,file),'utf8');
  const html=await load('index.html');
  if(id==='swarm-studio') return {
    head:'<link rel="stylesheet" href="studio.css"><script type="module" src="studio.js"></script>',
    body:`<div class="studio">${fragment(html,'<section class="bench"','</main>')}</div>`,
    actions:[['#rehearsal','Run a case'],['app/','Launch demo app']]
  };
  if(id==='thesus'){
    const css=(await load('styles.css')).replace(':root {',':scope {').replace('body {',':scope {');
    return {
      head:`<style>@scope (.browser-lab) {${css}}</style><script src="demo.js" defer></script>`,
      body:`<div class="browser-lab">
        ${fragment(html,'<section id="demo"','</section>')}</section>
        ${fragment(html,'<section class="setup"','</main>')}
        <a class="text-link" href="https://github.com/VonSchugel/thesus/blob/main/ARCHITECTURE.md">Architecture</a>
      </div>`,
      actions:[['#demo','Try the handoff'],['#setup','Local setup']]
    };
  }
  if(id==='eidos'){
    const css=fragment(html,'<style>','</style>').slice(7).replace(':root{',':scope{').replace('body{',':scope{');
    // Restrict the embedded report's delegated click handler to its own buttons.
    const report=fragment(html,'<main>','</body>').replace('<main>','<div>').replace('</main>','</div>')
      .replace("document.addEventListener('click'", "document.getElementById('experiments').addEventListener('click'");
    return {
      head:`<style>@scope (.experiment-lab) {${css}}</style>`,
      body:`<div class="experiment-lab" id="experiments"><h2>What transfers when a world changes?</h2>
        <p>Explore 192 recorded trials or run all 13 experiments locally with Python 3.9 or newer.</p>
        ${report}</div>`,
      actions:[['#experiments','Explore trials'],['https://github.com/VonSchugel/EIDOS/releases/download/v0.2.0/EIDOS-0.2.0.zip','Download 0.2.0']]
    };
  }
  throw new Error(`Add a demo adapter for ${id} or omit the local demo URL.`);
}

function samples(id) {
  if(id==='data-osint') return {
    head:'<script type="module" src="../../assets/js/samples.js"></script>',
    actions:[['#sample','Review examples']],
    body:`<section class="sample" id="sample" data-archive>
      <div><p class="eyeline">${icon('archive')} Sample archive</p><h2>Which answers belong in the test set?</h2>
      <p>Search three fictional exchanges. Select the answers you would keep, then download your selection as JSONL.</p></div>
      <div class="lab-desk"><label>Search prompts and answers<input type="search" placeholder="Try “capital”" autocomplete="off"></label>
        <fieldset><legend class="sr-only">Include in the export</legend>
          ${[['What is the capital of Morocco?','Rabat'],['Which city is Morocco’s capital?','Casablanca'],['What is the capital of Portugal?','Lisbon']].map(([q,a])=>`<label><input type="checkbox"><span><b>${q}</b><span>${a}</span></span></label>`).join('')}
        </fieldset>
        <div class="kit-actions"><button disabled type="button" class="kit-primary">Download JSONL</button><span role="status">3 matches · 0 selected</span></div>
      </div></section>`
  };
  if(id==='kerys') return {
    head:'<script type="module" src="../../assets/js/samples.js"></script>',
    actions:[['#sample','Inspect the call']],
    body:`<section class="sample" id="sample" data-call>
      <div><p class="eyeline">${icon('voice')} Scripted call</p><h2>What did the caller hear?</h2>
      <p>Switch between the public transcript and the reviewer’s copy to see when the agent had enough evidence to propose a handoff.</p></div>
      <div class="lab-desk"><div class="channels" role="group" aria-label="Transcript view"><button type="button" aria-pressed="true">Caller</button><button type="button" aria-pressed="false">Reviewer</button></div>
        <ol class="turns">
          <li><b>Caller</b>Our team can’t sign in after this morning’s update.</li>
          <li data-private hidden><b>${icon('lock',14)} Private observer</b>Check how many people are affected before setting a priority.</li>
          <li><b>Agent</b>Is everyone affected, or just one person?</li>
          <li><b>Caller</b>Everyone, across two offices. Password resets didn’t help.</li>
          <li data-private hidden><b>${icon('lock',14)} Private observer</b>Team-wide impact confirmed. Propose priority support.</li>
          <li><b>Agent</b>I’ll include both offices and the failed resets in the handoff.</li>
        </ol>
      </div></section>`
  };
  return {};
}

export async function productPage(project, data, root, esc) {
  const {profile,articles}=data, {id,github,demo,tags}=project;
  const story=storyFor(project);
  const isLocal=demo===`projects/${id}/`;
  const lab=isLocal?await existingDemo(root,id):samples(id);
  const publication=profile.substack && demo===profile.substack;
  const reading=publication?articles.filter(a=>new URL(a.url).origin===new URL(demo).origin):[];
  const name=esc(project.title), owner=esc(profile.name);
  const url=new URL(`projects/${id}/`,profile.siteUrl.replace(/\/+$/,'')+'/').href;
  const actions=lab.actions || [];
  if(demo && !isLocal) actions.push([new URL(demo,profile.siteUrl+'/').href,publication?'Read on Substack':'Visit website']);
  if(id==='personal-web') actions.push(['../../#connections','Explore the map']);
  if(!actions.length && github) actions.push([github,'Source on GitHub']);
  if(!actions.length && story.steps.length>1) actions.push(['#preview','Explore the steps']);
  if(actions.length<2) actions.push(['#guide','How it works']);
  const sections=[['why','Why it exists'],['how','How it works'],['know','Know-how']].filter(([key])=>story[key]);
  const extra=project.notes?.length && project.story ? project.notes : [];
  const refs=[
    github && [github,'Source on GitHub'],
    ['../../#atlas-'+id,'View in project map'],
    ['../../#work','All projects']
  ].filter(Boolean);
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${name} · ${owner}</title>
  <meta name="description" content="${esc(project.description)}">
  <link rel="canonical" href="${esc(url)}">
  <link rel="icon" href="${id==='thesus'?'assets/mark.svg':'../../assets/favicon.svg'}" type="image/svg+xml">
  <script src="../../assets/js/theme.js"></script>
  <link rel="stylesheet" href="../../assets/css/styles.css">
  ${lab.head || ''}
  <link rel="stylesheet" href="../../assets/css/product.css">
  <link rel="stylesheet" href="../../assets/css/project-page.css">
  <script type="module" src="../../assets/js/product-window.js"></script>
</head><body class="product-page">
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="product-wrap">
    <header class="kit-head"><a class="kit-home" href="../../"><span class="brand-tea" aria-hidden="true">${data.teaLogo||''}</span>${owner.toLowerCase()}.</a>
      <nav aria-label="Portfolio"><a href="../../#work">All projects</a><a href="../../#atlas-${id}">Project map</a>
      <button type="button" class="icon-button" data-project-theme hidden>${icon('moon')}${icon('sun')}</button></nav>
    </header>
    <main id="main">
      <div class="kit-hero">
        <div class="kit-copy">
          <p class="eyeline">${icon(story.art,22)}${esc(story.kind)}</p>
          <h1>${name}</h1>
          <p class="kit-summary">${esc(project.description)}</p>
          <div class="kit-actions">${actions.map(([href,text],i)=>`<a class="${i?'kit-secondary':'kit-primary'}" href="${esc(href)}">${esc(text)}</a>`).join('')}</div>
        </div>
        <div id="preview">${renderWindow([project],esc,false)}</div>
      </div>
      <section class="guide" id="guide" aria-label="About ${name}">
        ${sections.map(([key,title])=>`<article>${icon(key,28)}<h2>${title}</h2><p>${esc(story[key])}</p></article>`).join('')}
      </section>
      ${lab.body||''}
      ${extra.length?`<section class="kit-notes"><h2>Project notes</h2>${extra.map(n=>`<details><summary>${esc(n.title)}${icon('plus',18)}</summary><p>${esc(n.description)}</p></details>`).join('')}</section>`:''}
      ${reading.length?`<section class="kit-notes"><h2>Essays</h2>${reading.map(a=>`<a href="${esc(a.url)}">${esc(a.title)}</a>`).join('')}</section>`:''}
    </main>
    <footer class="kit-foot"><span>${tags.map(t=>esc(t)).join(' · ')}</span><nav aria-label="Resources">${refs.map(([href,label])=>`<a href="${esc(href)}">${label}</a>`).join('')}</nav></footer>
  </div>
</body></html>`;
}

