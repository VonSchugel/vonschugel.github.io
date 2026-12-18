import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {previewProject,renderHomepage,escapeHTML} from './build.mjs';
import {renderWindow,validateStory} from './product-window.mjs';
import {advance,STEP_MS} from '../assets/js/product-window.js';
import {selection,jsonl} from '../assets/js/samples.js';

const catalog=JSON.parse(await readFile(new URL('../data/projects.json',import.meta.url)));
test('every published project uses the same workflow and the same controls on both surfaces', async()=>{
  const home=await renderHomepage();
  assert.equal((home.match(/data-product="/g)||[]).length,catalog.length);
  assert.equal((home.match(/data-transport/g)||[]).length,1);
  for(const p of catalog){
    assert.ok(p.story, p.id+' needs a workflow');
    validateStory(p.story,p.id);
    const detail=await previewProject(p.id);
    assert.ok(detail.includes('<h1>'+escapeHTML(p.title)+'</h1>'),p.id);
    assert.equal((detail.match(/data-frame="/g)||[]).length,3);
    assert.equal((detail.match(/data-step="/g)||[]).length,3);
    assert.equal((detail.match(/<main\b/g)||[]).length,1);
    assert.ok(home.includes('data-slide="'+p.id+'" href="projects/'+p.id+'/"'));
    for(const field of ['why','how','know']) assert.ok(detail.includes(escapeHTML(p.story[field])));
    for(const doc of [home,detail]){
      const ids=[...doc.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
      assert.equal(new Set(ids).size,ids.length,p.id+' duplicate id');
      for(const s of p.story.steps){
        for(const key of ['actor','title','value','result','label']) assert.ok(doc.includes(escapeHTML(s[key])),p.id+' '+key);
      }
    }
  }
});

test('the shared component escapes catalog copy and rejects malformed timelines',()=>{
  const p=structuredClone(catalog[0]);
  p.story.steps[0].title='"><img onerror=alert(1)>';
  const markup=renderWindow([p],escapeHTML);
  assert.ok(markup.includes('&quot;&gt;&lt;img'));
  assert.ok(!markup.includes('<img onerror'));
  for (const changes of [{art:'toString'},{tone:'constructor'},{task:' '},{steps:[]},{steps:[{},null,null]}]){
    assert.throws(()=>validateStory({...p.story,...changes},p.id),/story/);
  }
});
test('rotation follows a full workflow, loops, and stops at the result for a single project',()=>{
  assert.ok(STEP_MS>=2500);
  assert.deepEqual(advance(0,0,3,12,true),[0,1,true]);
  assert.deepEqual(advance(0,1,3,12,true),[0,2,true]);
  assert.deepEqual(advance(0,2,3,12,true),[1,0,true]);
  assert.deepEqual(advance(11,2,3,12,true),[0,0,true]);
  assert.deepEqual(advance(0,2,3,1,true),[0,2,false]);
  assert.deepEqual(advance(5,2,3,12,false),[5,2,false]);
});

test('the sample export includes only selected pairs and preserves selection while searching',()=>{
  const rows=[{prompt:'Capital of Morocco?',answer:'Rabat',selected:true},{prompt:'Capital?',answer:'Casablanca',selected:false},
    {prompt:'A "quote"',answer:'two\nlines',selected:true}];
  const {visible,included}=selection(rows,'  RABAT ');
  assert.deepEqual(visible,[true,false,false]);
  assert.deepEqual(selection(rows,'nonsense').visible,[false,false,false]);
  assert.equal(jsonl([]),'');
  const out=jsonl(included).trimEnd().split('\n').map(line=>JSON.parse(line));
  assert.deepEqual(out,[{prompt:rows[0].prompt,answer:rows[0].answer},{prompt:rows[2].prompt,answer:rows[2].answer}]);
});

test('project tools stay available and the EIDOS experiment handler is confined to the report',async()=>{
  const [t,e,k,d,s]=await Promise.all(['thesus','eidos','kerys','data-osint','swarm-studio'].map(id=>previewProject(id)));
  for(const id of ['demo','demo-name','demo-action','setup','copy-setup','replay','toggle-replay']) assert.ok(t.includes('id="'+id+'"'));
  assert.match(t,/data-name value="Ada Lovelace"/);
  assert.ok(e.includes('EIDOS-0.2.0.zip'));
  assert.ok(e.includes("getElementById('experiments').addEventListener('click'"));
  const experiments=JSON.parse(e.match(/<script id="dataset" type="application\/json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(experiments.flatMap(ex=>ex.rows).length,192);
  assert.equal((k.match(/data-private hidden/g)||[]).length,2);
  assert.equal((d.match(/type="checkbox"/g)||[]).length,3);
  assert.ok(s.includes('href="app/"'));
});

