// ===========================
// ICIPRS – Utility Functions
// ===========================

// Toast Notification System
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = {
    success: '✅',
    error:   '❌',
    info:    'ℹ️',
    warning: '⚠️'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span style="font-size:1rem;">${icons[type]}</span>
    <span style="flex:1;color:var(--clr-text);">${message}</span>
    <button onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--clr-text-muted);cursor:pointer;font-size:1rem;padding:0;line-height:1;">×</button>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

// Format date
function formatDate(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);

  if (mins < 1)   return 'Just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Format full date
function formatFullDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// SLA Timer Calculator
function getSLAStatus(createdAt, priority) {
  const slaHours = { low: 72, medium: 24, high: 8, critical: 2 };
  const limit = slaHours[priority] || 24;
  const elapsed = (Date.now() - new Date(createdAt)) / 3600000;
  const remaining = limit - elapsed;

  if (remaining <= 0) {
    return { class: 'sla-overdue', text: 'OVERDUE', percent: 100 };
  }
  if (remaining <= limit * 0.25) {
    const h = Math.floor(remaining);
    const m = Math.floor((remaining - h) * 60);
    return { class: 'sla-warning', text: `${h}h ${m}m`, percent: ((limit - remaining) / limit) * 100 };
  }
  const h = Math.floor(remaining);
  const m = Math.floor((remaining - h) * 60);
  return { class: 'sla-ok', text: `${h}h ${m}m`, percent: ((limit - remaining) / limit) * 100 };
}

// Category config
const CATEGORIES = {
  network:     { label: 'Network/WiFi', icon: '📡', cssClass: 'cat-network' },
  electricity: { label: 'Electricity',  icon: '⚡', cssClass: 'cat-electricity' },
  water:       { label: 'Water/Plumbing', icon: '💧', cssClass: 'cat-water' },
  maintenance: { label: 'Maintenance',  icon: '🔧', cssClass: 'cat-maintenance' },
  security:    { label: 'Security',     icon: '🔒', cssClass: 'cat-security' },
  cleanliness: { label: 'Cleanliness',  icon: '🧹', cssClass: 'cat-cleanliness' },
  other:       { label: 'Other',        icon: '📋', cssClass: 'cat-other' }
};

// Priority config
const PRIORITIES = {
  low:      { label: 'Low',      color: 'var(--priority-low)',    badge: 'badge-low'      },
  medium:   { label: 'Medium',   color: 'var(--priority-medium)', badge: 'badge-medium'   },
  high:     { label: 'High',     color: 'var(--priority-high)',   badge: 'badge-high'     },
  critical: { label: 'Critical', color: 'var(--priority-critical)', badge: 'badge-critical'}
};

// Status config
const STATUSES = {
  pending:    { label: 'Pending',     badge: 'badge-pending',  dot: '#d97706' },
  assigned:   { label: 'Assigned',    badge: 'badge-assigned', dot: '#2563eb' },
  'in-progress': { label: 'In Progress', badge: 'badge-progress', dot: '#0ea5e9' },
  resolved:   { label: 'Resolved',    badge: 'badge-resolved', dot: '#059669' },
  closed:     { label: 'Closed',      badge: 'badge-closed',   dot: '#64748b' }
};

// Build badge HTML
function makeBadge(type, value) {
  const map = type === 'status' ? STATUSES : (type === 'priority' ? PRIORITIES : {});
  const cfg = map[value] || { label: value, badge: '' };
  return `<span class="badge ${cfg.badge}">${cfg.label}</span>`;
}

// Animate number counting
function animateCount(el, target, duration = 1500) {
  const start = 0;
  const step = target / (duration / 16);
  let current = start;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      el.textContent = target;
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(current);
    }
  }, 16);
}

// Truncate text
function truncate(str, max = 80) {
  return str.length > max ? str.slice(0, max) + '…' : str;
}

// Generate unique ID
function genId() {
  return 'ISS-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2,5).toUpperCase();
}

// Debounce
function debounce(fn, delay = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}
