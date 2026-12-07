/**
 * orgRoutes.js - RBAC-Protected Departments, Leave Types, Holidays, Schedules, Notifications, Availability, Reports, Policies, Audit Logs & Settings
 */

const express = require('express');
const { resolveSessionUser, requireAuth, requireRole, getManagedTeamIds, isTeamMember } = require('../middleware/auth');

function createOrgRouter(db, availabilityService) {
  const router = express.Router();

  // --- Bootstrap (Session-scoped payload) ---
  router.get('/bootstrap', (req, res) => {
    const data = db.getAll();
    const currentUser = resolveSessionUser(db, req);

    if (!currentUser) {
      return res.json({
        success: true,
        authenticated: false,
        currentUser: null,
        settings: { theme: (data.settings && data.settings.theme) || 'light', companyName: (data.settings && data.settings.companyName) || 'Apex Innovations Corp' }
      });
    }

    const allRequests = data.leaveRequests || [];
    const allEmployees = data.employees || [];
    const allSchedules = data.schedules || [];
    const allNotifications = data.notifications || [];
    const allBalances = data.leaveBalances || {};

    // Sanitized calendar events visible across company for Team Calendar
    const calendarEvents = allRequests
      .filter(r => r.status === 'Approved' || (r.employeeId === currentUser.id && r.status === 'Pending'))
      .map(r => ({
        id: r.id,
        employeeId: r.employeeId,
        employeeName: r.employeeName,
        departmentId: r.departmentId,
        departmentName: r.departmentName,
        leaveTypeId: r.leaveTypeId,
        leaveTypeName: r.leaveTypeName,
        startDate: r.startDate,
        endDate: r.endDate,
        days: r.days,
        isHalfDay: r.isHalfDay,
        status: r.status
      }));

    let scopedEmployees = [currentUser];
    let scopedRequests = allRequests.filter(r => r.employeeId === currentUser.id);
    let scopedBalances = { [currentUser.id]: allBalances[currentUser.id] || {} };
    let scopedSchedules = allSchedules.filter(s => s.employeeId === currentUser.id);
    let scopedAuditLogs = [];

    if (currentUser.role === 'Manager') {
      const teamIds = getManagedTeamIds(db, currentUser);
      scopedEmployees = allEmployees.filter(e => teamIds.has(e.id));
      scopedRequests = allRequests.filter(r => teamIds.has(r.employeeId) || r.approverId === currentUser.id);
      scopedBalances = {};
      teamIds.forEach(id => {
        if (allBalances[id]) scopedBalances[id] = allBalances[id];
      });
      scopedSchedules = allSchedules.filter(s => teamIds.has(s.employeeId));
    } else if (currentUser.role === 'Admin') {
      scopedEmployees = allEmployees;
      scopedRequests = allRequests;
      scopedBalances = allBalances;
      scopedSchedules = allSchedules;
      scopedAuditLogs = data.auditLogs || [];
    }

    const scopedNotifications = allNotifications.filter(n => n.recipientId === currentUser.id);

    return res.json({
      success: true,
      authenticated: true,
      currentUser,
      departments: data.departments || [],
      leaveTypes: data.leaveTypes || [],
      employees: scopedEmployees,
      leaveBalances: scopedBalances,
      holidays: data.holidays || [],
      leaveRequests: scopedRequests,
      calendarEvents,
      schedules: scopedSchedules,
      notifications: scopedNotifications,
      policies: data.policies || {},
      settings: data.settings || {},
      auditLogs: scopedAuditLogs
    });
  });

  // --- Demo Reset ---
  router.post('/reset', (req, res) => {
    const data = db.reset();
    res.json({
      success: true,
      message: 'Default demo data has been restored.',
      currentUser: data.employees[0] || null
    });
  });

  // --- Departments ---
  router.get('/departments', requireAuth(db), (req, res) => {
    res.json({ success: true, departments: db.getCollection('departments') || [] });
  });

  router.post('/departments', requireAuth(db), requireRole('Admin'), (req, res) => {
    const { id, name, code, head, headId, minStaffing, description } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Department name is required.' });
    }
    const dept = {
      id: id || `dept_${Date.now()}`,
      name: String(name).trim(),
      code: (code || 'DEPT').trim(),
      head: (head || '').trim(),
      headId: headId || null,
      minStaffing: parseInt(minStaffing, 10) || 2,
      description: (description || '').trim()
    };
    db.addItem('departments', dept);
    db.addAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_CREATED',
      targetType: 'Department',
      targetId: dept.id,
      details: `Created department ${dept.name} (${dept.code}).`
    });
    res.status(201).json({ success: true, department: dept });
  });

  router.put('/departments/:id', requireAuth(db), requireRole('Admin'), (req, res) => {
    const updated = db.updateItem('departments', req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    db.addAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_UPDATED',
      targetType: 'Department',
      targetId: updated.id,
      details: `Updated department ${updated.name} (Min staffing: ${updated.minStaffing}).`
    });
    res.json({ success: true, department: updated });
  });

  router.delete('/departments/:id', requireAuth(db), requireRole('Admin'), (req, res) => {
    const dept = db.getById('departments', req.params.id);
    const deleted = db.deleteItem('departments', req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    db.addAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_DELETED',
      targetType: 'Department',
      targetId: req.params.id,
      details: `Deleted department ${dept ? dept.name : req.params.id}.`
    });
    res.json({ success: true, message: 'Department deleted.' });
  });

  // --- Leave Types ---
  router.get('/leave-types', requireAuth(db), (req, res) => {
    let types = db.getCollection('leaveTypes') || [];
    if (req.query.activeOnly === 'true') {
      types = types.filter(t => t.isActive !== false);
    }
    res.json({ success: true, leaveTypes: types });
  });

  router.post('/leave-types', requireAuth(db), requireRole('Admin'), (req, res) => {
    const { id, name, code, allowance, isPaid, isActive, requiresDocument, description, color, bgColor, icon } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Leave type name is required.' });
    }
    const lt = {
      id: id || `lt_${Date.now()}`,
      name: String(name).trim(),
      code: (code || 'LT').trim().toUpperCase(),
      allowance: parseInt(allowance, 10) || 0,
      isPaid: isPaid !== false,
      isActive: isActive !== false,
      requiresDocument: Boolean(requiresDocument),
      color: color || '#347DBB',
      bgColor: bgColor || '#EBF4FC',
      icon: icon || 'calendar',
      description: (description || '').trim()
    };
    db.addItem('leaveTypes', lt);

    // Initialize balance entry for existing employees
    const balances = db.getCollection('leaveBalances') || {};
    Object.keys(balances).forEach(empId => {
      if (!balances[empId][lt.id]) {
        balances[empId][lt.id] = { total: lt.allowance, used: 0, pending: 0 };
      }
    });
    db.setCollection('leaveBalances', balances);

    db.addAuditLog({
      actor: req.user,
      action: 'LEAVE_TYPE_CREATED',
      targetType: 'LeaveType',
      targetId: lt.id,
      details: `Created leave type ${lt.name} (${lt.code}), allowance: ${lt.allowance} days.`
    });
    res.status(201).json({ success: true, leaveType: lt });
  });

  router.put('/leave-types/:id', requireAuth(db), requireRole('Admin'), (req, res) => {
    const updated = db.updateItem('leaveTypes', req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Leave type not found.' });
    }

    // Sync total allowance to employee balances if allowance changed
    if (req.body && req.body.allowance !== undefined) {
      const nextAllowance = parseInt(req.body.allowance, 10) || 0;
      const balances = db.getCollection('leaveBalances') || {};
      Object.keys(balances).forEach(empId => {
        if (!balances[empId][updated.id]) {
          balances[empId][updated.id] = { total: nextAllowance, used: 0, pending: 0 };
        } else {
          balances[empId][updated.id].total = nextAllowance;
        }
      });
      db.setCollection('leaveBalances', balances);
    }

    db.addAuditLog({
      actor: req.user,
      action: 'LEAVE_TYPE_UPDATED',
      targetType: 'LeaveType',
      targetId: updated.id,
      details: `Updated leave type ${updated.name} (Allowance: ${updated.allowance}d, Active: ${updated.isActive !== false}).`
    });
    res.json({ success: true, leaveType: updated });
  });

  router.patch('/leave-types/:id/status', requireAuth(db), requireRole('Admin'), (req, res) => {
    const existing = db.getById('leaveTypes', req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Leave type not found.' });
    }
    const nextActive = req.body && typeof req.body.isActive === 'boolean' ? req.body.isActive : existing.isActive === false;
    const updated = db.updateItem('leaveTypes', req.params.id, { isActive: nextActive });
    db.addAuditLog({
      actor: req.user,
      action: 'LEAVE_TYPE_STATUS_CHANGED',
      targetType: 'LeaveType',
      targetId: updated.id,
      details: `${nextActive ? 'Activated' : 'Deactivated'} leave type ${updated.name}.`
    });
    res.json({ success: true, leaveType: updated });
  });

  router.delete('/leave-types/:id', requireAuth(db), requireRole('Admin'), (req, res) => {
    const lt = db.getById('leaveTypes', req.params.id);
    const deleted = db.deleteItem('leaveTypes', req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Leave type not found.' });
    }
    db.addAuditLog({
      actor: req.user,
      action: 'LEAVE_TYPE_DELETED',
      targetType: 'LeaveType',
      targetId: req.params.id,
      details: `Deleted leave type ${lt ? lt.name : req.params.id}.`
    });
    res.json({ success: true, message: 'Leave type deleted.' });
  });

  // --- Holidays ---
  router.get('/holidays', requireAuth(db), (req, res) => {
    let holidays = db.getCollection('holidays') || [];
    if (req.query.year && req.query.year !== 'All') {
      holidays = holidays.filter(h => h.date.startsWith(req.query.year));
    }
    res.json({ success: true, holidays });
  });

  router.post('/holidays', requireAuth(db), requireRole('Admin'), (req, res) => {
    const { id, name, date, type, isFloating } = req.body || {};
    if (!name || !date) {
      return res.status(400).json({ success: false, message: 'Holiday name and date are required.' });
    }
    const holiday = {
      id: id || `hol_${Date.now()}`,
      name: String(name).trim(),
      date,
      type: type || 'Public',
      isFloating: Boolean(isFloating)
    };
    db.addItem('holidays', holiday);
    db.addAuditLog({
      actor: req.user,
      action: 'HOLIDAY_CREATED',
      targetType: 'Holiday',
      targetId: holiday.id,
      details: `Added company holiday ${holiday.name} (${holiday.date}).`
    });
    res.status(201).json({ success: true, holiday });
  });

  router.put('/holidays/:id', requireAuth(db), requireRole('Admin'), (req, res) => {
    const updated = db.updateItem('holidays', req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Holiday not found.' });
    }
    db.addAuditLog({
      actor: req.user,
      action: 'HOLIDAY_UPDATED',
      targetType: 'Holiday',
      targetId: updated.id,
      details: `Updated holiday ${updated.name} (${updated.date}).`
    });
    res.json({ success: true, holiday: updated });
  });

  router.delete('/holidays/:id', requireAuth(db), requireRole('Admin'), (req, res) => {
    const hol = db.getById('holidays', req.params.id);
    const deleted = db.deleteItem('holidays', req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Holiday not found.' });
    }
    db.addAuditLog({
      actor: req.user,
      action: 'HOLIDAY_DELETED',
      targetType: 'Holiday',
      targetId: req.params.id,
      details: `Removed holiday ${hol ? hol.name : req.params.id}.`
    });
    res.json({ success: true, message: 'Holiday deleted.' });
  });

  // --- Work Schedules ---
  router.get('/schedules', requireAuth(db), (req, res) => {
    let schedules = db.getCollection('schedules') || [];
    if (req.user.role === 'Employee') {
      schedules = schedules.filter(s => s.employeeId === req.user.id);
    } else if (req.user.role === 'Manager') {
      const teamIds = getManagedTeamIds(db, req.user);
      schedules = schedules.filter(s => teamIds.has(s.employeeId));
    }

    if (req.query.shift && req.query.shift !== 'All') {
      const term = req.query.shift.toLowerCase();
      schedules = schedules.filter(s => s.shift.toLowerCase().includes(term));
    }
    res.json({ success: true, schedules });
  });

  router.put('/schedules/:id', requireAuth(db), requireRole('Admin', 'Manager'), (req, res) => {
    const existing = db.getById('schedules', req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Schedule not found.' });
    }
    if (req.user.role === 'Manager' && !isTeamMember(db, req.user, existing.employeeId)) {
      return res.status(403).json({ success: false, message: 'Forbidden: You can only edit schedules for your assigned team.' });
    }
    const updated = db.updateItem('schedules', req.params.id, req.body || {});
    db.addAuditLog({
      actor: req.user,
      action: 'SCHEDULE_UPDATED',
      targetType: 'Schedule',
      targetId: updated.id,
      details: `Updated work schedule for ${updated.employeeName} to ${updated.shift}.`
    });
    res.json({ success: true, schedule: updated });
  });

  // --- Notifications (User-scoped) ---
  router.get('/notifications', requireAuth(db), (req, res) => {
    let notifications = (db.getCollection('notifications') || []).filter(
      n => n.recipientId === req.user.id
    );
    if (req.query.unreadOnly === 'true') {
      notifications = notifications.filter(n => !n.isRead);
    }
    res.json({ success: true, notifications });
  });

  router.patch('/notifications/read-all', requireAuth(db), (req, res) => {
    const notifications = db.getCollection('notifications') || [];
    const updated = notifications.map(n =>
      n.recipientId === req.user.id ? { ...n, isRead: true } : n
    );
    db.setCollection('notifications', updated);
    res.json({ success: true, notifications: updated.filter(n => n.recipientId === req.user.id) });
  });

  router.patch('/notifications/:id/read', requireAuth(db), (req, res) => {
    const notif = db.getById('notifications', req.params.id);
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    if (notif.recipientId !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }
    const updated = db.updateItem('notifications', req.params.id, { isRead: true });
    res.json({ success: true, notification: updated });
  });

  // --- Availability (Manager & Admin) ---
  router.get('/availability', requireAuth(db), requireRole('Admin', 'Manager'), (req, res) => {
    const { date, departmentId } = req.query;
    const effectiveDept = req.user.role === 'Manager' && (!departmentId || departmentId === 'All')
      ? req.user.department
      : (departmentId || 'All');
    const metrics = availabilityService.getMetrics(date || null, effectiveDept);
    res.json({ success: true, ...metrics });
  });

  // --- Reports & Analytics (Admin only) ---
  router.get('/reports/summary', requireAuth(db), requireRole('Admin'), (req, res) => {
    const year = req.query.year || '2026';
    const requests = db.getCollection('leaveRequests') || [];
    const employees = db.getCollection('employees') || [];
    const leaveTypes = db.getCollection('leaveTypes') || [];
    const departments = db.getCollection('departments') || [];

    const yearRequests = year === 'All'
      ? requests
      : requests.filter(r => r.startDate && r.startDate.startsWith(String(year)));

    const approved = yearRequests.filter(r => r.status === 'Approved');
    const totalDaysTaken = approved.reduce((acc, r) => acc + (r.days || 0), 0);
    const avgDaysPerEmployee = employees.length > 0 ? Number((totalDaysTaken / employees.length).toFixed(1)) : 0;

    const monthlyApprovedDays = new Array(12).fill(0);
    approved.forEach(r => {
      if (r.startDate) {
        const m = parseInt(r.startDate.split('-')[1], 10) - 1;
        if (m >= 0 && m < 12) monthlyApprovedDays[m] += r.days || 0;
      }
    });

    const byLeaveType = leaveTypes.map(t => ({
      id: t.id,
      name: t.name,
      days: approved.filter(r => r.leaveTypeId === t.id).reduce((sum, r) => sum + (r.days || 0), 0)
    }));

    const byDepartment = departments.map(d => ({
      id: d.id,
      name: d.name,
      days: approved.filter(r => r.departmentId === d.id).reduce((sum, r) => sum + (r.days || 0), 0)
    }));

    // Yearly summary across available years
    const yearlyMap = {};
    requests.forEach(r => {
      const yr = (r.startDate || '').slice(0, 4);
      if (!yr) return;
      if (!yearlyMap[yr]) yearlyMap[yr] = { year: yr, totalRequests: 0, approvedDays: 0, rejected: 0, pending: 0 };
      yearlyMap[yr].totalRequests++;
      if (r.status === 'Approved') yearlyMap[yr].approvedDays += r.days || 0;
      if (r.status === 'Rejected') yearlyMap[yr].rejected++;
      if (r.status === 'Pending') yearlyMap[yr].pending++;
    });

    res.json({
      success: true,
      year,
      totalDaysTaken,
      avgDaysPerEmployee,
      totalRequests: yearRequests.length,
      monthlyApprovedDays,
      byLeaveType,
      byDepartment,
      yearlySummary: Object.values(yearlyMap).sort((a, b) => b.year.localeCompare(a.year))
    });
  });

  // --- Policies ---
  router.get('/policies', requireAuth(db), (req, res) => {
    res.json({ success: true, policies: db.getCollection('policies') || {} });
  });

  router.put('/policies', requireAuth(db), requireRole('Admin'), (req, res) => {
    const current = db.getCollection('policies') || {};
    const updated = db.setCollection('policies', { ...current, ...(req.body || {}) });
    db.addAuditLog({
      actor: req.user,
      action: 'POLICIES_UPDATED',
      targetType: 'Policy',
      targetId: 'global',
      details: 'Updated company leave policies and rules.'
    });
    res.json({ success: true, policies: updated });
  });

  // --- Audit Logs (Admin only) ---
  router.get('/audit-logs', requireAuth(db), requireRole('Admin'), (req, res) => {
    let logs = db.getCollection('auditLogs') || [];
    const { action, q } = req.query;
    if (action && action !== 'All') {
      logs = logs.filter(l => l.action === action);
    }
    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      logs = logs.filter(
        l =>
          (l.actorName && l.actorName.toLowerCase().includes(term)) ||
          (l.action && l.action.toLowerCase().includes(term)) ||
          (l.details && l.details.toLowerCase().includes(term)) ||
          (l.targetId && l.targetId.toLowerCase().includes(term))
      );
    }
    res.json({ success: true, auditLogs: logs });
  });

  // --- Settings ---
  router.get('/settings', requireAuth(db), (req, res) => {
    res.json({ success: true, settings: db.getCollection('settings') || {} });
  });

  router.put('/settings', requireAuth(db), requireRole('Admin'), (req, res) => {
    const current = db.getCollection('settings') || {};
    const updated = db.setCollection('settings', { ...current, ...(req.body || {}) });
    db.addAuditLog({
      actor: req.user,
      action: 'SETTINGS_UPDATED',
      targetType: 'Settings',
      targetId: 'global',
      details: `Updated system settings (${updated.companyName}).`
    });
    res.json({ success: true, settings: updated });
  });

  return router;
}

module.exports = { createOrgRouter };
