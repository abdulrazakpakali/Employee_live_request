/**
 * storage.js - Unified Data Layer backed by Node.js + Express.js REST API
 * Falls back to localStorage automatically if opened directly via file://.
 */

const STORAGE_KEYS = {
  INITIALIZED: 'elwp_initialized_v1',
  CURRENT_USER: 'elwp_current_user',
  SESSION_TOKEN: 'elwp_session_token',
  USERS: 'elwp_users',
  EMPLOYEES: 'elwp_employees',
  DEPARTMENTS: 'elwp_departments',
  LEAVE_TYPES: 'elwp_leave_types',
  LEAVE_REQUESTS: 'elwp_leave_requests',
  CALENDAR_EVENTS: 'elwp_calendar_events',
  LEAVE_BALANCES: 'elwp_leave_balances',
  HOLIDAYS: 'elwp_holidays',
  SCHEDULES: 'elwp_work_schedules',
  NOTIFICATIONS: 'elwp_notifications',
  POLICIES: 'elwp_policies',
  SETTINGS: 'elwp_settings',
  AUDIT_LOGS: 'elwp_audit_logs'
};

const KEY_TO_ENDPOINT = {
  [STORAGE_KEYS.DEPARTMENTS]: '/api/departments',
  [STORAGE_KEYS.LEAVE_TYPES]: '/api/leave-types',
  [STORAGE_KEYS.EMPLOYEES]: '/api/employees',
  [STORAGE_KEYS.HOLIDAYS]: '/api/holidays',
  [STORAGE_KEYS.SCHEDULES]: '/api/schedules',
  [STORAGE_KEYS.NOTIFICATIONS]: '/api/notifications',
  [STORAGE_KEYS.POLICIES]: '/api/policies',
  [STORAGE_KEYS.SETTINGS]: '/api/settings'
};

const ApiClient = {
  isBackendAvailable() {
    return (
      typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    );
  },

  getSessionToken() {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.SESSION_TOKEN) || '';
    } catch (_e) {
      return '';
    }
  },

  setSessionToken(token) {
    try {
      if (token) {
        window.localStorage.setItem(STORAGE_KEYS.SESSION_TOKEN, token);
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.SESSION_TOKEN);
      }
    } catch (_e) {
      // Ignore storage errors
    }
  },

  requestSync(method, url, body = null) {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, false);
    xhr.setRequestHeader('Content-Type', 'application/json');
    const token = this.getSessionToken();
    if (token) {
      xhr.setRequestHeader('X-Session-Token', token);
    }
    xhr.send(body !== null ? JSON.stringify(body) : null);

    let parsed = null;
    try {
      parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
    } catch (_e) {
      parsed = null;
    }

    return {
      ok: xhr.status >= 200 && xhr.status < 300,
      status: xhr.status,
      data: parsed
    };
  }
};

const Storage = {
  _cache: {},
  _backendOnline: false,
  _authenticated: false,

  isAvailable() {
    try {
      const test = '__storage_test__';
      window.localStorage.setItem(test, test);
      window.localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  },

  _writeLocal(key, value) {
    this._cache[key] = value;
    if (!this.isAvailable()) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error saving ${key} to localStorage:`, error);
    }
  },

  _readLocal(key, defaultValue = null) {
    if (Object.prototype.hasOwnProperty.call(this._cache, key)) {
      return this._cache[key];
    }
    if (!this.isAvailable()) return defaultValue;
    try {
      const item = window.localStorage.getItem(key);
      if (item !== null) {
        const parsed = JSON.parse(item);
        this._cache[key] = parsed;
        return parsed;
      }
      return defaultValue;
    } catch (error) {
      console.error(`Error reading ${key} from localStorage:`, error);
      return defaultValue;
    }
  },

  hydrateFromBackend() {
    if (!ApiClient.isBackendAvailable()) return false;
    try {
      const res = ApiClient.requestSync('GET', '/api/bootstrap');
      if (res.ok && res.data && res.data.success) {
        const payload = res.data;
        this._backendOnline = true;
        this._authenticated = Boolean(payload.authenticated && payload.currentUser);

        if (!this._authenticated) {
          this.remove(STORAGE_KEYS.CURRENT_USER);
          ApiClient.setSessionToken('');
          if (payload.settings) {
            this._writeLocal(STORAGE_KEYS.SETTINGS, payload.settings);
          }
          return true;
        }

        this._writeLocal(STORAGE_KEYS.CURRENT_USER, payload.currentUser);
        this._writeLocal(STORAGE_KEYS.DEPARTMENTS, payload.departments || []);
        this._writeLocal(STORAGE_KEYS.LEAVE_TYPES, payload.leaveTypes || []);
        this._writeLocal(STORAGE_KEYS.EMPLOYEES, payload.employees || []);
        this._writeLocal(STORAGE_KEYS.LEAVE_BALANCES, payload.leaveBalances || {});
        this._writeLocal(STORAGE_KEYS.HOLIDAYS, payload.holidays || []);
        this._writeLocal(STORAGE_KEYS.LEAVE_REQUESTS, payload.leaveRequests || []);
        this._writeLocal(STORAGE_KEYS.CALENDAR_EVENTS, payload.calendarEvents || []);
        this._writeLocal(STORAGE_KEYS.SCHEDULES, payload.schedules || []);
        this._writeLocal(STORAGE_KEYS.NOTIFICATIONS, payload.notifications || []);
        this._writeLocal(STORAGE_KEYS.POLICIES, payload.policies || {});
        this._writeLocal(STORAGE_KEYS.SETTINGS, payload.settings || {});
        this._writeLocal(STORAGE_KEYS.AUDIT_LOGS, payload.auditLogs || []);
        this._writeLocal(STORAGE_KEYS.INITIALIZED, true);
        return true;
      }
    } catch (err) {
      console.warn('Backend API unavailable, falling back to localStorage:', err);
    }
    this._backendOnline = false;
    return false;
  },

  refresh() {
    return this.hydrateFromBackend();
  },

  get(key, defaultValue = null) {
    return this._readLocal(key, defaultValue);
  },

  set(key, value) {
    this._writeLocal(key, value);

    if (this._backendOnline) {
      if (key === STORAGE_KEYS.SETTINGS) {
        const res = ApiClient.requestSync('PUT', '/api/settings', value);
        if (!res.ok && value && value.theme) {
          ApiClient.requestSync('PUT', '/api/auth/preferences', { theme: value.theme });
        }
      } else if (key === STORAGE_KEYS.POLICIES) {
        ApiClient.requestSync('PUT', '/api/policies', value);
      } else if (key === STORAGE_KEYS.NOTIFICATIONS && Array.isArray(value) && value.every(n => n.isRead)) {
        ApiClient.requestSync('PATCH', '/api/notifications/read-all');
      }
    }
    return true;
  },

  remove(key) {
    delete this._cache[key];
    if (this.isAvailable()) {
      window.localStorage.removeItem(key);
    }
  },

  addItem(tableKey, item) {
    if (this._backendOnline && KEY_TO_ENDPOINT[tableKey]) {
      const res = ApiClient.requestSync('POST', KEY_TO_ENDPOINT[tableKey], item);
      if (res.ok) {
        this.hydrateFromBackend();
        return item;
      }
      if (res.data && res.data.message) {
        UI && UI.toast && UI.toast('Action Denied', res.data.message, 'danger');
      }
      return null;
    }

    const list = this.get(tableKey, []);
    list.unshift(item);
    this.set(tableKey, list);
    return item;
  },

  updateItem(tableKey, id, updates) {
    if (this._backendOnline) {
      if (tableKey === STORAGE_KEYS.NOTIFICATIONS && updates && updates.isRead === true) {
        const res = ApiClient.requestSync('PATCH', `/api/notifications/${encodeURIComponent(id)}/read`);
        if (res.ok) {
          this.hydrateFromBackend();
          return res.data.notification;
        }
      } else if (KEY_TO_ENDPOINT[tableKey]) {
        const res = ApiClient.requestSync('PUT', `${KEY_TO_ENDPOINT[tableKey]}/${encodeURIComponent(id)}`, updates);
        if (res.ok) {
          this.hydrateFromBackend();
          return (res.data && (res.data.employee || res.data.department || res.data.leaveType || res.data.holiday || res.data.schedule)) || { id, ...updates };
        }
        if (res.data && res.data.message && typeof UI !== 'undefined' && UI.toast) {
          UI.toast('Action Denied', res.data.message, 'danger');
        }
        return null;
      }
    }

    const list = this.get(tableKey, []);
    const index = list.findIndex(i => i.id === id);
    if (index !== -1) {
      list[index] = { ...list[index], ...updates };
      this.set(tableKey, list);
      return list[index];
    }
    return null;
  },

  deleteItem(tableKey, id) {
    if (this._backendOnline && KEY_TO_ENDPOINT[tableKey]) {
      const res = ApiClient.requestSync('DELETE', `${KEY_TO_ENDPOINT[tableKey]}/${encodeURIComponent(id)}`);
      if (res.ok) {
        this.hydrateFromBackend();
        return true;
      }
      if (res.data && res.data.message && typeof UI !== 'undefined' && UI.toast) {
        UI.toast('Action Denied', res.data.message, 'danger');
      }
      return false;
    }

    const list = this.get(tableKey, []);
    const filtered = list.filter(i => i.id !== id);
    this.set(tableKey, filtered);
    return true;
  },

  getItemById(tableKey, id) {
    const list = this.get(tableKey, []);
    return list.find(i => i.id === id) || null;
  },

  init(force = false) {
    if (!force && this.hydrateFromBackend()) {
      return;
    }

    if (!this.isAvailable()) return;
    if (!force && this.get(STORAGE_KEYS.INITIALIZED)) {
      this._authenticated = Boolean(this.get(STORAGE_KEYS.CURRENT_USER));
      return;
    }

    const departments = [
      { id: 'dept_dev', name: 'Development & Engineering', code: 'ENG', head: 'Michael Chen', minStaffing: 6, description: 'Software development, infrastructure, QA and DevOps teams.' },
      { id: 'dept_hr', name: 'Human Resources', code: 'HR', head: 'David Miller', minStaffing: 2, description: 'Talent acquisition, employee welfare, compliance and training.' }
    ];

    const leaveTypes = [
      { id: 'lt_casual', name: 'Casual Leave', code: 'CL', allowance: 8, isPaid: true, isActive: true },
      { id: 'lt_sick', name: 'Sick Leave', code: 'SL', allowance: 12, isPaid: true, isActive: true },
      { id: 'lt_earned', name: 'Earned Leave', code: 'EL', allowance: 15, isPaid: true, isActive: true },
      { id: 'lt_annual', name: 'Paid Leave', code: 'PL', allowance: 24, isPaid: true, isActive: true },
      { id: 'lt_unpaid', name: 'Unpaid Leave (LWP)', code: 'LWP', allowance: 0, isPaid: false, isActive: true },
      { id: 'lt_maternity', name: 'Maternity Leave', code: 'ML', allowance: 90, isPaid: true, isActive: true },
      { id: 'lt_paternity', name: 'Paternity Leave', code: 'PTL', allowance: 14, isPaid: true, isActive: true }
    ];

    const employees = [
      { id: 'EMP001', name: 'Sarah Jenkins', email: 'sarah.jenkins@company.com', role: 'Employee', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'Senior Frontend Engineer', joiningDate: '2023-03-15', status: 'Active', phone: '+1 (555) 234-5678', managerId: 'EMP002', managerName: 'Michael Chen', avatar: 'SJ' },
      { id: 'EMP002', name: 'Michael Chen', email: 'michael.chen@company.com', role: 'Manager', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'Engineering Manager', joiningDate: '2021-06-01', status: 'Active', phone: '+1 (555) 345-6789', managerId: 'EMP003', managerName: 'David Miller', avatar: 'MC' },
      { id: 'EMP003', name: 'David Miller', email: 'david.miller@company.com', role: 'Admin', department: 'dept_hr', departmentName: 'Human Resources', jobTitle: 'VP of People & HR Admin', joiningDate: '2020-01-10', status: 'Active', phone: '+1 (555) 456-7890', managerId: null, managerName: 'Board of Directors', avatar: 'DM' }
    ];

    const leaveBalances = {};
    employees.forEach(emp => {
      leaveBalances[emp.id] = {
        lt_casual: { total: 8, used: 0, pending: 0 },
        lt_sick: { total: 12, used: 0, pending: 0 },
        lt_earned: { total: 15, used: 0, pending: 0 },
        lt_annual: { total: 24, used: 0, pending: 0 },
        lt_unpaid: { total: 0, used: 0, pending: 0 },
        lt_maternity: { total: 90, used: 0, pending: 0 },
        lt_paternity: { total: 14, used: 0, pending: 0 }
      };
    });

    this._writeLocal(STORAGE_KEYS.DEPARTMENTS, departments);
    this._writeLocal(STORAGE_KEYS.LEAVE_TYPES, leaveTypes);
    this._writeLocal(STORAGE_KEYS.EMPLOYEES, employees);
    this._writeLocal(STORAGE_KEYS.LEAVE_BALANCES, leaveBalances);
    this._writeLocal(STORAGE_KEYS.HOLIDAYS, []);
    this._writeLocal(STORAGE_KEYS.LEAVE_REQUESTS, []);
    this._writeLocal(STORAGE_KEYS.CALENDAR_EVENTS, []);
    this._writeLocal(STORAGE_KEYS.SCHEDULES, []);
    this._writeLocal(STORAGE_KEYS.NOTIFICATIONS, []);
    this._writeLocal(STORAGE_KEYS.POLICIES, { excludeWeekends: true, excludeHolidays: true, allowHalfDays: true });
    this._writeLocal(STORAGE_KEYS.SETTINGS, { companyName: 'Apex Innovations Corp', theme: 'light' });
    this._writeLocal(STORAGE_KEYS.AUDIT_LOGS, []);
    this._writeLocal(STORAGE_KEYS.INITIALIZED, true);
  },

  resetDemoData() {
    if (this._backendOnline) {
      const currentRole = (Storage.get(STORAGE_KEYS.CURRENT_USER) || {}).role || 'Employee';
      const res = ApiClient.requestSync('POST', '/api/reset');
      if (res.ok) {
        ApiClient.setSessionToken('');
        // Re-authenticate into current role after reset so user stays cleanly logged in
        const switchRes = ApiClient.requestSync('POST', '/api/auth/switch-role', { role: currentRole });
        if (switchRes.ok && switchRes.data && switchRes.data.token) {
          ApiClient.setSessionToken(switchRes.data.token);
          this._writeLocal(STORAGE_KEYS.CURRENT_USER, switchRes.data.user);
        }
        this.hydrateFromBackend();
        return;
      }
    }
    this.init(true);
  }
};

Storage.init();
