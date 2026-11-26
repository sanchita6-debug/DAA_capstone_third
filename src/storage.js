const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

function ensureData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ resourceCapacity: 3, tasks: [] }, null, 2));
  }
}

function readStore() {
  ensureData();
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return {
      resourceCapacity: Number(parsed.resourceCapacity) > 0 ? Number(parsed.resourceCapacity) : 3,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : []
    };
  } catch {
    return { resourceCapacity: 3, tasks: [] };
  }
}

function writeStore(store) {
  ensureData();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

module.exports = { readStore, writeStore };