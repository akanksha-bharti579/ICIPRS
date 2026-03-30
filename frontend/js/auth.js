// ===========================
// ICIPRS – Auth Service & Mock Data Store
// ===========================

const AuthService = {
  login(user) {
    localStorage.setItem('iciprs_user', JSON.stringify(user));
    localStorage.setItem('iciprs_token', 'mock-jwt-' + Date.now());
  },
  logout() {
    localStorage.removeItem('iciprs_user');
    localStorage.removeItem('iciprs_token');
    window.location.href = '../pages/login.html';
  },
  getUser() {
    try {
      return JSON.parse(localStorage.getItem('iciprs_user'));
    } catch { return null; }
  },
  isLoggedIn() {
    return !!localStorage.getItem('iciprs_token');
  },
  requireAuth(redirectRole = null) {
    const user = this.getUser();
    if (!user) {
      window.location.href = '../pages/login.html';
      return null;
    }
    if (redirectRole && user.role !== redirectRole) {
      // Redirect to correct dashboard
      const map = { admin: 'admin-dashboard.html', technician: 'technician-dashboard.html', user: 'user-dashboard.html' };
      window.location.href = map[user.role] || 'user-dashboard.html';
      return null;
    }
    return user;
  }
};

// ===========================
// Mock Issue Store
// ===========================
const IssueStore = {
  _key: 'iciprs_issues',

  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this._key)) || this._seed();
    } catch { return this._seed(); }
  },

  save(issues) {
    localStorage.setItem(this._key, JSON.stringify(issues));
  },

  add(issue) {
    const issues = this.getAll();
    issues.unshift(issue);
    this.save(issues);
    return issue;
  },

  update(id, updates) {
    const issues = this.getAll();
    const idx = issues.findIndex(i => i.id === id);
    if (idx !== -1) {
      issues[idx] = { ...issues[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save(issues);
      return issues[idx];
    }
    return null;
  },

  getById(id) {
    return this.getAll().find(i => i.id === id) || null;
  },

  getByRole(user) {
    const all = this.getAll();
    if (user.role === 'admin') return all;
    if (user.role === 'technician') return all.filter(i => i.assignedTo === user.name || i.assignedTo === user.email);
    return all.filter(i => i.reportedBy === user.name || i.reportedBy === user.email);
  },

  _seed() {
    const now = Date.now();
    const issues = [
      {
        id: 'ISS-A1B2C3',
        title: 'WiFi not working in Block A – Room 204',
        description: 'The WiFi has been down for 3 days. Cannot attend online classes. Router in the corridor appears to have a red light.',
        category: 'network',
        priority: 'high',
        status: 'in-progress',
        location: 'Block A, 2nd Floor, Room 204',
        reportedBy: 'Akanksha Bharti',
        assignedTo: 'Raj Technician',
        createdAt: new Date(now - 2 * 86400000).toISOString(),
        updatedAt: new Date(now - 1 * 86400000).toISOString(),
        images: [],
        comments: [
          { author: 'Admin User', text: 'Assigned to IT support team.', time: new Date(now - 25 * 3600000).toISOString() },
          { author: 'Raj Technician', text: 'Inspecting the router. Parts ordered.', time: new Date(now - 10 * 3600000).toISOString() }
        ],
        lat: 28.6139, lng: 77.2090
      },
      {
        id: 'ISS-D4E5F6',
        title: 'Power outage in Computer Lab 3',
        description: 'Complete power failure in Lab 3 since morning. All desktop computers affected. Classes disrupted.',
        category: 'electricity',
        priority: 'critical',
        status: 'assigned',
        location: 'CSE Block, Ground Floor, Lab 3',
        reportedBy: 'Akanksha Bharti',
        assignedTo: 'Raj Technician',
        createdAt: new Date(now - 5 * 3600000).toISOString(),
        updatedAt: new Date(now - 3 * 3600000).toISOString(),
        images: [],
        comments: [],
        lat: 28.6141, lng: 77.2092
      },
      {
        id: 'ISS-G7H8I9',
        title: 'Leaking pipe in hostel bathroom',
        description: 'Water leaking from the ceiling pipe in Hostel B, Room 112 bathroom. Floor is wet and slippery.',
        category: 'water',
        priority: 'medium',
        status: 'pending',
        location: 'Hostel B, Room 112',
        reportedBy: 'Priya Sharma',
        assignedTo: null,
        createdAt: new Date(now - 12 * 3600000).toISOString(),
        updatedAt: new Date(now - 12 * 3600000).toISOString(),
        images: [],
        comments: [],
        lat: 28.6142, lng: 77.2088
      },
      {
        id: 'ISS-J0K1L2',
        title: 'Broken chairs in Lecture Hall 5',
        description: 'At least 8 chairs are broken and unusable. Students have to stand during lecture.',
        category: 'maintenance',
        priority: 'low',
        status: 'resolved',
        location: 'Main Academic Block, LH-5',
        reportedBy: 'Rahul Verma',
        assignedTo: 'Raj Technician',
        createdAt: new Date(now - 5 * 86400000).toISOString(),
        updatedAt: new Date(now - 1 * 86400000).toISOString(),
        images: [],
        comments: [
          { author: 'Raj Technician', text: 'Replaced all broken chairs. Issue resolved.', time: new Date(now - 86400000).toISOString() }
        ],
        lat: 28.6140, lng: 77.2091
      },
      {
        id: 'ISS-M3N4O5',
        title: 'CCTV camera offline near main gate',
        description: 'The CCTV camera near the main entrance has been offline for 2 days. Security concern.',
        category: 'security',
        priority: 'high',
        status: 'pending',
        location: 'Main Gate, Campus Entrance',
        reportedBy: 'Security Guard',
        assignedTo: null,
        createdAt: new Date(now - 2 * 86400000).toISOString(),
        updatedAt: new Date(now - 2 * 86400000).toISOString(),
        images: [],
        comments: [],
        lat: 28.6138, lng: 77.2089
      },
      {
        id: 'ISS-P6Q7R8',
        title: 'Canteen area not clean after lunch hours',
        description: 'The canteen tables and floor are left dirty after lunch. No cleaning staff visible.',
        category: 'cleanliness',
        priority: 'low',
        status: 'closed',
        location: 'Main Canteen',
        reportedBy: 'Meena Patel',
        assignedTo: 'Housekeeping Team',
        createdAt: new Date(now - 10 * 86400000).toISOString(),
        updatedAt: new Date(now - 8 * 86400000).toISOString(),
        images: [],
        comments: [],
        lat: 28.6137, lng: 77.2093
      },
      {
        id: 'ISS-S9T0U1',
        title: 'Printer not working in Library',
        description: 'Main printer in the library showing paper jam error. Multiple students unable to print assignments.',
        category: 'maintenance',
        priority: 'medium',
        status: 'in-progress',
        location: 'Library, 1st Floor Print Zone',
        reportedBy: 'Ankit Gupta',
        assignedTo: 'Raj Technician',
        createdAt: new Date(now - 1 * 86400000).toISOString(),
        updatedAt: new Date(now - 6 * 3600000).toISOString(),
        images: [],
        comments: [],
        lat: 28.6143, lng: 77.2094
      }
    ];
    this.save(issues);
    return issues;
  }
};

// ===========================
// Notification Store
// ===========================
const NotifStore = {
  _key: 'iciprs_notifs',

  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this._key)) || this._seed();
    } catch { return this._seed(); }
  },

  save(notifs) {
    localStorage.setItem(this._key, JSON.stringify(notifs));
  },

  add(message, userId) {
    const notifs = this.getAll();
    notifs.unshift({
      id: Date.now(),
      message,
      userId,
      read: false,
      createdAt: new Date().toISOString()
    });
    this.save(notifs);
  },

  markAllRead() {
    const notifs = this.getAll().map(n => ({ ...n, read: true }));
    this.save(notifs);
  },

  getUnread() {
    return this.getAll().filter(n => !n.read);
  },

  _seed() {
    const notifs = [
      { id: 1, message: 'Your issue ISS-A1B2C3 has been assigned to Raj Technician.', read: false, createdAt: new Date(Date.now() - 2 * 3600000).toISOString() },
      { id: 2, message: 'Issue ISS-J0K1L2 has been marked as Resolved. Please verify and close.', read: false, createdAt: new Date(Date.now() - 25 * 3600000).toISOString() },
      { id: 3, message: 'New issue reported: CCTV camera offline near main gate.', read: true, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
      { id: 4, message: 'Welcome to ICIPRS! Report your first campus issue.', read: true, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() }
    ];
    this.save(notifs);
    return notifs;
  }
};

// ===========================
// Technician Store
// ===========================
const TechnicianStore = {
  getAll() {
    return [
      { id: 't1', name: 'Raj Technician', dept: 'IT & Network', email: 'tech@campus.edu', workload: 3, specialty: ['network', 'electricity'] },
      { id: 't2', name: 'Suresh Kumar',   dept: 'Electrical',   email: 'suresh@campus.edu', workload: 1, specialty: ['electricity', 'maintenance'] },
      { id: 't3', name: 'Anita Singh',    dept: 'Plumbing',     email: 'anita@campus.edu',  workload: 2, specialty: ['water', 'maintenance'] },
      { id: 't4', name: 'Dev Housekeeping', dept: 'Facilities', email: 'dev@campus.edu',    workload: 4, specialty: ['cleanliness', 'maintenance'] },
      { id: 't5', name: 'Mohan Security',   dept: 'Security',   email: 'mohan@campus.edu',  workload: 1, specialty: ['security'] }
    ];
  }
};
