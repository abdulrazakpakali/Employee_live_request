/**
 * leaveService.js - Server-side leave calculation, policy enforcement, balance transactions, and workflow logic
 */

function parseLocalDate(dateStr) {
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

class LeaveService {
  constructor(db) {
    this.db = db;
  }

  getPolicies() {
    return (
      this.db.getCollection('policies') || {
        excludeWeekends: true,
        excludeHolidays: true,
        allowHalfDays: true,
        requireAttachmentForSickLeaveDays: 3,
        maxConsecutiveLeaveDays: 30,
        allowAdminDirectApproval: true,
        allowAdminSelfApproval: false
      }
    );
  }

  getHolidayName(dateStr) {
    const holidays = this.db.getCollection('holidays') || [];
    const match = holidays.find(h => h.date === dateStr);
    return match ? match.name : null;
  }

  calculateWorkingDays(startDateStr, endDateStr, isHalfDay = false) {
    if (!startDateStr || !endDateStr) {
      return { days: 0, weekendDays: 0, holidayDays: 0, holidaysEncountered: [] };
    }

    const policies = this.getPolicies();
    const excludeWeekends = policies.excludeWeekends !== false;
    const excludeHolidays = policies.excludeHolidays !== false;

    const start = parseLocalDate(startDateStr);
    const end = parseLocalDate(endDateStr);

    if (!start || !end) {
      return { days: 0, error: 'Invalid date format. Expected YYYY-MM-DD.' };
    }

    if (end < start) {
      return { days: 0, error: 'End date cannot be prior to start date' };
    }

    if (isHalfDay) {
      if (policies.allowHalfDays === false) {
        return { days: 0, error: 'Half-day leave requests are disabled by company policy.' };
      }
      if (excludeWeekends && isWeekend(start)) {
        return { days: 0, error: 'Half-day cannot be applied on a weekend' };
      }
      const holidayName = excludeHolidays ? this.getHolidayName(startDateStr) : null;
      if (holidayName) {
        return { days: 0, error: `Date is already a holiday (${holidayName})` };
      }
      return { days: 0.5, weekendDays: 0, holidayDays: 0, holidaysEncountered: [] };
    }

    let workingDays = 0;
    let weekendDays = 0;
    let holidayDays = 0;
    const holidaysEncountered = [];

    const current = new Date(start);
    while (current <= end) {
      const curStr = formatLocalDate(current);
      if (excludeWeekends && isWeekend(current)) {
        weekendDays++;
      } else {
        const holidayName = excludeHolidays ? this.getHolidayName(curStr) : null;
        if (holidayName) {
          holidayDays++;
          holidaysEncountered.push({ date: curStr, name: holidayName });
        } else {
          workingDays++;
        }
      }
      current.setDate(current.getDate() + 1);
    }

    return {
      days: workingDays,
      weekendDays,
      holidayDays,
      holidaysEncountered
    };
  }

  checkOverlap(employeeId, startDate, endDate, excludeRequestId = null) {
    const requests = this.db.getCollection('leaveRequests') || [];
    const activeRequests = requests.filter(
      r =>
        r.employeeId === employeeId &&
        (r.status === 'Approved' || r.status === 'Pending') &&
        r.id !== excludeRequestId
    );

    const reqStart = parseLocalDate(startDate);
    const reqEnd = parseLocalDate(endDate);

    for (const r of activeRequests) {
      const existStart = parseLocalDate(r.startDate);
      const existEnd = parseLocalDate(r.endDate);
      if (reqStart <= existEnd && reqEnd >= existStart) {
        return { hasOverlap: true, conflictingRequest: r };
      }
    }

    return { hasOverlap: false };
  }

  getBalance(employeeId, leaveTypeId) {
    const balances = this.db.getCollection('leaveBalances') || {};
    const empBalance = balances[employeeId];
    if (empBalance && empBalance[leaveTypeId]) {
      const record = empBalance[leaveTypeId];
      return {
        total: record.total,
        used: record.used,
        pending: record.pending || 0,
        remaining: Math.max(0, record.total - record.used)
      };
    }

    const leaveTypes = this.db.getCollection('leaveTypes') || [];
    const typeObj = leaveTypes.find(t => t.id === leaveTypeId);
    const defaultTotal = typeObj ? typeObj.allowance : 0;
    return {
      total: defaultTotal,
      used: 0,
      pending: 0,
      remaining: defaultTotal
    };
  }

  ensureEmployeeBalanceRecord(employeeId, leaveTypeId) {
    const balances = this.db.getCollection('leaveBalances') || {};
    if (!balances[employeeId]) {
      balances[employeeId] = {};
    }
    if (!balances[employeeId][leaveTypeId]) {
      const leaveTypes = this.db.getCollection('leaveTypes') || [];
      const typeObj = leaveTypes.find(t => t.id === leaveTypeId);
      balances[employeeId][leaveTypeId] = {
        total: typeObj ? typeObj.allowance : 0,
        used: 0,
        pending: 0
      };
    }
    return balances;
  }

  resolveApproverForApplicant(emp) {
    const employees = this.db.getCollection('employees') || [];

    if (emp.role === 'Employee') {
      const mgr = employees.find(e => e.id === emp.managerId && e.status === 'Active');
      if (mgr) return mgr;
      const deptMgr = employees.find(
        e => e.department === emp.department && e.role === 'Manager' && e.status === 'Active'
      );
      if (deptMgr) return deptMgr;
    }

    if (emp.role === 'Manager') {
      if (emp.managerId && emp.managerId !== emp.id) {
        const designated = employees.find(
          e => e.id === emp.managerId && (e.role === 'Admin' || e.role === 'Manager') && e.status === 'Active'
        );
        if (designated) return designated;
      }
      const admin = employees.find(e => e.role === 'Admin' && e.id !== emp.id && e.status === 'Active');
      if (admin) return admin;
    }

    const otherAdmin = employees.find(e => e.role === 'Admin' && e.id !== emp.id && e.status === 'Active');
    if (otherAdmin) return otherAdmin;

    const anyAdmin = employees.find(e => e.role === 'Admin' && e.status === 'Active');
    return anyAdmin || { id: 'EMP003', name: 'David Miller' };
  }

  submitRequest(payload, actingUser) {
    const { leaveTypeId, startDate, endDate, isHalfDay, halfDayPeriod, reason, attachment } = payload;
    const employeeId = actingUser && actingUser.role === 'Admin' && payload.employeeId ? payload.employeeId : (actingUser ? actingUser.id : payload.employeeId);

    if (!employeeId || !leaveTypeId || !startDate) {
      return { success: false, status: 400, message: 'employeeId, leaveTypeId, and startDate are required.' };
    }

    const employees = this.db.getCollection('employees') || [];
    const emp = employees.find(e => e.id === employeeId);
    if (!emp || emp.status === 'Inactive') {
      return { success: false, status: 404, message: 'Active employee record not found.' };
    }

    const leaveTypes = this.db.getCollection('leaveTypes') || [];
    const lType = leaveTypes.find(t => t.id === leaveTypeId);
    if (!lType) {
      return { success: false, status: 404, message: 'Leave type not found.' };
    }
    if (lType.isActive === false) {
      return { success: false, status: 400, message: `${lType.name} is currently inactive and cannot be applied.` };
    }

    const effectiveEndDate = isHalfDay ? startDate : (endDate || startDate);
    const calc = this.calculateWorkingDays(startDate, effectiveEndDate, Boolean(isHalfDay));
    if (calc.error) {
      return { success: false, status: 400, message: calc.error };
    }
    if (calc.days <= 0) {
      return {
        success: false,
        status: 400,
        message: 'Selected date range contains no working days (all weekends/holidays).'
      };
    }

    const policies = this.getPolicies();
    if (policies.maxConsecutiveLeaveDays && calc.days > policies.maxConsecutiveLeaveDays) {
      return {
        success: false,
        status: 400,
        message: `Leave duration (${calc.days} days) exceeds policy maximum of ${policies.maxConsecutiveLeaveDays} days.`
      };
    }

    if (
      lType.code === 'SL' &&
      policies.requireAttachmentForSickLeaveDays > 0 &&
      calc.days >= policies.requireAttachmentForSickLeaveDays &&
      !attachment
    ) {
      return {
        success: false,
        status: 400,
        message: `A supporting medical document is required for Sick Leave of ${policies.requireAttachmentForSickLeaveDays} or more days.`
      };
    }

    // Balance validation (used + pending cannot exceed total allowance for paid metered types)
    const balance = this.getBalance(employeeId, leaveTypeId);
    const isUnmetered = lType.isPaid === false || lType.allowance === 0 || leaveTypeId === 'lt_unpaid';
    if (!isUnmetered) {
      const effectiveAvailable = Math.max(0, balance.total - balance.used - balance.pending);
      if (calc.days > effectiveAvailable) {
        return {
          success: false,
          status: 400,
          message: `Insufficient leave balance! You requested ${calc.days} days, and have ${effectiveAvailable} days available (${balance.pending} pending).`
        };
      }
    }

    // Duplicate / overlap validation
    const requests = this.db.getCollection('leaveRequests') || [];
    const duplicate = requests.find(
      r =>
        r.employeeId === employeeId &&
        r.leaveTypeId === leaveTypeId &&
        r.startDate === startDate &&
        r.endDate === effectiveEndDate &&
        (r.status === 'Pending' || r.status === 'Approved')
    );
    if (duplicate) {
      return {
        success: false,
        status: 409,
        message: `Duplicate leave submission detected (${duplicate.id}).`
      };
    }

    const overlap = this.checkOverlap(employeeId, startDate, effectiveEndDate);
    if (overlap.hasOverlap) {
      const conf = overlap.conflictingRequest;
      return {
        success: false,
        status: 409,
        message: `Date overlap detected! You already have an active request (${conf.id}: ${conf.startDate} to ${conf.endDate}, status: ${conf.status}).`
      };
    }

    const approver = this.resolveApproverForApplicant(emp);
    const todayStr = new Date().toISOString().split('T')[0];

    return this.db.transaction(() => {
      let newId;
      do {
        newId = `LR-${Math.floor(1000 + Math.random() * 9000)}`;
      } while (requests.some(r => r.id === newId));

      const cleanAttachment =
        attachment && attachment.name
          ? {
              name: String(attachment.name).slice(0, 120),
              size: Number(attachment.size) || 0,
              type: String(attachment.type || 'application/octet-stream'),
              dataUrl: attachment.dataUrl ? String(attachment.dataUrl).slice(0, 1500000) : null
            }
          : null;

      const newRequest = {
        id: newId,
        employeeId: emp.id,
        employeeName: emp.name,
        departmentId: emp.department,
        departmentName: emp.departmentName,
        leaveTypeId,
        leaveTypeName: lType.name,
        startDate,
        endDate: effectiveEndDate,
        days: calc.days,
        isHalfDay: Boolean(isHalfDay),
        halfDayPeriod: isHalfDay ? halfDayPeriod || 'Morning' : null,
        reason: (reason && String(reason).trim()) || 'Not specified',
        attachment: cleanAttachment,
        appliedDate: todayStr,
        status: 'Pending',
        approverId: approver.id,
        approverName: approver.name,
        approvalDate: null,
        approvalComment: null,
        rejectionReason: null,
        approvalHistory: [
          {
            action: 'Submitted',
            actorId: emp.id,
            actorName: emp.name,
            actorRole: emp.role,
            comment: (reason && String(reason).trim()) || 'Submitted leave application',
            timestamp: new Date().toISOString()
          }
        ]
      };

      this.db.addItem('leaveRequests', newRequest);

      // Track pending count; actual used balance is updated ONLY upon approval
      const balances = this.ensureEmployeeBalanceRecord(emp.id, leaveTypeId);
      balances[emp.id][leaveTypeId].pending = (balances[emp.id][leaveTypeId].pending || 0) + calc.days;
      this.db.setCollection('leaveBalances', balances);

      this.db.addItem('notifications', {
        id: `notif_${Date.now()}`,
        recipientId: newRequest.approverId,
        type: 'approval_required',
        title: 'New Leave Request Received',
        message: `${emp.name} submitted a ${calc.days} day(s) ${lType.name} request (${startDate} to ${effectiveEndDate}).`,
        date: new Date().toLocaleString(),
        isRead: false
      });

      this.db.addAuditLog({
        actor: actingUser || emp,
        action: 'LEAVE_SUBMITTED',
        targetType: 'LeaveRequest',
        targetId: newId,
        details: `${emp.name} requested ${calc.days} day(s) ${lType.name} (${startDate} to ${effectiveEndDate}), routed to ${approver.name}.`
      });

      return {
        success: true,
        status: 201,
        request: newRequest,
        message: `Leave request ${newId} submitted successfully for approval by ${approver.name}.`
      };
    });
  }

  authorizeApprover(actor, request) {
    if (!actor) {
      return {
        authorized: false,
        status: 401,
        message: 'Unauthorized: Authentication required.'
      };
    }

    if (actor.role !== 'Admin' && actor.role !== 'Manager') {
      return {
        authorized: false,
        status: 403,
        message: 'Forbidden: Only Admin or Manager can approve or reject leave requests.'
      };
    }

    const policies = this.getPolicies();

    if (request && request.employeeId === actor.id) {
      if (actor.role !== 'Admin' || !policies.allowAdminSelfApproval) {
        return {
          authorized: false,
          status: 403,
          message: 'Forbidden: You cannot approve or reject your own leave request.'
        };
      }
    }

    if (actor.role === 'Manager' && request) {
      const applicant = this.db.getById('employees', request.employeeId);
      const isAssignedToManager =
        (applicant && applicant.managerId === actor.id) || request.approverId === actor.id;
      if (!isAssignedToManager) {
        return {
          authorized: false,
          status: 403,
          message: 'Forbidden: Managers can only approve or reject requests from their assigned team members.'
        };
      }
    }

    if (actor.role === 'Admin' && request && !policies.allowAdminDirectApproval && request.approverId !== actor.id) {
      return {
        authorized: false,
        status: 403,
        message: 'Forbidden: Company policy restricts Admin from overriding manager approvals.'
      };
    }

    return { authorized: true, approver: actor };
  }

  approveRequest(requestId, actor, approvalComment = '') {
    const request = this.db.getById('leaveRequests', requestId);
    if (!request) {
      return { success: false, status: 404, message: 'Request not found' };
    }

    const authCheck = this.authorizeApprover(actor, request);
    if (!authCheck.authorized) {
      return { success: false, status: authCheck.status, message: authCheck.message };
    }

    if (request.status === 'Approved') {
      return { success: false, status: 400, message: 'Request is already approved' };
    }
    if (request.status === 'Cancelled' || request.status === 'Rejected') {
      return { success: false, status: 400, message: `Cannot approve a ${request.status.toLowerCase()} request.` };
    }

    const approver = authCheck.approver;
    const todayStr = new Date().toISOString().split('T')[0];
    const cleanComment = approvalComment && String(approvalComment).trim() ? String(approvalComment).trim() : 'Approved';

    return this.db.transaction(() => {
      const history = Array.isArray(request.approvalHistory) ? [...request.approvalHistory] : [];
      history.push({
        action: 'Approved',
        actorId: approver.id,
        actorName: approver.name,
        actorRole: approver.role,
        comment: cleanComment,
        timestamp: new Date().toISOString()
      });

      const updated = this.db.updateItem('leaveRequests', requestId, {
        status: 'Approved',
        approvalDate: todayStr,
        approverId: approver.id,
        approverName: approver.name,
        approvalComment: cleanComment,
        approvalHistory: history
      });

      const balances = this.ensureEmployeeBalanceRecord(request.employeeId, request.leaveTypeId);
      const typeBal = balances[request.employeeId][request.leaveTypeId];
      typeBal.used += request.days;
      typeBal.pending = Math.max(0, (typeBal.pending || 0) - request.days);
      this.db.setCollection('leaveBalances', balances);

      this.db.addItem('notifications', {
        id: `notif_${Date.now()}`,
        recipientId: request.employeeId,
        type: 'leave_approved',
        title: 'Leave Request Approved',
        message: `Your request (${requestId}) for ${request.days} day(s) ${request.leaveTypeName} was approved by ${approver.name}${cleanComment !== 'Approved' ? `: "${cleanComment}"` : '.'}`,
        date: new Date().toLocaleString(),
        isRead: false
      });

      this.db.addAuditLog({
        actor: approver,
        action: 'LEAVE_APPROVED',
        targetType: 'LeaveRequest',
        targetId: requestId,
        details: `Approved ${request.days} day(s) ${request.leaveTypeName} for ${request.employeeName}.`
      });

      return {
        success: true,
        status: 200,
        request: updated,
        message: `Request ${requestId} approved successfully.`
      };
    });
  }

  rejectRequest(requestId, actor, rejectionReason) {
    const request = this.db.getById('leaveRequests', requestId);
    if (!request) {
      return { success: false, status: 404, message: 'Request not found' };
    }

    const authCheck = this.authorizeApprover(actor, request);
    if (!authCheck.authorized) {
      return { success: false, status: authCheck.status, message: authCheck.message };
    }

    if (!rejectionReason || !String(rejectionReason).trim()) {
      return { success: false, status: 400, message: 'A rejection reason is strictly required.' };
    }
    if (request.status === 'Cancelled' || request.status === 'Rejected') {
      return { success: false, status: 400, message: `Request is already ${request.status.toLowerCase()}.` };
    }

    const approver = authCheck.approver;
    const todayStr = new Date().toISOString().split('T')[0];
    const trimmedReason = String(rejectionReason).trim();

    return this.db.transaction(() => {
      const balances = this.ensureEmployeeBalanceRecord(request.employeeId, request.leaveTypeId);
      const typeBal = balances[request.employeeId][request.leaveTypeId];
      if (request.status === 'Pending') {
        typeBal.pending = Math.max(0, (typeBal.pending || 0) - request.days);
      } else if (request.status === 'Approved') {
        typeBal.used = Math.max(0, typeBal.used - request.days);
      }
      this.db.setCollection('leaveBalances', balances);

      const history = Array.isArray(request.approvalHistory) ? [...request.approvalHistory] : [];
      history.push({
        action: 'Rejected',
        actorId: approver.id,
        actorName: approver.name,
        actorRole: approver.role,
        comment: trimmedReason,
        timestamp: new Date().toISOString()
      });

      const updated = this.db.updateItem('leaveRequests', requestId, {
        status: 'Rejected',
        approvalDate: todayStr,
        approverId: approver.id,
        approverName: approver.name,
        rejectionReason: trimmedReason,
        approvalHistory: history
      });

      this.db.addItem('notifications', {
        id: `notif_${Date.now()}`,
        recipientId: request.employeeId,
        type: 'leave_rejected',
        title: 'Leave Request Rejected',
        message: `Your request (${requestId}) was rejected by ${approver.name}: "${trimmedReason}".`,
        date: new Date().toLocaleString(),
        isRead: false
      });

      this.db.addAuditLog({
        actor: approver,
        action: 'LEAVE_REJECTED',
        targetType: 'LeaveRequest',
        targetId: requestId,
        details: `Rejected ${request.leaveTypeName} for ${request.employeeName}. Reason: ${trimmedReason}`
      });

      return {
        success: true,
        status: 200,
        request: updated,
        message: `Request ${requestId} rejected.`
      };
    });
  }

  cancelRequest(requestId, actor) {
    const request = this.db.getById('leaveRequests', requestId);
    if (!request) {
      return { success: false, status: 404, message: 'Request not found.' };
    }

    if (!actor || (request.employeeId !== actor.id && actor.role !== 'Admin')) {
      return {
        success: false,
        status: 403,
        message: 'Forbidden: You can only cancel your own leave requests.'
      };
    }

    if (request.status === 'Cancelled' || request.status === 'Rejected') {
      return { success: false, status: 400, message: `Cannot cancel a ${request.status.toLowerCase()} request.` };
    }

    if (request.status === 'Approved' && actor.role !== 'Admin') {
      return {
        success: false,
        status: 403,
        message: 'Only an Administrator can cancel an already-approved leave request.'
      };
    }

    return this.db.transaction(() => {
      const balances = this.ensureEmployeeBalanceRecord(request.employeeId, request.leaveTypeId);
      const typeBal = balances[request.employeeId][request.leaveTypeId];

      if (request.status === 'Approved') {
        typeBal.used = Math.max(0, typeBal.used - request.days);
      } else if (request.status === 'Pending') {
        typeBal.pending = Math.max(0, (typeBal.pending || 0) - request.days);
      }
      this.db.setCollection('leaveBalances', balances);

      const history = Array.isArray(request.approvalHistory) ? [...request.approvalHistory] : [];
      history.push({
        action: 'Cancelled',
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        comment: 'Leave request cancelled.',
        timestamp: new Date().toISOString()
      });

      const updated = this.db.updateItem('leaveRequests', requestId, {
        status: 'Cancelled',
        approvalHistory: history
      });

      this.db.addAuditLog({
        actor,
        action: 'LEAVE_CANCELLED',
        targetType: 'LeaveRequest',
        targetId: requestId,
        details: `Cancelled ${request.leaveTypeName} (${request.days} day(s)) for ${request.employeeName}.`
      });

      return {
        success: true,
        status: 200,
        request: updated,
        message: `Request ${requestId} has been cancelled.`
      };
    });
  }
}

module.exports = { LeaveService };
