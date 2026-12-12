export const templates = {
  repair: {label:'Repair handoff', title:'Power supply return', evidence:'A replacement supply stopped working after two days. The case has no dated receipt.', owner:'Samir', question:'Which warranty terms apply to this unit?'},
  bench: {label:'Bench test review', title:'Temperature sensor drift', evidence:'The sensor reads 2 °C above the reference at room temperature. Only one reading is available.', owner:'Lina', question:'Does the offset persist at a second reference temperature?'},
};

export function createMission(input, id, now) {
  if (!Object.hasOwn(templates,input.workflow)) throw Error('Choose a workflow.');
  const mission = {id, created:now, workflow:input.workflow, phase:'ready', version:0, text:'', started:null};
  for (const [key,limit] of Object.entries({title:90,evidence:1600,owner:80,question:250})) {
    const value = String(input[key] ?? '').trim();
    if (!value || value.length > limit) throw Error('Check the ' + key + ' field.');
    mission[key] = value;
  }
  return mission;
}

export function findings(m) {
  return [
    {role:m.workflow === 'bench' ? 'Observation' : 'Symptoms', report:m.evidence},
    {role:m.workflow === 'bench' ? 'Verification' : 'Coverage check', report:'Open question: ' + m.question},
    {role:'Ownership', report:m.owner + ' owns the follow-up.'},
  ];
}

export const duration = 1600;
export function updateMission(m, action, now, text = '') {
  if (action === 'run' && m.phase === 'ready') return {...m, phase:'running', started:now};
  if (action === 'finish' && m.phase === 'running' && now >= m.started + duration) {
    return {...m, phase:'review', version:1, text:findings(m).map(f=>f.report).join('\n\n')};
  }
  if (m.phase !== 'review') return m;
  const draft = text.trim();
  if (!draft || draft.length > 3500) return m;
  if (action === 'revise' && draft !== m.text) return {...m, version:m.version+1, text:draft};
  if (action === 'approve' && draft === m.text) return {...m, phase:'approved', approvedAt:now};
  return m;
}

export function handoff(m) {
  if (m.phase !== 'approved') throw Error('Approve the handoff first.');
  return {format:'swarm-studio-demo-handoff/v1', mode:'scripted browser demo', mission:m.title, workflow:templates[m.workflow].label,
    owner:m.owner, findings:findings(m), approved_revision:m.version, approved_at:new Date(m.approvedAt).toISOString(), handoff:m.text};
}
