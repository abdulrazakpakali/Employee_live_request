/**
 * availability.js - Workforce Availability & Department Staffing Calculator
 */

const Availability = {
  // Calculate availability for a specific date and optional departmentId
  getMetrics(targetDate = null, departmentId = 'All') {
    const dateStr = targetDate || new Date().toISOString().split('T')[0];
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const departments = Storage.get(STORAGE_KEYS.DEPARTMENTS, []);
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const schedules = Storage.get(STORAGE_KEYS.SCHEDULES, []);
    const holidays = Storage.get(STORAGE_KEYS.HOLIDAYS, []);

    // Check if target date is a public or company holiday
    const isHoliday = holidays.some(h => h.date === dateStr);
    const holidayInfo = holidays.find(h => h.date === dateStr);

    // Target date day of week (e.g. 'Monday', 'Sunday')
    const targetDayName = new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long' });

    // Filter employees by department if specified
    const deptEmployees = departmentId === 'All' 
      ? employees 
      : employees.filter(e => e.department === departmentId);

    const totalEmployees = deptEmployees.length;

    // 1. Scheduled employees: employees scheduled to work on targetDayName
    const scheduledEmployees = deptEmployees.filter(emp => {
      const sch = schedules.find(s => s.employeeId === emp.id);
      if (!sch) return true; // Default standard weekday schedule
      return sch.workingDays && sch.workingDays.includes(targetDayName);
    });

    const scheduledCount = scheduledEmployees.length;

    // 2. Employees on approved leave on this date
    const onLeaveEmployees = scheduledEmployees.filter(emp => {
      return requests.some(r => 
        r.employeeId === emp.id &&
        r.status === 'Approved' &&
        dateStr >= r.startDate && dateStr <= r.endDate
      );
    });

    const onLeaveCount = onLeaveEmployees.length;

    // 3. Available employees = Scheduled - On Approved Leave
    const availableCount = Math.max(0, scheduledCount - onLeaveCount);

    // Availability Rate %
    const availabilityRate = scheduledCount > 0 
      ? Math.round((availableCount / scheduledCount) * 100) 
      : 100;

    // 4. Department breakdown & Shortage detection
    const deptBreakdown = departments.map(dept => {
      const empsInDept = employees.filter(e => e.department === dept.id);
      const totalDeptEmps = empsInDept.length;

      const scheduledInDept = empsInDept.filter(emp => {
        const sch = schedules.find(s => s.employeeId === emp.id);
        return !sch || (sch.workingDays && sch.workingDays.includes(targetDayName));
      });

      const onLeaveInDept = scheduledInDept.filter(emp => {
        return requests.some(r => 
          r.employeeId === emp.id &&
          r.status === 'Approved' &&
          dateStr >= r.startDate && dateStr <= r.endDate
        );
      });

      const availInDept = Math.max(0, scheduledInDept.length - onLeaveInDept.length);
      const minRequired = dept.minStaffing || 2;
      const isShortage = availInDept < minRequired;
      const shortageCount = isShortage ? (minRequired - availInDept) : 0;

      return {
        department: dept,
        total: totalDeptEmps,
        scheduled: scheduledInDept.length,
        onLeave: onLeaveInDept.length,
        onLeaveList: onLeaveInDept,
        available: availInDept,
        minRequired: minRequired,
        isShortage: isShortage,
        shortageCount: shortageCount,
        rate: scheduledInDept.length > 0 ? Math.round((availInDept / scheduledInDept.length) * 100) : 100
      };
    });

    // Check overall shortages
    const shortages = deptBreakdown.filter(d => d.isShortage);
    const hasShortage = shortages.length > 0;

    return {
      date: dateStr,
      isHoliday,
      holidayInfo,
      totalEmployees,
      scheduledCount,
      onLeaveCount,
      onLeaveEmployees,
      availableCount,
      availabilityRate,
      deptBreakdown,
      hasShortage,
      shortages
    };
  }
};
