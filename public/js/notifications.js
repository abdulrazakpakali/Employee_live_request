/**
 * notifications.js - Demonstration Notifications Center
 */

const NotificationsCenter = {
  currentFilter: 'all',

  init() {
    this.render();
    this.setupEvents();
  },

  render() {
    const listContainer = document.getElementById('notifications-list');
    if (!listContainer) return;

    const notifications = Storage.get(STORAGE_KEYS.NOTIFICATIONS, []);
    let filtered = notifications;

    if (this.currentFilter === 'unread') {
      filtered = notifications.filter(n => !n.isRead);
    }

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="bell-off"></i></div>
          <div class="empty-state-title">No notifications</div>
          <div class="empty-state-desc">You have no notifications matching this view.</div>
        </div>
      `;
      UI.initIcons();
      return;
    }

    listContainer.innerHTML = filtered.map(n => {
      let icon = 'bell';
      let iconColor = 'var(--color-primary)';
      let borderLeft = 'var(--color-primary)';

      if (n.type === 'leave_approved') { icon = 'check-circle-2'; iconColor = 'var(--color-success)'; borderLeft = 'var(--color-success)'; }
      if (n.type === 'leave_rejected') { icon = 'x-circle'; iconColor = 'var(--color-danger)'; borderLeft = 'var(--color-danger)'; }
      if (n.type === 'staffing_shortage') { icon = 'alert-triangle'; iconColor = 'var(--color-warning)'; borderLeft = 'var(--color-warning)'; }

      return `
        <div class="card" style="margin-bottom: 12px; border-left: 4px solid ${borderLeft}; ${!n.isRead ? 'background: #FAFDFE;' : ''}">
          <div class="card-body" style="padding: 16px 20px; display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;">
            <div style="display: flex; gap: 14px; align-items: flex-start;">
              <div style="color: ${iconColor}; margin-top: 2px;">
                <i data-lucide="${icon}"></i>
              </div>
              <div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <strong class="font-semibold text-sm">${n.title}</strong>
                  ${!n.isRead ? '<span class="badge badge-primary text-xs" style="font-size: 10px;">New</span>' : ''}
                </div>
                <p class="text-sm text-muted" style="margin-top: 3px;">${n.message}</p>
                <div class="text-xs text-muted" style="margin-top: 6px; font-size: 11px;">${n.date}</div>
              </div>
            </div>
            <div>
              ${!n.isRead ? `
                <button class="btn btn-secondary btn-sm btn-mark-read" data-notif-id="${n.id}">
                  Mark Read
                </button>
              ` : `
                <span class="text-xs text-muted">Read</span>
              `}
            </div>
          </div>
        </div>
      `;
    }).join('');

    UI.initIcons();
    this.attachItemEvents();
  },

  attachItemEvents() {
    document.querySelectorAll('.btn-mark-read').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.notifId;
        Storage.updateItem(STORAGE_KEYS.NOTIFICATIONS, id, { isRead: true });
        this.render();
        Navigation.init(); // Refresh bell badge
      });
    });
  },

  setupEvents() {
    document.querySelectorAll('.notif-filter-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        document.querySelectorAll('.notif-filter-tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.filter;
        this.render();
      });
    });

    const markAllBtn = document.getElementById('btn-mark-all-read');
    if (markAllBtn) {
      markAllBtn.addEventListener('click', () => {
        const notifications = Storage.get(STORAGE_KEYS.NOTIFICATIONS, []);
        const updated = notifications.map(n => ({ ...n, isRead: true }));
        Storage.set(STORAGE_KEYS.NOTIFICATIONS, updated);
        UI.toast('Updated', 'All notifications marked as read.', 'success');
        this.render();
        Navigation.init();
      });
    }
  }
};
