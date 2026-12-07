/**
 * employeeRoutes.js - Role-Protected Employee & Manager Directory CRUD Endpoints
 */

const express = require('express');
const { requireAuth, requireRole, isTeamMember } = require('../middleware/auth');

function createEmployeeRouter(db) {
  const router = express.Router();

  router.use(requireAuth(db));

  // GET /api/employees (Admin sees all; Manager sees assigned team only; Employee forbidden)
  router.get('/', requireRole('Admin', 'Manager'), (req, res) => {
    let employees = db.getCollection('employees') || [];

    if (req.user.role === 'Manager') {
      employees = employees.filter(e => e.managerId === req.user.id || e.id === req.user.id);
    }

    const { search, department, role, status } = req.query;

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      employees = employees.filter(
        e =>
          e.name.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          (e.jobTitle && e.jobTitle.toLowerCase().includes(q))
      );
    }
    if (department && department !== 'All') {
      employees = employees.filter(e => e.department === department);
    }
    if (role && role !== 'All') {
      employees = employees.filter(e => e.role === role);
    }
    if (status && status !== 'All') {
      employees = employees.filter(e => e.status === status);
    }

    res.json({ success: true, employees });
  });

  // GET /api/employees/:id (Self, Manager of team member, or Admin)
  router.get('/:id', (req, res) => {
    if (!isTeamMember(db, req.user, req.params.id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view employee profiles within your authorization scope.'
      });
    }

    const emp = db.getById('employees', req.params.id);
    if (!emp) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    const balances = (db.getCollection('leaveBalances') || {})[emp.id] || {};
    const schedule = (db.getCollection('schedules') || []).find(s => s.employeeId === emp.id) || null;
    res.json({ success: true, employee: emp, balances, schedule });
  });

  // POST /api/employees (Admin only)
  router.post('/', requireRole('Admin'), (req, res) => {
    const payload = req.body || {};
    const { id, name, email, department, jobTitle } = payload;

    if (!id || !name || !email) {
      return res.status(400).json({ success: false, message: 'Employee id, name, and email are required.' });
    }

    const employees = db.getCollection('employees') || [];
    if (employees.some(e => e.id.toLowerCase() === String(id).trim().toLowerCase())) {
      return res.status(409).json({
        success: false,
        message: `Employee ID "${id}" already exists. Please choose a unique ID.`
      });
    }

    const departments = db.getCollection('departments') || [];
    const deptObj = departments.find(d => d.id === department);
    const managerObj = payload.managerId ? employees.find(e => e.id === payload.managerId) : null;

    const newEmployee = {
      id: String(id).trim(),
      name: String(name).trim(),
      email: String(email).trim(),
      role: ['Employee', 'Manager', 'Admin'].includes(payload.role) ? payload.role : 'Employee',
      department: department || 'dept_dev',
      departmentName: payload.departmentName || (deptObj ? deptObj.name : 'General'),
      jobTitle: jobTitle || 'Staff Member',
      joiningDate: payload.joiningDate || new Date().toISOString().split('T')[0],
      status: payload.status || 'Active',
      phone: payload.phone || '',
      managerId: payload.managerId || null,
      managerName: managerObj ? managerObj.name : (payload.managerName || 'Executive Level'),
      avatar:
        payload.avatar ||
        String(name)
          .trim()
          .split(/\s+/)
          .map(n => n[0])
          .join('')
          .substring(0, 2)
          .toUpperCase()
    };

    db.addItem('employees', newEmployee);

    // Initialize leave balances from current leaveTypes
    const balances = db.getCollection('leaveBalances') || {};
    const leaveTypes = db.getCollection('leaveTypes') || [];
    balances[newEmployee.id] = {};
    leaveTypes.forEach(lt => {
      balances[newEmployee.id][lt.id] = { total: lt.allowance || 0, used: 0, pending: 0 };
    });
    db.setCollection('leaveBalances', balances);

    // Initialize default work schedule
    db.addItem('schedules', {
      id: `SCH-${newEmployee.id}`,
      employeeId: newEmployee.id,
      employeeName: newEmployee.name,
      departmentId: newEmployee.department,
      shift: 'Morning (09:00 - 17:30)',
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      restDays: ['Saturday', 'Sunday'],
      hoursPerWeek: 40
    });

    db.addAuditLog({
      actor: req.user,
      action: 'EMPLOYEE_CREATED',
      targetType: 'Employee',
      targetId: newEmployee.id,
      details: `Created ${newEmployee.role} account for ${newEmployee.name} (${newEmployee.departmentName}).`
    });

    res.status(201).json({
      success: true,
      employee: newEmployee,
      message: `${newEmployee.role} ${newEmployee.name} added successfully.`
    });
  });

  // PUT /api/employees/:id (Admin only)
  router.put('/:id', requireRole('Admin'), (req, res) => {
    const updates = { ...(req.body || {}) };
    const employees = db.getCollection('employees') || [];

    if (updates.department) {
      const departments = db.getCollection('departments') || [];
      const deptObj = departments.find(d => d.id === updates.department);
      if (deptObj) {
        updates.departmentName = deptObj.name;
      }
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'managerId')) {
      const mgr = employees.find(e => e.id === updates.managerId);
      updates.managerName = mgr ? mgr.name : 'Executive Level';
    }

    const updated = db.updateItem('employees', req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    db.addAuditLog({
      actor: req.user,
      action: 'EMPLOYEE_UPDATED',
      targetType: 'Employee',
      targetId: updated.id,
      details: `Updated account details for ${updated.name} (Role: ${updated.role}, Dept: ${updated.departmentName}).`
    });

    res.json({
      success: true,
      employee: updated,
      message: `Employee ${updated.name} updated successfully.`
    });
  });

  // PATCH /api/employees/:id/assign-manager (Admin only)
  router.patch('/:id/assign-manager', requireRole('Admin'), (req, res) => {
    const { managerId } = req.body || {};
    const employees = db.getCollection('employees') || [];
    const emp = db.getById('employees', req.params.id);
    if (!emp) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    let managerName = 'Executive Level';
    if (managerId) {
      const mgr = employees.find(e => e.id === managerId && (e.role === 'Manager' || e.role === 'Admin'));
      if (!mgr) {
        return res.status(400).json({ success: false, message: 'Designated manager account not found or lacks Manager/Admin role.' });
      }
      if (mgr.id === emp.id) {
        return res.status(400).json({ success: false, message: 'An employee cannot be assigned as their own manager.' });
      }
      managerName = mgr.name;
    }

    const updated = db.updateItem('employees', req.params.id, {
      managerId: managerId || null,
      managerName
    });

    db.addAuditLog({
      actor: req.user,
      action: 'MANAGER_ASSIGNED',
      targetType: 'Employee',
      targetId: updated.id,
      details: `Assigned ${managerName} as manager for ${updated.name}.`
    });

    res.json({
      success: true,
      employee: updated,
      message: `Assigned ${managerName} as manager for ${updated.name}.`
    });
  });

  // PATCH /api/employees/:id/status (Admin only)
  router.patch('/:id/status', requireRole('Admin'), (req, res) => {
    const emp = db.getById('employees', req.params.id);
    if (!emp) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    if (emp.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own active Admin account.' });
    }
    const nextStatus = (req.body && req.body.status) || (emp.status === 'Active' ? 'Inactive' : 'Active');
    const updated = db.updateItem('employees', req.params.id, { status: nextStatus });

    db.addAuditLog({
      actor: req.user,
      action: 'EMPLOYEE_STATUS_CHANGED',
      targetType: 'Employee',
      targetId: updated.id,
      details: `Changed ${updated.name} account status to ${updated.status}.`
    });

    res.json({
      success: true,
      employee: updated,
      message: `${updated.name} is now ${updated.status}.`
    });
  });

  // DELETE /api/employees/:id (Admin only)
  router.delete('/:id', requireRole('Admin'), (req, res) => {
    const emp = db.getById('employees', req.params.id);
    const deleted = db.deleteItem('employees', req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    db.addAuditLog({
      actor: req.user,
      action: 'EMPLOYEE_DELETED',
      targetType: 'Employee',
      targetId: req.params.id,
      details: `Removed employee record ${emp ? emp.name : req.params.id}.`
    });
    res.json({ success: true, message: 'Employee removed.' });
  });

  return router;
}

module.exports = { createEmployeeRouter };
