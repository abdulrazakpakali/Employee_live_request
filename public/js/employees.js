/**
 * employees.js - Employee Directory, Profile, and Form Handler
 */

const EmployeeManager = {
  searchTerm: '',
  departmentFilter: 'All',
  roleFilter: 'All',

  initList() {
    this.renderTable();
    this.setupListEvents();
  },

  renderTable() {
    const tbody = document.getElementById('employees-tbody');
    if (!tbody) return;

    let employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);

    // Filter by search
    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      employees = employees.filter(e => 
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q)
      );
    }

    // Filter by dept
    if (this.departmentFilter !== 'All') {
      employees = employees.filter(e => e.department === this.departmentFilter);
    }

    // Filter by role
    if (this.roleFilter !== 'All') {
      employees = employees.filter(e => e.role === this.roleFilter);
    }

    const countEl = document.getElementById('employee-count-label');
    if (countEl) countEl.textContent = `${employees.length} Employees Found`;

    if (employees.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px 16px;">
            <div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="user-x"></i></div>
              <div class="empty-state-title">No employees found</div>
              <div class="empty-state-desc">Try clearing or adjusting search filters.</div>
            </div>
          </td>
        </tr>
      `;
      UI.initIcons();
      return;
    }

    tbody.innerHTML = employees.map(emp => {
      const isActive = emp.status === 'Active';
      return `
        <tr>
          <td><strong class="font-mono text-xs">${emp.id}</strong></td>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              <div class="user-avatar" style="width: 32px; height: 32px; font-size: 12px;">${emp.avatar || emp.name.substring(0, 2).toUpperCase()}</div>
              <div>
                <strong class="font-semibold text-sm">${emp.name}</strong>
                <div class="text-xs text-muted">${emp.email}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="font-medium text-sm">${emp.departmentName || emp.department}</span>
          </td>
          <td>
            <span class="text-sm">${emp.jobTitle}</span>
          </td>
          <td>
            <span class="badge ${emp.role === 'Admin' ? 'badge-primary' : emp.role === 'Manager' ? 'badge-warning' : 'badge-neutral'}">
              ${emp.role}
            </span>
          </td>
          <td>
            <span class="badge ${isActive ? 'badge-success' : 'badge-neutral'}">
              <span class="badge-dot"></span>${emp.status}
            </span>
          </td>
          <td style="text-align: right;">
            <div style="display: flex; gap: 6px; justify-content: flex-end;">
              <a href="employee-profile.html?id=${emp.id}" class="btn btn-secondary btn-sm" title="View Profile">
                <i data-lucide="eye" style="width: 14px; height: 14px;"></i>
              </a>
              <a href="employee-form.html?id=${emp.id}" class="btn btn-secondary btn-sm" title="Edit Employee">
                <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
              </a>
              <button class="btn btn-sm ${isActive ? 'btn-danger-outline' : 'btn-success'}" onclick="EmployeeManager.toggleStatus('${emp.id}')" title="${isActive ? 'Deactivate' : 'Activate'}">
                <i data-lucide="${isActive ? 'user-minus' : 'user-check'}" style="width: 14px; height: 14px;"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    UI.initIcons();
  },

  toggleStatus(employeeId) {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('PATCH', `/api/employees/${encodeURIComponent(employeeId)}/status`, {});
      if (res.ok && res.data && res.data.success) {
        Storage.refresh();
        UI.toast('Status Updated', res.data.message, 'info');
        this.renderTable();
      }
      return;
    }

    const emp = Storage.getItemById(STORAGE_KEYS.EMPLOYEES, employeeId);
    if (!emp) return;
    const newStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    Storage.updateItem(STORAGE_KEYS.EMPLOYEES, employeeId, { status: newStatus });
    UI.toast('Status Updated', `${emp.name} is now ${newStatus}.`, 'info');
    this.renderTable();
  },

  setupListEvents() {
    const searchInput = document.getElementById('employee-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value;
        this.renderTable();
      });
    }

    const deptFilter = document.getElementById('employee-dept-filter');
    if (deptFilter) {
      deptFilter.addEventListener('change', (e) => {
        this.departmentFilter = e.target.value;
        this.renderTable();
      });
    }

    const roleFilter = document.getElementById('employee-role-filter');
    if (roleFilter) {
      roleFilter.addEventListener('change', (e) => {
        this.roleFilter = e.target.value;
        this.renderTable();
      });
    }
  },

  // Save / update employee form
  saveEmployeeForm(formData, isEditMode, editId) {
    if (Storage._backendOnline) {
      const res = isEditMode
        ? ApiClient.requestSync('PUT', `/api/employees/${encodeURIComponent(editId)}`, formData)
        : ApiClient.requestSync('POST', '/api/employees', formData);
      if (res.data && res.data.success) {
        Storage.refresh();
        return { success: true, message: res.data.message };
      }
      return {
        success: false,
        message: (res.data && res.data.message) || 'Failed to save employee.'
      };
    }

    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const departments = Storage.get(STORAGE_KEYS.DEPARTMENTS, []);
    const deptObj = departments.find(d => d.id === formData.department);
    formData.departmentName = deptObj ? deptObj.name : 'General';

    // Duplicate check on ID
    if (!isEditMode) {
      if (employees.some(e => e.id.toLowerCase() === formData.id.toLowerCase())) {
        return { success: false, message: `Employee ID "${formData.id}" already exists. Please choose a unique ID.` };
      }
      formData.avatar = formData.name.split(' ').map(n=>n[0]).join('').substring(0, 2).toUpperCase();
      Storage.addItem(STORAGE_KEYS.EMPLOYEES, formData);

      // Initialize leave balance for new employee
      const balances = Storage.get(STORAGE_KEYS.LEAVE_BALANCES, {});
      balances[formData.id] = {
        lt_annual: { total: 24, used: 0, pending: 0 },
        lt_sick: { total: 12, used: 0, pending: 0 },
        lt_paternity: { total: 14, used: 0, pending: 0 },
        lt_casual: { total: 8, used: 0, pending: 0 },
        lt_unpaid: { total: 0, used: 0, pending: 0 }
      };
      Storage.set(STORAGE_KEYS.LEAVE_BALANCES, balances);

      return { success: true, message: `Employee ${formData.name} added successfully.` };
    } else {
      Storage.updateItem(STORAGE_KEYS.EMPLOYEES, editId, formData);
      return { success: true, message: `Employee ${formData.name} updated successfully.` };
    }
  }
};
