/**
 * main.js - Core UI helpers, Toasts, Modals, CSV Exporter, and Lucide initializers
 */

const UI = {
  // Initialize icons safely with Lucide CDN
  initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  // Toast Notification System
  toast(title, message = '', type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle-2';
    if (type === 'warning') iconName = 'alert-triangle';
    if (type === 'danger') iconName = 'alert-circle';

    toast.innerHTML = `
      <div class="toast-icon">
        <i data-lucide="${iconName}"></i>
      </div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        ${message ? `<div class="toast-message">${message}</div>` : ''}
      </div>
      <button class="toast-close" aria-label="Close">&times;</button>
    `;

    container.appendChild(toast);
    this.initIcons();

    const closeBtn = toast.querySelector('.toast-close');
    const removeToast = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    };

    closeBtn.addEventListener('click', removeToast);
    setTimeout(removeToast, duration);
  },

  // Modal Dialogs
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('show');
      document.body.style.overflow = 'hidden';
      this.initIcons();
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('show');
      document.body.style.overflow = '';
    }
  },

  setupModalClosers() {
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal(modal.id);
        }
      });
      const closeBtns = modal.querySelectorAll('[data-close-modal]');
      closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.closeModal(modal.id);
        });
      });
    });
  },

  // Date Formatters
  formatDate(dateString) {
    if (!dateString) return '-';
    try {
      const parts = dateString.split('-');
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      }
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateString;
    }
  },

  formatDateRange(startDate, endDate) {
    if (!startDate) return '-';
    if (!endDate || startDate === endDate) {
      return this.formatDate(startDate);
    }
    return `${this.formatDate(startDate)} - ${this.formatDate(endDate)}`;
  },

  // Render Status Badge
  renderStatusBadge(status) {
    const s = (status || 'pending').toLowerCase();
    let badgeClass = 'badge-pending';
    let label = 'Pending';

    if (s === 'approved') {
      badgeClass = 'badge-approved';
      label = 'Approved';
    } else if (s === 'rejected') {
      badgeClass = 'badge-rejected';
      label = 'Rejected';
    } else if (s === 'cancelled') {
      badgeClass = 'badge-cancelled';
      label = 'Cancelled';
    }

    return `<span class="badge ${badgeClass}"><span class="badge-dot"></span>${label}</span>`;
  },

  // CSV Exporter
  exportToCSV(filename, rows) {
    if (!rows || !rows.length) {
      UI.toast('No Data', 'There is no data to export.', 'warning');
      return;
    }

    const separator = ',';
    const keys = Object.keys(rows[0]);
    const csvContent =
      keys.join(separator) +
      '\n' +
      rows.map(row => {
        return keys.map(k => {
          let cell = row[k] === null || row[k] === undefined ? '' : row[k].toString();
          cell = cell.replace(/"/g, '""');
          if (cell.search(/("|,|\n)/g) >= 0) {
            cell = `"${cell}"`;
          }
          return cell;
        }).join(separator);
      }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      UI.toast('Export Complete', `${filename} downloaded successfully.`, 'success');
    }
  },

  // Setup Theme
  initTheme() {
    const settings = Storage.get(STORAGE_KEYS.SETTINGS, {});
    const currentTheme = settings.theme || 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    const settings = Storage.get(STORAGE_KEYS.SETTINGS, {}) || {};
    settings.theme = newTheme;
    Storage._writeLocal(STORAGE_KEYS.SETTINGS, settings);
    if (Storage._backendOnline && typeof ApiClient !== 'undefined') {
      ApiClient.requestSync('PUT', '/api/auth/preferences', { theme: newTheme });
    }
    UI.toast('Theme Changed', `Switched to ${newTheme} mode.`, 'info');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  UI.initTheme();
  UI.setupModalClosers();
  UI.initIcons();
});
