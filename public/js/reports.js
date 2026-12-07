/**
 * reports.js - Admin Analytics, Monthly & Yearly Reports, Chart.js Visualizations & CSV Exports
 */

const Reports = {
  charts: {},
  selectedYear: '2026',

  init() {
    this.renderAll();
    this.setupEvents();
  },

  getReportData() {
    if (Storage._backendOnline && typeof ApiClient !== 'undefined') {
      const res = ApiClient.requestSync('GET', `/api/reports/summary?year=${encodeURIComponent(this.selectedYear)}`);
      if (res.ok && res.data && res.data.success) {
        return res.data;
      }
    }

    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const leaveTypes = Storage.get(STORAGE_KEYS.LEAVE_TYPES, []);
    const departments = Storage.get(STORAGE_KEYS.DEPARTMENTS, []);

    const yearRequests =
      this.selectedYear === 'All'
        ? requests
        : requests.filter(r => r.startDate && r.startDate.startsWith(this.selectedYear));
    const approved = yearRequests.filter(r => r.status === 'Approved');
    const totalDaysTaken = approved.reduce((acc, r) => acc + (r.days || 0), 0);
    const avgDaysPerEmployee = employees.length > 0 ? Number((totalDaysTaken / employees.length).toFixed(1)) : 0;

    const monthlyApprovedDays = new Array(12).fill(0);
    approved.forEach(r => {
      const m = parseInt(r.startDate.split('-')[1], 10) - 1;
      if (m >= 0 && m < 12) monthlyApprovedDays[m] += r.days || 0;
    });

    return {
      totalDaysTaken,
      avgDaysPerEmployee,
      totalRequests: yearRequests.length,
      monthlyApprovedDays,
      byLeaveType: leaveTypes.map(t => ({
        id: t.id,
        name: t.name,
        days: approved.filter(r => r.leaveTypeId === t.id).reduce((s, r) => s + (r.days || 0), 0)
      })),
      byDepartment: departments.map(d => ({
        id: d.id,
        name: d.name,
        days: approved.filter(r => r.departmentId === d.id).reduce((s, r) => s + (r.days || 0), 0)
      })),
      yearlySummary: [
        {
          year: '2026',
          totalRequests: requests.length,
          approvedDays: totalDaysTaken,
          rejected: requests.filter(r => r.status === 'Rejected').length,
          pending: requests.filter(r => r.status === 'Pending').length
        }
      ]
    };
  },

  renderAll() {
    const data = this.getReportData();
    this.renderMetrics(data);
    this.initMonthlyLeaveChart(data);
    this.initLeaveTypeChart(data);
    this.initDeptLeaveChart(data);
    this.renderYearlyTable(data);
  },

  renderMetrics(data) {
    const totalDaysEl = document.getElementById('report-total-days');
    const avgDaysEl = document.getElementById('report-avg-days');
    const totalReqsEl = document.getElementById('report-total-reqs');

    if (totalDaysEl) totalDaysEl.textContent = `${data.totalDaysTaken} Days`;
    if (avgDaysEl) avgDaysEl.textContent = `${data.avgDaysPerEmployee} Days / Emp`;
    if (totalReqsEl) totalReqsEl.textContent = `${data.totalRequests} Requests`;
  },

  initMonthlyLeaveChart(data) {
    const canvas = document.getElementById('monthlyLeaveChart');
    if (!canvas || !window.Chart) return;
    if (this.charts.monthly) this.charts.monthly.destroy();

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    this.charts.monthly = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: months,
        datasets: [
          {
            label: 'Approved Leave Days',
            data: data.monthlyApprovedDays,
            backgroundColor: '#347DBB',
            borderRadius: 6,
            hoverBackgroundColor: '#235B91'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  },

  initLeaveTypeChart(data) {
    const canvas = document.getElementById('leaveTypeChart');
    if (!canvas || !window.Chart) return;
    if (this.charts.types) this.charts.types.destroy();

    const colors = ['#20A779', '#E8A52A', '#0EA5E9', '#347DBB', '#64748B', '#EC4899', '#8B5CF6'];
    this.charts.types = new Chart(canvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: data.byLeaveType.map(t => t.name),
        datasets: [
          {
            data: data.byLeaveType.map(t => t.days),
            backgroundColor: colors,
            borderWidth: 2,
            borderColor: '#FFFFFF'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
        cutout: '65%'
      }
    });
  },

  initDeptLeaveChart(data) {
    const canvas = document.getElementById('deptLeaveChart');
    if (!canvas || !window.Chart) return;
    if (this.charts.dept) this.charts.dept.destroy();

    this.charts.dept = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: data.byDepartment.map(d => d.name),
        datasets: [
          {
            label: 'Days Taken',
            data: data.byDepartment.map(d => d.days),
            backgroundColor: '#20A779',
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  },

  renderYearlyTable(data) {
    const tbody = document.getElementById('yearly-summary-tbody');
    if (!tbody || !data.yearlySummary) return;

    tbody.innerHTML = data.yearlySummary
      .map(
        row => `
      <tr>
        <td><strong>${row.year}</strong></td>
        <td>${row.totalRequests}</td>
        <td><strong style="color: var(--color-success);">${row.approvedDays} Days</strong></td>
        <td>${row.pending}</td>
        <td>${row.rejected}</td>
      </tr>
    `
      )
      .join('');
  },

  setupEvents() {
    const yearSelect = document.getElementById('report-year-select');
    if (yearSelect) {
      yearSelect.addEventListener('change', e => {
        this.selectedYear = e.target.value;
        this.renderAll();
      });
    }

    const exportBtn = document.getElementById('btn-export-full-report');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
        const rows = requests.map(r => ({
          ID: r.id,
          Employee: r.employeeName,
          Department: r.departmentName,
          Type: r.leaveTypeName,
          Start: r.startDate,
          End: r.endDate,
          Days: r.days,
          Status: r.status,
          Approver: r.approverName || '',
          Comment: r.approvalComment || r.rejectionReason || '',
          Reason: r.reason || '',
          Applied: r.appliedDate
        }));
        UI.exportToCSV(`Company_Leave_Analytics_${this.selectedYear}.csv`, rows);
      });
    }
  }
};
