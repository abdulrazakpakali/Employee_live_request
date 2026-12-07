/**
 * availabilityService.js - Server-side Workforce Availability & Staffing Shortage Calculator
 */

class AvailabilityService {
  constructor(db) {
    this.db = db;
  }

  getMetrics(targetDate = null, departmentId = 'All') {
    const dateStr = targetDate || new Date().toISOString().split('T')[0];
    const employees = this.db.getCollection('employees') || [];
    const departments = this.db.getCollection('departments') || [];
    const requests = this.db.getCollection('leaveRequests') || [];
    const schedules = this.db.getCollection('schedules') || [];
    const holidays = this.db.getCollection('holidays') || [];

    const holidayInfo = holidays.find(h => h.date === dateStr) || null;
    const isHoliday = Boolean(holidayInfo);

    const [y, m, d] = dateStr.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    const targetDayName = parsed.toLocaleDateString('en-US', { weekday: 'long' });

    const deptEmployees =
      departmentId === 'All'
        ? employees
        : employees.filter(e => e.department === departmentId);

    const scheduledEmployees = deptEmployees.filter(emp => {
      const sch = schedules.find(s => s.employeeId === emp.id);
      if (!sch) return true;
      return sch.workingDays && sch.workingDays.includes(targetDayName);
    });

    const onLeaveEmployees = scheduledEmployees.filter(emp =>
      requests.some(
        r =>
          r.employeeId === emp.id &&
          r.status === 'Approved' &&
          dateStr >= r.startDate &&
          dateStr <= r.endDate
      )
    );

    const availableCount = Math.max(0, scheduledEmployees.length - onLeaveEmployees.length);
    const availabilityRate =
      scheduledEmployees.length > 0
        ? Math.round((availableCount / scheduledEmployees.length) * 100)
        : 100;

    const deptBreakdown = departments.map(dept => {
      const empsInDept = employees.filter(e => e.department === dept.id);
      const scheduledInDept = empsInDept.filter(emp => {
        const sch = schedules.find(s => s.employeeId === emp.id);
        return !sch || (sch.workingDays && sch.workingDays.includes(targetDayName));
      });

      const onLeaveInDept = scheduledInDept.filter(emp =>
        requests.some(
          r =>
            r.employeeId === emp.id &&
            r.status === 'Approved' &&
            dateStr >= r.startDate &&
            dateStr <= r.endDate
        )
      );

      const availInDept = Math.max(0, scheduledInDept.length - onLeaveInDept.length);
      const minRequired = dept.minStaffing || 2;
      const isShortage = availInDept < minRequired;
      const shortageCount = isShortage ? minRequired - availInDept : 0;

      return {
        department: dept,
        total: empsInDept.length,
        scheduled: scheduledInDept.length,
        onLeave: onLeaveInDept.length,
        onLeaveList: onLeaveInDept,
        available: availInDept,
        minRequired,
        isShortage,
        shortageCount,
        rate:
          scheduledInDept.length > 0
            ? Math.round((availInDept / scheduledInDept.length) * 100)
            : 100
      };
    });

    const shortages = deptBreakdown.filter(d => d.isShortage);

    return {
      date: dateStr,
      isHoliday,
      holidayInfo,
      totalEmployees: deptEmployees.length,
      scheduledCount: scheduledEmployees.length,
      onLeaveCount: onLeaveEmployees.length,
      onLeaveEmployees,
      availableCount,
      availabilityRate,
      deptBreakdown,
      hasShortage: shortages.length > 0,
      shortages
    };
  }
}

module.exports = { AvailabilityService };
