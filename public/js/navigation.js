/**
 * navigation.js - Role-Specific Sidebar, Header, Route Protection & Collapsible Layout
 */

const Navigation = {
  // Route-level RBAC permissions for every page in the application
  routePermissions: {
    'employee-dashboard': ['Employee', 'Manager', 'Admin'],
    'apply-leave': ['Employee', 'Manager', 'Admin'],
    'my-requests': ['Employee', 'Manager', 'Admin'],
    'leave-history': ['Employee', 'Manager', 'Admin'],
    'leave-calendar': ['Employee', 'Manager', 'Admin'],
    'team-calendar': ['Employee', 'Manager', 'Admin'],
    'my-schedule': ['Employee', 'Manager', 'Admin'],
    'leave-details': ['Employee', 'Manager', 'Admin'],
    'notifications': ['Employee', 'Manager', 'Admin'],
    'profile': ['Employee', 'Manager', 'Admin'],
    'settings': ['Employee', 'Manager', 'Admin'],
    'help': ['Employee', 'Manager', 'Admin'],
    'leave-dashboard': ['Employee', 'Manager', 'Admin'],

    // Manager & Admin routes
    'manager-dashboard': ['Manager', 'Admin'],
    'team-members': ['Manager', 'Admin'],
    'team-requests': ['Manager', 'Admin'],
    'leave-approvals': ['Manager', 'Admin'],
    'workforce-availability': ['Manager', 'Admin'],
    'department-availability': ['Manager', 'Admin'],
    'work-schedules': ['Manager', 'Admin'],
    'employee-profile': ['Manager', 'Admin'],

    // Admin-only routes
    'admin-dashboard': ['Admin'],
    'employees': ['Admin'],
    'employee-form': ['Admin'],
    'managers': ['Admin'],
    'departments': ['Admin'],
    'leave-types': ['Admin'],
    'holidays': ['Admin'],
    'leave-policies': ['Admin'],
    'reports': ['Admin'],
    'audit-logs': ['Admin']
  },

  // Separate sidebar definitions strictly per role
  menusByRole: {
    Employee: [
      {
        group: 'Overview',
        links: [
          { id: 'overview', title: 'Employee Dashboard', url: 'employee-dashboard.html', icon: 'layout-dashboard' }
        ]
      },
      {
        group: 'Leave & Time Off',
        links: [
          { id: 'apply-leave', title: 'Apply for Leave', url: 'apply-leave.html', icon: 'plus-circle' },
          { id: 'my-requests', title: 'My Leave Requests', url: 'my-requests.html', icon: 'file-text' },
          { id: 'leave-history', title: 'Leave History', url: 'leave-history.html', icon: 'history' },
          { id: 'leave-calendar', title: 'Leave Calendar', url: 'leave-calendar.html', icon: 'calendar' },
          { id: 'team-calendar', title: 'Team Calendar', url: 'team-calendar.html', icon: 'calendar-range' },
          { id: 'my-schedule', title: 'My Work Schedule', url: 'my-schedule.html', icon: 'clock-8' }
        ]
      },
      {
        group: 'Account',
        links: [
          { id: 'profile', title: 'My Profile', url: 'profile.html', icon: 'user' },
          { id: 'settings', title: 'Settings', url: 'settings.html', icon: 'settings' },
          { id: 'help', title: 'Help Centre', url: 'help.html', icon: 'help-circle' }
        ]
      }
    ],

    Manager: [
      {
        group: 'Manager Workspace',
        links: [
          { id: 'manager-dashboard', title: 'Manager Dashboard', url: 'manager-dashboard.html', icon: 'briefcase' },
          { id: 'team-members', title: 'Team Members', url: 'team-members.html', icon: 'users' },
          { id: 'leave-approvals', title: 'Leave Approvals', url: 'leave-approvals.html', icon: 'check-square', badgeKey: 'pendingApprovals' },
          { id: 'team-requests', title: 'Team Leave Requests', url: 'team-requests.html', icon: 'clipboard-list' }
        ]
      },
      {
        group: 'Team Planning',
        links: [
          { id: 'team-calendar', title: 'Team Calendar', url: 'team-calendar.html', icon: 'calendar-range' },
          { id: 'workforce-availability', title: 'Workforce Availability', url: 'workforce-availability.html', icon: 'users-round' },
          { id: 'department-availability', title: 'Department Availability', url: 'department-availability.html', icon: 'building-2' },
          { id: 'work-schedules', title: 'Work Schedules', url: 'work-schedules.html', icon: 'clock-8' }
        ]
      },
      {
        group: 'My Leave',
        links: [
          { id: 'leave-history', title: 'Leave History', url: 'leave-history.html', icon: 'history' },
          { id: 'my-requests', title: 'My Leave Requests', url: 'my-requests.html', icon: 'file-text' }
        ]
      },
      {
        group: 'Account',
        links: [
          { id: 'profile', title: 'My Profile', url: 'profile.html', icon: 'user' },
          { id: 'settings', title: 'Settings', url: 'settings.html', icon: 'settings' },
          { id: 'help', title: 'Help Centre', url: 'help.html', icon: 'help-circle' }
        ]
      }
    ],

    Admin: [
      {
        group: 'Executive',
        links: [
          { id: 'admin-dashboard', title: 'Admin Dashboard', url: 'admin-dashboard.html', icon: 'shield-check' }
        ]
      },
      {
        group: 'Organization & People',
        links: [
          { id: 'employees', title: 'Employee Management', url: 'employees.html', icon: 'contact' },
          { id: 'managers', title: 'Manager Management', url: 'managers.html', icon: 'user-cog' },
          { id: 'departments', title: 'Departments', url: 'departments.html', icon: 'network' }
        ]
      },
      {
        group: 'Leave Administration',
        links: [
          { id: 'leave-types', title: 'Leave Types', url: 'leave-types.html', icon: 'sliders' },
          { id: 'leave-approvals', title: 'Leave Approvals', url: 'leave-approvals.html', icon: 'check-square', badgeKey: 'pendingApprovals' },
          { id: 'holidays', title: 'Holidays', url: 'holidays.html', icon: 'party-popper' },
          { id: 'leave-policies', title: 'Leave Policies', url: 'leave-policies.html', icon: 'shield' }
        ]
      },
      {
        group: 'Workforce & Analytics',
        links: [
          { id: 'workforce-availability', title: 'Workforce Availability', url: 'workforce-availability.html', icon: 'users-round' },
          { id: 'team-calendar', title: 'Team Calendar', url: 'team-calendar.html', icon: 'calendar-range' },
          { id: 'work-schedules', title: 'Work Schedules', url: 'work-schedules.html', icon: 'clock-8' },
          { id: 'leave-history', title: 'Leave History', url: 'leave-history.html', icon: 'history' },
          { id: 'reports', title: 'Reports & Analytics', url: 'reports.html', icon: 'bar-chart-3' },
          { id: 'audit-logs', title: 'Audit Logs', url: 'audit-logs.html', icon: 'file-search' }
        ]
      },
      {
        group: 'Account',
        links: [
          { id: 'profile', title: 'My Profile', url: 'profile.html', icon: 'user' },
          { id: 'settings', title: 'Settings', url: 'settings.html', icon: 'settings' },
          { id: 'help', title: 'Help Centre', url: 'help.html', icon: 'help-circle' }
        ]
      }
    ]
  },

  init(options = {}) {
    if (!Auth.isLoggedIn()) {
      window.location.replace('login.html');
      return false;
    }

    const activePage = options.activePage || this.detectActivePage();
    const currentUser = Auth.getCurrentUser();
    const pageKey = this.detectPageKey();
    const allowedRoles = options.allowedRoles || this.routePermissions[pageKey];

    // Frontend RBAC route guard
    if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
      this.renderSidebar(activePage);
      this.renderHeader();
      this.setupEvents();
      this.renderAccessDenied(currentUser, allowedRoles);
      return false;
    }

    // Restore collapsed sidebar preference on desktop
    const layoutEl = document.querySelector('.app-layout');
    if (layoutEl && localStorage.getItem('elwp_sidebar_collapsed') === 'true') {
      layoutEl.classList.add('sidebar-collapsed');
    }

    this.renderSidebar(activePage);
    this.renderHeader();
    this.setupEvents();
    UI.initIcons();
    return true;
  },

  detectPageKey() {
    const path = window.location.pathname;
    const page = path.split('/').pop().replace('.html', '');
    return page || 'employee-dashboard';
  },

  detectActivePage() {
    const key = this.detectPageKey();
    if (key === 'employee-dashboard') return 'overview';
    return key;
  },

  renderAccessDenied(currentUser, allowedRoles) {
    const main = document.querySelector('.page-container');
    const homeUrl = Auth.getDashboardUrl(currentUser.role);
    if (main) {
      main.innerHTML = `
        <div class="card" style="max-width: 560px; margin: 48px auto; text-align: center; padding: 36px 28px;">
          <div style="width: 60px; height: 60px; border-radius: 50%; background: var(--color-danger-bg); color: var(--color-danger); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
            <i data-lucide="shield-alert" style="width: 30px; height: 30px;"></i>
          </div>
          <h1 style="font-size: 22px; font-weight: 800; color: var(--color-text); margin-bottom: 8px;">403 — Access Restricted</h1>
          <p class="text-sm text-muted" style="margin-bottom: 20px;">
            Your current role (<strong>${currentUser.role}</strong>) does not have permission to view this page.
            Required role: <strong>${allowedRoles.join(' or ')}</strong>.
          </p>
          <a href="${homeUrl}" class="btn btn-primary">
            <i data-lucide="arrow-left"></i> Return to ${currentUser.role} Dashboard
          </a>
        </div>
      `;
      UI.initIcons();
    }
  },

  getPendingApprovalCount(currentUser) {
    const requests = Storage.get(STORAGE_KEYS.LEAVE_REQUESTS, []);
    if (currentUser.role === 'Manager') {
      const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
      const teamIds = new Set(employees.filter(e => e.managerId === currentUser.id).map(e => e.id));
      return requests.filter(
        r =>
          r.status === 'Pending' &&
          r.employeeId !== currentUser.id &&
          (teamIds.has(r.employeeId) || r.approverId === currentUser.id)
      ).length;
    }
    if (currentUser.role === 'Admin') {
      return requests.filter(r => r.status === 'Pending').length;
    }
    return 0;
  },

  renderSidebar(activePage) {
    const sidebarContainer = document.getElementById('app-sidebar');
    if (!sidebarContainer) return;

    const currentUser = Auth.getCurrentUser();
    const userRole = currentUser ? currentUser.role : 'Employee';
    const menuGroups = this.menusByRole[userRole] || this.menusByRole.Employee;
    const pendingCount = this.getPendingApprovalCount(currentUser);
    const homeUrl = Auth.getDashboardUrl(userRole);

    let navHtml = '';
    menuGroups.forEach(group => {
      navHtml += `
        <div class="nav-group">
          <div class="nav-group-title">${group.group}</div>
          <ul class="nav-list">
            ${group.links
              .map(link => {
                const isActive = link.id === activePage || link.url === activePage;
                let badgeHtml = '';
                if (link.badgeKey === 'pendingApprovals' && pendingCount > 0) {
                  badgeHtml = `<span class="nav-badge">${pendingCount}</span>`;
                }
                return `
                  <li class="nav-item">
                    <a href="${link.url}" class="nav-link ${isActive ? 'active' : ''}" title="${link.title}">
                      <i data-lucide="${link.icon}"></i>
                      <span>${link.title}</span>
                      ${badgeHtml}
                    </a>
                  </li>
                `;
              })
              .join('')}
          </ul>
        </div>
      `;
    });

    sidebarContainer.className = 'app-sidebar';
    sidebarContainer.innerHTML = `
      <div class="sidebar-header">
        <a href="${homeUrl}" class="brand-logo">
          <div class="brand-icon-box">
            <i data-lucide="layers"></i>
          </div>
          <div class="brand-title">
            <span class="brand-name">ApexWorkforce</span>
            <span class="brand-subtitle">${userRole} Portal</span>
          </div>
        </a>
        <button class="sidebar-close-btn" id="sidebar-close-btn" aria-label="Close sidebar">
          <i data-lucide="x"></i>
        </button>
      </div>

      <div class="sidebar-content">
        ${navHtml}
      </div>

      <div class="sidebar-footer">
        <div class="demo-account-switcher">
          <div class="demo-role-badge">
            <span>Role Access</span>
            <span class="badge ${userRole === 'Admin' ? 'badge-success' : userRole === 'Manager' ? 'badge-warning' : 'badge-primary'} text-xs">${userRole}</span>
          </div>
          <button class="btn btn-secondary btn-sm" id="sidebar-reset-btn" style="width: 100%; font-size: 11px;">
            <i data-lucide="refresh-cw" style="width: 13px; height: 13px;"></i> Reset Demo Data
          </button>
        </div>
      </div>
    `;

    if (!document.getElementById('sidebar-overlay')) {
      const overlay = document.createElement('div');
      overlay.id = 'sidebar-overlay';
      overlay.className = 'sidebar-overlay';
      document.body.appendChild(overlay);
    }
  },

  renderHeader() {
    const headerContainer = document.getElementById('app-header');
    if (!headerContainer) return;

    const currentUser = Auth.getCurrentUser();
    const notifications = (Storage.get(STORAGE_KEYS.NOTIFICATIONS, []) || []).filter(
      n => n.recipientId === currentUser.id
    );
    const unreadCount = notifications.filter(n => !n.isRead).length;

    headerContainer.className = 'app-header';
    headerContainer.innerHTML = `
      <div class="header-left">
        <button class="sidebar-toggle-btn" id="sidebar-toggle-btn" aria-label="Toggle navigation" title="Collapse / Expand Sidebar">
          <i data-lucide="menu"></i>
        </button>
        <div class="header-search">
          <i data-lucide="search"></i>
          <input type="text" id="global-search-input" placeholder="Search leave requests, dates, reasons..." autocomplete="off">
        </div>
      </div>

      <div class="header-right">
        <div class="role-switch-container" title="Switch demo role to test RBAC permissions">
          <span class="role-switch-label">
            <i data-lucide="user-check" style="width: 14px; height: 14px;"></i> Role:
          </span>
          <select id="header-role-select" class="role-select">
            <option value="Employee" ${currentUser.role === 'Employee' ? 'selected' : ''}>Employee (Sarah)</option>
            <option value="Manager" ${currentUser.role === 'Manager' ? 'selected' : ''}>Manager (Michael)</option>
            <option value="Admin" ${currentUser.role === 'Admin' ? 'selected' : ''}>Admin (David)</option>
          </select>
        </div>

        <button class="header-action-btn" id="theme-toggle-btn" title="Toggle Light / Dark mode">
          <i data-lucide="moon"></i>
        </button>

        <div class="dropdown-wrapper" id="notif-dropdown-wrapper">
          <button class="header-action-btn" id="notif-dropdown-btn" title="Notifications">
            <i data-lucide="bell"></i>
            ${unreadCount > 0 ? '<span class="notification-indicator"></span>' : ''}
          </button>
          <div class="dropdown-menu" id="notif-menu" style="width: 340px;">
            <div style="padding: 12px 16px; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center;">
              <span class="font-bold text-sm">Notifications (${unreadCount} new)</span>
              <a href="notifications.html" class="text-xs text-muted">View All</a>
            </div>
            <div style="max-height: 280px; overflow-y: auto;">
              ${
                notifications.length === 0
                  ? '<div style="padding: 16px;" class="text-xs text-muted">No notifications yet.</div>'
                  : notifications
                      .slice(0, 4)
                      .map(
                        n => `
                        <div style="padding: 12px 16px; border-bottom: 1px solid var(--color-border-light); ${!n.isRead ? 'background: var(--color-primary-light);' : ''}">
                          <div class="font-semibold text-xs" style="color: var(--color-text);">${n.title}</div>
                          <div class="text-xs text-muted" style="margin-top: 2px;">${n.message}</div>
                          <div class="text-xs text-muted" style="margin-top: 4px; font-size: 10px;">${n.date}</div>
                        </div>
                      `
                      )
                      .join('')
              }
            </div>
            <div style="padding: 10px 16px; text-align: center; border-top: 1px solid var(--color-border); background: var(--color-surface-hover);">
              <a href="notifications.html" class="btn btn-outline btn-sm" style="width: 100%;">All Notifications</a>
            </div>
          </div>
        </div>

        <div class="dropdown-wrapper" id="user-dropdown-wrapper">
          <button class="user-profile-btn" id="user-dropdown-btn">
            <div class="user-avatar">${currentUser.avatar || 'U'}</div>
            <div class="user-info">
              <div class="user-name">${currentUser.name}</div>
              <div class="user-role">${currentUser.jobTitle || currentUser.role}</div>
            </div>
            <i data-lucide="chevron-down" style="width: 16px; height: 16px; color: var(--color-text-secondary);"></i>
          </button>

          <div class="dropdown-menu" id="user-menu" style="right: 0;">
            <div style="padding: 14px 16px; border-bottom: 1px solid var(--color-border);">
              <div class="font-bold text-sm">${currentUser.name}</div>
              <div class="text-xs text-muted">${currentUser.email}</div>
              <div style="margin-top: 6px;">
                <span class="badge badge-primary text-xs">${currentUser.role}</span>
                <span class="text-xs text-muted" style="margin-left: 6px;">${currentUser.departmentName || ''}</span>
              </div>
            </div>
            <div style="padding: 6px 0;">
              <a href="profile.html" class="nav-link" style="padding: 8px 16px;">
                <i data-lucide="user"></i> My Profile
              </a>
              <a href="settings.html" class="nav-link" style="padding: 8px 16px;">
                <i data-lucide="settings"></i> Settings
              </a>
              <a href="help.html" class="nav-link" style="padding: 8px 16px;">
                <i data-lucide="help-circle"></i> Help Centre
              </a>
            </div>
            <div style="padding: 6px 16px; border-top: 1px solid var(--color-border);">
              <button class="btn btn-danger-outline btn-sm" id="header-logout-btn" style="width: 100%;">
                <i data-lucide="log-out"></i> Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  setupEvents() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');
    const sidebar = document.getElementById('app-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const layoutEl = document.querySelector('.app-layout');

    const toggleMobileSidebar = show => {
      if (sidebar) sidebar.classList.toggle('show', show);
      if (overlay) overlay.classList.toggle('active', show);
    };

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (window.innerWidth <= 992) {
          toggleMobileSidebar(true);
        } else if (layoutEl) {
          const isCollapsed = layoutEl.classList.toggle('sidebar-collapsed');
          localStorage.setItem('elwp_sidebar_collapsed', String(isCollapsed));
        }
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => toggleMobileSidebar(false));
    }
    if (overlay) {
      overlay.addEventListener('click', () => toggleMobileSidebar(false));
    }

    const roleSelect = document.getElementById('header-role-select');
    if (roleSelect) {
      roleSelect.addEventListener('change', e => {
        const newRole = e.target.value;
        const user = Auth.switchRole(newRole);
        if (user) {
          UI.toast('Role Switched', `Signed in as ${user.name} (${newRole}). Redirecting...`, 'success');
          setTimeout(() => {
            window.location.href = Auth.getDashboardUrl(newRole);
          }, 350);
        }
      });
    }

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => UI.toggleTheme());
    }

    const resetBtn = document.getElementById('sidebar-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Reset all demonstration data to default initial state?')) {
          Storage.resetDemoData();
          UI.toast('Demo Reset', 'Default demo data has been restored.', 'success');
          setTimeout(() => window.location.reload(), 450);
        }
      });
    }

    this.setupDropdown('notif-dropdown-btn', 'notif-dropdown-wrapper');
    this.setupDropdown('user-dropdown-btn', 'user-dropdown-wrapper');

    const logoutBtn = document.getElementById('header-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => Auth.logout());
    }

    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          const query = encodeURIComponent(searchInput.value.trim());
          window.location.href = `leave-history.html?q=${query}`;
        }
      });
    }
  },

  setupDropdown(btnId, wrapperId) {
    const btn = document.getElementById(btnId);
    const wrapper = document.getElementById(wrapperId);
    if (!btn || !wrapper) return;

    btn.addEventListener('click', e => {
      e.stopPropagation();
      document.querySelectorAll('.dropdown-wrapper').forEach(w => {
        if (w !== wrapper) w.classList.remove('active');
      });
      wrapper.classList.toggle('active');
    });

    document.addEventListener('click', e => {
      if (!wrapper.contains(e.target)) {
        wrapper.classList.remove('active');
      }
    });
  }
};
