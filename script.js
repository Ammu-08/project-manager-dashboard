// State
let projects = JSON.parse(localStorage.getItem('projects')) || [];
let team = JSON.parse(localStorage.getItem('team')) || [];
let currentView = 'dashboard';
let editingProjectId = null;
let deleteTarget = null;
let selectedProjectForKanban = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadTheme();
    updateClock();
    setInterval(updateClock, 1000);
    renderDashboard();
    updateStats();
});

// Event Listeners
function initializeEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(item.dataset.view);
        });
    });

    // Sidebar Toggle
    document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
    document.getElementById('mobileToggle').addEventListener('click', toggleSidebar);

    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // FAB
    document.getElementById('fab').addEventListener('click', openAddModal);

    // Project Modal
    document.getElementById('closeProjectModal').addEventListener('click', closeProjectModal);
    document.getElementById('cancelProject').addEventListener('click', closeProjectModal);
    document.getElementById('saveProject').addEventListener('click', saveProject);

    // Task Modal
    document.getElementById('closeTaskModal').addEventListener('click', closeTaskModal);
    document.getElementById('cancelTask').addEventListener('click', closeTaskModal);
    document.getElementById('saveTask').addEventListener('click', saveTask);

    // Team Modal
    document.getElementById('closeTeamModal').addEventListener('click', closeTeamModal);
    document.getElementById('cancelTeam').addEventListener('click', closeTeamModal);
    document.getElementById('saveTeam').addEventListener('click', saveTeamMember);

    // Delete Modal
    document.getElementById('closeDeleteModal').addEventListener('click', closeDeleteModal);
    document.getElementById('cancelDelete').addEventListener('click', closeDeleteModal);
    document.getElementById('confirmDelete').addEventListener('click', confirmDelete);

    // Filters
    document.getElementById('priorityFilter')?.addEventListener('change', filterProjects);
    document.getElementById('statusFilter')?.addEventListener('change', filterProjects);
    document.getElementById('projectSearch')?.addEventListener('input', filterProjects);
    document.getElementById('globalSearch')?.addEventListener('input', globalSearch);

    // Kanban
    document.getElementById('kanbanProjectSelect')?.addEventListener('change', (e) => {
        selectedProjectForKanban = parseInt(e.target.value);
        renderKanban();
    });
}

// View Switching
function switchView(view) {
    currentView = view;
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelector(`[data-view="${view}"]`).classList.add('active');
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`${view}View`).classList.add('active');

    if (view === 'dashboard') renderDashboard();
    else if (view === 'projects') renderProjects();
    else if (view === 'kanban') renderKanban();
    else if (view === 'analytics') renderAnalytics();
    else if (view === 'team') renderTeam();
}

// Sidebar Toggle
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
}

// Theme Toggle
function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const newTheme = current === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    document.getElementById('themeToggle').textContent = newTheme === 'light' ? '🌙' : '☀️';
}

function loadTheme() {
    const theme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('themeToggle').textContent = theme === 'light' ? '🌙' : '☀️';
}

// Clock
function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('clock').textContent = time;
}

// Stats Update
function updateStats() {
    const total = projects.length;
    const active = projects.filter(p => p.status === 'In Progress').length;
    const completed = projects.filter(p => p.status === 'Completed').length;
    const overdue = projects.reduce((sum, p) => {
        return sum + (p.tasks?.filter(t => !t.completed && new Date(t.dueDate) < new Date()).length || 0);
    }, 0);
    const productivity = total > 0 ? Math.round((completed / total) * 100) : 0;

    animateCounter('totalProjects', total);
    animateCounter('activeProjects', active);
    animateCounter('completedProjects', completed);
    animateCounter('overdueTasks', overdue);
    animateCounter('teamCount', team.length);
    document.getElementById('productivity').textContent = productivity + '%';
}

function animateCounter(id, target) {
    const element = document.getElementById(id);
    const current = parseInt(element.textContent) || 0;
    const increment = target > current ? 1 : -1;
    const duration = 1000;
    const steps = Math.abs(target - current);
    const stepDuration = duration / steps;

    let count = current;
    const timer = setInterval(() => {
        count += increment;
        element.textContent = count;
        if (count === target) clearInterval(timer);
    }, stepDuration);
}

// Dashboard
function renderDashboard() {
    const recentProjects = projects.slice(-5).reverse();
    const list = document.getElementById('recentProjectsList');
    
    if (recentProjects.length === 0) {
        list.innerHTML = '<p style="color: var(--text-secondary);">No projects yet. Create your first project!</p>';
        return;
    }

    list.innerHTML = recentProjects.map(project => `
        <div class="project-card priority-${project.priority}" onclick="editProject(${project.id})">
            <div class="project-header">
                <div>
                    <div class="project-title">${project.title}</div>
                    <p style="color: var(--text-secondary); font-size: 0.875rem;">${project.description}</p>
                </div>
            </div>
            <div class="project-meta">
                <span class="tag">${project.priority}</span>
                <span class="tag">${project.status}</span>
                <span class="tag">📅 ${new Date(project.deadline).toLocaleDateString()}</span>
            </div>
            <div class="project-progress">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="font-size: 0.875rem;">Progress</span>
                    <span style="font-size: 0.875rem; font-weight: 700;">${project.progress || 0}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${project.progress || 0}%"></div>
                </div>
            </div>
        </div>
    `).join('');

    renderActivityTimeline();
}

function renderActivityTimeline() {
    const activities = [
        { icon: '✅', text: 'Project completed', time: '2 hours ago' },
        { icon: '📝', text: 'New task added', time: '4 hours ago' },
        { icon: '👤', text: 'Team member assigned', time: '1 day ago' },
        { icon: '🚀', text: 'Project started', time: '2 days ago' }
    ];

    document.getElementById('activityList').innerHTML = activities.map(activity => `
        <div style="display: flex; gap: 1rem; padding: 1rem; border-left: 2px solid var(--primary); margin-bottom: 1rem;">
            <span style="font-size: 1.5rem;">${activity.icon}</span>
            <div>
                <div style="font-weight: 600;">${activity.text}</div>
                <div style="color: var(--text-secondary); font-size: 0.875rem;">${activity.time}</div>
            </div>
        </div>
    `).join('');
}

// Projects
function renderProjects() {
    const grid = document.getElementById('projectsGrid');
    const filtered = filterProjectsList();

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 2rem;">No projects found.</p>';
        return;
    }

    grid.innerHTML = filtered.map(project => `
        <div class="project-card priority-${project.priority}">
            <div class="project-header">
                <div class="project-title">${project.title}</div>
                <div class="project-actions">
                    <button class="icon-btn" onclick="editProject(${project.id})">✏️</button>
                    <button class="icon-btn" onclick="openDeleteModal('project', ${project.id})">🗑️</button>
                </div>
            </div>
            <p style="color: var(--text-secondary); margin-bottom: 1rem;">${project.description}</p>
            <div class="project-meta">
                ${project.tags?.map(tag => `<span class="tag">${tag}</span>`).join('') || ''}
            </div>
            <div class="project-meta">
                <span class="tag">${project.priority} Priority</span>
                <span class="tag">${project.status}</span>
                <span class="tag">📅 ${new Date(project.deadline).toLocaleDateString()}</span>
            </div>
            <div class="project-progress">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="font-size: 0.875rem;">Progress</span>
                    <span style="font-size: 0.875rem; font-weight: 700;">${project.progress || 0}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${project.progress || 0}%"></div>
                </div>
            </div>
            <button class="btn-primary" style="width: 100%; margin-top: 1rem;" onclick="openTaskModal(${project.id})">Add Task</button>
        </div>
    `).join('');
}

function filterProjectsList() {
    const priority = document.getElementById('priorityFilter')?.value;
    const status = document.getElementById('statusFilter')?.value;
    const search = document.getElementById('projectSearch')?.value.toLowerCase();

    return projects.filter(project => {
        const matchPriority = !priority || project.priority === priority;
        const matchStatus = !status || project.status === status;
        const matchSearch = !search || project.title.toLowerCase().includes(search) || project.description.toLowerCase().includes(search);
        return matchPriority && matchStatus && matchSearch;
    });
}

function filterProjects() {
    renderProjects();
}

function globalSearch() {
    const query = document.getElementById('globalSearch').value.toLowerCase();
    if (!query) return;

    const results = projects.filter(p => 
        p.title.toLowerCase().includes(query) || 
        p.description.toLowerCase().includes(query)
    );

    if (results.length > 0) {
        switchView('projects');
        renderProjects();
    }
}

// Project Modal
function openAddModal() {
    if (currentView === 'team') {
        openTeamModal();
    } else {
        openProjectModal();
    }
}

function openProjectModal() {
    editingProjectId = null;
    document.getElementById('projectModalTitle').textContent = 'Add New Project';
    document.getElementById('projectTitle').value = '';
    document.getElementById('projectDescription').value = '';
    document.getElementById('projectPriority').value = 'Medium';
    document.getElementById('projectDeadline').value = '';
    document.getElementById('projectStatus').value = 'Not Started';
    document.getElementById('projectTags').value = '';
    document.getElementById('projectModal').classList.add('active');
}

function closeProjectModal() {
    document.getElementById('projectModal').classList.remove('active');
}

function saveProject() {
    const title = document.getElementById('projectTitle').value.trim();
    const description = document.getElementById('projectDescription').value.trim();
    const priority = document.getElementById('projectPriority').value;
    const deadline = document.getElementById('projectDeadline').value;
    const status = document.getElementById('projectStatus').value;
    const tags = document.getElementById('projectTags').value.split(',').map(t => t.trim()).filter(t => t);

    if (!title || !deadline) return alert('Please fill required fields');

    if (editingProjectId) {
        const project = projects.find(p => p.id === editingProjectId);
        Object.assign(project, { title, description, priority, deadline, status, tags });
    } else {
        projects.push({
            id: Date.now(),
            title,
            description,
            priority,
            deadline,
            status,
            tags,
            progress: 0,
            tasks: [],
            createdAt: new Date().toISOString()
        });
    }

    saveToStorage();
    closeProjectModal();
    updateStats();
    renderProjects();
    renderDashboard();
}

function editProject(id) {
    const project = projects.find(p => p.id === id);
    if (!project) return;

    editingProjectId = id;
    document.getElementById('projectModalTitle').textContent = 'Edit Project';
    document.getElementById('projectTitle').value = project.title;
    document.getElementById('projectDescription').value = project.description;
    document.getElementById('projectPriority').value = project.priority;
    document.getElementById('projectDeadline').value = project.deadline;
    document.getElementById('projectStatus').value = project.status;
    document.getElementById('projectTags').value = project.tags?.join(', ') || '';
    document.getElementById('projectModal').classList.add('active');
}

// Task Modal
let currentProjectId = null;

function openTaskModal(projectId) {
    currentProjectId = projectId;
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDescription').value = '';
    document.getElementById('taskPriority').value = 'Medium';
    document.getElementById('taskDueDate').value = '';
    
    const assigneeSelect = document.getElementById('taskAssignee');
    assigneeSelect.innerHTML = '<option value="">Unassigned</option>' + 
        team.map(member => `<option value="${member.id}">${member.name}</option>`).join('');
    
    document.getElementById('taskModal').classList.add('active');
}

function closeTaskModal() {
    document.getElementById('taskModal').classList.remove('active');
}

function saveTask() {
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const dueDate = document.getElementById('taskDueDate').value;
    const assignee = document.getElementById('taskAssignee').value;

    if (!title || !dueDate) return alert('Please fill required fields');

    const project = projects.find(p => p.id === currentProjectId);
    if (!project) return;

    if (!project.tasks) project.tasks = [];

    project.tasks.push({
        id: Date.now(),
        title,
        description,
        priority,
        dueDate,
        assignee,
        status: 'Backlog',
        completed: false
    });

    saveToStorage();
    closeTaskModal();
    updateStats();
    renderProjects();
}

// Kanban
function renderKanban() {
    const select = document.getElementById('kanbanProjectSelect');
    select.innerHTML = '<option value="">Select Project</option>' + 
        projects.map(p => `<option value="${p.id}" ${p.id === selectedProjectForKanban ? 'selected' : ''}>${p.title}</option>`).join('');

    if (!selectedProjectForKanban) {
        document.querySelectorAll('.column-content').forEach(col => col.innerHTML = '');
        return;
    }

    const project = projects.find(p => p.id === selectedProjectForKanban);
    if (!project || !project.tasks) return;

    ['Backlog', 'In Progress', 'Review', 'Done'].forEach(status => {
        const tasks = project.tasks.filter(t => t.status === status);
        const column = document.querySelector(`[data-column="${status}"]`);
        const count = document.querySelector(`[data-status="${status}"] .task-count`);
        
        count.textContent = tasks.length;
        column.innerHTML = tasks.map(task => `
            <div class="task-card" draggable="true" data-task-id="${task.id}">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <strong>${task.title}</strong>
                    <span class="tag">${task.priority}</span>
                </div>
                <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.5rem;">${task.description}</p>
                <div style="display: flex; justify-content: space-between; font-size: 0.875rem;">
                    <span>📅 ${new Date(task.dueDate).toLocaleDateString()}</span>
                    ${task.assignee ? `<span>👤 ${team.find(m => m.id == task.assignee)?.name || 'Unknown'}</span>` : ''}
                </div>
            </div>
        `).join('');
    });

    initializeDragAndDrop();
}

function initializeDragAndDrop() {
    const cards = document.querySelectorAll('.task-card');
    const columns = document.querySelectorAll('.column-content');

    cards.forEach(card => {
        card.addEventListener('dragstart', () => card.classList.add('dragging'));
        card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    columns.forEach(column => {
        column.addEventListener('dragover', e => {
            e.preventDefault();
            const dragging = document.querySelector('.dragging');
            column.appendChild(dragging);
        });

        column.addEventListener('drop', e => {
            e.preventDefault();
            const taskId = parseInt(document.querySelector('.dragging').dataset.taskId);
            const newStatus = column.dataset.column;
            updateTaskStatus(taskId, newStatus);
        });
    });
}

function updateTaskStatus(taskId, newStatus) {
    const project = projects.find(p => p.id === selectedProjectForKanban);
    const task = project.tasks.find(t => t.id === taskId);
    task.status = newStatus;
    if (newStatus === 'Done') task.completed = true;
    
    const completed = project.tasks.filter(t => t.completed).length;
    project.progress = Math.round((completed / project.tasks.length) * 100);
    
    saveToStorage();
    updateStats();
    renderKanban();
}

// Analytics
function renderAnalytics() {
    drawWeeklyChart();
    drawCompletionCircle();
    drawWorkloadChart();
}

function drawWeeklyChart() {
    const canvas = document.getElementById('weeklyChart');
    const ctx = canvas.getContext('2d');
    canvas.width = 400;
    canvas.height = 200;

    const data = [12, 19, 15, 25, 22, 30, 28];
    const max = Math.max(...data);
    const barWidth = 40;
    const gap = 10;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    data.forEach((value, i) => {
        const height = (value / max) * 150;
        const x = i * (barWidth + gap) + 20;
        const y = 180 - height;
        
        const gradient = ctx.createLinearGradient(0, y, 0, 180);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, barWidth, height);
        
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px Inter';
        ctx.fillText(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], x + 5, 195);
    });
}

function drawCompletionCircle() {
    const completed = projects.filter(p => p.status === 'Completed').length;
    const rate = projects.length > 0 ? Math.round((completed / projects.length) * 100) : 0;
    
    const circle = document.getElementById('completionCircle');
    circle.style.background = `conic-gradient(#667eea ${rate * 3.6}deg, var(--bg-primary) 0deg)`;
    circle.setAttribute('data-progress', rate + '%');
}

function drawWorkloadChart() {
    const canvas = document.getElementById('workloadChart');
    const ctx = canvas.getContext('2d');
    canvas.width = 400;
    canvas.height = 200;

    const workload = team.map(member => {
        return projects.reduce((sum, p) => {
            return sum + (p.tasks?.filter(t => t.assignee == member.id).length || 0);
        }, 0);
    });

    const max = Math.max(...workload, 1);
    const barWidth = 60;
    const gap = 20;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    workload.forEach((value, i) => {
        const height = (value / max) * 150;
        const x = i * (barWidth + gap) + 20;
        const y = 180 - height;
        
        ctx.fillStyle = '#667eea';
        ctx.fillRect(x, y, barWidth, height);
        
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px Inter';
        ctx.fillText(team[i]?.name.split(' ')[0] || 'N/A', x, 195);
    });
}

// Team
function renderTeam() {
    const grid = document.getElementById('teamGrid');
    
    if (team.length === 0) {
        grid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 2rem;">No team members yet.</p>';
        return;
    }

    grid.innerHTML = team.map(member => {
        const taskCount = projects.reduce((sum, p) => {
            return sum + (p.tasks?.filter(t => t.assignee == member.id).length || 0);
        }, 0);

        return `
            <div class="team-card">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Ccircle cx='40' cy='40' r='40' fill='%236366f1'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='white' font-size='24' font-family='Arial'%3E${member.name.charAt(0)}%3C/text%3E%3C/svg%3E" class="team-avatar" alt="${member.name}">
                <div class="team-name">${member.name}</div>
                <div class="team-role">${member.role}</div>
                <div class="team-stats">
                    <div>
                        <div style="font-size: 1.5rem; font-weight: 700;">${taskCount}</div>
                        <div style="color: var(--text-secondary); font-size: 0.875rem;">Tasks</div>
                    </div>
                    <div>
                        <div style="font-size: 1.5rem; font-weight: 700;">${member.role}</div>
                        <div style="color: var(--text-secondary); font-size: 0.875rem;">Role</div>
                    </div>
                </div>
                <button class="btn-danger" style="width: 100%; margin-top: 1rem;" onclick="openDeleteModal('team', ${member.id})">Remove</button>
            </div>
        `;
    }).join('');
}

function openTeamModal() {
    document.getElementById('memberName').value = '';
    document.getElementById('memberEmail').value = '';
    document.getElementById('memberRole').value = 'Developer';
    document.getElementById('teamModal').classList.add('active');
}

function closeTeamModal() {
    document.getElementById('teamModal').classList.remove('active');
}

function saveTeamMember() {
    const name = document.getElementById('memberName').value.trim();
    const email = document.getElementById('memberEmail').value.trim();
    const role = document.getElementById('memberRole').value;

    if (!name || !email) return alert('Please fill all fields');

    team.push({
        id: Date.now(),
        name,
        email,
        role
    });

    saveToStorage();
    closeTeamModal();
    updateStats();
    renderTeam();
}

// Delete
function openDeleteModal(type, id) {
    deleteTarget = { type, id };
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    deleteTarget = null;
    document.getElementById('deleteModal').classList.remove('active');
}

function confirmDelete() {
    if (!deleteTarget) return;

    if (deleteTarget.type === 'project') {
        projects = projects.filter(p => p.id !== deleteTarget.id);
        renderProjects();
    } else if (deleteTarget.type === 'team') {
        team = team.filter(m => m.id !== deleteTarget.id);
        renderTeam();
    }

    saveToStorage();
    closeDeleteModal();
    updateStats();
}

// Storage
function saveToStorage() {
    localStorage.setItem('projects', JSON.stringify(projects));
    localStorage.setItem('team', JSON.stringify(team));
}
