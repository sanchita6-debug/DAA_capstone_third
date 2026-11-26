function toMinutes(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time))) {
    throw new Error(`Invalid time "${time}". Use 24-hour HH:MM.`);
  }
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function fromMinutes(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

function normalizeTask(task) {
  const start = toMinutes(task.start);
  const finish = toMinutes(task.finish);
  const priority = Number(task.priority);
  const resources = Number(task.resources);
  if (finish <= start) throw new Error(`Task "${task.title}" must finish after it starts.`);
  if (!Number.isInteger(priority) || priority < 1 || priority > 10) throw new Error('Priority must be an integer from 1 to 10.');
  if (!Number.isInteger(resources) || resources < 1) throw new Error('Resources must be a positive integer.');
  return { ...task, startMin: start, finishMin: finish, duration: finish - start, priority, resources };
}

function validateNewTask(input, tasks, capacity) {
  const title = String(input.title || '').trim();
  if (!title) throw new Error('Task title is required.');
  const normalized = normalizeTask({ ...input, title });
  if (normalized.resources > capacity) throw new Error(`Task needs ${normalized.resources} resources, but capacity is ${capacity}.`);
  if (tasks.some(t => String(t.title).toLowerCase() === title.toLowerCase() &&
      t.start === input.start && t.finish === input.finish)) {
    throw new Error('A task with the same title and time already exists.');
  }
  return {
    id: input.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title, start: input.start, finish: input.finish,
    priority: normalized.priority, resources: normalized.resources,
    description: String(input.description || '').trim()
  };
}

function calculateMetrics(selected, allTasks, capacity, executionMs) {
  const horizonStart = allTasks.length ? Math.min(...allTasks.map(t => t.startMin)) : 0;
  const horizonEnd = allTasks.length ? Math.max(...allTasks.map(t => t.finishMin)) : 0;
  const horizon = Math.max(0, horizonEnd - horizonStart);
  const occupied = selected.reduce((sum, t) => sum + t.duration * t.resources, 0);
  const available = horizon * capacity;
  return {
    executionMs: Number(executionMs.toFixed(4)),
    scheduledCount: selected.length,
    priorityScore: selected.reduce((sum, t) => sum + t.priority, 0),
    occupiedResourceMinutes: occupied,
    availableResourceMinutes: available,
    utilization: available ? Number((occupied / available * 100).toFixed(1)) : 0
  };
}

function publicTask(t) {
  return { id: t.id, title: t.title, start: t.start, finish: t.finish,
    priority: t.priority, resources: t.resources, description: t.description || '' };
}

module.exports = { toMinutes, fromMinutes, normalizeTask, validateNewTask, calculateMetrics, publicTask };