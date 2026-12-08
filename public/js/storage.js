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
      { id: 'dept_dev', name: 'Development & Engineering', code: 'ENG', head: 'Michael Chen', headId: 'EMP002', minStaffing: 6, description: 'Software development, infrastructure, QA and DevOps teams.' },
      { id: 'dept_hr', name: 'Human Resources', code: 'HR', head: 'David Miller', headId: 'EMP003', minStaffing: 2, description: 'Talent acquisition, employee welfare, compliance and training.' },
      { id: 'dept_mkt', name: 'Marketing & Sales', code: 'MKT', head: 'Sophia Ramirez', headId: 'EMP006', minStaffing: 2, description: 'Brand strategy, social media campaigns, and client outreach.' },
      { id: 'dept_des', name: 'Product & Design', code: 'PRD', head: 'Alex Carter', headId: 'EMP007', minStaffing: 2, description: 'UI/UX design, product management, and UX research.' }
    ];

    const leaveTypes = [
      { id: 'lt_casual', name: 'Casual Leave', code: 'CL', allowance: 8, isPaid: true, isActive: true, requiresDocument: false, color: '#20A779', description: 'Short notice leave for urgent personal errands or events.' },
      { id: 'lt_sick', name: 'Sick Leave', code: 'SL', allowance: 12, isPaid: true, isActive: true, requiresDocument: true, color: '#E8A52A', description: 'Medical leave for illness, doctor visits, or recovery.' },
      { id: 'lt_earned', name: 'Earned Leave', code: 'EL', allowance: 15, isPaid: true, isActive: true, requiresDocument: false, color: '#0EA5E9', description: 'Accrued privilege leave earned through continuous service.' },
      { id: 'lt_annual', name: 'Paid Leave', code: 'PL', allowance: 24, isPaid: true, isActive: true, requiresDocument: false, color: '#347DBB', description: 'Standard paid annual vacation allowance for recreation and rest.' },
      { id: 'lt_unpaid', name: 'Unpaid Leave (LWP)', code: 'LWP', allowance: 0, isPaid: false, isActive: true, requiresDocument: false, color: '#64748B', description: 'Extended approved leave without pay (Loss of Pay).' },
      { id: 'lt_maternity', name: 'Maternity Leave', code: 'ML', allowance: 90, isPaid: true, isActive: true, requiresDocument: true, color: '#EC4899', description: 'Paid leave for expecting and new mothers for childbirth and care.' },
      { id: 'lt_paternity', name: 'Paternity Leave', code: 'PTL', allowance: 14, isPaid: true, isActive: true, requiresDocument: false, color: '#8B5CF6', description: 'Leave for new fathers or adoptive parents to support family.' }
    ];

    const employees = [
      { id: 'EMP001', name: 'Sarah Jenkins', email: 'sarah.jenkins@company.com', role: 'Employee', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'Senior Frontend Engineer', joiningDate: '2023-03-15', status: 'Active', phone: '+1 (555) 234-5678', managerId: 'EMP002', managerName: 'Michael Chen', avatar: 'SJ' },
      { id: 'EMP002', name: 'Michael Chen', email: 'michael.chen@company.com', role: 'Manager', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'Engineering Manager', joiningDate: '2021-06-01', status: 'Active', phone: '+1 (555) 345-6789', managerId: 'EMP003', managerName: 'David Miller', avatar: 'MC' },
      { id: 'EMP003', name: 'David Miller', email: 'david.miller@company.com', role: 'Admin', department: 'dept_hr', departmentName: 'Human Resources', jobTitle: 'VP of People & HR Admin', joiningDate: '2020-01-10', status: 'Active', phone: '+1 (555) 456-7890', managerId: null, managerName: 'Board of Directors', avatar: 'DM' },
      { id: 'EMP004', name: 'Emily Watson', email: 'emily.watson@company.com', role: 'Employee', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'Fullstack Developer', joiningDate: '2023-08-20', status: 'Active', phone: '+1 (555) 567-8901', managerId: 'EMP002', managerName: 'Michael Chen', avatar: 'EW' },
      { id: 'EMP005', name: 'James Rodriguez', email: 'james.rodriguez@company.com', role: 'Employee', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'Backend Engineer', joiningDate: '2022-11-05', status: 'Active', phone: '+1 (555) 678-9012', managerId: 'EMP002', managerName: 'Michael Chen', avatar: 'JR' },
      { id: 'EMP006', name: 'Sophia Ramirez', email: 'sophia.ramirez@company.com', role: 'Manager', department: 'dept_mkt', departmentName: 'Marketing & Sales', jobTitle: 'Marketing Director', joiningDate: '2022-04-12', status: 'Active', phone: '+1 (555) 789-0123', managerId: 'EMP003', managerName: 'David Miller', avatar: 'SR' },
      { id: 'EMP007', name: 'Alex Carter', email: 'alex.carter@company.com', role: 'Manager', department: 'dept_des', departmentName: 'Product & Design', jobTitle: 'Design Lead', joiningDate: '2022-02-18', status: 'Active', phone: '+1 (555) 890-1234', managerId: 'EMP003', managerName: 'David Miller', avatar: 'AC' },
      { id: 'EMP008', name: 'Priya Sharma', email: 'priya.sharma@company.com', role: 'Employee', department: 'dept_des', departmentName: 'Product & Design', jobTitle: 'Senior UI/UX Designer', joiningDate: '2023-05-10', status: 'Active', phone: '+1 (555) 901-2345', managerId: 'EMP007', managerName: 'Alex Carter', avatar: 'PS' },
      { id: 'EMP009', name: 'Liam Johnson', email: 'liam.johnson@company.com', role: 'Employee', department: 'dept_dev', departmentName: 'Development & Engineering', jobTitle: 'DevOps Specialist', joiningDate: '2023-01-14', status: 'Active', phone: '+1 (555) 012-3456', managerId: 'EMP002', managerName: 'Michael Chen', avatar: 'LJ' },
      { id: 'EMP010', name: 'Olivia Martinez', email: 'olivia.martinez@company.com', role: 'Employee', department: 'dept_mkt', departmentName: 'Marketing & Sales', jobTitle: 'Content Strategist', joiningDate: '2023-09-01', status: 'Active', phone: '+1 (555) 123-4567', managerId: 'EMP006', managerName: 'Sophia Ramirez', avatar: 'OM' }
    ];

    const leaveBalances = {};
    employees.forEach(emp => {
      leaveBalances[emp.id] = {
        lt_casual: { total: 8, used: emp.id === 'EMP001' ? 0.5 : 1, pending: 0 },
        lt_sick: { total: 12, used: emp.id === 'EMP001' ? 2 : 2, pending: 0 },
        lt_earned: { total: 15, used: 0, pending: 0 },
        lt_annual: { total: 24, used: emp.id === 'EMP001' ? 5 : 4, pending: emp.id === 'EMP001' ? 4 : 0 },
        lt_unpaid: { total: 0, used: 0, pending: 0 },
        lt_maternity: { total: 90, used: 0, pending: 0 },
        lt_paternity: { total: 14, used: 0, pending: 0 }
      };
    });

    const holidays = [
      { id: 'hol_1', name: "New Year's Day", date: '2026-01-01', type: 'Public', isFloating: false },
      { id: 'hol_4', name: 'Good Friday', date: '2026-04-03', type: 'Company', isFloating: false },
      { id: 'hol_7', name: 'Independence Day (Observed)', date: '2026-07-03', type: 'Public', isFloating: false },
      { id: 'hol_8', name: 'Labor Day', date: '2026-09-07', type: 'Public', isFloating: false },
      { id: 'hol_10', name: 'Thanksgiving Day', date: '2026-11-26', type: 'Public', isFloating: false },
      { id: 'hol_11', name: 'Day After Thanksgiving', date: '2026-11-27', type: 'Company', isFloating: false },
      { id: 'hol_12', name: 'Christmas Day', date: '2026-12-25', type: 'Public', isFloating: false }
    ];

    const leaveRequests = [
      { id: 'LR-1001', employeeId: 'EMP001', employeeName: 'Sarah Jenkins', departmentId: 'dept_dev', departmentName: 'Development & Engineering', leaveTypeId: 'lt_annual', leaveTypeName: 'Paid Leave', startDate: '2026-10-20', endDate: '2026-10-23', days: 4, isHalfDay: false, reason: 'Family autumn holiday trip.', appliedDate: '2026-10-10', status: 'Pending', approverId: 'EMP002', approverName: 'Michael Chen' },
      { id: 'LR-1002', employeeId: 'EMP001', employeeName: 'Sarah Jenkins', departmentId: 'dept_dev', departmentName: 'Development & Engineering', leaveTypeId: 'lt_sick', leaveTypeName: 'Sick Leave', startDate: '2026-09-14', endDate: '2026-09-15', days: 2, isHalfDay: false, reason: 'Seasonal flu recovery.', appliedDate: '2026-09-13', status: 'Approved', approverId: 'EMP002', approverName: 'Michael Chen', approvalDate: '2026-09-13', approvalComment: 'Approved. Take rest.' },
      { id: 'LR-1003', employeeId: 'EMP001', employeeName: 'Sarah Jenkins', departmentId: 'dept_dev', departmentName: 'Development & Engineering', leaveTypeId: 'lt_annual', leaveTypeName: 'Paid Leave', startDate: '2026-07-20', endDate: '2026-07-24', days: 5, isHalfDay: false, reason: 'Summer family vacation.', appliedDate: '2026-07-01', status: 'Approved', approverId: 'EMP002', approverName: 'Michael Chen', approvalDate: '2026-07-03', approvalComment: 'Sprint coverage confirmed.' },
      { id: 'LR-1005', employeeId: 'EMP001', employeeName: 'Sarah Jenkins', departmentId: 'dept_dev', departmentName: 'Development & Engineering', leaveTypeId: 'lt_annual', leaveTypeName: 'Paid Leave', startDate: '2026-05-18', endDate: '2026-05-22', days: 5, isHalfDay: false, reason: 'Trip abroad.', appliedDate: '2026-05-01', status: 'Rejected', approverId: 'EMP002', approverName: 'Michael Chen', approvalDate: '2026-05-03', rejectionReason: 'Conflict with Q2 release code freeze.' },
      { id: 'LR-1006', employeeId: 'EMP004', employeeName: 'Emily Watson', departmentId: 'dept_dev', departmentName: 'Development & Engineering', leaveTypeId: 'lt_annual', leaveTypeName: 'Paid Leave', startDate: '2026-10-16', endDate: '2026-10-16', days: 1, isHalfDay: false, reason: 'Personal family event.', appliedDate: '2026-10-08', status: 'Approved', approverId: 'EMP002', approverName: 'Michael Chen', approvalDate: '2026-10-09' },
      { id: 'LR-1009', employeeId: 'EMP008', employeeName: 'Priya Sharma', departmentId: 'dept_des', departmentName: 'Product & Design', leaveTypeId: 'lt_annual', leaveTypeName: 'Paid Leave', startDate: '2026-10-26', endDate: '2026-10-30', days: 5, isHalfDay: false, reason: 'Festival leave.', appliedDate: '2026-10-11', status: 'Pending', approverId: 'EMP007', approverName: 'Alex Carter' },
      { id: 'LR-1013', employeeId: 'EMP002', employeeName: 'Michael Chen', departmentId: 'dept_dev', departmentName: 'Development & Engineering', leaveTypeId: 'lt_earned', leaveTypeName: 'Earned Leave', startDate: '2026-12-14', endDate: '2026-12-15', days: 2, isHalfDay: false, reason: 'Year-end family travel.', appliedDate: '2026-12-01', status: 'Pending', approverId: 'EMP003', approverName: 'David Miller' }
    ];

    const schedules = employees.map((emp, index) => ({
      id: `SCH-${emp.id}`,
      employeeId: emp.id,
      employeeName: emp.name,
      departmentId: emp.department,
      shift: index % 4 === 1 ? 'Afternoon (13:00 - 21:30)' : 'Morning (09:00 - 17:30)',
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      restDays: ['Saturday', 'Sunday'],
      hoursPerWeek: 40
    }));

    const notifications = [
      { id: 'notif_1', recipientId: 'EMP001', type: 'leave_pending', title: 'Leave Request Submitted', message: 'Your Paid Leave request for 20 Oct - 23 Oct is pending approval.', date: '2026-10-10 10:30', isRead: false },
      { id: 'notif_2', recipientId: 'EMP002', type: 'approval_required', title: 'Action Needed: Leave Request', message: 'Sarah Jenkins requested 4 days Paid Leave (20 Oct - 23 Oct).', date: '2026-10-10 10:31', isRead: false },
      { id: 'notif_5', recipientId: 'EMP003', type: 'approval_required', title: 'Manager Leave Request Pending', message: 'Michael Chen requested 2 days Earned Leave (14 Dec - 15 Dec).', date: '2026-12-01 09:30', isRead: false }
    ];

    this._writeLocal(STORAGE_KEYS.DEPARTMENTS, departments);
    this._writeLocal(STORAGE_KEYS.LEAVE_TYPES, leaveTypes);
    this._writeLocal(STORAGE_KEYS.EMPLOYEES, employees);
    this._writeLocal(STORAGE_KEYS.LEAVE_BALANCES, leaveBalances);
    this._writeLocal(STORAGE_KEYS.HOLIDAYS, holidays);
    this._writeLocal(STORAGE_KEYS.LEAVE_REQUESTS, leaveRequests);
    this._writeLocal(STORAGE_KEYS.CALENDAR_EVENTS, leaveRequests.filter(r => r.status === 'Approved'));
    this._writeLocal(STORAGE_KEYS.SCHEDULES, schedules);
    this._writeLocal(STORAGE_KEYS.NOTIFICATIONS, notifications);
    this._writeLocal(STORAGE_KEYS.POLICIES, { excludeWeekends: true, excludeHolidays: true, allowHalfDays: true, requireAttachmentForSickLeaveDays: 3, maxConsecutiveLeaveDays: 30, allowAdminDirectApproval: true });
    this._writeLocal(STORAGE_KEYS.SETTINGS, { companyName: 'Apex Innovations Corp', fiscalYearStart: '2026-01-01', dailyWorkHours: 8, theme: 'light', emailNotifications: true });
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
