const clarification = {
  receipt: 'Samir will ask for the dated receipt, then check the applicable warranty terms.',
  test: 'Samir will arrange a bench check to establish the fault before proposing a remedy.',
};

export function newCase() {
  return { phase: 'ready', attempt: 0, requests: [] };
}

export function advance(state, action, choice) {
  if (action === 'reset') return newCase();
  if (state.phase === 'ready' && action === 'start') return { ...state, phase: 'checking', attempt: 1 };
  if ((state.phase === 'checking' || state.phase === 'revising') && action === 'settle') return { ...state, phase: 'review' };
  if (state.phase !== 'review') return state;
  if (action === 'approve') return { ...state, phase: 'complete' };
  if (action === 'revise' && Object.hasOwn(clarification, choice) && !state.requests.includes(choice)) {
    return { phase: 'revising', attempt: state.attempt + 1, requests: [...state.requests, choice] };
  }
  return state;
}

function draftText(state) {
  const core = 'The customer reports that the replacement failed after two days. Cause and warranty coverage are unconfirmed.';
  return [core, ...(state.requests.length ? state.requests.map(key => clarification[key]) : ['Samir owns the follow-up and will collect the missing evidence.'])].join(' ');
}

const workerStates = {
  ready: ['Planned', 'idle'], checking: ['Checking', 'running'],
  review: ['Filed', 'done'], revising: ['Filed', 'done'], complete: ['Filed', 'done'],
};

function setup(board) {
  const find = selector => board.querySelector(selector);
  const title = find('#artifact-title');
  const intro = title.textContent;
  const body = find('#artifact-body');
  const originalBrief = body.textContent;
  const request = find('#revision');
  const actions = [...board.querySelectorAll('[data-action]')];
  const findings = find('#findings');
  let state = newCase();
  let timer;
  title.tabIndex = -1;
  find('#controls').hidden = false;

  function paint() {
    const {phase, attempt, requests} = state;
    const reviewed = phase === 'complete';
    const drafting = phase === 'revising';
    const needsReview = phase === 'review';
    const phaseText = {ready:'Ready to run', checking:'Workers running', review:'Awaiting review', revising:'Revising draft', complete:'Handoff ready'}[phase];
    find('#phase').textContent = phaseText;
    find('#artifact-label').textContent = phase === 'ready' ? 'Case file' : phase === 'checking' ? 'Parallel checks' : reviewed ? 'Approved handoff' : 'Draft · Attempt ' + attempt;
    title.textContent = {ready:intro, checking:'Three checks in progress', review:'Inspect the draft', revising:'Updating the synthesis', complete:'Ready for the next shift'}[phase];
    body.textContent = phase === 'ready' ? originalBrief : phase === 'checking' ? 'The three workers are checking the same brief independently.' : drafting ? 'The reviewer is incorporating your request. The three original findings are available for inspection.' : draftText(state);
    findings.hidden = phase === 'ready' || phase === 'checking';
    if (findings.hidden) findings.open = false;
    const canRevise = needsReview && requests.length < Object.keys(clarification).length;
    find('#revision-request').hidden = !canRevise;
    for (const option of request.options) option.disabled = requests.includes(option.value);
    if (canRevise && requests.includes(request.value)) request.value = [...request.options].find(option => !option.disabled).value;

    const visible = {start:phase === 'ready', approve:needsReview, revise:canRevise, reset:phase !== 'ready'};
    for (const button of actions) button.hidden = !visible[button.dataset.action];
    for (const node of board.querySelectorAll('[data-node]')) {
      let next = workerStates[phase];
      if (node.dataset.node === 'draft') {
        next = reviewed ? ['Approved','done'] : needsReview ? ['Review','review'] : drafting ? ['Revising','running'] : ['Waiting','idle'];
      } else if (node.dataset.node === 'handoff') {
        next = reviewed ? ['Released','done'] : ['Waiting','idle'];
      }
      node.querySelector('.state').textContent = next[0];
      node.dataset.status = next[1];
    }
    find('#announce').textContent = phaseText + (needsReview || reviewed ? ', attempt ' + attempt : '');
  }

  function dispatch(action) {
    const next = advance(state, action, request.value);
    if (next === state) return;
    clearTimeout(timer);
    state = next;
    const active = document.activeElement;
    paint();
    if (actions.includes(active) && active.hidden) title.focus({preventScroll:true});
    if (state.phase === 'checking' || state.phase === 'revising') {
      const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 950;
      timer = setTimeout(() => dispatch('settle'), delay);
    }
  }
  for (const button of actions) button.addEventListener('click', () => dispatch(button.dataset.action));
  paint();
}

if (typeof document !== 'undefined') {
  const board = document.querySelector('#rehearsal');
  if (board) setup(board);
}
