/**
 * departments.js - Department Management & Minimum Staffing Control
 */

const DepartmentManager = {
  init() {
    this.render();
    this.setupEvents();
  },

  render() {
    const container = document.getElementById('departments-list-container');
    if (!container) return;

    const departments = Storage.get(STORAGE_KEYS.DEPARTMENTS, []);
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const availMetrics = Availability.getMetrics();

    container.innerHTML = departments.map(dept => {
      const deptEmployees = employees.filter(e => e.department === dept.id);
      const metrics = availMetrics.deptBreakdown.find(d => d.department.id === dept.id) || {
        total: deptEmployees.length,
        scheduled: deptEmployees.length,
        available: deptEmployees.length,
        isShortage: false
      };

      return `
        <div class="card" style="margin-bottom: 20px;">
          <div class="card-header">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <h3 class="card-title">${dept.name}</h3>
                <span class="badge badge-primary text-xs">${dept.code || 'DEPT'}</span>
                ${metrics.isShortage ? '<span class="badge badge-danger text-xs"><i data-lucide="alert-triangle" style="width: 12px; height: 12px;"></i> Shortage</span>' : '<span class="badge badge-success text-xs">Adequately Staffed</span>'}
              </div>
              <div class="card-subtitle">Head of Department: <strong>${dept.head || 'Unassigned'}</strong></div>
            </div>
            <div style="display: flex; gap: 8px;">
              <button class="btn btn-secondary btn-sm btn-edit-dept" data-dept-id="${dept.id}">
                <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i> Edit Dept
              </button>
            </div>
          </div>

          <div class="card-body">
            <p class="text-sm text-muted" style="margin-bottom: 16px;">${dept.description || 'Department operations.'}</p>

            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; background: var(--color-surface-hover); padding: 14px; border-radius: var(--radius-md); margin-bottom: 16px;">
              <div>
                <span class="text-xs text-muted">Total Staff</span>
                <div class="font-bold text-lg">${deptEmployees.length}</div>
              </div>
              <div>
                <span class="text-xs text-muted">Scheduled Today</span>
                <div class="font-bold text-lg">${metrics.scheduled}</div>
              </div>
              <div>
                <span class="text-xs text-muted">Available Today</span>
                <div class="font-bold text-lg" style="color: ${metrics.isShortage ? 'var(--color-danger)' : 'var(--color-success)'};">${metrics.available}</div>
              </div>
              <div>
                <span class="text-xs text-muted">Min Staffing Req.</span>
                <div class="font-bold text-lg" style="color: var(--color-primary);">${dept.minStaffing || 2} Staff</div>
              </div>
            </div>

            <div>
              <span class="font-semibold text-xs text-muted" style="text-transform: uppercase; letter-spacing: 0.5px;">Members (${deptEmployees.length}):</span>
              <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
                ${deptEmployees.map(e => `
                  <a href="employee-profile.html?id=${e.id}" class="badge badge-neutral" style="text-decoration: none; padding: 4px 10px; font-weight: 500;">
                    ${e.name} (${e.jobTitle})
                  </a>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    UI.initIcons();
    this.attachEditEvents();
  },

  attachEditEvents() {
    document.querySelectorAll('.btn-edit-dept').forEach(btn => {
      btn.addEventListener('click', () => {
        const deptId = btn.dataset.deptId;
        const dept = Storage.getItemById(STORAGE_KEYS.DEPARTMENTS, deptId);
        if (!dept) return;

        document.getElementById('dept-modal-id').value = dept.id;
        document.getElementById('dept-name-input').value = dept.name;
        document.getElementById('dept-code-input').value = dept.code || '';
        document.getElementById('dept-head-input').value = dept.head || '';
        document.getElementById('dept-staffing-input').value = dept.minStaffing || 2;
        document.getElementById('dept-desc-input').value = dept.description || '';

        document.getElementById('dept-modal-title').textContent = 'Edit Department';
        UI.openModal('dept-modal');
      });
    });
  },

  setupEvents() {
    const addBtn = document.getElementById('btn-add-dept');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        document.getElementById('dept-modal-id').value = '';
        document.getElementById('dept-name-input').value = '';
        document.getElementById('dept-code-input').value = '';
        document.getElementById('dept-head-input').value = '';
        document.getElementById('dept-staffing-input').value = '2';
        document.getElementById('dept-desc-input').value = '';

        document.getElementById('dept-modal-title').textContent = 'Add New Department';
        UI.openModal('dept-modal');
      });
    }

    const saveBtn = document.getElementById('btn-save-dept');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const id = document.getElementById('dept-modal-id').value;
        const name = document.getElementById('dept-name-input').value.trim();
        const code = document.getElementById('dept-code-input').value.trim();
        const head = document.getElementById('dept-head-input').value.trim();
        const minStaffing = parseInt(document.getElementById('dept-staffing-input').value) || 2;
        const description = document.getElementById('dept-desc-input').value.trim();

        if (!name) {
          alert('Department name is required.');
          return;
        }

        if (id) {
          Storage.updateItem(STORAGE_KEYS.DEPARTMENTS, id, { name, code, head, minStaffing, description });
          UI.toast('Updated', `Department ${name} updated.`, 'success');
        } else {
          const newId = `dept_${Date.now()}`;
          Storage.addItem(STORAGE_KEYS.DEPARTMENTS, { id: newId, name, code, head, minStaffing, description });
          UI.toast('Created', `Department ${name} added.`, 'success');
        }

        UI.closeModal('dept-modal');
        this.render();
      });
    }
  }
};
