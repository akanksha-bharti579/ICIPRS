// ===========================
// ICIPRS – User Dashboard Logic
// ===========================

let currentUser = null;
let userIssues = [];

// Init Dashboard
document.addEventListener('DOMContentLoaded', () => {
  currentUser = AuthService.requireAuth('user');
  if (!currentUser) return; // Will redirect

  // Setup UI
  setupUserInfo();
  loadData();
  setupCharts();
  renderDashboard();

  // Setup notif count
  updateNotifCount();
});

// Setup User Info in UI
function setupUserInfo() {
  const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0,2);
  document.getElementById('sidebarName').textContent = currentUser.name;
  document.getElementById('sidebarAvatar').textContent = initials;
  document.getElementById('topbarAvatar').textContent = initials;
  document.getElementById('welcomeName').textContent = currentUser.name.split(' ')[0];
  
  // Profile pre-fill
  if (document.getElementById('profileNameInput')) {
    document.getElementById('profileNameInput').value = currentUser.name;
    document.getElementById('profileEmail').value = currentUser.email;
    document.getElementById('profileAvatar').textContent = initials;
    document.getElementById('profileName').textContent = currentUser.name;
  }
}

function loadData() {
  userIssues = IssueStore.getByRole(currentUser);
}

// ===========================
// Navigation & Sidebar
// ===========================
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function showPage(pageId, linkEl = null) {
  // Update links
  if (linkEl) {
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    linkEl.classList.add('active');
  } else {
    document.querySelectorAll('.sidebar-link').forEach(l => {
      l.classList.remove('active');
      if (l.dataset.page === pageId) l.classList.add('active');
    });
  }

  // Update Title
  const titles = {
    'dashboard': 'Dashboard',
    'my-issues': 'My Issues',
    'raise-issue': 'Report Issue',
    'notifications': 'Notifications',
    'profile': 'My Profile'
  };
  document.getElementById('pageTitle').textContent = titles[pageId] || 'Dashboard';

  // Toggle sections
  document.querySelectorAll('.page-section').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${pageId}`).classList.remove('hidden');

  // Page specific logic
  if (pageId === 'dashboard') {
    loadData();
    renderDashboard();
    updateCharts();
  } else if (pageId === 'my-issues') {
    loadData();
    renderMyIssues();
  } else if (pageId === 'notifications') {
    renderNotifs();
  }

  // Close sidebar on mobile
  if (window.innerWidth <= 1024) document.getElementById('sidebar').classList.remove('open');
}

// ===========================
// Dashboard Overview
// ===========================
let statusChartObj = null;
let trendChartObj = null;

function renderDashboard() {
  const total = userIssues.length;
  const pending = userIssues.filter(i => i.status === 'pending').length;
  const progress = userIssues.filter(i => ['assigned', 'in-progress'].includes(i.status)).length;
  const resolved = userIssues.filter(i => ['resolved', 'closed'].includes(i.status)).length;

  document.getElementById('issueCountBadge').textContent = total;
  
  animateCount(document.getElementById('statTotal'), total);
  animateCount(document.getElementById('statPending'), pending);
  animateCount(document.getElementById('statProgress'), progress);
  animateCount(document.getElementById('statResolved'), resolved);

  // Recent issues (max 3)
  const grid = document.getElementById('recentIssuesGrid');
  grid.innerHTML = '';
  // Sort by date desc
  const recent = [...userIssues].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3);
  
  if (recent.length === 0) {
    grid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;">No issues reported yet.</div>`;
    return;
  }

  recent.forEach(issue => {
    grid.appendChild(createIssueCard(issue));
  });
}

function setupCharts() {
  const ctxStatus = document.getElementById('statusChart');
  const ctxTrend = document.getElementById('trendChart');
  if(!ctxStatus || !ctxTrend) return;

  Chart.defaults.color = 'rgba(255,255,255,0.6)';
  Chart.defaults.font.family = "'Inter', sans-serif";

  statusChartObj = new Chart(ctxStatus, {
    type: 'doughnut',
    data: {
      labels: ['Pending', 'In Progress', 'Resolved'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: ['#d97706', '#0ea5e9', '#059669'],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '75%',
      plugins: { legend: { position: 'bottom' } }
    }
  });

  trendChartObj = new Chart(ctxTrend, {
    type: 'bar',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      datasets: [{
        label: 'Issues Reported',
        data: [0, 0, 0, 0, 0, 0, 0],
        backgroundColor: 'rgba(37,99,235,0.8)',
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { stepSize: 1 } },
        x: { grid: { display: false } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function updateCharts() {
  if (!statusChartObj) return;
  const pending = userIssues.filter(i => i.status === 'pending').length;
  const progress = userIssues.filter(i => ['assigned', 'in-progress'].includes(i.status)).length;
  const resolved = userIssues.filter(i => ['resolved', 'closed'].includes(i.status)).length;

  statusChartObj.data.datasets[0].data = [pending, progress, resolved];
  statusChartObj.update();

  // Mock trend data based on total count
  const trendData = [0,0,0,0,0,0,0];
  userIssues.forEach(iss => {
    const day = new Date(iss.createdAt).getDay();
    const idx = day === 0 ? 6 : day - 1; // Mon=0, Sun=6
    trendData[idx]++;
  });
  trendChartObj.data.datasets[0].data = trendData;
  trendChartObj.update();
}

// ===========================
// My Issues View
// ===========================
let currentFilter = 'all';

function setFilter(btn, filter) {
  document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = filter;
  filterIssues();
}

function filterIssues() {
  const query = document.getElementById('issueSearchInput').value.toLowerCase();
  const grid = document.getElementById('myIssuesGrid');
  grid.innerHTML = '';

  let filtered = userIssues;
  
  if (currentFilter !== 'all') {
    if (currentFilter === 'pending') filtered = filtered.filter(i => i.status === 'pending');
    else if (currentFilter === 'assigned') filtered = filtered.filter(i => i.status === 'assigned');
    else if (currentFilter === 'in-progress') filtered = filtered.filter(i => i.status === 'in-progress');
    else if (currentFilter === 'resolved') filtered = filtered.filter(i => ['resolved', 'closed'].includes(i.status));
  }

  if (query) {
    filtered = filtered.filter(i => 
      i.title.toLowerCase().includes(query) || 
      i.id.toLowerCase().includes(query) ||
      i.location.toLowerCase().includes(query)
    );
  }

  // Sort desc
  filtered.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;text-align:center;padding:3rem;">No issues found matching criteria.</div>`;
    return;
  }

  filtered.forEach(issue => {
    grid.appendChild(createIssueCard(issue));
  });
}

function renderMyIssues() {
  filterIssues();
}

function createIssueCard(issue) {
  const div = document.createElement('div');
  const cat = CATEGORIES[issue.category] || CATEGORIES.other;
  const pri = PRIORITIES[issue.priority] || PRIORITIES.low;
  const sla = getSLAStatus(issue.createdAt, issue.priority);
  
  div.className = `issue-card priority-${issue.priority}`;
  div.onclick = () => openIssueModal(issue);
  
  let techHtml = '';
  if (issue.assignedTo) {
    techHtml = `<div class="issue-meta-item" title="Assigned Tech"><span>👨‍🔧</span> ${issue.assignedTo}</div>`;
  }

  div.innerHTML = `
    <div class="issue-card-header">
      <div style="display:flex;gap:0.75rem;">
        <div class="category-icon ${cat.cssClass}">${cat.icon}</div>
        <div>
          <div style="font-size:0.72rem;color:var(--clr-text-faint);margin-bottom:0.1rem;font-weight:700;">${issue.id}</div>
          <div class="issue-card-title">${truncate(issue.title, 55)}</div>
        </div>
      </div>
    </div>
    <div class="issue-card-meta">
      ${makeBadge('status', issue.status)}
      ${makeBadge('priority', issue.priority)}
    </div>
    <div class="issue-card-desc">${truncate(issue.description, 90)}</div>
    <div class="issue-card-footer">
      <div class="issue-meta-item"><span>🕒</span> ${formatDate(issue.createdAt)}</div>
      ${techHtml}
    </div>
  `;
  return div;
}

// ===========================
// Raise Issue Form Wizard
// ===========================
let formStep = 1;
const issueData = {
  title: '',
  description: '',
  location: '',
  room: '',
  category: '',
  priority: '',
  images: []
};

function nextStep(step) {
  // Validate Step 1
  if (step === 1) {
    issueData.title = document.getElementById('issueTitle').value.trim();
    issueData.description = document.getElementById('issueDesc').value.trim();
    issueData.location = document.getElementById('issueLocation').value.trim();
    issueData.room = document.getElementById('issueRoom').value.trim();

    document.getElementById('titleErr').classList.add('hidden');
    document.getElementById('descErr').classList.add('hidden');

    let valid = true;
    if (issueData.title.length < 5) { document.getElementById('titleErr').classList.remove('hidden'); valid = false; }
    if (issueData.description.length < 10) { document.getElementById('descErr').classList.remove('hidden'); valid = false; }
    if (!valid) return;
  }
  
  // Validate Step 2
  if (step === 2) {
    document.getElementById('catErr').classList.add('hidden');
    document.getElementById('priErr').classList.add('hidden');
    let valid = true;
    if (!issueData.category) { document.getElementById('catErr').classList.remove('hidden'); valid = false; }
    if (!issueData.priority) { document.getElementById('priErr').classList.remove('hidden'); valid = false; }
    if (!valid) return;
  }

  // Before step 4 render preview
  if (step === 3) {
    renderIssuePreview();
  }

  // Move forward
  document.getElementById(`step${step}`).classList.remove('active');
  document.getElementById(`step${step+1}`).classList.add('active');
  
  // Update UI headers
  const stepsEl = document.querySelectorAll('.progress-step');
  stepsEl[step-1].classList.remove('active');
  stepsEl[step-1].classList.add('done');
  document.getElementById(`conn${step}`).classList.add('done');
  stepsEl[step].classList.add('active');
}

function prevStep(step) {
  document.getElementById(`step${step}`).classList.remove('active');
  document.getElementById(`step${step-1}`).classList.add('active');
  
  const stepsEl = document.querySelectorAll('.progress-step');
  stepsEl[step-1].classList.remove('active');
  stepsEl[step-2].classList.add('active');
  stepsEl[step-2].classList.remove('done');
  document.getElementById(`conn${step-1}`).classList.remove('done');
}

function selectCategory(el) {
  document.querySelectorAll('.category-option').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  issueData.category = el.dataset.cat;
}

function selectPriority(el) {
  document.querySelectorAll('.priority-option').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  issueData.priority = el.dataset.pri;
}

function detectLocation() {
  const el = document.getElementById('geoText');
  el.textContent = "Detecting your location via GPS...";
  el.className = "location-text location-loading";
  
  // Mock GPS
  setTimeout(() => {
    const loc = "Main Academic Block, Near Lab 3";
    el.innerHTML = `Found: <span style="color:#fff">${loc}</span>`;
    el.className = "location-text location-detected";
    document.getElementById('issueLocation').value = "Main Academic Block";
    document.getElementById('issueRoom').value = "Near Lab 3";
  }, 1500);
}

// Image handling
function handleFiles(input) {
  if (input.files && input.files[0]) {
    const grid = document.getElementById('previewGrid');
    Array.from(input.files).slice(0, 3 - issueData.images.length).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const id = Date.now() + Math.random();
        issueData.images.push({ id, data: e.target.result });
        updatePreviewGrid();
      };
      reader.readAsDataURL(file);
    });
  }
}

function updatePreviewGrid() {
  const grid = document.getElementById('previewGrid');
  grid.innerHTML = '';
  issueData.images.forEach((img, idx) => {
    grid.innerHTML += `
      <div class="image-preview-item">
        <img src="${img.data}" alt="upload"/>
        <button class="image-preview-remove" onclick="removeImage(${idx})">✕</button>
      </div>
    `;
  });
}

function removeImage(idx) {
  issueData.images.splice(idx, 1);
  updatePreviewGrid();
}

const dropArea = document.getElementById('uploadArea');
if(dropArea){
  dropArea.addEventListener('dragover', e => { e.preventDefault(); dropArea.classList.add('dragover'); });
  dropArea.addEventListener('dragleave', e => { dropArea.classList.remove('dragover'); });
  dropArea.addEventListener('drop', e => {
    e.preventDefault();
    dropArea.classList.remove('dragover');
    const input = document.getElementById('imageInput');
    input.files = e.dataTransfer.files;
    handleFiles(input);
  });
}

function renderIssuePreview() {
  const cat = CATEGORIES[issueData.category];
  const pri = PRIORITIES[issueData.priority];
  const locStr = [issueData.location, issueData.room].filter(Boolean).join(', ') || 'Not specified';
  
  let imgHtml = '';
  if (issueData.images.length > 0) {
    imgHtml = `<div style="display:flex;gap:10px;margin-top:1rem;">` + 
      issueData.images.map(img => `<img src="${img.data}" style="width:60px;height:60px;border-radius:6px;object-fit:cover;"/>`).join('') +
    `</div>`;
  }

  document.getElementById('issuePreview').innerHTML = `
    <div style="padding:1.25rem;">
      <h4 style="font-size:1.1rem;margin-bottom:0.5rem;font-weight:700;">${issueData.title}</h4>
      <p style="font-size:0.88rem;color:var(--clr-text-muted);margin-bottom:1rem;">${issueData.description}</p>
      
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem;">
        <div>
          <span style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;">Category</span>
          <div style="font-weight:600;font-size:0.88rem;display:flex;align-items:center;gap:5px;">
            ${cat.icon} ${cat.label}
          </div>
        </div>
        <div>
          <span style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;">Priority</span>
          <div style="font-weight:600;font-size:0.88rem;">
            ${makeBadge('priority', issueData.priority)}
          </div>
        </div>
      </div>
      <div>
        <span style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;">Location</span>
        <div style="font-weight:600;font-size:0.88rem;">📍 ${locStr}</div>
      </div>
      ${imgHtml}
    </div>
  `;
}

function submitIssue() {
  const btn = document.getElementById('submitIssueBtn');
  btn.innerHTML = '<span class="spinner"></span> Processing...';
  btn.disabled = true;

  setTimeout(() => {
    const locStr = [issueData.location, issueData.room].filter(Boolean).join(', ');
    const newIssue = {
      id: genId(),
      title: issueData.title,
      description: issueData.description,
      location: locStr,
      category: issueData.category,
      priority: issueData.priority,
      status: 'pending',
      reportedBy: currentUser.name,
      assignedTo: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      images: issueData.images.map(i => i.data), // In real DB this would be URLs
      comments: []
    };

    IssueStore.add(newIssue);
    NotifStore.add(`Issue reported successfully: ${newIssue.id}`, currentUser.email);
    
    showToast('Issue reported successfully!', 'success');
    
    // Reset form
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  }, 1200);
}

// ===========================
// Modal View
// ===========================
function openIssueModal(issue) {
  const cat = CATEGORIES[issue.category];
  document.getElementById('modalTitle').textContent = `Issue ${issue.id}`;
  
  const techStr = issue.assignedTo ? `👨‍🔧 Assigned to: <strong>${issue.assignedTo}</strong>` : '⏳ Awaiting assignment';
  
  let commentsHtml = '<div class="text-muted text-sm">No updates yet.</div>';
  if (issue.comments && issue.comments.length > 0) {
    commentsHtml = '<div class="activity-timeline">' + issue.comments.map(c => `
      <div class="activity-item">
        <div style="font-weight:700;font-size:0.8rem;margin-bottom:0.1rem;">${c.author}</div>
        <div class="activity-message">${c.text}</div>
        <div class="activity-time">${formatFullDate(c.time)}</div>
      </div>
    `).join('') + '</div>';
  }

  let imgHtml = '';
  if (issue.images && issue.images.length > 0) {
    imgHtml = `<div style="margin:1rem 0;"><span style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;margin-bottom:0.5rem;display:block;">Evidence</span>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">` + 
      issue.images.map(img => `<a href="${img}" target="_blank"><img src="${img}" style="width:80px;height:80px;border-radius:6px;object-fit:cover;border:1px solid var(--clr-border);"/></a>`).join('') +
    `</div></div>`;
  }

  document.getElementById('modalBody').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1.5rem;">
      <h3 style="font-family:var(--font-display);font-size:1.4rem;font-weight:700;line-height:1.2;">${issue.title}</h3>
    </div>
    
    <div style="display:flex;gap:0.75rem;margin-bottom:1.25rem;">
      ${makeBadge('status', issue.status)}
      ${makeBadge('priority', issue.priority)}
      <span class="badge" style="background:var(--clr-surface);border:1px solid var(--clr-border);">${cat.icon} ${cat.label}</span>
      <span class="badge" style="background:var(--clr-surface);border:1px solid var(--clr-border);">🕒 ${formatDate(issue.createdAt)}</span>
    </div>

    <div style="padding:1rem;background:rgba(255,255,255,0.03);border:1px solid var(--clr-border);border-radius:var(--radius-md);margin-bottom:1.5rem;">
      <div style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;margin-bottom:0.4rem;">Description</div>
      <p style="font-size:0.9rem;color:var(--clr-text-muted);line-height:1.6;">${issue.description}</p>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.5rem;">
      <div>
        <div style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;margin-bottom:0.4rem;">Location Location</div>
        <div style="font-weight:600;font-size:0.9rem;">📍 ${issue.location}</div>
      </div>
      <div>
        <div style="font-size:0.75rem;color:var(--clr-text-faint);text-transform:uppercase;margin-bottom:0.4rem;">Technician</div>
        <div style="font-size:0.9rem;">${techStr}</div>
      </div>
    </div>

    ${imgHtml}

    <div style="margin-top:2rem;">
      <h4 style="font-size:1rem;font-weight:700;margin-bottom:1rem;border-bottom:1px solid var(--clr-border);padding-bottom:0.5rem;">Activity & Updates</h4>
      ${commentsHtml}
    </div>
    
    ${issue.status === 'resolved' ? `
      <div style="margin-top:2rem;padding:1.25rem;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:var(--radius-md);text-align:center;">
        <h4 style="color:var(--clr-success);margin-bottom:0.5rem;">Issue Resolved</h4>
        <p style="font-size:0.85rem;color:var(--clr-text-muted);margin-bottom:1rem;">The technician has marked this issue as resolved. Please verify.</p>
        <button class="btn btn-success" onclick="closeIssue('${issue.id}')">Verify & Close Ticket</button>
      </div>
    ` : ''}
  `;

  document.getElementById('issueModal').classList.remove('hidden');
}

function closeIssueModal(e) {
  if (e && e.target !== document.getElementById('issueModal') && !e.target.classList.contains('modal-close')) return;
  document.getElementById('issueModal').classList.add('hidden');
}

function closeIssue(id) {
  IssueStore.update(id, { status: 'closed' });
  showToast('Ticket permanently closed.', 'success');
  closeIssueModal();
  loadData();
  if (!document.getElementById('page-my-issues').classList.contains('hidden')) renderMyIssues();
  else renderDashboard();
}

// ===========================
// Notifications & Profile
// ===========================
function updateNotifCount() {
  const unread = NotifStore.getUnread().length;
  const badge = document.getElementById('notifCountBadge');
  const dot = document.getElementById('topbarNotifDot');
  if (unread > 0) {
    badge.textContent = unread;
    badge.style.display = 'inline-block';
    dot.style.display = 'block';
  } else {
    badge.style.display = 'none';
    dot.style.display = 'none';
  }
}

function renderNotifs() {
  const notifs = NotifStore.getAll();
  const list = document.getElementById('notifList');
  list.innerHTML = '';
  
  if (notifs.length === 0) {
    list.innerHTML = '<div class="text-muted" style="padding:2rem;">No notifications found.</div>';
    return;
  }

  notifs.forEach(n => {
    const d = document.createElement('div');
    d.className = `notif-item ${!n.read ? 'unread' : ''}`;
    d.innerHTML = `
      <div class="notif-item-avatar">🔔</div>
      <div class="notif-item-content">
        <div class="notif-item-msg">${n.message}</div>
        <div class="notif-item-time">${formatDate(n.createdAt)}</div>
      </div>
      ${!n.read ? '<div class="notif-unread-dot"></div>' : ''}
    `;
    list.appendChild(d);
  });
}

function markAllRead() {
  NotifStore.markAllRead();
  updateNotifCount();
  renderNotifs();
  showToast('All notifications marked as read');
}

function saveProfile() {
  const newName = document.getElementById('profileNameInput').value;
  currentUser.name = newName;
  AuthService.login(currentUser); // Update store
  setupUserInfo();
  showToast('Profile updated successfully', 'success');
}
