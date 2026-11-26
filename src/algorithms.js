const { performance } = require('perf_hooks');
const { normalizeTask, calculateMetrics, publicTask } = require('./scheduler');

function greedySchedule(rawTasks, capacity = 3) {
  const started = performance.now();
  const tasks = rawTasks.map(normalizeTask);
  // High priority density first; tie-break with priority, then earliest finish.
  tasks.sort((a, b) =>
    (b.priority / b.duration) - (a.priority / a.duration) ||
    b.priority - a.priority || a.finishMin - b.finishMin
  );

  const start = tasks.length ? Math.min(...tasks.map(t => t.startMin)) : 0;
  const end = tasks.length ? Math.max(...tasks.map(t => t.finishMin)) : 0;
  const usage = new Array(Math.max(0, end - start)).fill(0);
  const selected = [];

  for (const task of tasks) {
    let fits = true;
    for (let minute = task.startMin; minute < task.finishMin; minute++) {
      if ((usage[minute - start] || 0) + task.resources > capacity) {
        fits = false;
        break;
      }
    }
    if (fits) {
      selected.push(task);
      for (let minute = task.startMin; minute < task.finishMin; minute++) {
        usage[minute - start] += task.resources;
      }
    }
  }

  selected.sort((a, b) => a.startMin - b.startMin);
  const executionMs = performance.now() - started;
  return {
    algorithm: 'Greedy',
    explanation: 'Ranks tasks by priority per minute and accepts each task when resource capacity remains available.',
    tasks: selected.map(publicTask),
    metrics: calculateMetrics(selected, tasks, capacity, executionMs)
  };
}

function dpSchedule(rawTasks, capacity = 3) {
  const started = performance.now();
  const tasks = rawTasks.map(normalizeTask).filter(t => t.resources === 1)
    .sort((a, b) => a.finishMin - b.finishMin || a.startMin - b.startMin);
  const n = tasks.length;
  const previous = new Array(n).fill(-1);

  for (let i = 0; i < n; i++) {
    for (let j = i - 1; j >= 0; j--) {
      if (tasks[j].finishMin <= tasks[i].startMin) {
        previous[i] = j;
        break;
      }
    }
  }

  const best = new Array(n + 1).fill(0);
  const take = new Array(n + 1).fill(false);
  for (let i = 1; i <= n; i++) {
    const include = tasks[i - 1].priority + best[previous[i - 1] + 1];
    const exclude = best[i - 1];
    if (include > exclude) {
      best[i] = include;
      take[i] = true;
    } else {
      best[i] = exclude;
    }
  }

  const selected = [];
  let i = n;
  while (i > 0) {
    const include = tasks[i - 1].priority + best[previous[i - 1] + 1];
    if (take[i] && include >= best[i - 1]) {
      selected.push(tasks[i - 1]);
      i = previous[i - 1] + 1;
    } else {
      i--;
    }
  }
  selected.reverse();
  const executionMs = performance.now() - started;
  return {
    algorithm: 'Dynamic Programming',
    explanation: 'Uses weighted interval scheduling to maximize total priority for one resource lane. Multi-resource tasks are excluded.',
    tasks: selected.map(publicTask),
    metrics: calculateMetrics(selected, tasks, capacity, executionMs),
    eligibleTaskCount: n,
    excludedMultiResourceCount: rawTasks.length - n
  };
}

module.exports = { greedySchedule, dpSchedule };