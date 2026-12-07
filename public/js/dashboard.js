/**
 * dashboard.js - Role-Specific Metrics, Balance Cards, Team Overview, and Admin Analytics
 */

const Dashboard = {
  // Employee Dashboard Overview Initializer
  initEmployeeDashboard() {
    const user = Auth.getCurrentUser();
    if (!user) return;
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const holidays = Storage.get(STORAGE_KEYS.HOLIDAYS, []);
    const balances = Storage.get(STORAGE_KEYS.LEAVE_BALANCES, {});
    const leaveTypes = (Storage.get(STORAGE_KEYS.LEAVE_TYPES, []) || []).filter(t => t.isActive !== false);

    let totalAllowance = 0;
    let totalUsed = 0;
    let totalPending = 0;

    const userBal = balances[user.id] || {};
    Object.keys(userBal).forEach(typeKey => {
      totalAllowance += userBal[typeKey].total || 0;
      totalUsed += userBal[typeKey].used || 0;
      totalPending += userBal[typeKey].pending || 0;
    });

    const remaining = Math.max(0, totalAllowance - totalUsed);

    const totalEl = document.getElementById('stat-total-allowance');
    const usedEl = document.getElementById('stat-leave-used');
    const remainEl = document.getElementById('stat-remaining-leave');
    const pendingEl = document.getElementById('stat-pending-requests');

    if (totalEl) totalEl.textContent = `${totalAllowance} Days`;
    if (usedEl) usedEl.textContent = `${totalUsed} Days`;
    if (remainEl) remainEl.textContent = `${remaining} Days`;
    if (pendingEl) pendingEl.textContent = `${totalPending} Days`;

    // Render per-type balance strip if container exists
    const balanceGrid = document.getElementById('emp-balance-cards-grid');
    if (balanceGrid) {
      balanceGrid.innerHTML = leaveTypes
        .filter(t => t.allowance > 0)
        .slice(0, 6)
        .map(t => {
          const rec = userBal[t.id] || { total: t.allowance, used: 0, pending: 0 };
          const rem = Math.max(0, rec.total - rec.used);
          const pct = rec.total > 0 ? Math.round((rem / rec.total) * 100) : 0;
          return `
            <div class="leave-balance-card">
              <div class="balance-card-title">${t.name} (${t.code})</div>
              <div class="balance-card-days">${rem} <span class="balance-card-total">/ ${rec.total} Days</span></div>
              <div class="balance-card-progress">
                <div class="balance-progress-fill" style="width: ${pct}%; background: ${t.color || 'var(--color-primary)'};"></div>
              </div>
              <div class="balance-card-footer">
                <span>Used: ${rec.used}d</span>
                <span>Pending: ${rec.pending || 0}d</span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Recent Requests
    const recentTbody = document.getElementById('emp-recent-requests-tbody');
    if (recentTbody) {
      const userReqs = requests.filter(r => r.employeeId === user.id).slice(0, 5);
      if (userReqs.length === 0) {
        recentTbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted" style="padding: 24px;">No leave requests submitted yet.</td></tr>`;
      } else {
        recentTbody.innerHTML = userReqs
          .map(
            r => `
          <tr>
            <td>
              <strong>${r.leaveTypeName}</strong>
              ${r.approvalComment ? `<div class="text-xs text-muted">${r.approvalComment}</div>` : ''}
              ${r.rejectionReason ? `<div class="text-xs" style="color: var(--color-danger);">Rejected: ${r.rejectionReason}</div>` : ''}
            </td>
            <td>${UI.formatDateRange(r.startDate, r.endDate)}</td>
            <td>${r.days} Days</td>
            <td>${UI.renderStatusBadge(r.status)}</td>
            <td style="text-align: right;"><a href="leave-details.html?id=${r.id}" class="btn btn-secondary btn-sm">Details</a></td>
          </tr>
        `
          )
          .join('');
      }
    }

    // Upcoming Holidays
    const holidaysContainer = document.getElementById('emp-upcoming-holidays');
    if (holidaysContainer) {
      const today = new Date().toISOString().split('T')[0];
      const upcoming = holidays
        .filter(h => h.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4);

      if (upcoming.length === 0) {
        holidaysContainer.innerHTML = `<div class="text-sm text-muted">No upcoming holidays scheduled.</div>`;
      } else {
        holidaysContainer.innerHTML = upcoming
          .map(
            h => `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--color-border-light);">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div style="width: 36px; height: 36px; border-radius: var(--radius-sm); background: var(--color-primary-light); color: var(--color-primary); display: flex; align-items: center; justify-content: center;">
                <i data-lucide="party-popper" style="width: 18px; height: 18px;"></i>
              </div>
              <div>
                <strong class="font-semibold text-sm">${h.name}</strong>
                <div class="text-xs text-muted">${h.type} Holiday</div>
              </div>
            </div>
            <span class="badge badge-neutral text-xs">${UI.formatDate(h.date)}</span>
          </div>
        `
          )
          .join('');
      }
    }

    // Upcoming Approved Leave
    const upcomingLeaveBox = document.getElementById('emp-upcoming-leave-box');
    if (upcomingLeaveBox) {
      const today = new Date().toISOString().split('T')[0];
      const nextApproved = requests.find(
        r => r.employeeId === user.id && r.status === 'Approved' && r.startDate >= today
      );
      if (nextApproved) {
        upcomingLeaveBox.innerHTML = `
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="color: var(--color-success);"><i data-lucide="calendar-check" style="width: 24px; height: 24px;"></i></div>
            <div>
              <div class="font-bold text-sm">${nextApproved.leaveTypeName} (${nextApproved.days} Days)</div>
              <div class="text-xs text-muted">${UI.formatDateRange(nextApproved.startDate, nextApproved.endDate)}</div>
            </div>
          </div>
        `;
      } else {
        upcomingLeaveBox.innerHTML = `<div class="text-sm text-muted">No upcoming approved leave scheduled.</div>`;
      }
    }

    UI.initIcons();
  },

  // Manager Dashboard Overview
  initManagerDashboard() {
    const user = Auth.getCurrentUser();
    if (!user) return;
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const balances = Storage.get(STORAGE_KEYS.LEAVE_BALANCES, {});

    const teamEmps = employees.filter(e => e.managerId === user.id);
    const teamIds = new Set(teamEmps.map(e => e.id));
    const today = new Date().toISOString().split('T')[0];

    const pendingReqs = requests.filter(
      r => r.employeeId !== user.id && (teamIds.has(r.employeeId) || r.approverId === user.id) && r.status === 'Pending'
    );

    const onLeaveToday = requests.filter(
      r =>
        teamIds.has(r.employeeId) &&
        r.status === 'Approved' &&
        today >= r.startDate &&
        today <= r.endDate
    );

    const availableCount = Math.max(0, teamEmps.length - onLeaveToday.length);

    const teamEl = document.getElementById('mgr-total-team');
    const pendingEl = document.getElementById('mgr-pending-reqs');
    const onLeaveEl = document.getElementById('mgr-on-leave-today');
    const availEl = document.getElementById('mgr-available-today');

    if (teamEl) teamEl.textContent = teamEmps.length;
    if (pendingEl) pendingEl.textContent = pendingReqs.length;
    if (onLeaveEl) onLeaveEl.textContent = onLeaveToday.length;
    if (availEl) availEl.textContent = availableCount;

    // Upcoming team absences
    const absencesContainer = document.getElementById('mgr-upcoming-absences');
    if (absencesContainer) {
      const upcoming = requests
        .filter(
          r =>
            teamIds.has(r.employeeId) &&
            r.status === 'Approved' &&
            r.startDate >= today
        )
        .slice(0, 5);

      if (upcoming.length === 0) {
        absencesContainer.innerHTML = `<div class="text-sm text-muted">No upcoming scheduled team absences.</div>`;
      } else {
        absencesContainer.innerHTML = upcoming
          .map(
            r => `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--color-border-light);">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div class="user-avatar" style="width: 32px; height: 32px; font-size: 11px;">${r.employeeName
                .split(' ')
                .map(n => n[0])
                .join('')}</div>
              <div>
                <strong class="font-semibold text-sm">${r.employeeName}</strong>
                <div class="text-xs text-muted">${r.leaveTypeName} &bull; ${r.days} Days</div>
              </div>
            </div>
            <span class="badge badge-neutral text-xs">${UI.formatDateRange(r.startDate, r.endDate)}</span>
          </div>
        `
          )
          .join('');
      }
    }

    // Team Balances table if present
    const teamBalTbody = document.getElementById('mgr-team-balances-tbody');
    if (teamBalTbody) {
      teamBalTbody.innerHTML = teamEmps
        .map(emp => {
          const eb = balances[emp.id] || {};
          const pl = eb.lt_annual || { total: 24, used: 0 };
          const sl = eb.lt_sick || { total: 12, used: 0 };
          const cl = eb.lt_casual || { total: 8, used: 0 };
          return `
            <tr>
              <td>
                <a href="employee-profile.html?id=${emp.id}" style="text-decoration:none; color:inherit;">
                  <strong>${emp.name}</strong>
                  <div class="text-xs text-muted">${emp.jobTitle}</div>
                </a>
              </td>
              <td>${Math.max(0, pl.total - pl.used)} / ${pl.total}d</td>
              <td>${Math.max(0, sl.total - sl.used)} / ${sl.total}d</td>
              <td>${Math.max(0, cl.total - cl.used)} / ${cl.total}d</td>
              <td><span class="badge ${emp.status === 'Active' ? 'badge-success' : 'badge-neutral'}">${emp.status}</span></td>
            </tr>
          `;
        })
        .join('');
    }

    UI.initIcons();
  },

  // Admin Dashboard Overview
  initAdminDashboard() {
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const departments = Storage.get(STORAGE_KEYS.DEPARTMENTS, []);
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const auditLogs = Storage.get(STORAGE_KEYS.AUDIT_LOGS, []);
    const today = new Date().toISOString().split('T')[0];

    const activeEmps = employees.filter(e => e.status === 'Active');
    const managersCount = employees.filter(e => e.role === 'Manager').length;
    const pendingReqs = requests.filter(r => r.status === 'Pending');
    const onLeaveToday = requests.filter(
      r => r.status === 'Approved' && today >= r.startDate && today <= r.endDate
    );
    const availableToday = Math.max(0, activeEmps.length - onLeaveToday.length);

    const totalEmpEl = document.getElementById('admin-total-emp');
    const totalMgrEl = document.getElementById('admin-total-mgr');
    const totalDeptEl = document.getElementById('admin-total-dept');
    const pendingEl = document.getElementById('admin-pending-reqs');
    const onLeaveEl = document.getElementById('admin-on-leave-today');
    const availEl = document.getElementById('admin-available-today');

    if (totalEmpEl) totalEmpEl.textContent = employees.length;
    if (totalMgrEl) totalMgrEl.textContent = managersCount;
    if (totalDeptEl) totalDeptEl.textContent = departments.length;
    if (pendingEl) pendingEl.textContent = pendingReqs.length;
    if (onLeaveEl) onLeaveEl.textContent = onLeaveToday.length;
    if (availEl) availEl.textContent = availableToday;

    const deptTableBody = document.getElementById('admin-dept-health-tbody');
    if (deptTableBody) {
      const avail = Availability.getMetrics(today);
      deptTableBody.innerHTML = avail.deptBreakdown
        .map(
          d => `
        <tr>
          <td><strong>${d.department.name}</strong></td>
          <td>${d.total}</td>
          <td>${d.scheduled}</td>
          <td>${d.onLeave}</td>
          <td><strong>${d.available}</strong></td>
          <td>${d.minRequired}</td>
          <td>
            ${
              d.isShortage
                ? '<span class="badge badge-danger"><span class="badge-dot"></span>Shortage</span>'
                : '<span class="badge badge-success"><span class="badge-dot"></span>Healthy</span>'
            }
          </td>
        </tr>
      `
        )
        .join('');
    }

    const auditPreviewTbody = document.getElementById('admin-audit-preview-tbody');
    if (auditPreviewTbody) {
      auditPreviewTbody.innerHTML = auditLogs
        .slice(0, 5)
        .map(
          log => `
          <tr>
            <td><span class="badge badge-neutral font-mono text-xs">${log.action}</span></td>
            <td><strong>${log.actorName}</strong> <span class="text-xs text-muted">(${log.actorRole})</span></td>
            <td class="text-xs">${log.details}</td>
            <td class="text-xs text-muted">${new Date(log.timestamp).toLocaleString()}</td>
          </tr>
        `
        )
        .join('');
    }

    UI.initIcons();
  }
};
