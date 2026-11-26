const readline = require('readline');
const { readStore, writeStore } = require('./storage');
const { validateNewTask } = require('./scheduler');
const { greedySchedule, dpSchedule } = require('./algorithms');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(resolve => rl.question(q, resolve));

function printTasks(tasks) {
  if (!tasks.length) return console.log('\nNo tasks found. Add a task or run "demo".\n');
  console.log('\nID       TASK                         START  FINISH  PRIORITY  RESOURCES');
  console.log('-'.repeat(78));
  for (const t of tasks) {
    console.log(`${String(t.id).slice(0,8).padEnd(8)} ${t.title.slice(0,28).padEnd(28)} ${t.start.padEnd(6)} ${t.finish.padEnd(7)} ${String(t.priority).padEnd(9)} ${t.resources}`);
  }
  console.log('');
}
function printSchedule(result) {
  console.log(`\n🌱 ${result.algorithm} schedule`);
  console.log(result.explanation);
  printTasks(result.tasks);
  const m = result.metrics;
  console.log(`Tasks scheduled: ${m.scheduledCount}`);
  console.log(`Total priority:  ${m.priorityScore}`);
  console.log(`Resource use:    ${m.utilization}% (${m.occupiedResourceMinutes}/${m.availableResourceMinutes} resource-minutes)`);
  console.log(`Execution time:  ${m.executionMs} ms`);
  if (result.excludedMultiResourceCount) console.log(`DP excluded ${result.excludedMultiResourceCount} multi-resource task(s).`);
  console.log('');
}
function help() {
  console.log(`
TaskBloom CLI
  help                                      Show this help
  demo                                      Load sample tasks
  add "Title" HH:MM HH:MM PRIORITY RESOURCES [description]
  list                                      List all tasks
  delete ID                                 Delete a task
  capacity NUMBER                           Set total resource capacity (1-50)
  schedule greedy                           Run Greedy scheduler
  schedule dp                               Run Dynamic Programming scheduler
  compare                                   Compare both algorithms
  clear                                     Delete all tasks
  exit                                      Quit
`);
}
async function runCommand(line) {
  const parts = line.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  const command = (parts.shift() || '').toLowerCase();
  const args = parts.map(x => x.replace(/^"|"$/g, ''));
  const store = readStore();

  if (!command) return;
  if (command === 'help') return help();
  if (command === 'exit' || command === 'quit') { rl.close(); return; }
  if (command === 'demo') {
    store.tasks = [
      ['Design homepage','09:00','10:30',9,1],['Prepare report','09:30','11:00',7,1],
      ['Team meeting','10:30','11:30',8,2],['Fix login bug','11:00','12:00',10,1],
      ['Review documentation','12:00','13:00',5,1],['Build analytics','13:00','15:00',9,2],
      ['Email follow-ups','14:00','14:45',4,1],['Test deployment','15:00','16:30',8,1]
    ].map((d,i)=>({id:`demo-${i+1}`,title:d[0],start:d[1],finish:d[2],priority:d[3],resources:d[4],description:'Demo task'}));
    store.resourceCapacity = 3; writeStore(store);
    console.log('Demo tasks loaded.'); return;
  }
  if (command === 'add') {
    if (args.length < 5) return console.log('Usage: add "Title" HH:MM HH:MM PRIORITY RESOURCES [description]');
    const task = validateNewTask({
      title: args[0], start: args[1], finish: args[2],
      priority: Number(args[3]), resources: Number(args[4]), description: args.slice(5).join(' ')
    }, store.tasks, store.resourceCapacity);
    store.tasks.push(task); writeStore(store); console.log(`Added "${task.title}" (${task.id}).`); return;
  }
  if (command === 'list') return printTasks(store.tasks);
  if (command === 'delete') {
    const before = store.tasks.length;
    store.tasks = store.tasks.filter(t => t.id !== args[0]);
    if (before === store.tasks.length) return console.log('Task ID not found.');
    writeStore(store); console.log('Task deleted.'); return;
  }
  if (command === 'capacity') {
    const cap = Number(args[0]);
    if (!Number.isInteger(cap) || cap < 1 || cap > 50) return console.log('Capacity must be an integer from 1 to 50.');
    if (store.tasks.some(t => t.resources > cap)) return console.log('Capacity cannot be lower than an existing task resource requirement.');
    store.resourceCapacity = cap; writeStore(store); console.log(`Resource capacity set to ${cap}.`); return;
  }
  if (command === 'schedule') {
    if (args[0] === 'greedy') return printSchedule(greedySchedule(store.tasks, store.resourceCapacity));
    if (args[0] === 'dp') return printSchedule(dpSchedule(store.tasks, store.resourceCapacity));
    return console.log('Choose "greedy" or "dp".');
  }
  if (command === 'compare') {
    const g = greedySchedule(store.tasks, store.resourceCapacity);
    const d = dpSchedule(store.tasks, store.resourceCapacity);
    console.log('\nALGORITHM              TASKS   PRIORITY   UTILIZATION   TIME (ms)');
    console.log('-'.repeat(72));
    for (const r of [g,d]) console.log(`${r.algorithm.padEnd(23)} ${String(r.metrics.scheduledCount).padEnd(7)} ${String(r.metrics.priorityScore).padEnd(10)} ${(r.metrics.utilization+'%').padEnd(13)} ${r.metrics.executionMs}`);
    console.log('\nNote: DP is optimal for one resource lane; Greedy handles multiple resource units.\n'); return;
  }
  if (command === 'clear') {
    const confirm = await ask('Delete every task? Type yes: ');
    if (confirm.toLowerCase() === 'yes') { store.tasks = []; writeStore(store); console.log('All tasks cleared.'); }
    else console.log('Cancelled.');
    return;
  }
  console.log('Unknown command. Type "help".');
}

async function main() {
  // Support one-shot commands such as `node src/cli.js demo` and `npm run demo`.
  if (process.argv.length > 2) {
    try { await runCommand(process.argv.slice(2).join(' ')); }
    catch (e) { console.log(`Error: ${e.message}`); }
    rl.close();
    return;
  }
  console.log('🌱 Welcome to TaskBloom — Intelligent Task Scheduling');
  help();
  while (!rl.closed) {
    const line = await ask('taskbloom> ');
    try { await runCommand(line); }
    catch (e) { console.log(`Error: ${e.message}`); }
  }
}
main();