/**
 * db.js - Persistent JSON file datastore with automatic seeding, transactions, and audit logging
 */

const fs = require('fs');
const path = require('path');
const { createSeedData } = require('./data/seed');

class JsonDatabase {
  constructor(filePath) {
    this.filePath = filePath || process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
    this.data = null;
    this.init();
  }

  init() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (!fs.existsSync(this.filePath)) {
      this.data = createSeedData();
      this.persist();
      return;
    }

    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      this.data = JSON.parse(raw);
      if (!this.data || !Array.isArray(this.data.employees)) {
        this.data = createSeedData();
        this.persist();
        return;
      }
      this._ensureSchemaDefaults();
    } catch (err) {
      console.error('Failed to parse db.json, re-seeding datastore:', err);
      this.data = createSeedData();
      this.persist();
    }
  }

  _ensureSchemaDefaults() {
    const defaults = createSeedData();
    let changed = false;

    if (!this.data.sessions) {
      this.data.sessions = {};
      changed = true;
    }
    if (!this.data.policies) {
      this.data.policies = defaults.policies;
      changed = true;
    }
    if (!Array.isArray(this.data.auditLogs)) {
      this.data.auditLogs = defaults.auditLogs;
      changed = true;
    }
    if (Array.isArray(this.data.leaveTypes)) {
      // Ensure new leave types and isActive flag exist on upgrades
      this.data.leaveTypes.forEach(lt => {
        if (typeof lt.isActive !== 'boolean') {
          lt.isActive = true;
          changed = true;
        }
      });
      defaults.leaveTypes.forEach(defLt => {
        if (!this.data.leaveTypes.some(lt => lt.id === defLt.id)) {
          this.data.leaveTypes.push(defLt);
          changed = true;
        }
      });
    }
    if (changed) {
      this.persist();
    }
  }

  persist() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  transaction(fn) {
    const snapshot = JSON.stringify(this.data);
    try {
      const result = fn();
      this.persist();
      return result;
    } catch (err) {
      this.data = JSON.parse(snapshot);
      throw err;
    }
  }

  getAll() {
    return this.data;
  }

  getCollection(key) {
    return this.data[key];
  }

  setCollection(key, value) {
    this.data[key] = value;
    this.persist();
    return this.data[key];
  }

  getById(key, id) {
    const list = this.data[key];
    if (!Array.isArray(list)) return null;
    return list.find(item => item.id === id) || null;
  }

  addItem(key, item) {
    if (!Array.isArray(this.data[key])) {
      this.data[key] = [];
    }
    this.data[key].unshift(item);
    this.persist();
    return item;
  }

  updateItem(key, id, updates) {
    const list = this.data[key];
    if (!Array.isArray(list)) return null;
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return null;
    list[index] = { ...list[index], ...updates, id };
    this.persist();
    return list[index];
  }

  deleteItem(key, id) {
    const list = this.data[key];
    if (!Array.isArray(list)) return false;
    const initialLength = list.length;
    this.data[key] = list.filter(item => item.id !== id);
    const deleted = this.data[key].length !== initialLength;
    if (deleted) this.persist();
    return deleted;
  }

  addAuditLog({ actor, action, targetType, targetId, details }) {
    const entry = {
      id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      actorId: actor ? actor.id : 'SYSTEM',
      actorName: actor ? actor.name : 'System',
      actorRole: actor ? actor.role : 'System',
      action,
      targetType: targetType || 'System',
      targetId: targetId || null,
      details: details || ''
    };
    return this.addItem('auditLogs', entry);
  }

  reset() {
    this.data = createSeedData();
    this.persist();
    return this.data;
  }
}

module.exports = { JsonDatabase };
