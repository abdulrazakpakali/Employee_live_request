/**
 * auth.js - Authentication, Role-Based Redirects & RBAC Helpers backed by Express API
 */

const Auth = {
  getDashboardUrl(role) {
    const r = (role || (this.getCurrentUser() && this.getCurrentUser().role) || 'Employee').toLowerCase();
    if (r === 'admin') return 'admin-dashboard.html';
    if (r === 'manager') return 'manager-dashboard.html';
    return 'employee-dashboard.html';
  },

  getCurrentUser() {
    return Storage.get(STORAGE_KEYS.CURRENT_USER, null);
  },

  setCurrentUser(user) {
    Storage._writeLocal(STORAGE_KEYS.CURRENT_USER, user);
    Storage._authenticated = Boolean(user);
    window.dispatchEvent(new CustomEvent('auth:user_changed', { detail: user }));
  },

  isLoggedIn() {
    const user = this.getCurrentUser();
    if (!user) return false;
    if (Storage._backendOnline) {
      return Boolean(Storage._authenticated && ApiClient.getSessionToken());
    }
    return true;
  },

  switchRole(roleName) {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', '/api/auth/switch-role', { role: roleName });
      if (res.ok && res.data && res.data.user) {
        ApiClient.setSessionToken(res.data.token || '');
        this.setCurrentUser(res.data.user);
        Storage.hydrateFromBackend();
        return res.data.user;
      }
      return null;
    }

    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const targetUser = employees.find(e => e.role.toLowerCase() === roleName.toLowerCase());
    if (targetUser) {
      this.setCurrentUser(targetUser);
      return targetUser;
    }
    return null;
  },

  login(email, password) {
    if (Storage._backendOnline) {
      const res = ApiClient.requestSync('POST', '/api/auth/login', { email, password });
      if (res.ok && res.data && res.data.success) {
        ApiClient.setSessionToken(res.data.token || '');
        this.setCurrentUser(res.data.user);
        Storage.hydrateFromBackend();
        return {
          success: true,
          user: res.data.user,
          redirectUrl: this.getDashboardUrl(res.data.user.role)
        };
      }
      return {
        success: false,
        message: (res.data && res.data.message) || 'Invalid credentials.'
      };
    }

    const employees = Storage.get(STORAGE_KEYS.EMPLOYEES, []);
    const normalized = email.trim().toLowerCase();
    let user = employees.find(e => e.email.toLowerCase() === normalized);
    if (!user && normalized.includes('admin')) {
      user = employees.find(e => e.role === 'Admin');
    } else if (!user && normalized.includes('manager')) {
      user = employees.find(e => e.role === 'Manager');
    }
    if (user) {
      this.setCurrentUser(user);
      return { success: true, user, redirectUrl: this.getDashboardUrl(user.role) };
    }
    return { success: false, message: 'Invalid email or password.' };
  },

  logout() {
    if (Storage._backendOnline) {
      ApiClient.requestSync('POST', '/api/auth/logout', {
        token: ApiClient.getSessionToken()
      });
      ApiClient.setSessionToken('');
    }
    Storage.remove(STORAGE_KEYS.CURRENT_USER);
    Storage._authenticated = false;
    window.location.href = 'login.html';
  },

  hasRole(...roles) {
    const user = this.getCurrentUser();
    if (!user) return false;
    return roles.includes(user.role);
  }
};
