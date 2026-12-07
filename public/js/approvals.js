/**
 * approvals.js - Manager & Admin Leave Approvals Workflow with Comments & Availability Check
 */

const Approvals = {
  currentFilter: 'Pending',

  init() {
    this.render();
    this.setupEvents();
  },

  render() {
    const tbody = document.getElementById('approvals-tbody');
    if (!tbody) return;

    const currentUser = Auth.getCurrentUser();
    if (!currentUser || !Auth.hasRole('Manager', 'Admin')) {
      const badgeEl = document.getElementById('pending-badge-count');
      if (badgeEl) badgeEl.textContent = 'Restricted';
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 48px 16px;">
            <div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="shield-alert"></i></div>
              <div class="empty-state-title">Access Restricted</div>
              <div class="empty-state-desc">Only Managers and Administrators can review, approve, or reject employee leave requests.</div>
            </div>
          </td>
        </tr>
      `;
      UI.initIcons();
      return;
    }

    const allRequests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);

    let list = allRequests;
    if (currentUser.role === 'Manager') {
      const teamIds = new Set(employees.filter(e => e.managerId === currentUser.id).map(e => e.id));
      list = allRequests.filter(
        r => r.employeeId !== currentUser.id && (teamIds.has(r.employeeId) || r.approverId === currentUser.id)
      );
    }

    const scopedPendingCount = list.filter(r => r.status === 'Pending').length;
    const badgeEl = document.getElementById('pending-badge-count');
    if (badgeEl) badgeEl.textContent = `${scopedPendingCount} Pending`;

    if (this.currentFilter !== 'All') {
      list = list.filter(r => r.status.toLowerCase() === this.currentFilter.toLowerCase());
    }

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 48px 16px;">
            <div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="check-circle-2"></i></div>
              <div class="empty-state-title">No ${this.currentFilter !== 'All' ? this.currentFilter : ''} Requests</div>
              <div class="empty-state-desc">You are all caught up! No requests require action right now.</div>
            </div>
          </td>
        </tr>
      `;
      UI.initIcons();
      return;
    }

    tbody.innerHTML = list
      .map(req => {
        const isPending = req.status === 'Pending';
        const isOwn = req.employeeId === currentUser.id;
        return `
        <tr>
          <td><strong class="font-mono text-xs">${req.id}</strong></td>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div class="user-avatar" style="width: 28px; height: 28px; font-size: 11px;">${req.employeeName
                .split(' ')
                .map(n => n[0])
                .join('')}</div>
              <div>
                <strong class="font-semibold text-sm">${req.employeeName}</strong>
                <div class="text-xs text-muted">${req.departmentName || ''}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="font-semibold">${req.leaveTypeName}</span>
            ${req.attachment ? '<span class="badge badge-neutral text-xs" style="margin-left: 4px;" title="Document attached"><i data-lucide="paperclip" style="width:10px;height:10px;"></i></span>' : ''}
          </td>
          <td>${UI.formatDateRange(req.startDate, req.endDate)}</td>
          <td>
            <span class="font-semibold">${req.days} Day${req.days > 1 ? 's' : ''}</span>
            ${req.isHalfDay ? '<span class="badge badge-neutral text-xs">Half</span>' : ''}
          </td>
          <td><span class="text-xs text-muted">${UI.formatDate(req.appliedDate)}</span></td>
          <td>${UI.renderStatusBadge(req.status)}</td>
          <td style="text-align: right;">
            <div style="display: flex; gap: 6px; justify-content: flex-end;">
              <button class="btn btn-secondary btn-sm btn-view-approval" data-req-id="${req.id}" title="View Details">
                <i data-lucide="eye" style="width: 14px; height: 14px;"></i>
              </button>
              ${
                isPending && !isOwn
                  ? `
                <button class="btn btn-success btn-sm btn-approve-modal" data-req-id="${req.id}" title="Approve Request">
                  <i data-lucide="check" style="width: 14px; height: 14px;"></i> Approve
                </button>
                <button class="btn btn-danger-outline btn-sm btn-reject-modal" data-req-id="${req.id}" title="Reject Request">
                  <i data-lucide="x" style="width: 14px; height: 14px;"></i> Reject
                </button>
              `
                  : isOwn && isPending
                    ? '<span class="text-xs text-muted">Self-approval disabled</span>'
                    : ''
              }
            </div>
          </td>
        </tr>
      `;
      })
      .join('');

    UI.initIcons();
    this.attachRowEvents();
  },

  attachRowEvents() {
    // Open Approve modal with optional comment & team availability check
    document.querySelectorAll('.btn-approve-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        const reqId = btn.dataset.reqId;
        const req = Storage.getItemById(STORAGE_KEYS.LEAVE_REQUESTS, reqId);
        if (!req) return;

        const modalEl = document.getElementById('approve-modal');
        if (modalEl) {
          document.getElementById('approve-req-id-hidden').value = reqId;
          document.getElementById('approve-comment-input').value = '';
          const summaryEl = document.getElementById('approve-req-summary');
          if (summaryEl) {
            let availHint = '';
            if (typeof Availability !== 'undefined') {
              const metrics = Availability.getMetrics(req.startDate, req.departmentId);
              const deptMetric = metrics.deptBreakdown.find(d => d.department.id === req.departmentId);
              if (deptMetric) {
                const afterApproval = Math.max(0, deptMetric.available - 1);
                const willCauseShortage = afterApproval < deptMetric.minRequired;
                availHint = `
                  <div style="margin-top: 10px; padding: 10px 12px; border-radius: var(--radius-sm); background: ${willCauseShortage ? 'var(--color-warning-bg)' : 'var(--color-success-bg)'}; font-size: 12px;">
                    <strong>Department Availability (${UI.formatDate(req.startDate)}):</strong>
                    ${deptMetric.available} available (Min required: ${deptMetric.minRequired}).
                    ${willCauseShortage ? '<span style="color: var(--color-danger); font-weight: 600;"> Approving will drop below minimum staffing!</span>' : 'Staffing remains healthy.'}
                  </div>
                `;
              }
            }
            summaryEl.innerHTML = `
              <div><strong>${req.employeeName}</strong> &bull; ${req.leaveTypeName} (${req.days} day(s))</div>
              <div class="text-xs text-muted">${UI.formatDateRange(req.startDate, req.endDate)}</div>
              ${availHint}
            `;
          }
          UI.openModal('approve-modal');
        } else {
          // Fallback direct approval if modal is not on page
          const currentUser = Auth.getCurrentUser();
          const res = Leave.approveRequest(reqId, currentUser.id, 'Approved');
          if (res.success) {
            UI.toast('Leave Approved', res.message, 'success');
            this.render();
            Navigation.init();
          } else {
            UI.toast('Error', res.message, 'danger');
          }
        }
      });
    });

    // Reject with reason modal
    document.querySelectorAll('.btn-reject-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        const reqId = btn.dataset.reqId;
        const rejectInput = document.getElementById('reject-reason-input');
        const rejectReqIdInput = document.getElementById('reject-req-id-hidden');
        if (rejectReqIdInput) rejectReqIdInput.value = reqId;
        if (rejectInput) rejectInput.value = '';
        UI.openModal('reject-modal');
      });
    });

    // View details
    document.querySelectorAll('.btn-view-approval').forEach(btn => {
      btn.addEventListener('click', () => {
        const reqId = btn.dataset.reqId;
        const req = Storage.getItemById(STORAGE_KEYS.LEAVE_REQUESTS, reqId);
        if (!req) return;

        document.getElementById('approval-modal-title').textContent = `Leave Request: ${req.id}`;
        document.getElementById('approval-modal-body').innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <div>
              <div class="font-bold text-base">${req.employeeName}</div>
              <div class="text-xs text-muted">${req.departmentName} &bull; Applied: ${UI.formatDate(req.appliedDate)}</div>
            </div>
            <div>${UI.renderStatusBadge(req.status)}</div>
          </div>

          <div style="background: var(--color-bg); padding: 14px; border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div>
                <span class="text-xs text-muted">Leave Type:</span>
                <div class="font-semibold text-sm">${req.leaveTypeName}</div>
              </div>
              <div>
                <span class="text-xs text-muted">Duration:</span>
                <div class="font-semibold text-sm">${req.days} Day(s)</div>
              </div>
              <div>
                <span class="text-xs text-muted">Start Date:</span>
                <div class="font-semibold text-sm">${UI.formatDate(req.startDate)}</div>
              </div>
              <div>
                <span class="text-xs text-muted">End Date:</span>
                <div class="font-semibold text-sm">${UI.formatDate(req.endDate)}</div>
              </div>
            </div>
          </div>

          <div style="margin-bottom: 12px;">
            <span class="text-xs text-muted font-semibold">Reason for Request:</span>
            <p class="text-sm" style="margin-top: 4px;">${req.reason || 'None specified'}</p>
          </div>

          ${
            req.attachment
              ? `<div style="margin-bottom: 12px; padding: 8px 12px; background: var(--color-surface-hover); border-radius: var(--radius-sm); font-size: 12px;">
                  <strong>Supporting Document:</strong> ${req.attachment.name}
                  ${req.attachment.dataUrl ? ` (<a href="${req.attachment.dataUrl}" download="${req.attachment.name}">Download</a>)` : ''}
                </div>`
              : ''
          }

          ${
            req.approvalComment
              ? `<div style="margin-top: 12px; padding: 10px 14px; background: var(--color-success-bg); border-left: 3px solid var(--color-success); border-radius: var(--radius-sm);">
                  <span class="font-bold text-xs">Approval Comment:</span>
                  <p class="text-sm">${req.approvalComment}</p>
                </div>`
              : ''
          }

          ${
            req.rejectionReason
              ? `<div style="margin-top: 14px; padding: 10px 14px; background: var(--color-danger-bg); border-left: 3px solid var(--color-danger); border-radius: var(--radius-sm);">
                  <span class="font-bold text-xs" style="color: var(--color-danger-text);">Rejection Reason:</span>
                  <p class="text-sm" style="color: var(--color-danger-text);">${req.rejectionReason}</p>
                </div>`
              : ''
          }
        `;

        UI.openModal('approval-detail-modal');
      });
    });
  },

  setupEvents() {
    document.querySelectorAll('.approval-filter-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        document.querySelectorAll('.approval-filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.status;
        this.render();
      });
    });

    const confirmApproveBtn = document.getElementById('btn-confirm-approve');
    if (confirmApproveBtn) {
      confirmApproveBtn.addEventListener('click', () => {
        const reqId = document.getElementById('approve-req-id-hidden').value;
        const comment = (document.getElementById('approve-comment-input').value || '').trim();
        const currentUser = Auth.getCurrentUser();
        const res = Leave.approveRequest(reqId, currentUser.id, comment);
        if (res.success) {
          UI.closeModal('approve-modal');
          UI.toast('Leave Approved', res.message, 'success');
          this.render();
          Navigation.init();
        } else {
          UI.toast('Error', res.message, 'danger');
        }
      });
    }

    const confirmRejectBtn = document.getElementById('btn-confirm-reject');
    if (confirmRejectBtn) {
      confirmRejectBtn.addEventListener('click', () => {
        const reqId = document.getElementById('reject-req-id-hidden').value;
        const reason = document.getElementById('reject-reason-input').value.trim();

        if (!reason) {
          alert('Please provide a reason for rejecting this leave request.');
          return;
        }

        const currentUser = Auth.getCurrentUser();
        const res = Leave.rejectRequest(reqId, currentUser.id, reason);
        if (res.success) {
          UI.closeModal('reject-modal');
          UI.toast('Request Rejected', res.message, 'warning');
          this.render();
          Navigation.init();
        } else {
          UI.toast('Error', res.message, 'danger');
        }
      });
    }
  }
};
