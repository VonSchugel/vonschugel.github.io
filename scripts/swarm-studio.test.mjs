import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { advance, newCase } from '../projects/swarm-studio/studio.js';
import { previewProject, renderHomepage } from './build.mjs';
import { createMission, templates, duration, findings, updateMission, handoff } from '../projects/swarm-studio/app/model.js';

test('demo workspace produces a handoff from the visitor’s mission and latest saved revision', () => {
  const m = createMission({...templates.bench,workflow:'bench',owner:'Rania', evidence:'Reference reads 21 °C.'}, 'example', 100);
  assert.throws(()=>handoff(m));
  const started = updateMission(m,'run',200);
  assert.equal(updateMission(started,'finish',201),started);
  const draft = updateMission(JSON.parse(JSON.stringify(started)),'finish',200+duration);
  assert.ok(draft.text.includes('Rania')); assert.ok(draft.text.includes(m.evidence));
  assert.equal(findings(draft).length,3);
  assert.equal(updateMission(draft,'approve',2500,'unreviewed text'),draft);
  const revised = updateMission(draft,'revise',2600,'Repeat the measurement at noon.');
  assert.equal(revised.version,2);
  const done = updateMission(revised,'approve',2700,revised.text);
  const exported = handoff(JSON.parse(JSON.stringify(done)));
  assert.equal(exported.handoff,revised.text); assert.equal(exported.approved_revision,2);
  assert.equal(exported.owner,'Rania');
  assert.throws(()=>createMission({...templates.repair,workflow:'repair',question:'  '},'id',1));
});

test('handoff requires approval of the current synthesis', () => {
  const initial = newCase();
  const running = advance(initial, 'start');
  assert.equal(advance(running, 'approve'), running);
  const first = advance(running, 'settle');
  const pending = advance(first, 'revise', 'receipt');
  assert.equal(pending.attempt, 2);
  assert.equal(advance(pending, 'approve'), pending);
  const second = advance(pending, 'settle');
  assert.equal(advance(second, 'revise', 'receipt'), second);
  assert.equal(advance(second, 'revise', 'unknown'), second);
  const third = advance(advance(second, 'revise', 'test'), 'settle');
  const handoff = advance(third, 'approve');
  assert.equal(handoff.phase, 'complete');
  assert.deepEqual(handoff.requests, ['receipt', 'test']);
  assert.equal(advance(handoff, 'revise', 'test'), handoff);
  assert.deepEqual(advance(handoff, 'reset'), initial);
  assert.deepEqual(advance(advance(running, 'reset'), 'settle'), initial);
  assert.equal(advance(first, 'approve').attempt, 1);
});

test('portfolio opens the custom rehearsal and its published comparison matches the table', async () => {
  const route = 'projects/swarm-studio/';
  const [homepage, page, summary] = await Promise.all([
    renderHomepage(), previewProject('swarm-studio'),
    readFile(new URL('../' + route + 'harness-comparison.json', import.meta.url), 'utf8').then(JSON.parse),
  ]);
  assert.ok(homepage.includes('href="' + route + '"'));
  assert.ok(homepage.includes('id="atlas-swarm-studio"'));
  assert.ok(page.includes('id="rehearsal"'));
  for (const link of ['../support-studio/', '../phone-gateway/', 'harness-comparison.json']) {
    assert.ok(page.includes('href="' + link + '"'));
  }
  for (const [label,key] of [['Peak active workers','peak_active_workers'],['Completed tasks','tasks_completed'],['Task attempts','task_attempts'],['Delegated tasks','delegated_tasks']]) {
    const cells = summary.runs.map(run => '<td>' + run[key] + '</td>').join('');
    assert.ok(page.includes(label + '</th>' + cells));
  }
});
