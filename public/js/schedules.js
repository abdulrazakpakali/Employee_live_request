/**
 * schedules.js - Work Shifts, Rotas, and Employee Schedule Allocations
 */

const ScheduleManager = {
  currentShiftFilter: 'All',

  init() {
    this.render();
    this.setupEvents();
  },

  render() {
    const tbody = document.getElementById('schedules-tbody');
    if (!tbody) return;

    const schedules = Storage.get(STORAGE_KEYS.SCHEDULES, []);
    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);

    let list = schedules;
    if (this.currentShiftFilter !== 'All') {
      list = list.filter(s => s.shift.toLowerCase().includes(this.currentShiftFilter.toLowerCase()));
    }

    tbody.innerHTML = list.map(sch => {
      const emp = employees.find(e => e.id === sch.employeeId) || { name: sch.employeeName, departmentName: 'General' };
      return `
        <tr>
          <td><strong class="font-mono text-xs">${sch.id}</strong></td>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <div class="user-avatar" style="width: 28px; height: 28px; font-size: 11px;">${emp.name.split(' ').map(n=>n[0]).join('')}</div>
              <div>
                <strong class="font-semibold text-sm">${emp.name}</strong>
                <div class="text-xs text-muted">${emp.departmentName || ''}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="badge ${sch.shift.includes('Morning') ? 'badge-primary' : sch.shift.includes('Afternoon') ? 'badge-warning' : 'badge-neutral'}">
              <i data-lucide="${sch.shift.includes('Night') ? 'moon' : 'sun'}" style="width: 12px; height: 12px;"></i>
              ${sch.shift}
            </span>
          </td>
          <td>
            <span class="text-sm font-medium">${sch.workingDays.join(', ')}</span>
          </td>
          <td>
            <span class="text-sm text-muted">${sch.restDays.join(', ')}</span>
          </td>
          <td>
            <span class="font-bold text-sm">${sch.hoursPerWeek || 40} hrs/wk</span>
          </td>
          <td style="text-align: right;">
            <button class="btn btn-secondary btn-sm btn-edit-schedule" data-sch-id="${sch.id}">
              <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i> Edit
            </button>
          </td>
        </tr>
      `;
    }).join('');

    UI.initIcons();
    this.attachEditEvents();
  },

  attachEditEvents() {
    document.querySelectorAll('.btn-edit-schedule').forEach(btn => {
      btn.addEventListener('click', () => {
        const schId = btn.dataset.schId;
        const sch = Storage.getItemById(STORAGE_KEYS.SCHEDULES, schId);
        if (!sch) return;

        document.getElementById('edit-sch-id').value = sch.id;
        document.getElementById('edit-sch-emp-name').textContent = sch.employeeName;
        document.getElementById('edit-sch-shift-select').value = sch.shift;
        document.getElementById('edit-sch-hours-input').value = sch.hoursPerWeek || 40;

        UI.openModal('schedule-modal');
      });
    });
  },

  setupEvents() {
    document.querySelectorAll('.shift-filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.shift-filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentShiftFilter = e.target.dataset.shift;
        this.render();
      });
    });

    const saveBtn = document.getElementById('btn-save-schedule');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const id = document.getElementById('edit-sch-id').value;
        const shift = document.getElementById('edit-sch-shift-select').value;
        const hoursPerWeek = parseInt(document.getElementById('edit-sch-hours-input').value) || 40;

        Storage.updateItem(STORAGE_KEYS.SCHEDULES, id, {
          shift,
          hoursPerWeek
        });

        UI.closeModal('schedule-modal');
        UI.toast('Schedule Updated', 'Employee work schedule has been updated.', 'success');
        this.render();
      });
    }
  }
};
