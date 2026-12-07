/**
 * leaveRoutes.js - RBAC-Protected Leave Requests, Calculations, Approvals & Balances
 */

const express = require('express');
const { requireAuth, requireRole, getManagedTeamIds, isTeamMember } = require('../middleware/auth');

function createLeaveRouter(db, leaveService) {
  const router = express.Router();

  router.use(requireAuth(db));

  // GET /api/leave-requests
  router.get('/', (req, res) => {
    let requests = db.getCollection('leaveRequests') || [];
    const { scope, employeeId, departmentId, status, q } = req.query;

    // Team Calendar view: return sanitized approved/own events without private reasons/attachments
    if (scope === 'calendar') {
      const calendarEvents = requests
        .filter(r => r.status === 'Approved' || (r.employeeId === req.user.id && r.status === 'Pending'))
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
      return res.json({ success: true, leaveRequests: calendarEvents });
    }

    // Enforce RBAC data scoping
    if (req.user.role === 'Employee') {
      requests = requests.filter(r => r.employeeId === req.user.id);
    } else if (req.user.role === 'Manager') {
      const teamIds = getManagedTeamIds(db, req.user);
      requests = requests.filter(
        r => teamIds.has(r.employeeId) || r.approverId === req.user.id
      );
    }

    if (employeeId) {
      if (!isTeamMember(db, req.user, employeeId)) {
        return res.status(403).json({ success: false, message: 'Forbidden: Outside your team scope.' });
      }
      requests = requests.filter(r => r.employeeId === employeeId);
    }
    if (departmentId) {
      requests = requests.filter(r => r.departmentId === departmentId);
    }
    if (status && status !== 'All') {
      requests = requests.filter(r => r.status.toLowerCase() === String(status).toLowerCase());
    }
    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      requests = requests.filter(
        r =>
          r.id.toLowerCase().includes(term) ||
          r.employeeName.toLowerCase().includes(term) ||
          r.leaveTypeName.toLowerCase().includes(term) ||
          (r.reason && r.reason.toLowerCase().includes(term))
      );
    }

    res.json({ success: true, leaveRequests: requests });
  });

  // POST /api/leave-requests/calculate
  router.post('/calculate', (req, res) => {
    const { startDate, endDate, isHalfDay } = req.body || {};
    const result = leaveService.calculateWorkingDays(startDate, endDate || startDate, Boolean(isHalfDay));
    if (result.error) {
      return res.status(400).json({ success: false, ...result });
    }
    res.json({ success: true, ...result });
  });

  // GET /api/leave-requests/balances/:employeeId
  router.get('/balances/:employeeId', (req, res) => {
    if (!isTeamMember(db, req.user, req.params.employeeId)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view leave balances within your authorization scope.'
      });
    }
    const leaveTypes = db.getCollection('leaveTypes') || [];
    const balances = leaveTypes.map(lt => ({
      leaveType: lt,
      ...leaveService.getBalance(req.params.employeeId, lt.id)
    }));
    res.json({ success: true, employeeId: req.params.employeeId, balances });
  });

  // GET /api/leave-requests/:id
  router.get('/:id', (req, res) => {
    const request = db.getById('leaveRequests', req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }
    const allowed =
      req.user.role === 'Admin' ||
      request.employeeId === req.user.id ||
      request.approverId === req.user.id ||
      isTeamMember(db, req.user, request.employeeId);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to view this leave request.'
      });
    }
    res.json({ success: true, leaveRequest: request });
  });

  // POST /api/leave-requests
  router.post('/', (req, res) => {
    const result = leaveService.submitRequest(req.body || {}, req.user);
    res.status(result.status || 200).json(result);
  });

  // POST /api/leave-requests/:id/approve (Admin or Manager only)
  router.post('/:id/approve', requireRole('Admin', 'Manager'), (req, res) => {
    const { comment, approvalComment } = req.body || {};
    const result = leaveService.approveRequest(req.params.id, req.user, comment || approvalComment || '');
    res.status(result.status || 200).json(result);
  });

  // POST /api/leave-requests/:id/reject (Admin or Manager only)
  router.post('/:id/reject', requireRole('Admin', 'Manager'), (req, res) => {
    const { rejectionReason, comment } = req.body || {};
    const result = leaveService.rejectRequest(req.params.id, req.user, rejectionReason || comment);
    res.status(result.status || 200).json(result);
  });

  // POST /api/leave-requests/:id/cancel
  router.post('/:id/cancel', (req, res) => {
    const result = leaveService.cancelRequest(req.params.id, req.user);
    res.status(result.status || 200).json(result);
  });

  return router;
}

module.exports = { createLeaveRouter };
