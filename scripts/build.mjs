import { readFile, writeFile, mkdir, cp, rm, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderNetwork } from './render-network.mjs';
import { renderGallery, renderAtlas, projectArt } from './render-gallery.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTTP_PROTOCOLS = new Set(['https:', 'http:']);
const CONNECTION_STATUSES = { connected: 'Connected', shared: 'Shared stack', separate: 'Separate runtime', idea: 'Idea' };
const RELATION_LABELS = { connected: 'File handoff', shared: 'Shared stack', separate: 'Separate', idea: 'Needs adapter' };
const CONTRACT_FIELDS = { artifact: 'Input', transfer: 'Handoff', result: 'Result', boundary: 'Boundary', evidence: 'Verification' };
const SOURCE_LABELS = { public: 'Public source', private: 'Private repo', local: 'Local source' };
const PROJECT_LANES = ['Capture', 'Review & data', 'Experience'];

export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function string(value, label, required = true) {
  if (typeof value !== 'string' || (required && !value.trim())) throw new Error(`${label} must be ${required ? 'a non-empty' : 'a'} string.`);
  return value;
}

function link(value, label, { optional = false, email = false } = {}) {
  if (optional && (value == null || value === '')) return;
  string(value, label);
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error(`${label} must be a complete URL.`); }
  if (!HTTP_PROTOCOLS.has(parsed.protocol) && !(email && parsed.protocol === 'mailto:')) throw new Error(`${label} has an unsupported URL scheme.`);
  if (parsed.username || parsed.password) throw new Error(`${label} must not contain credentials.`);
}

function validateConnections(connections) {
  if (!Array.isArray(connections)) throw new Error('connections.json must contain an array.');
  const ids = new Set();
  connections.forEach((entry, index) => {
    const label = `connections[${index}]`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`${label} must be an object.`);
    for (const key of ['id', 'title', 'kind', 'summary']) string(entry[key], `${label}.${key}`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.id) || ids.has(entry.id)) throw new Error(`${label}.id must be unique and contain lowercase letters, numbers, or hyphens.`);
    ids.add(entry.id);
    const visibility = entry.visibility ?? 'public';
    if (!Object.hasOwn(SOURCE_LABELS, visibility)) throw new Error(`${label}.visibility must be public, private, or local.`);
    if (entry.lane != null && !PROJECT_LANES.includes(entry.lane)) throw new Error(`${label}.lane is not a recognised work area.`);
    if (entry.repoState != null && (entry.repoState !== 'initialized' || visibility !== 'private')) throw new Error(`${label}.repoState can only mark an initialized private repository.`);
    link(entry.repo, `${label}.repo`, { optional: visibility !== 'public' });
    if (visibility !== 'public' && entry.repo != null) throw new Error(`${label}.repo must be omitted for non-public source.`);
    if (!Array.isArray(entry.stack)) throw new Error(`${label}.stack must be an array of strings.`);
    entry.stack.forEach((item, i) => string(item, `${label}.stack[${i}]`));
    if (!Array.isArray(entry.paths)) throw new Error(`${label}.paths must be an array.`);
    entry.paths.forEach((item, i) => {
      const pathLabel = `${label}.paths[${i}]`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`${pathLabel} must be an object.`);
      if (typeof item.status !== 'string' || !Object.hasOwn(CONNECTION_STATUSES, item.status)) throw new Error(`${pathLabel}.status must be connected, shared, separate, or idea.`);
      string(item.title, `${pathLabel}.title`);
      string(item.description, `${pathLabel}.description`);
      link(item.url, `${pathLabel}.url`, { optional: true });
      if (item.sourceLabel != null) string(item.sourceLabel, `${pathLabel}.sourceLabel`);
    });
  });
  const pairs = new Set();
  connections.forEach((entry, index) => {
    if (entry.relations == null) return;
    if (!Array.isArray(entry.relations)) throw new Error(`connections[${index}].relations must be an array.`);
    entry.relations.forEach((item, i) => {
      const label = `connections[${index}].relations[${i}]`;
      if (!item || typeof item !== 'object' || !ids.has(item.to) || item.to === entry.id) throw new Error(`${label}.to must reference another project.`);
      if (!Object.hasOwn(RELATION_LABELS, item.status)) throw new Error(`${label}.status is not a recognised relationship.`);
      string(item.title, `${label}.title`);
      string(item.description, `${label}.description`);
      if (item.contract != null) {
        if (typeof item.contract !== 'object' || Array.isArray(item.contract)) throw new Error(`${label}.contract must be an object.`);
        for (const field of Object.keys(CONTRACT_FIELDS)) {
          if (field === 'evidence' && item.contract.evidence == null) continue;
          string(item.contract[field], `${label}.contract.${field}`);
        }
      }
      const pair = [entry.id, item.to].sort().join('/');
      if (pairs.has(pair)) throw new Error(`${label} duplicates a project pair.`);
      pairs.add(pair);
    });
  });
}

export function validateData(data) {
  const { profile, projects, articles, experience, cv } = data;
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) throw new Error('profile.json must contain an object.');
  for (const key of ['name', 'role', 'bio', 'intro']) string(profile[key], `profile.${key}`);
  link(profile.siteUrl, 'profile.siteUrl');
  link(profile.github, 'profile.github');
  link(profile.substack, 'profile.substack', { optional: true });
  if (profile.substackName != null) string(profile.substackName, 'profile.substackName');
  if (!Array.isArray(profile.socials)) throw new Error('profile.socials must be an array.');
  profile.socials.forEach((social, index) => {
    string(social.label, `profile.socials[${index}].label`);
    link(social.url, `profile.socials[${index}].url`, { email: true });
  });
  for (const key of ['projects', 'articles', 'experience']) if (!Array.isArray(data[key])) throw new Error(`${key}.json must contain an array.`);
  const ids = new Set();
  projects.forEach((project, index) => {
    const label = `projects[${index}]`;
    for (const key of ['id', 'title', 'description']) string(project[key], `${label}.${key}`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(project.id) || ids.has(project.id)) throw new Error(`${label}.id must be unique and contain lowercase letters, numbers, or hyphens.`);
    ids.add(project.id);
    if (project.year != null && typeof project.year !== 'string' && typeof project.year !== 'number') throw new Error(`${label}.year must be a string or number.`);
    if (project.group != null) string(project.group, `${label}.group`);
    if (!Array.isArray(project.tags) || project.tags.some(tag => typeof tag !== 'string')) throw new Error(`${label}.tags must be an array of strings.`);
    if (project.notes != null) {
      if (!Array.isArray(project.notes)) throw new Error(`${label}.notes must be an array.`);
      for (const note of project.notes) {
        string(note?.title, `${label}.notes.title`);
        string(note?.description, `${label}.notes.description`);
      }
    }
    link(project.github, `${label}.github`, { optional: true });
    if (!/^projects\/[a-z0-9-]+\/$/.test(project.demo ?? '')) {
      link(project.demo, `${label}.demo`, { optional: true });
    }
    if (project.preview != null && !/^projects\/[a-z0-9-]+\/assets\/[a-z0-9-]+\.png$/.test(project.preview)) {
      throw new Error(`${label}.preview must name a bundled project preview image.`);
    }
    if (project.visual != null && !['chat', 'tea', 'pilot', 'data', 'browser'].includes(project.visual)) throw new Error(`${label}.visual is not a recognised card illustration.`);
    if (project.map != null && !/^[a-z0-9][a-z0-9-]*$/.test(project.map)) throw new Error(`${label}.map must be a project ID.`);
  });
  articles.forEach((article, index) => {
    const label = `articles[${index}]`;
    string(article.title, `${label}.title`);
    string(article.description ?? '', `${label}.description`, false);
    link(article.url, `${label}.url`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(article.date ?? '') || Number.isNaN(Date.parse(article.date)) || new Date(article.date).toISOString().slice(0, 10) !== article.date) throw new Error(`${label}.date must be a valid YYYY-MM-DD date.`);
  });
  experience.forEach((entry, index) => {
    for (const key of ['period', 'title', 'organization', 'description']) string(entry[key], `experience[${index}].${key}`, key !== 'description');
  });
  if (!cv || typeof cv !== 'object' || Array.isArray(cv)) throw new Error('cv.json must contain an object.');
  string(cv.summary, 'cv.summary');
  string(cv.now, 'cv.now');
  if (cv.skills != null || cv.toolGroups == null) {
    if (!Array.isArray(cv.skills)) throw new Error('cv.skills must be an array.');
    cv.skills.forEach((skill, index) => string(skill, `cv.skills[${index}]`));
  }
  if (cv.toolGroups != null) {
    if (!Array.isArray(cv.toolGroups) || !cv.toolGroups.length) throw new Error('cv.toolGroups must be a non-empty array.');
    cv.toolGroups.forEach((group, index) => {
      const label = `cv.toolGroups[${index}]`;
      string(group?.title, `${label}.title`);
      if (!Array.isArray(group.tools) || !group.tools.length) throw new Error(`${label}.tools must be a non-empty array.`);
      group.tools.forEach((tool, toolIndex) => string(tool, `${label}.tools[${toolIndex}]`));
      if (group.context != null) string(group.context, `${label}.context`);
    });
  }
  for (const key of ['experience', 'education']) {
    if (cv[key] == null && key === 'education') continue;
    if (!Array.isArray(cv[key])) throw new Error(`cv.${key} must be an array.`);
    cv[key].forEach((entry, index) => {
      string(entry.period, `cv.${key}[${index}].period`);
      string(entry.title, `cv.${key}[${index}].title`);
      if (entry.description != null) string(entry.description, `cv.${key}[${index}].description`, false);
      if (entry.link != null) {
        string(entry.link.label, `cv.${key}[${index}].link.label`);
        link(entry.link.url, `cv.${key}[${index}].link.url`);
      }
    });
  }
  if (data.teaLogo != null) string(data.teaLogo, 'teaLogo', false);
  if (data.connections !== undefined) validateConnections(data.connections);
  for (const project of projects) {
    if (project.mapLinks != null) {
      if (!Array.isArray(project.mapLinks)) throw new Error('mapLinks must be an array.');
      for (const edge of project.mapLinks) {
        if (!ids.has(edge?.to) || edge.to === project.id) throw new Error('A map link must reference another project.');
        string(edge.label, 'mapLinks.label');
      }
    }
    if (project.map && !data.connections?.some(entry => entry.id === project.map)) throw new Error(`Unknown map project: ${project.map}.`);
  }
  return data;
}

const arrow = '<span aria-hidden="true">↗</span>';
const projectRoute = project => `projects/${project.id}/`;

function projectSiteLink(project) {
  return project.demo ? `<a class="project-website" href="${escapeHTML(project.demo)}" aria-label="Visit the ${escapeHTML(project.title)} website">Visit website</a>` : '';
}

export function renderProjects(projects) {
  return projects.map(project => {
    const name = escapeHTML(project.title);
    return `<article class="project-card" data-project="${escapeHTML(project.id)}" data-tags="${escapeHTML(project.tags.join(' ').toLowerCase())}">
      <div class="project-identity"><span class="directory-art" aria-hidden="true">${projectArt(project,escapeHTML,true)}</span><div>${project.year ? `<p class="project-date">${escapeHTML(project.year)}</p>` : ''}<h3><a class="project-page-link" href="${projectRoute(project)}">${name}</a></h3></div></div>
      <div class="project-details"><p class="project-description">${escapeHTML(project.description)}</p>
        <ul class="tags" aria-label="Technologies">${project.tags.map(tag => `<li>${escapeHTML(tag)}</li>`).join('')}</ul></div>
      <span class="project-open" aria-hidden="true">View project</span>
    </article>`;
  }).join('\n');
}

export function renderArticles(articles) {
  if (!articles.length) return '<div class="writing-empty"><p>More thoughts soon.</p></div>';
  return [...articles].sort((a, b) => b.date.localeCompare(a.date)).map(article => {
    const date = new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${article.date}T12:00:00Z`));
    return `<article class="article-row"><time class="mono" datetime="${escapeHTML(article.date)}">${date}</time><div class="article-content"><h3><a href="${escapeHTML(article.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(article.title)}</a></h3></div><span class="arrow" aria-hidden="true">↗</span></article>`;
  }).join('\n');
}

const timelineMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function timelineDate(period) {
  const label = period.trim();
  if (/^(ongoing|present|current)$/i.test(label)) return { year: 'Ongoing', rank: Infinity, month: 0, label: '' };
  // A start year determines the position. Keep other authored period formats readable.
  const start = /^(?:([a-z]+)\s+)?(\d{4})\b/i.exec(label);
  if (!start) return { year: label, rank: -Infinity, month: 0, label: '' };
  const [, monthName, year] = start;
  const month = timelineMonths.findIndex(name => name.toLowerCase() === monthName?.slice(0, 3).toLowerCase()) + 1;
  const suffix = label.slice(start[0].length).trim();
  const ongoing = /^[-–—]\s*(ongoing|onoging|present)$/i.test(suffix);
  const standard = (!monthName || month) && (!suffix || ongoing);
  const dateLabel = standard ? [timelineMonths[month - 1], ongoing && 'Ongoing'].filter(Boolean).join(' · ') : label;
  return { year, rank: Number(year), month, label: dateLabel };
}

function renderTimeline(id, heading, items) {
  if (!items.length) return '';
  const groups = new Map();
  for (const entry of items) {
    const date = timelineDate(entry.period);
    if (!groups.has(date.year)) groups.set(date.year, { ...date, entries: [] });
    groups.get(date.year).entries.push({ entry, date });
  }
  const years = [...groups.values()].sort((a, b) => b.rank - a.rank);
  const rows = years.map(group => {
    // Stable sorting preserves author order within the same month.
    const milestones = group.entries.sort((a, b) => b.date.month - a.date.month).map(({ entry, date }) => {
      const contents = [
        date.label && `<p class="cv-entry-meta">${escapeHTML(date.label)}</p>`,
        `<h5>${escapeHTML(entry.title)}</h5>`,
        entry.organization && `<p class="cv-organization">${escapeHTML(entry.organization)}</p>`,
        entry.description && `<p class="cv-entry-copy">${escapeHTML(entry.description)}</p>`,
        entry.link && `<a class="cv-entry-link" href="${escapeHTML(entry.link.url)}">${escapeHTML(entry.link.label)} ${arrow}</a>`,
      ];
      return `<li class="cv-entry">${contents.filter(Boolean).join('')}</li>`;
    });
    return `<li class="cv-phase"><h4 class="cv-period">${escapeHTML(group.year)}</h4><ol class="cv-phase-entries" role="list">${milestones.join('')}</ol></li>`;
  });
  return `<article class="cv-chapter" id="${id}"><h3>${heading}</h3><ol class="cv-timeline" role="list">${rows.join('')}</ol></article>`;
}

export function renderExperience(experience) {
  const entries = experience.map(({ period, title, organization, description }) => ({ period, title, organization, description }));
  return renderTimeline('experience', 'Experience', entries);
}

export function renderCV(cv, experience = []) {
  const tools = (items, label) => `<ul class="cv-skills" role="list" aria-label="${escapeHTML(label)}">${items.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`;
  const toolList = cv.toolGroups
    ? `<div class="cv-tool-groups">${cv.toolGroups.map(group => `<div class="cv-tool-group"><h4>${escapeHTML(group.title)}</h4>${group.context ? `<p>${escapeHTML(group.context)}</p>` : ''}${tools(group.tools, group.title)}</div>`).join('')}</div>`
    : tools(cv.skills, 'Tools and technologies');
  const sections = [
    { id: 'cv-work', title: 'Independent work', html: renderTimeline('cv-work', 'Independent work', cv.experience) },
    { id: 'experience', title: 'Experience', html: renderExperience(experience) },
    { id: 'cv-education', title: 'Education', html: renderTimeline('cv-education', 'Education', cv.education ?? []) },
    { id: 'cv-tools', title: "Tools I’ve explored", html: `<article class="cv-chapter cv-card--skills" id="cv-tools"><h3>Tools I’ve explored</h3>${toolList}</article>` },
  ].filter(section => section.html);
  return `<div class="cv-layout">
    <div class="cv-overview"><p class="cv-status">${escapeHTML(cv.summary)}</p><p>${escapeHTML(cv.now)}</p>
      <nav class="cv-nav" aria-label="CV sections">${sections.map(section => `<a href="#${section.id}">${section.title}</a>`).join('')}</nav>
    </div>
    <div class="cv-chapters">${sections.map(section => section.html).join('')}</div>
  </div>`;
}

function publicConnections(connections = []) {
  const published = connections.filter(entry => (entry.visibility ?? 'public') === 'public' && entry.repo);
  const ids = new Set(published.map(entry => entry.id));
  return published.map(entry => ({
    ...entry,
    relations: (entry.relations ?? []).filter(relation => ids.has(relation.to)),
  }));
}

function renderConnections(connections, owner, projects) {
  if (!connections.length) return '';
  const byId = new Map(connections.map(entry => [entry.id, entry]));
  const relations = connections.flatMap(entry => (entry.relations || []).map(relation => ({ ...relation, from: entry.id })));
  const network = relations.length ? renderNetwork(connections, relations, escapeHTML) : '';
  const jump = (id, className = '') => `<a${className ? ` class="${className}"` : ''} href="#map-detail-${id}" data-map-jump="${id}">${escapeHTML(byId.get(id).title)}</a>`;
  const lanes = PROJECT_LANES.map(label => ({ label, projects: connections.filter(entry => entry.lane === label) })).filter(lane => lane.projects.length);
  const overview = lanes.length ? `<div class="map-overview">
    <div class="map-overview-head"><h3>Work areas</h3></div>
    <ul class="overview-metrics">
      <li class="overview-metric"><strong>${connections.length}</strong> Projects</li>
    </ul>
    <ol class="ecosystem-flow" aria-label="Projects by role">${lanes.map(lane=>`<li class="flow-stage"><h4 class="flow-stage-label">${escapeHTML(lane.label)}</h4><ul class="flow-chips">${lane.projects.map(entry=>`<li>${jump(entry.id,'flow-chip')}</li>`).join('')}</ul></li>`).join('')}</ol>
  </div>` : '';
  const matrix = relations.length ? `<div class="map-matrix" data-map-view="compatibility" id="project-compatibility" role="region" aria-label="Project compatibility table" tabindex="0">
    <table class="compatibility-table"><caption>Compatibility between projects. File handoffs are implemented; adapter ideas still need work.</caption>
    <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Status</th><th scope="col">How it fits</th></tr></thead>
    <tbody>${relations.map(item => `<tr><th scope="row">${jump(item.from)}</th><td>${jump(item.to)}</td><td><span class="matrix-status" data-status="${item.status === 'idea' ? 'planned' : item.status}">${RELATION_LABELS[item.status]}</span></td><td><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.description)}</small>${item.contract ? `<details class="matrix-contract"><summary>Handoff details</summary><dl>${Object.entries(CONTRACT_FIELDS).filter(([key]) => item.contract[key]).map(([key, title]) => `<div><dt>${title}</dt><dd>${escapeHTML(item.contract[key])}</dd></div>`).join('')}</dl></details>` : ''}</td></tr>`).join('')}</tbody></table>
  </div>` : '';
  const branches = connections.map((entry, index) => `<li><a class="map-node" data-map-select="${entry.id}" href="#map-detail-${entry.id}">
    <span class="map-node-icon" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span class="map-node-text"><strong>${escapeHTML(entry.title)}</strong><small>${escapeHTML(entry.kind)}</small></span><span class="map-node-arrow" aria-hidden="true">→</span>
  </a></li>`).join('\n');
  const panels = connections.map((entry,index) => {
    const project = projects.find(item => item.map === entry.id);
    const website = project ? projectSiteLink(project) : '';
    const source = entry.repo ? `<a class="map-source" href="${escapeHTML(entry.repo)}" aria-label="Source for ${escapeHTML(entry.title)}" target="_blank" rel="noopener noreferrer">Source ${arrow}</a>` : `<span class="map-source">${entry.repoState === 'initialized' ? 'Private · README only' : SOURCE_LABELS[entry.visibility]}</span>`;
    const paths = entry.paths.map(item => `<li class="map-path" data-status="${item.status}"><span class="map-status">${CONNECTION_STATUSES[item.status]}</span><div class="map-path-body">
      <h4>${escapeHTML(item.title)}</h4><p>${escapeHTML(item.description)}</p>${item.url ? `<a class="map-evidence" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.sourceLabel || 'Evidence')} ${arrow}</a>` : ''}
    </div></li>`).join('\n');
    const related = relations.filter(item => item.from === entry.id || item.to === entry.id).map(item => {
      const other = item.from === entry.id ? item.to : item.from;
      return `<li class="map-path" data-status="${item.status}"><span class="map-status">${RELATION_LABELS[item.status]}</span><div class="map-path-body"><h4>${escapeHTML(item.title)}</h4><p>${escapeHTML(item.description)}</p>${jump(other,'map-evidence')}</div></li>`;
    }).join('');
    const previous = connections[index-1];
    const next = connections[index+1];
    return `<article class="map-panel" data-map-panel="${entry.id}" id="map-detail-${entry.id}" aria-labelledby="map-title-${entry.id}" tabindex="-1">
      <div class="map-panel-head"><div><p class="map-kind">${escapeHTML(entry.kind)}</p><h3 id="map-title-${entry.id}">${escapeHTML(entry.title)}</h3></div><div class="map-project-links">${website}${source}</div></div>
      <p class="map-summary">${escapeHTML(entry.summary)}</p>
      ${entry.stack.length ? `<ul class="map-stack" aria-label="Technologies">${entry.stack.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul>` : ''}
      ${paths ? `<ul class="map-paths" aria-label="Project workflow">${paths}</ul>` : ''}
      ${related ? `<h4 class="map-related-title">Across projects</h4><ul class="map-paths" aria-label="Cross-project connections">${related}</ul>` : ''}
      ${lanes.length ? `<nav class="map-panel-navigation" aria-label="Browse projects">${previous ? `<a rel="prev" data-map-jump="${previous.id}" href="#map-detail-${previous.id}">← ${escapeHTML(previous.title)}</a>` : ''}${next ? `<a rel="next" data-map-jump="${next.id}" href="#map-detail-${next.id}">${escapeHTML(next.title)} →</a>` : ''}</nav>` : ''}
    </article>`;
  }).join('\n');
  return `<div class="connection-map" data-connection-map>
    <div class="map-topline"><span>Project ecosystem</span><span>${connections.length} ${connections.length === 1 ? 'project' : 'projects'}</span></div>
    ${overview}
    ${matrix ? '<div class="map-view-controls" role="group" aria-label="Project map view"><button type="button" data-map-mode="network" aria-pressed="true">Network</button><button type="button" data-map-mode="tree" aria-pressed="false">Project tree</button><button type="button" data-map-mode="compatibility" aria-pressed="false">Compatibility</button></div>' : ''}
    ${network}
    <div class="map-layout" data-map-view="tree"><div class="map-tree"><p class="map-root"><strong>${escapeHTML(owner)}</strong><small>Project index</small></p><ul class="map-branches">${branches}</ul></div><div class="map-panels">${panels}</div></div>
    ${matrix}
  </div>`;
}

export function renderSite(template, data, year = new Date().getUTCFullYear()) {
  validateData(data);
  const { profile, projects, articles, experience, cv, connections = [] } = data;
  const publicationName = profile.substackName || 'Writing on Substack';
  const publicationRoot = profile.substack ? new URL(profile.substack) : null;
  const publicationPath = publicationRoot ? publicationRoot.pathname.replace(/\/+$/, '').replace(/\/(feed|archive)$/, '') : '';
  const publicationPage = suffix => {
    if (!publicationRoot) return '';
    const url = new URL(publicationRoot);
    url.pathname = `${publicationPath}/${suffix}`;
    url.search = '';
    url.hash = '';
    return url.href;
  };
  const values = {
    PROFILE_NAME: escapeHTML(profile.name), PROFILE_BIO: escapeHTML(profile.bio),
    ROLE: escapeHTML(profile.role), INTRO: escapeHTML(profile.intro),
    SITE_URL: escapeHTML(profile.siteUrl), GITHUB_URL: escapeHTML(profile.github),
    SUBSTACK_URL: escapeHTML(profile.substack || ''),
    SUBSTACK_NAME: escapeHTML(publicationName),
    SUBSTACK_FEED: escapeHTML(publicationPage('feed')),
    SUBSTACK_ARCHIVE: escapeHTML(publicationPage('archive')),
    SUBSTACK_FEED_LINK: profile.substack ? `<link rel="alternate" type="application/rss+xml" title="${escapeHTML(publicationName)}" href="${escapeHTML(publicationPage('feed'))}">` : '',
    SUBSTACK_ARCHIVE_LINK: profile.substack ? `<a class="writing-archive mono" href="${escapeHTML(publicationPage('archive'))}" target="_blank" rel="noopener noreferrer">More on Substack ${arrow}</a>` : '',
    YEAR: String(year),
    PROJECT_SPOTLIGHT: renderGallery(projects, escapeHTML),
    PROJECT_ATLAS: renderAtlas(projects, profile.name, escapeHTML),
    PROJECT_FILTERS: ['All', 'Web', 'Data', 'Android', 'Writing', 'Research', 'Hardware']
      .filter(tag => tag === 'All' || projects.some(project => project.tags.includes(tag)))
      .map(tag => `<button type="button" data-filter="${tag.toLowerCase()}" aria-pressed="${tag === 'All'}">${tag}</button>`).join(''),
    PROJECTS: renderProjects(projects), WRITING: renderArticles(articles),
    get EXPERIENCE() { return renderExperience(experience); },
    get CV() { return renderCV(cv); },
    get CV_LAYOUT() { return renderCV(cv, experience); },
    TEA_LOGO: data.teaLogo || '',
    get CONNECTIONS() { return renderConnections(publicConnections(connections), profile.name, projects); },
    SOCIALS: profile.socials.map(social => `<a class="social-link" href="${escapeHTML(social.url)}"${social.url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener noreferrer"'}>${escapeHTML(social.label)} ${arrow}</a>`).join('\n'),
    SUBSTACK_LINK: profile.substack ? `<a class="text-link" href="${escapeHTML(profile.substack)}" target="_blank" rel="noopener noreferrer">Read on Substack ${arrow}</a>` : '',
  };
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, marker) => {
    if (!(marker in values)) throw new Error(`Unknown template marker: {{${marker}}}. Add it to scripts/build.mjs.`);
    return values[marker];
  });
}

function renderProjectPage(project, data) {
  const { profile, articles } = data;
  const details = project.notes ?? [];
  const tags = project.tags;
  const isPublication = Boolean(profile.substack && project.demo === profile.substack);
  const reading = isPublication ? articles.filter(article => new URL(article.url).origin === new URL(project.demo).origin) : [];
  const links = [
    project.github && [project.github, 'Source on GitHub'],
    project.demo && [new URL(project.demo, profile.siteUrl + '/').href, isPublication ? 'Read on Substack' : 'Visit website'],
    ['../../#atlas-' + project.id, 'View in project map'],
  ].filter(Boolean);
  const name = escapeHTML(project.title);
  const owner = escapeHTML(profile.name);
  const canonical = new URL(projectRoute(project), profile.siteUrl.replace(/\/+$/, '') + '/').href;
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark"><title>${name} · ${owner}</title>
  <meta name="description" content="${escapeHTML(project.description)}">
  <link rel="canonical" href="${escapeHTML(canonical)}">
  <link rel="icon" href="../../assets/favicon.svg" type="image/svg+xml">
  <script src="../../assets/js/theme.js"></script>
  <link rel="stylesheet" href="../../assets/css/styles.css">
</head><body class="project-page">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="project-masthead"><a class="wordmark" href="../../"><img src="../../assets/favicon.svg" width="34" height="34" alt="">${owner}</a>
    <nav aria-label="Portfolio navigation"><a href="../../#work">All projects</a></nav></header>
  <main id="main" class="project-sheet">
    ${project.year ? `<p class="project-date">${escapeHTML(project.year)}</p>` : ''}<h1>${name}</h1>
    <p class="project-lead">${escapeHTML(project.description)}</p>
    <div class="project-body">
      <div class="project-content">
        ${details.length ? `<section><h2>How it works</h2><dl>${details.map(note => `<div><dt>${escapeHTML(note.title)}</dt><dd>${escapeHTML(note.description)}</dd></div>`).join('')}</dl></section>` : ''}
        ${reading.length ? `<section><h2>Essays</h2><ul class="project-reading">${reading.map(article => `<li><a href="${escapeHTML(article.url)}">${escapeHTML(article.title)}</a></li>`).join('')}</ul></section>` : ''}
        ${links.length ? `<section><h2>Explore</h2><div class="project-resources">${links.map(([href, label]) => `<a href="${escapeHTML(href)}">${label}</a>`).join('')}</div></section>` : ''}
      </div>
      ${tags.length ? `<aside><h2>${isPublication ? 'Publication' : 'Tools'}</h2><ul class="tags">${tags.map(tag => `<li>${escapeHTML(tag)}</li>`).join('')}</ul></aside>` : ''}
    </div>
  </main>
</body></html>`;
}

async function siteInputs(root) {
  const [template, teaLogo, profile, projects, articles, experience, cv, connections] = await Promise.all([
    readFile(path.join(root, 'site.template.html'), 'utf8'),
    readFile(path.join(root, 'assets', 'tea-logo.svg'), 'utf8'),
    ...['profile', 'projects', 'articles', 'experience', 'cv', 'connections'].map(async name => JSON.parse(await readFile(path.join(root, 'data', `${name}.json`), 'utf8'))),
  ]);
  if (!/<svg\b/i.test(teaLogo) || !/<\/svg\s*>/i.test(teaLogo)) throw new Error('assets/tea-logo.svg must contain a complete SVG logo.');
  return { template, data: { profile, projects, articles, experience, cv, connections, teaLogo: teaLogo.replace(/^\s*<\?xml[^>]*\?>\s*/i, '') } };
}

export async function renderHomepage(root = ROOT) {
  const { template, data } = await siteInputs(root);
  return renderSite(template, data);
}

async function projectDocument(project, data, root) {
  if (project.demo === projectRoute(project)) {
    return readFile(path.join(root, projectRoute(project), 'index.html'), 'utf8');
  }
  return renderProjectPage(project, data);
}

export async function previewProject(id, root = ROOT) {
  const { data } = await siteInputs(root);
  validateData(data);
  const project = data.projects.find(item => item.id === id);
  return project ? projectDocument(project, data, root) : null;
}

export async function build(root = ROOT) {
  const { template, data } = await siteInputs(root);
  const html = renderSite(template, data);
  const pages = await Promise.all(data.projects.map(async project => ({
    route: projectRoute(project), html: await projectDocument(project, data, root),
  })));
  const base = data.profile.siteUrl.replace(/\/+$/, '') + '/';
  const urls = ['', ...pages.map(page => page.route)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(route => `  <url><loc>${escapeHTML(new URL(route, base).href)}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(path.join(root, 'sitemap.xml'), sitemap);
  await writeFile(path.join(root, 'index.html'), html);
  const dist = path.resolve(root, 'dist');
  if (path.dirname(dist) !== path.resolve(root) || path.basename(dist) !== 'dist') throw new Error('Refusing to replace an unexpected output directory.');
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await writeFile(path.join(dist, 'index.html'), html);
  await writeFile(path.join(dist, '.nojekyll'), '');
  for (const item of ['assets', 'projects', 'about.html', 'make.html', 'shop.html', '404.html', 'robots.txt', 'sitemap.xml', 'CNAME']) {
    try { await access(path.join(root, item)); } catch { continue; }
    await cp(path.join(root, item), path.join(dist, item), { recursive: true });
  }
  for (const page of pages) {
    const directory = path.join(dist, page.route);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'index.html'), page.html);
  }
  console.log('Built index.html and dist/.');
  return { html, dist };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  build().catch(error => { console.error(`Build failed: ${error.message}`); process.exitCode = 1; });
}
