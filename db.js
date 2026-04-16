const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || '/data/data.json';
const dir = path.dirname(DB_PATH);

if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initialData = {
        users: [],
        dailyPlans: [],
        meals: [],
        workouts: [],
        progress: [],
        gutHealth: []
      };
      fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch (error) {
    console.error('Error reading DB:', error);
    return {};
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing DB:', error);
  }
}

function getAll(collection) {
  const db = readDB();
  return db[collection] || [];
}

function getById(collection, id) {
  const items = getAll(collection);
  return items.find(item => item.id === id);
}

function insert(collection, item) {
  const db = readDB();
  if (!db[collection]) db[collection] = [];
  
  const newItem = {
    ...item,
    id: Date.now().toString(),
    createdAt: new Date().toISOString()
  };
  
  db[collection].push(newItem);
  writeDB(db);
  return newItem;
}

function update(collection, id, data) {
  const db = readDB();
  if (!db[collection]) return null;
  
  const index = db[collection].findIndex(item => item.id === id);
  if (index === -1) return null;
  
  db[collection][index] = { ...db[collection][index], ...data, updatedAt: new Date().toISOString() };
  writeDB(db);
  return db[collection][index];
}

function remove(collection, id) {
  const db = readDB();
  if (!db[collection]) return false;
  
  const index = db[collection].findIndex(item => item.id === id);
  if (index === -1) return false;
  
  db[collection].splice(index, 1);
  writeDB(db);
  return true;
}

module.exports = { getAll, getById, insert, update, remove };