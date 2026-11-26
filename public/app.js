const $ = id => document.getElementById(id);
let currentTasks = [];
let toastTimer;
function toast(message) {
  $('toast').textContent = message; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}
async function api(url, options = {}) {
  const response = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function renderTasks(tasks) {
  currentTasks = tasks;
  $('totalTasks').textContent = tasks.length;
  $('taskRows').innerHTML = tasks.length ? tasks.map(t => `
    <tr><td><span class="task-name">${esc(t.title)}</span></td>
    <td>${esc(t.start)} – ${esc(t.finish)}</td>
    <td><span class="priority">${t.priority}/10</span></td>
    <td>${t.resources} unit${t.resources === 1 ? '' : 's'}</td>
    <td><button class="delete" title="Delete task" data-delete="${esc(t.id)}">×</button></td></tr>`).join('') :
    '<tr><td colspan="5" class="empty">No tasks yet. Add a task or load demo data.</td></tr>';
}
async function refresh() {
  const data = await api('/api/tasks');
  renderTasks(data.tasks);
  $('capacityValue').textContent = data.resourceCapacity;
  $('capacityInput').value = data.resourceCapacity;
  await runComparison(false);
}
function renderAlgo(result, cls) {
  const m = result.metrics;
  const names = result.tasks.map(t => `${t.title} (${t.start}–${t.finish})`);
  return `<div class="algo-card"><div class="algo-title"><span class="algo-icon ${cls}">${cls === 'green' ? '↗' : '✧'}</span><div><b>${esc(result.algorithm)}</b><small>${esc(result.explanation)}</small></div></div>
    <div class="metric-grid">
      <div class="metric"><span>Priority score</span><b>${m.priorityScore}</b></div>
      <div class="metric"><span>Tasks scheduled</span><b>${m.scheduledCount}</b></div>
      <div class="metric"><span>Resource utilization</span><b>${m.utilization}%</b></div>
      <div class="metric"><span>Execution time</span><b>${m.executionMs}<small> ms</small></b></div>
    </div><div class="selected-list"><strong>SELECTED TASKS</strong><p>${names.length ? names.map(esc).join(' · ') : 'No compatible tasks selected.'}</p>${result.excludedMultiResourceCount ? `<p>${result.excludedMultiResourceCount} multi-resource task(s) excluded from DP.</p>` : ''}</div></div>`;
}
async function runComparison(showToast = true) {
  const data = await api('/api/compare');
  $('greedyScore').textContent = data.greedy.metrics.priorityScore;
  $('dpScore').textContent = data.dp.metrics.priorityScore;
  $('comparison').innerHTML = renderAlgo(data.greedy, 'green') + renderAlgo(data.dp, 'purple');
  if (showToast) toast('Comparison updated.');
}
$('openAdd').addEventListener('click', () => { $('formError').textContent = ''; $('taskDialog').showModal(); });
$('closeDialog').addEventListener('click', () => $('taskDialog').close());
$('taskForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  const payload = Object.fromEntries(form.entries());
  payload.priority = Number(payload.priority); payload.resources = Number(payload.resources);
  try {
    await api('/api/tasks', { method: 'POST', body: JSON.stringify(payload) });
    $('taskDialog').close(); e.currentTarget.reset(); await refresh(); toast('Task added successfully.');
  } catch (err) { $('formError').textContent = err.message; }
});
$('taskRows').addEventListener('click', async e => {
  const id = e.target.dataset.delete; if (!id) return;
  try { await api(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }); await refresh(); toast('Task deleted.'); }
  catch (err) { toast(err.message); }
});
$('saveCapacity').addEventListener('click', async () => {
  try {
    const resourceCapacity = Number($('capacityInput').value);
    await api('/api/settings', { method: 'PATCH', body: JSON.stringify({ resourceCapacity }) });
    await refresh(); toast('Resource capacity saved.');
  } catch (err) { toast(err.message); }
});
$('compareBtn').addEventListener('click', () => runComparison(true).catch(e => toast(e.message)));
$('demoBtn').addEventListener('click', async () => {
  try { await api('/api/demo', { method: 'POST' }); await refresh(); toast('Demo tasks loaded.'); }
  catch (e) { toast(e.message); }
});
$('clearBtn').addEventListener('click', async () => {
  if (!currentTasks.length || !confirm('Delete all tasks? This cannot be undone.')) return;
  try { await api('/api/tasks', { method: 'DELETE' }); await refresh(); toast('All tasks cleared.'); }
  catch (e) { toast(e.message); }
});
refresh().catch(e => toast(e.message));