/**
 * calendar.js - Interactive Calendar Component for Leave & Team Availability
 */

const Calendar = {
  currentDate: new Date(),
  selectedEmployeeId: null,

  init(options = {}) {
    this.containerId = options.containerId || 'calendar-grid';
    this.monthYearId = options.monthYearId || 'calendar-month-year';
    this.mode = options.mode || 'personal'; // 'personal' or 'team'
    this.render();
    this.setupEvents();
  },

  render() {
    const container = document.getElementById(this.containerId);
    const monthYearEl = document.getElementById(this.monthYearId);
    if (!container) return;

    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    if (monthYearEl) {
      const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      monthYearEl.textContent = `${monthNames[month]} ${year}`;
    }

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    // Data sources
    const holidays = Storage.get(STORAGE_KEYS.HOLIDAYS, []);
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const calendarEvents = Storage.get(STORAGE_KEYS.CALENDAR_EVENTS, []);
    const currentUser = Auth.getCurrentUser();

    let gridHtml = `
      <div class="calendar-header-row">
        <div class="cal-day-name">Sun</div>
        <div class="cal-day-name">Mon</div>
        <div class="cal-day-name">Tue</div>
        <div class="cal-day-name">Wed</div>
        <div class="cal-day-name">Thu</div>
        <div class="cal-day-name">Fri</div>
        <div class="cal-day-name">Sat</div>
      </div>
      <div class="calendar-days-grid">
    `;

    // 1. Previous month trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      gridHtml += `
        <div class="cal-day cal-day-inactive">
          <span class="cal-date-number">${dayNum}</span>
        </div>
      `;
    }

    // 2. Current month days
    const todayStr = new Date().toISOString().split('T')[0];

    for (let day = 1; day <= daysInMonth; day++) {
      const monthStr = String(month + 1).padStart(2, '0');
      const dayStr = String(day).padStart(2, '0');
      const dateKey = `${year}-${monthStr}-${dayStr}`;
      const isToday = dateKey === todayStr;

      // Check holidays
      const dayHolidays = holidays.filter(h => h.date === dateKey);

      // Check leaves
      let dayLeaves = [];
      if (this.mode === 'personal') {
        dayLeaves = requests.filter(r => 
          r.employeeId === currentUser.id && 
          r.status !== 'Cancelled' && r.status !== 'Rejected' &&
          dateKey >= r.startDate && dateKey <= r.endDate
        );
      } else {
        // Team mode uses sanitized calendarEvents across organization
        const source = calendarEvents.length > 0 ? calendarEvents : requests;
        dayLeaves = source.filter(r => 
          r.status !== 'Cancelled' && r.status !== 'Rejected' &&
          dateKey >= r.startDate && dateKey <= r.endDate
        );
      }

      let eventsHtml = '';
      dayHolidays.forEach(h => {
        eventsHtml += `
          <div class="cal-event event-holiday" title="${h.name}">
            <i data-lucide="party-popper" style="width: 11px; height: 11px;"></i>
            <span>${h.name}</span>
          </div>
        `;
      });

      dayLeaves.forEach(l => {
        const isApproved = l.status === 'Approved';
        const eventClass = isApproved ? 'event-approved' : 'event-pending';
        const label = this.mode === 'team' ? `${l.employeeName.split(' ')[0]}: ${l.leaveTypeName}` : l.leaveTypeName;
        eventsHtml += `
          <div class="cal-event ${eventClass}" data-req-id="${l.id}" title="${l.employeeName} - ${l.leaveTypeName} (${l.status})">
            <span class="event-dot"></span>
            <span>${label}</span>
          </div>
        `;
      });

      gridHtml += `
        <div class="cal-day ${isToday ? 'cal-day-today' : ''}" data-date="${dateKey}">
          <div class="cal-day-top">
            <span class="cal-date-number">${day}</span>
            ${dayLeaves.length > 0 || dayHolidays.length > 0 ? `<span class="badge-dot" style="background: var(--color-primary);"></span>` : ''}
          </div>
          <div class="cal-events-list">
            ${eventsHtml}
          </div>
        </div>
      `;
    }

    // 3. Next month leading days to complete grid (up to 35 or 42 cells)
    const totalRendered = firstDayIndex + daysInMonth;
    const remainingCells = (totalRendered % 7 === 0) ? 0 : 7 - (totalRendered % 7);
    for (let j = 1; j <= remainingCells; j++) {
      gridHtml += `
        <div class="cal-day cal-day-inactive">
          <span class="cal-date-number">${j}</span>
        </div>
      `;
    }

    gridHtml += `</div>`;
    container.innerHTML = gridHtml;
    UI.initIcons();
    this.attachDayClicks();
  },

  attachDayClicks() {
    document.querySelectorAll('.cal-day:not(.cal-day-inactive)').forEach(dayEl => {
      dayEl.addEventListener('click', () => {
        const dateStr = dayEl.dataset.date;
        Calendar.showDayModal(dateStr);
      });
    });

    document.querySelectorAll('.cal-event[data-req-id]').forEach(ev => {
      ev.addEventListener('click', (e) => {
        e.stopPropagation();
        const reqId = ev.dataset.reqId;
        const req = Storage.getItemById(STORAGE_KEYS.LEAVE_REQUESTS, reqId);
        if (req) {
          const detailModal = document.getElementById('leave-detail-modal');
          if (detailModal) {
            document.getElementById('modal-req-title').textContent = `Leave Request: ${req.id}`;
            document.getElementById('modal-req-body').innerHTML = `
              <div style="margin-bottom: 16px;">
                <span class="font-bold text-base">${req.employeeName} - ${req.leaveTypeName}</span>
                <div class="text-xs text-muted">Status: ${req.status} | Dates: ${UI.formatDateRange(req.startDate, req.endDate)} (${req.days} days)</div>
              </div>
              <p class="text-sm text-muted">Reason: ${req.reason || 'Not specified'}</p>
            `;
            UI.openModal('leave-detail-modal');
          }
        }
      });
    });
  },

  showDayModal(dateStr) {
    const holidays = Storage.get(STORAGE_KEYS.HOLIDAYS, []);
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    const calendarEvents = Storage.get(STORAGE_KEYS.CALENDAR_EVENTS, []);
    const source = this.mode === 'team' && calendarEvents.length > 0 ? calendarEvents : requests;
    const dayHolidays = holidays.filter(h => h.date === dateStr);
    const dayLeaves = source.filter(r => 
      r.status !== 'Cancelled' && r.status !== 'Rejected' &&
      dateStr >= r.startDate && dateStr <= r.endDate
    );

    let modal = document.getElementById('day-detail-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'day-detail-modal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }

    let itemsHtml = '';
    if (dayHolidays.length === 0 && dayLeaves.length === 0) {
      itemsHtml = `<p class="text-muted text-sm">No scheduled company holidays or leaves for this day.</p>`;
    } else {
      dayHolidays.forEach(h => {
        itemsHtml += `
          <div style="padding: 10px 14px; background: var(--color-warning-bg); border-left: 3px solid var(--color-warning); border-radius: var(--radius-sm); margin-bottom: 8px;">
            <strong style="color: var(--color-warning-text); font-size: 13px;">Company Holiday: ${h.name}</strong>
            <div class="text-xs text-muted">${h.type} Holiday</div>
          </div>
        `;
      });
      dayLeaves.forEach(l => {
        itemsHtml += `
          <div style="padding: 10px 14px; background: var(--color-surface-hover); border-left: 3px solid var(--color-primary); border-radius: var(--radius-sm); margin-bottom: 8px;">
            <div style="display: flex; justify-content: space-between;">
              <strong style="font-size: 13px;">${l.employeeName}</strong>
              ${UI.renderStatusBadge(l.status)}
            </div>
            <div class="text-xs text-muted" style="margin-top: 3px;">${l.leaveTypeName} (${l.days} days) - ${l.reason || ''}</div>
          </div>
        `;
      });
    }

    modal.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <h3 class="font-bold text-base">Schedule for ${UI.formatDate(dateStr)}</h3>
          <button class="btn-icon" data-close-modal><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          ${itemsHtml}
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" data-close-modal>Close</button>
          <a href="apply-leave.html" class="btn btn-primary">Apply Leave For This Date</a>
        </div>
      </div>
    `;

    UI.openModal('day-detail-modal');
    modal.querySelectorAll('[data-close-modal]').forEach(b => {
      b.addEventListener('click', () => UI.closeModal('day-detail-modal'));
    });
    UI.initIcons();
  },

  setupEvents() {
    const prevBtn = document.getElementById('cal-prev-btn');
    const nextBtn = document.getElementById('cal-next-btn');
    const todayBtn = document.getElementById('cal-today-btn');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.render();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.render();
      });
    }
    if (todayBtn) {
      todayBtn.addEventListener('click', () => {
        this.currentDate = new Date();
        this.render();
      });
    }
  }
};
