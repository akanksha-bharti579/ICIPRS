// ===========================
// ICIPRS – Technician Dashboard Logic
// ===========================

let currentTech = null;
let techIssues = [];

// Init Tech Dashboard
document.addEventListener('DOMContentLoaded', () => {
  currentTech = AuthService.requireAuth('technician');
  if (!currentTech) return;

  setupSidebar();
  loadData();
  renderDashboard();
});

function loadData() {
  techIssues = IssueStore.getByRole(currentTech);
}

function setupSidebar() {
  const name = currentTech.name;
  const initials = name.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0,2);
  
  const sn = document.getElementById('sidebarName'); 
  const sa = document.getElementById('sidebarAvatar');
  if (sn) sn.textContent = name;
  if (sa) sa.textContent = initials;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function showPage(pageId, linkEl = null) {
  if (linkEl) {
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    linkEl.classList.add('active');
  }

  const titles = {
    'dashboard': 'My Tasks',
    'closed': 'Completed Tasks'
  };
  document.getElementById('pageTitle').textContent = titles[pageId] || 'Tasks';

  document.querySelectorAll('.page-section').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${pageId}`).classList.remove('hidden');

  if (pageId === 'dashboard') { loadData(); renderDashboard(); }
  if (pageId === 'closed') { loadData(); renderClosed(); }

  if (window.innerWidth <= 1024) document.getElementById('sidebar').classList.remove('open');
}

// ===========================
// Render Tasks
// ===========================
function renderDashboard() {
  const active = techIssues.filter(i => ['assigned', 'in-progress'].includes(i.status));
  const resolved = techIssues.filter(i => ['resolved', 'closed'].includes(i.status));
  
  let risk = 0;
  active.forEach(i => {
    const sla = getSLAStatus(i.createdAt, i.priority);
    if(sla.class === 'sla-overdue') risk++;
  });

  let todayCompleted = 0;
  const todayStr = new Date().toDateString();
  resolved.forEach(i => {
    if (new Date(i.updatedAt).toDateString() === todayStr) todayCompleted++;
  });

  animateCount(document.getElementById('statActive'), active.length);
  animateCount(document.getElementById('statRisk'), risk);
  animateCount(document.getElementById('statToday'), todayCompleted);

  const list = document.getElementById('taskList');
  list.innerHTML = '';

  if (active.length === 0) {
    list.innerHTML = '<div class="card card-glass text-center text-muted" style="padding:4rem;">Awesome! You have no pending tasks in your queue.</div>';
    return;
  }

  // Sort by priority then by SLA
  const sorted = active.sort((a,b) => {
    const w = { critical: 4, high: 3, medium: 2, low: 1 };
    if (w[b.priority] !== w[a.priority]) return w[b.priority] - w[a.priority];
    return new Date(a.createdAt) - new Date(b.createdAt);
  });

  sorted.forEach(iss => list.appendChild(createTechCard(iss)));
}

function createTechCard(issue) {
  const div = document.createElement('div');
  const cat = CATEGORIES[issue.category] || CATEGORIES.other;
  const sla = getSLAStatus(issue.createdAt, issue.priority);

  div.className = `tech-issue-item priority-${issue.priority}`;
  
  let actions = '';
  if (issue.status === 'assigned') {
    actions += `<button class="btn btn-sm btn-primary" onclick="openUpdateModal('${issue.id}')">Start Work</button>`;
  } else {
    actions += `<button class="btn btn-sm btn-success" onclick="openUpdateModal('${issue.id}')">Update/Resolve</button>`;
  }

  let evBtn = '';
  if (issue.images && issue.images.length > 0) {
    // Escape quotes for inline JSON attribute hack, but better to use global map
    evBtn = `<button class="btn btn-sm btn-ghost" onclick="viewEvidence('${issue.id}')" title="View Attachments">📸 Evidence (${issue.images.length})</button>`;
  }

  div.innerHTML = `
    <div class="tech-issue-left">
      <div style="font-size:0.75rem;font-weight:700;color:var(--clr-text-faint);margin-bottom:0.25rem;">${issue.id} • Reported by ${issue.reportedBy}</div>
      <div class="tech-issue-title">${issue.title}</div>
      <div class="tech-issue-meta">
        ${makeBadge('priority', issue.priority)}
        ${makeBadge('status', issue.status)}
        <span class="badge" style="background:var(--clr-surface);border:1px solid var(--clr-border);">${cat.icon} ${cat.label}</span>
        <span class="badge" style="background:var(--clr-border);"><span class="${sla.class}">⏱ SLA: ${sla.text}</span></span>
      </div>
      <div class="tech-issue-desc">
        <strong style="color:var(--clr-text);">📍 Location:</strong> ${issue.location}<br>
        <strong style="color:var(--clr-text);">Details:</strong> ${truncate(issue.description, 120)}
      </div>
    </div>
    <div class="tech-issue-right">
      <div style="font-size:0.75rem;color:var(--clr-text-faint);">Reported ${formatDate(issue.createdAt)}</div>
      <div style="display:flex;flex-direction:column;gap:0.5rem;align-items:flex-end;margin-top:auto;">
        ${evBtn}
        ${actions}
      </div>
    </div>
  `;
  return div;
}

// ===========================
// Modal & Actions
// ===========================
let currentUpdateId = null;

function openUpdateModal(id) {
  const issue = techIssues.find(i => i.id === id);
  if(!issue) return;
  currentUpdateId = id;
  
  document.getElementById('updateTitle').textContent = issue.title;
  document.getElementById('updateMeta').textContent = `ID: ${issue.id} | Priority: ${issue.priority.toUpperCase()}`;
  document.getElementById('updateStatusSelect').value = issue.status;
  document.getElementById('updateComment').value = '';
  
  document.getElementById('updateModal').classList.remove('hidden');
}

function submitUpdate() {
  const stat = document.getElementById('updateStatusSelect').value;
  const comm = document.getElementById('updateComment').value.trim();
  
  const issue = IssueStore.getById(currentUpdateId);
  if(!issue) return;

  const btn = document.getElementById('updateSubmitBtn');
  btn.innerHTML = '<span class="spinner"></span> Saving...';

  setTimeout(() => {
    const updateObj = { status: stat };
    
    if (comm) {
      updateObj.comments = issue.comments || [];
      updateObj.comments.push({
        author: currentTech.name,
        text: comm,
        time: new Date().toISOString()
      });
    }

    IssueStore.update(issue.id, updateObj);
    NotifStore.add(`Ticket ${issue.id} status updated to ${stat} by Technician.`, issue.reportedBy);
    
    showToast('Task updated successfully.', 'success');
    closeModal();
    loadData();
    renderDashboard();
    btn.innerHTML = 'Save Update';
  }, 800);
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('updateModal') && !e.target.classList.contains('modal-close')) return;
  document.getElementById('updateModal').classList.add('hidden');
}

function viewEvidence(id) {
  const issue = techIssues.find(i => i.id === id);
  const m = document.getElementById('evidenceModal');
  const b = document.getElementById('evidenceBody');
  b.innerHTML = '';
  
  issue.images.forEach(img => {
    b.innerHTML += `<img src="${img}" style="max-width:100%;max-height:60vh;border-radius:var(--radius-md);border:1px solid var(--clr-border);"/>`;
  });
  
  m.classList.remove('hidden');
}

function closeEvidenceModal(e) {
  if (e && e.target !== document.getElementById('evidenceModal') && !e.target.classList.contains('modal-close')) return;
  document.getElementById('evidenceModal').classList.add('hidden');
}

// ===========================
// Closed Tasks
// ===========================
function renderClosed() {
  const resolved = techIssues.filter(i => ['resolved', 'closed'].includes(i.status));
  resolved.sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  
  const tbody = document.getElementById('closedTableBody');
  tbody.innerHTML = '';

  if (resolved.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted" style="padding:2rem;">No completed tasks found.</td></tr>';
    return;
  }

  resolved.forEach(iss => {
    const cat = CATEGORIES[iss.category] || CATEGORIES.other;
    const durMins = Math.floor((new Date(iss.updatedAt) - new Date(iss.createdAt)) / 60000);
    const hrs = Math.floor(durMins/60);
    const mins = durMins % 60;
    const timeStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;

    tbody.innerHTML += `
      <tr>
        <td style="font-weight:700;color:var(--clr-text-faint);">${iss.id}</td>
        <td>
          <div style="font-weight:600;">${truncate(iss.title, 40)}</div>
          <div style="font-size:0.75rem;color:var(--clr-text-faint);">Reported: ${formatFullDate(iss.createdAt)}</div>
        </td>
        <td>${cat.icon} ${cat.label}</td>
        <td style="font-family:monospace;">⏱ ${timeStr}</td>
        <td>${makeBadge('status', iss.status)}</td>
      </tr>
    `;
  });
}
