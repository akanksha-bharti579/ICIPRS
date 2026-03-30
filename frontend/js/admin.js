// ===========================
// ICIPRS – Admin Dashboard Logic
// ===========================

let currentAdmin = null;
let allIssues = [];
let technicians = [];

// Init Admin Dashboard
document.addEventListener('DOMContentLoaded', () => {
  currentAdmin = AuthService.requireAuth('admin');
  if (!currentAdmin) return;

  technicians = TechnicianStore.getAll();
  loadData();
  setupSidebar();
  renderDashboard();
  renderTable();
  setupCharts();
  renderPredictions();
});

function loadData() {
  allIssues = IssueStore.getByRole(currentAdmin);
}

// Sidebar Setup
function setupSidebar() {
  const initials = currentAdmin.name.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0,2);
  document.getElementById('sidebarName').textContent = currentAdmin.name;
  document.getElementById('sidebarAvatar').textContent = initials;
  document.getElementById('topbarAvatar').textContent = initials;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function showPage(pageId, linkEl = null) {
  if (linkEl) {
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    linkEl.classList.add('active');
  } else {
    document.querySelectorAll('.sidebar-link').forEach(l => {
      l.classList.remove('active');
      if (l.dataset.page === pageId) l.classList.add('active');
    });
  }

  const titles = {
    'dashboard': 'Overview',
    'all-issues': 'All Issues',
    'kanban': 'Kanban Board',
    'technicians': 'Technicians',
    'analytics': 'Analytics',
    'predictions': 'AI Predictions'
  };
  document.getElementById('pageTitle').textContent = titles[pageId] || 'Command Center';

  document.querySelectorAll('.page-section').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${pageId}`).classList.remove('hidden');

  if (pageId === 'dashboard') { loadData(); renderDashboard(); }
  if (pageId === 'all-issues') { loadData(); renderTable(); }
  if (pageId === 'kanban') { loadData(); renderKanban(); }
  if (pageId === 'analytics') { loadData(); setupCharts(); }
  if (pageId === 'technicians') { renderTechnicians(); }

  if (window.innerWidth <= 1024) document.getElementById('sidebar').classList.remove('open');
}

// ===========================
// Dashboard Overview
// ===========================
function renderDashboard() {
  const total = allIssues.length;
  const pending = allIssues.filter(i => i.status === 'pending').length;
  const resolvedCount = allIssues.filter(i => ['resolved', 'closed'].includes(i.status)).length;
  
  let overdue = 0;
  allIssues.forEach(i => {
    if(!['resolved','closed'].includes(i.status)){
      const sla = getSLAStatus(i.createdAt, i.priority);
      if(sla.class === 'sla-overdue') overdue++;
    }
  });

  const rate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

  document.getElementById('pendingBadge').textContent = pending;
  if(pending === 0) document.getElementById('pendingBadge').style.display = 'none';
  else document.getElementById('pendingBadge').style.display = 'inline-block';

  animateCount(document.getElementById('statTotal'), total);
  animateCount(document.getElementById('statPending'), pending);
  animateCount(document.getElementById('statOverdue'), overdue);
  document.getElementById('statRate').textContent = rate + '%';

  // Critical Grid
  const grid = document.getElementById('criticalIssuesGrid');
  grid.innerHTML = '';
  const critical = allIssues
    .filter(i => !['resolved','closed'].includes(i.status))
    .sort((a,b) => getPriorityWeight(b.priority) - getPriorityWeight(a.priority))
    .slice(0, 4);

  if (critical.length === 0) {
    grid.innerHTML = '<div class="text-muted" style="grid-column:1/-1;">No critical open issues. Good job!</div>';
    return;
  }

  critical.forEach(issue => {
    grid.appendChild(createAdminIssueCard(issue));
  });
}

function getPriorityWeight(p) {
  const w = { critical: 4, high: 3, medium: 2, low: 1 };
  return w[p] || 0;
}

function createAdminIssueCard(issue) {
  const cat = CATEGORIES[issue.category] || CATEGORIES.other;
  const sla = getSLAStatus(issue.createdAt, issue.priority);
  const div = document.createElement('div');
  div.className = `issue-card priority-${issue.priority}`;
  
  let actHtml = '';
  if (issue.status === 'pending') {
    actHtml = `<button class="btn btn-sm btn-primary" onclick="openAssignModal('${issue.id}')">Assign Tech</button>`;
  } else {
    actHtml = `<span class="badge ${STATUSES[issue.status].badge}">${STATUSES[issue.status].label}</span>`;
  }

  div.innerHTML = `
    <div class="issue-card-header">
      <div style="display:flex;gap:0.75rem;">
        <div class="category-icon ${cat.cssClass}">${cat.icon}</div>
        <div>
          <div style="font-size:0.75rem;font-weight:700;color:var(--clr-text-faint);">${issue.id}</div>
          <div class="issue-card-title">${truncate(issue.title, 60)}</div>
        </div>
      </div>
    </div>
    <div class="issue-card-desc" style="margin-bottom:0.75rem;">📍 ${issue.location}</div>
    <div class="issue-card-footer">
      <div class="${sla.class}">⏱ ${sla.text}</div>
      ${actHtml}
    </div>
  `;
  return div;
}

// ===========================
// All Issues Table
// ===========================
let currentFilter = 'all';

function setAdminFilter(btn, filter) {
  document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = filter;
  filterAdminIssues();
}

function filterAdminIssues() {
  const query = document.getElementById('adminSearchInput').value.toLowerCase();
  let filtered = allIssues;

  if (currentFilter === 'pending') filtered = filtered.filter(i => i.status === 'pending');
  if (currentFilter === 'assigned') filtered = filtered.filter(i => i.status === 'assigned' || i.status === 'in-progress');
  if (currentFilter === 'critical') filtered = filtered.filter(i => i.priority === 'critical');

  if (query) {
    filtered = filtered.filter(i => 
      i.title.toLowerCase().includes(query) || 
      i.id.toLowerCase().includes(query) ||
      i.location.toLowerCase().includes(query) ||
      i.reportedBy.toLowerCase().includes(query)
    );
  }

  filtered.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  renderTableData(filtered);
}

function renderTable() {
  filterAdminIssues();
}

function renderTableData(issues) {
  const tbody = document.getElementById('issuesTableBody');
  tbody.innerHTML = '';

  if (issues.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding:3rem;">No issues found.</td></tr>`;
    return;
  }

  issues.forEach(issue => {
    const cat = CATEGORIES[issue.category] || CATEGORIES.other;
    const stat = STATUSES[issue.status] || STATUSES.pending;
    const sla = getSLAStatus(issue.createdAt, issue.priority);
    const tr = document.createElement('tr');
    
    let btnHtml = '';
    if (issue.status === 'pending') {
      btnHtml = `<button class="btn btn-sm btn-outline" style="padding:0.25rem 0.5rem;" onclick="openAssignModal('${issue.id}')">Assign</button>`;
    } else {
      btnHtml = `<button class="btn btn-sm btn-ghost" style="padding:0.25rem 0.5rem;" onclick="openAssignModal('${issue.id}')">Reassign</button>`;
    }

    tr.innerHTML = `
      <td style="font-weight:600;color:var(--clr-text-muted);">${issue.id}</td>
      <td>
        <div style="font-weight:600;margin-bottom:0.2rem;">${truncate(issue.title, 40)}</div>
        <div style="font-size:0.75rem;color:var(--clr-text-faint);">📍 ${issue.location} • By ${issue.reportedBy}</div>
      </td>
      <td><span style="display:flex;align-items:center;gap:5px;">${cat.icon} ${cat.label}</span></td>
      <td>${makeBadge('priority', issue.priority)}</td>
      <td>${makeBadge('status', issue.status)}</td>
      <td>${issue.assignedTo ? `<div style="display:flex;align-items:center;gap:5px;"><span style="font-size:1rem;">👨‍🔧</span> ${issue.assignedTo.split(' ')[0]}</div>` : '<span class="text-muted">–</span>'}</td>
      <td class="${sla.class}" style="font-weight:700;font-size:0.75rem;">${sla.text}</td>
      <td>${btnHtml}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ===========================
// Assign Tech Modal
// ===========================
let selectedIssueIdForAssign = null;
let selectedTechIdForAssign = null;

function openAssignModal(issueId) {
  const issue = IssueStore.getById(issueId);
  if (!issue) return;
  
  selectedIssueIdForAssign = issueId;
  selectedTechIdForAssign = null;
  document.getElementById('confirmAssignBtn').disabled = true;

  document.getElementById('assignIssueTitle').innerHTML = `
    <strong>Assigning to:</strong> ${issue.title}<br>
    <span style="font-size:0.75rem;">📍 ${issue.location} • Category: ${CATEGORIES[issue.category]?.label || 'Other'}</span>
  `;

  const list = document.getElementById('techSelectionList');
  list.innerHTML = '';

  // Sort techs based on specialty match and workload
  const sortedTechs = [...technicians].sort((a,b) => {
    const aMatch = a.specialty.includes(issue.category) ? -1 : 1;
    const bMatch = b.specialty.includes(issue.category) ? -1 : 1;
    if (aMatch !== bMatch) return aMatch - bMatch;
    return a.workload - b.workload;
  });

  sortedTechs.forEach(tech => {
    const isMatch = tech.specialty.includes(issue.category);
    let workStr = 'Low';
    let workClass = 'workload-low';
    if(tech.workload >= 3) { workStr = 'High'; workClass = 'workload-high'; }
    else if(tech.workload === 2) { workStr = 'Medium'; workClass = 'workload-medium'; }

    const item = document.createElement('div');
    item.className = 'technician-option';
    item.dataset.tid = tech.id;
    item.dataset.name = tech.name;
    item.onclick = () => selectTechForAssign(item);
    
    item.innerHTML = `
      <div class="tech-avatar">${tech.name.charAt(0)}</div>
      <div class="tech-info">
        <div class="tech-name">${tech.name} ${isMatch ? '<span style="color:var(--clr-success);font-size:0.8rem;margin-left:5px;">✓ Recommended</span>' : ''}</div>
        <div class="tech-dept">${tech.dept}</div>
      </div>
      <div class="tech-workload ${workClass}">
        <span>${workStr} Workload (${tech.workload})</span>
        <div class="workload-bar"><div class="workload-fill" style="width:${(tech.workload/4)*100}%"></div></div>
      </div>
    `;
    list.appendChild(item);
  });

  document.getElementById('assignModal').classList.remove('hidden');
}

function selectTechForAssign(el) {
  document.querySelectorAll('.technician-option').forEach(n => n.classList.remove('selected'));
  el.classList.add('selected');
  selectedTechIdForAssign = el.dataset;
  document.getElementById('confirmAssignBtn').disabled = false;
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('assignModal') && !e.target.classList.contains('modal-close')) return;
  document.getElementById('assignModal').classList.add('hidden');
}

function confirmAssignment() {
  if (!selectedIssueIdForAssign || !selectedTechIdForAssign) return;
  
  const btn = document.getElementById('confirmAssignBtn');
  btn.innerHTML = '<span class="spinner"></span> Assigning...';
  
  setTimeout(() => {
    const update = {
      assignedTo: selectedTechIdForAssign.name,
      status: 'assigned'
    };
    
    IssueStore.update(selectedIssueIdForAssign, update);
    // Notif mock
    NotifStore.add(`You've been assigned a new issue: ${selectedIssueIdForAssign}`, 'tech');

    showToast(`Assigned to ${selectedTechIdForAssign.name} successfully`, 'success');
    closeModal();
    loadData();
    renderDashboard();
    renderTable();
    if (!document.getElementById('page-kanban').classList.contains('hidden')) renderKanban();
  }, 800);
}

// ===========================
// Kanban Board
// ===========================
function renderKanban() {
  const cols = [
    { id: 'pending', title: 'Pending' },
    { id: 'assigned', title: 'Assigned' },
    { id: 'in-progress', title: 'In Progress' },
    { id: 'resolved', title: 'Resolved' },
    { id: 'closed', title: 'Closed' }
  ];

  const board = document.getElementById('kanbanBoard');
  board.innerHTML = '';

  cols.forEach(col => {
    const cIssues = allIssues.filter(i => i.status === col.id);
    const colDiv = document.createElement('div');
    colDiv.className = 'kanban-col';
    
    let itemsHtml = cIssues.map(iss => {
      const cat = CATEGORIES[iss.category] || CATEGORIES.other;
      return `
        <div class="kanban-issue-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
            <span class="badge ${PRIORITIES[iss.priority].badge}" style="font-size:0.65rem;padding:2px 5px;">${iss.priority}</span>
            <span style="font-size:0.7rem;color:var(--clr-text-faint);">${iss.id}</span>
          </div>
          <div class="kanban-issue-title">${truncate(iss.title, 35)}</div>
          <div class="kanban-issue-meta">
            ${cat.icon} ${cat.label}<br>
            ${iss.assignedTo ? `👨‍🔧 ${iss.assignedTo.split(' ')[0]}` : '<span style="color:var(--clr-warning)">Unassigned</span>'}
          </div>
        </div>
      `;
    }).join('');

    colDiv.innerHTML = `
      <div class="kanban-col-header">
        <span class="kanban-col-title">${col.title}</span>
        <span class="kanban-col-count">${cIssues.length}</span>
      </div>
      <div class="kanban-col-body">${itemsHtml}</div>
    `;
    board.appendChild(colDiv);
  });
}

// ===========================
// Analytics Charts
// ===========================
let catChartObj = null;
let timeChartObj = null;
let techChartObj = null;

function setupCharts() {
  // Check if canvas exists
  if(!document.getElementById('catChart')) return;
  Chart.defaults.color = 'rgba(255,255,255,0.6)';
  Chart.defaults.font.family = "'Inter', sans-serif";

  // Category Distribution
  if(catChartObj) catChartObj.destroy();
  const ctxCat = document.getElementById('catChart');
  const catCounts = {};
  allIssues.forEach(i => {
    catCounts[i.category] = (catCounts[i.category] || 0) + 1;
  });
  
  catChartObj = new Chart(ctxCat, {
    type: 'polarArea',
    data: {
      labels: Object.keys(catCounts).map(k => CATEGORIES[k]?.label || k),
      datasets: [{
        data: Object.values(catCounts),
        backgroundColor: [
          'rgba(59,130,246,0.6)', 'rgba(245,158,11,0.6)', 'rgba(16,185,129,0.6)', 
          'rgba(239,68,68,0.6)', 'rgba(168,85,247,0.6)', 'rgba(34,211,238,0.6)'
        ],
        borderWidth: 1,
        borderColor: 'rgba(8,11,20,1)'
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // Time Trend
  if(timeChartObj) timeChartObj.destroy();
  const ctxTime = document.getElementById('timeChart');
  timeChartObj = new Chart(ctxTime, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        label: 'Avg Resolution Time (hrs)',
        data: [24, 22, 18, 15, 12, 8],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16,185,129,0.1)',
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } }
    }
  });

  // Tech Performance
  if(techChartObj) techChartObj.destroy();
  const ctxTech = document.getElementById('techChart');
  techChartObj = new Chart(ctxTech, {
    type: 'bar',
    data: {
      labels: technicians.map(t => t.name.split(' ')[0]),
      datasets: [{
        label: 'Tasks Completed',
        data: [12, 19, 8, 15, 6],
        backgroundColor: 'rgba(2,132,199,0.8)',
        borderRadius: 4
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } }
    }
  });
}

// ===========================
// Predictions
// ===========================
function renderPredictions() {
  const highDiv = document.getElementById('predictionListHigh');
  const medDiv = document.getElementById('predictionListMedium');
  if(!highDiv || !medDiv) return;

  const predsHigh = [
    { prob: 87, probClass: 'prob-high', title: 'Network Drop expected in Library', detail: 'Recurring pattern detected specifically around 2 PM end-of-month. Suggested action: Pre-reboot routers.', fill: 'fill-high' },
    { prob: 75, probClass: 'prob-high', title: 'AC Failure in LH-3', detail: 'Based on runtime hours and historical breakdown frequency of Carrier AC models in summer.', fill: 'fill-high' },
  ];

  const predsMed = [
    { prob: 60, probClass: 'prob-medium', title: 'Plumbing leak in Hostel B', detail: 'Pattern match: 60 days since last seal replacement. Usage spikes detected.', fill: 'fill-medium' },
    { prob: 45, probClass: 'prob-medium', title: 'Printer Toner Expiry (Admin Block)', detail: 'Page count estimation nearing maximum capacity threshold.', fill: 'fill-medium' },
  ];

  highDiv.innerHTML = predsHigh.map(p => createPredictionHTML(p)).join('');
  medDiv.innerHTML = predsMed.map(p => createPredictionHTML(p)).join('');

  // Animate bars on next tick
  setTimeout(() => {
    document.querySelectorAll('.prediction-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.w + '%';
    });
  }, 100);
}

function createPredictionHTML(p) {
  return `
    <div class="prediction-item" style="margin-bottom:0.75rem;">
      <div class="prediction-prob ${p.probClass}">${p.prob}%</div>
      <div class="prediction-info">
        <div class="prediction-issue-title">${p.title}</div>
        <div class="prediction-issue-detail">${p.detail}</div>
      </div>
      <div class="prediction-bar-wrap">
        <div class="prediction-bar">
          <div class="prediction-bar-fill ${p.fill}" style="width:0%;" data-w="${p.prob}"></div>
        </div>
      </div>
      <div style="margin-left:1rem;">
        <button class="btn btn-sm btn-ghost" onclick="showToast('Alert logged','info')" title="Acknowledge">✅</button>
      </div>
    </div>
  `;
}

// ===========================
// Technicians Directory
// ===========================
function renderTechnicians() {
  const grid = document.getElementById('techGrid');
  grid.innerHTML = '';

  technicians.forEach(tech => {
    let specHtml = tech.specialty.map(s => {
      const c = CATEGORIES[s] || CATEGORIES.other;
      return `<span class="badge" style="background:${c.cssClass};border:1px solid var(--clr-border);">${c.icon} ${c.label}</span>`;
    }).join('');

    grid.innerHTML += `
      <div class="card card-glass" style="display:flex;flex-direction:column;gap:1.25rem;">
        <div style="display:flex;align-items:center;gap:1rem;">
          <div class="avatar" style="width:56px;height:56px;font-size:1.5rem;background:var(--grad-primary);">${tech.name.charAt(0)}</div>
          <div>
            <h4 style="font-size:1.1rem;margin-bottom:0.2rem;">${tech.name}</h4>
            <div style="font-size:0.8rem;color:var(--clr-text-muted);">${tech.dept} • ${tech.email}</div>
          </div>
        </div>
        <div>
          <div style="font-size:0.75rem;text-transform:uppercase;color:var(--clr-text-faint);margin-bottom:0.4rem;font-weight:700;">Specialties</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">${specHtml}</div>
        </div>
        <div style="margin-top:auto;">
          <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.4rem;color:var(--clr-text-muted);">
            <span>Active Workload</span>
            <span style="font-weight:700;">${tech.workload} tasks</span>
          </div>
          <div class="workload-bar" style="width:100%;">
            <div class="workload-fill ${tech.workload >= 3 ? 'bg-danger' : 'bg-success'}" style="width:${(tech.workload/4)*100}%;background:var(${tech.workload >= 3 ? '--clr-danger' : '--clr-success'});"></div>
          </div>
        </div>
        <button class="btn btn-outline btn-full" onclick="showToast('Message feature coming soon.')">Contact</button>
      </div>
    `;
  });
}
