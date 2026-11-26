# TaskBloom 🌱

TaskBloom is an intelligent task scheduling and resource allocation project. It includes:

- **Terminal CLI** to add, list, delete, schedule, compare algorithms, and load demo tasks.
- **Browser dashboard** served locally with Node.js (no framework or external npm dependencies).
- **Greedy scheduling**: prioritizes high-value tasks while respecting time conflicts and resource capacity.
- **Dynamic Programming**: weighted interval scheduling for an optimal non-overlapping schedule when one resource is available.
- **Resource-aware scheduling**: supports multiple resources and capacity constraints through the Greedy scheduler.
- **Performance comparison**: execution time, selected tasks, priority score, and resource utilization.
- **JSON persistence**: tasks are saved in `data/tasks.json`.

## Requirements

- Node.js 18 or newer
- No third-party packages required

## Run TaskBloom

Open a terminal in the project folder:

```bash
npm start
```

Then open **http://localhost:3000** to use the dashboard.

For terminal-only mode:

```bash
npm run cli
```

## Terminal commands

```bash
node src/cli.js help
node src/cli.js demo
node src/cli.js add "Prepare presentation" 09:00 10:30 8 1
node src/cli.js add "Team review" 10:00 11:00 10 2
node src/cli.js list
node src/cli.js schedule greedy
node src/cli.js schedule dp
node src/cli.js compare
node src/cli.js delete 3
```

`add` arguments are: `title start finish priority resources [description]`

- Time format: 24-hour `HH:MM`
- Priority: integer from 1 (low) to 10 (high)
- Resources: number of resource units required (must be at least 1)
- Each task is assumed to need its requested resource units for its entire duration.
- The project has a configurable total resource capacity (default: 3).

Change capacity in the dashboard, or edit `resourceCapacity` in `data/tasks.json`.

## Algorithms

### Greedy
Tasks are ranked by priority per minute, then priority, then earlier finish time. A task is accepted only if it does not exceed resource capacity at any minute. This is a practical heuristic for resource-constrained scheduling; it is not guaranteed to find the global optimum.

### Dynamic Programming
The DP algorithm uses weighted interval scheduling. Tasks are sorted by finish time, and the recurrence is:

`OPT(i) = max(priority(i) + OPT(previous compatible task), OPT(i - 1))`

It finds the maximum total priority for a **single resource lane** with no overlapping tasks. Tasks requesting more than one resource unit are excluded from the DP comparison, because the classic weighted interval scheduling recurrence models one lane. Use Greedy for multi-resource scheduling.

### Metrics
- **Execution time**: measured using `performance.now()` in milliseconds.
- **Priority score**: sum of selected task priorities.
- **Resource utilization**: occupied resource-minutes divided by available resource-minutes over the full planning horizon.
- **Scheduled tasks**: number of accepted tasks.

## Project structure

```text
taskbloom/
├── data/tasks.json
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── src/
│   ├── algorithms.js
│   ├── cli.js
│   ├── scheduler.js
│   ├── server.js
│   └── storage.js
├── package.json
└── README.md
```

## Notes

This is an educational project. It uses minute-level time slots for resource capacity checks. Tasks are scheduled within the same day. The dashboard refreshes after each action and the API is available at `/api/tasks`, `/api/schedule/:algorithm`, and `/api/compare`.
