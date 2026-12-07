/**
 * leave.js - Leave Calculation, Working Days Engine, and Express API Workflow
 */

const Leave = {
  isWeekend(date) {
    const day = date.getDay();
    return day === 0 || day === 6;
  },

  isHoliday(dateStr) {
    const holidays = Storage.get(STORAGE_KEYS.HOLIDAYS, []);
    return holidays.some(h => h.date === dateStr);
  },

  getHolidayName(dateStr) {
    const holidays = Storage.get(STORAGE_KEYS.HOLIDAYS, []);
    const match = holidays.find(h => h.date === dateStr);
    return match ? match.name : null;
  },

  calculateWorkingDays(startDateStr, endDateStr, isHalfDay = false) {
    if (!startDateStr || !endDateStr) {
      return { days: 0, weekendDays: 0, holidayDays: 0, holidaysEncountered: [] };
    }

    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', '/api/leave-requests/calculate', {
        startDate: startDateStr,
        endDate: endDateStr,
        isHalfDay: Boolean(isHalfDay)
      });
      if (res.data) {
        return res.data;
      }
    }

    const start = new Date(startDateStr);
    const end = new Date(endDateStr);

    if (end < start) {
      return { days: 0, error: 'End date cannot be prior to start date' };
    }

    if (isHalfDay) {
      if (this.isWeekend(start)) {
        return { days: 0, error: 'Half-day cannot be applied on a weekend' };
      }
      if (this.isHoliday(startDateStr)) {
        return { days: 0, error: `Date is already a holiday (${this.getHolidayName(startDateStr)})` };
      }
      return { days: 0.5, weekendDays: 0, holidayDays: 0, holidaysEncountered: [] };
    }

    let workingDays = 0;
    let weekendDays = 0;
    let holidayDays = 0;
    const holidaysEncountered = [];

    const current = new Date(start);
    while (current <= end) {
      const year = current.getFullYear();
      const month = String(current.getMonth() + 1).padStart(2, '0');
      const day = String(current.getDate()).padStart(2, '0');
      const curStr = `${year}-${month}-${day}`;

      if (this.isWeekend(current)) {
        weekendDays++;
      } else if (this.isHoliday(curStr)) {
        holidayDays++;
        holidaysEncountered.push({ date: curStr, name: this.getHolidayName(curStr) });
      } else {
        workingDays++;
      }

      current.setDate(current.getDate() + 1);
    }

    return { days: workingDays, weekendDays, holidayDays, holidaysEncountered };
  },

  checkOverlap(employeeId, startDate, endDate, excludeRequestId = null) {
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const activeRequests = requests.filter(
      r =>
        r.employeeId === employeeId &&
        (r.status === 'Approved' || r.status === 'Pending') &&
        r.id !== excludeRequestId
    );

    const reqStart = new Date(startDate);
    const reqEnd = new Date(endDate);

    for (const r of activeRequests) {
      const existStart = new Date(r.startDate);
      const existEnd = new Date(r.endDate);
      if (reqStart <= existEnd && reqEnd >= existStart) {
        return { hasOverlap: true, conflictingRequest: r };
      }
    }

    return { hasOverlap: false };
  },

  getBalance(employeeId, leaveTypeId) {
    const balances = Storage.get(STORAGE_KEYS.LEAVE_BALANCES, {});
    const empBalance = balances[employeeId];
    if (empBalance && empBalance[leaveTypeId]) {
      const record = empBalance[leaveTypeId];
      const remaining = Math.max(0, record.total - record.used);
      return {
        total: record.total,
        used: record.used,
        pending: record.pending || 0,
        remaining
      };
    }

    const leaveTypes = Storage.get(STORAGE_KEYS.LEAVE_TYPES, []);
    const typeObj = leaveTypes.find(t => t.id === leaveTypeId);
    const defaultTotal = typeObj ? typeObj.allowance : 0;
    return {
      total: defaultTotal,
      used: 0,
      pending: 0,
      remaining: defaultTotal
    };
  },

  submitRequest(data) {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', '/api/leave-requests', data);
      if (res.data && res.data.success) {
        Storage.refresh();
      }
      return res.data || { success: false, message: 'Failed to submit leave request.' };
    }

    const { employeeId, leaveTypeId, startDate, endDate, isHalfDay, halfDayPeriod, reason } = data;
    const calc = this.calculateWorkingDays(startDate, endDate, isHalfDay);
    if (calc.error) return { success: false, message: calc.error };
    if (calc.days <= 0) {
      return { success: false, message: 'Selected date range contains no working days (all weekends/holidays).' };
    }

    const balance = this.getBalance(employeeId, leaveTypeId);
    if (leaveTypeId !== 'lt_unpaid' && calc.days > balance.remaining) {
      return {
        success: false,
        message: `Insufficient leave balance! You requested ${calc.days} days, but only have ${balance.remaining} days remaining.`
      };
    }

    const overlap = this.checkOverlap(employeeId, startDate, endDate);
    if (overlap.hasOverlap) {
      const conf = overlap.conflictingRequest;
      return {
        success: false,
        message: `Date overlap detected! You already have an active request (${conf.id}: ${conf.startDate} to ${conf.endDate}, status: ${conf.status}).`
      };
    }

    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const emp = employees.find(e => e.id === employeeId) || Auth.getCurrentUser();
    const leaveTypes = Storage.get(STORAGE_KEYS.LEAVE_TYPES, []);
    const lType = leaveTypes.find(t => t.id === leaveTypeId) || { name: 'Leave' };

    const todayStr = new Date().toISOString().split('T')[0];
    const newId = `LR-${Math.floor(1000 + Math.random() * 9000)}`;

    const newRequest = {
      id: newId,
      employeeId: emp.id,
      employeeName: emp.name,
      departmentId: emp.department,
      departmentName: emp.departmentName,
      leaveTypeId,
      leaveTypeName: lType.name,
      startDate,
      endDate: isHalfDay ? startDate : endDate,
      days: calc.days,
      isHalfDay: !!isHalfDay,
      halfDayPeriod: isHalfDay ? halfDayPeriod : null,
      reason: reason || 'Not specified',
      appliedDate: todayStr,
      status: 'Pending',
      approverId: emp.managerId || 'EMP002',
      approverName: emp.managerName || 'Michael Chen',
      approvalDate: null,
      rejectionReason: null
    };

    Storage.addItem(STORAGE_KEYS.LEAVE_REQUESTS, newRequest);
    return { success: true, request: newRequest, message: `Leave request ${newId} submitted successfully for approval.` };
  },

  approveRequest(requestId, approverId, comment = '') {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', `/api/leave-requests/${encodeURIComponent(requestId)}/approve`, {
        approverId,
        comment
      });
      if (res.data && res.data.success) {
        Storage.refresh();
      }
      return res.data || { success: false, message: 'Failed to approve leave request.' };
    }

    const user = Auth.getCurrentUser();
    if (!user || (user.role !== 'Admin' && user.role !== 'Manager')) {
      return { success: false, message: 'Only Admin or Manager can approve leave requests.' };
    }
    const request = Storage.getItemById(STORAGE_KEYS.LEAVE_REQUESTS, requestId);
    if (!request) return { success: false, message: 'Request not found' };
    if (request.status === 'Approved') return { success: false, message: 'Request is already approved' };
    const todayStr = new Date().toISOString().split('T')[0];
    Storage.updateItem(STORAGE_KEYS.LEAVE_REQUESTS, requestId, {
      status: 'Approved',
      approvalDate: todayStr,
      approverId,
      approvalComment: comment || 'Approved'
    });
    return { success: true, message: `Request ${requestId} approved successfully.` };
  },

  rejectRequest(requestId, approverId, rejectionReason) {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', `/api/leave-requests/${encodeURIComponent(requestId)}/reject`, {
        approverId,
        rejectionReason
      });
      if (res.data && res.data.success) {
        Storage.refresh();
      }
      return res.data || { success: false, message: 'Failed to reject leave request.' };
    }

    const user = Auth.getCurrentUser();
    if (!user || (user.role !== 'Admin' && user.role !== 'Manager')) {
      return { success: false, message: 'Only Admin or Manager can reject leave requests.' };
    }
    if (!rejectionReason || !rejectionReason.trim()) {
      return { success: false, message: 'A rejection reason is strictly required.' };
    }
    const todayStr = new Date().toISOString().split('T')[0];
    Storage.updateItem(STORAGE_KEYS.LEAVE_REQUESTS, requestId, {
      status: 'Rejected',
      approvalDate: todayStr,
      approverId,
      rejectionReason: rejectionReason.trim()
    });
    return { success: true, message: `Request ${requestId} rejected.` };
  },

  cancelRequest(requestId) {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', `/api/leave-requests/${encodeURIComponent(requestId)}/cancel`);
      if (res.data && res.data.success) {
        Storage.refresh();
      }
      return res.data || { success: false, message: 'Failed to cancel leave request.' };
    }

    Storage.updateItem(STORAGE_KEYS.LEAVE_REQUESTS, requestId, { status: 'Cancelled' });
    return { success: true, message: `Request ${requestId} has been cancelled.` };
  }
};
