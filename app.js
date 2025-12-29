// ==========================================
// LIFE AUDIT APPLICATION - MATERIAL DESIGN v1.2
// ==========================================

// ==========================================
// DATA MODELS
// ==========================================

class DataStore {
  constructor() {
    this.data = {
      audits: [], // { id, title, date, content: { health, wealth... } }
      goals: [],
      tasks: [],
      habits: [],
      habitCheckins: {}
    };
    this.load();
    this.migrateData(); // Helper to migrate old audits if needed
  }

  load() {
    const stored = localStorage.getItem('lifeAuditData');
    if (stored) {
      this.data = JSON.parse(stored);
    }
  }

  save() {
    localStorage.setItem('lifeAuditData', JSON.stringify(this.data));
  }

  // Migration for V2 data structure
  migrateData() {
    // Check if audits look like old version (have 'category' property)
    const needsMigration = this.data.audits.some(a => a.category);
    if (needsMigration) {
      console.log('Migrating Audit Data...');
      // Group old audits by something common or just move them? 
      // For simplicity, we'll archive old audits into a "Legacy Data" audit or just leave them as 'Uncategorized' in the new system?
      // Better approach: Convert each old audit into a new structure where only that category is filled.
      const newAudits = this.data.audits.map(old => ({
        id: old.id,
        title: old.title + ` (${old.category})`,
        date: old.updatedAt || new Date().toISOString(),
        content: {
          health: old.category === 'health' ? old.content : '',
          wealth: old.category === 'wealth' ? old.content : '',
          responsibility: old.category === 'responsibility' ? old.content : '',
          "personal-growth": old.category === 'personal-growth' || old.category === 'personal_growth' ? old.content : ''
        }
      }));
      this.data.audits = newAudits;
      this.save();
    }
  }

  // Audits (Consolidated)
  getAudits() {
    return this.data.audits.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  getAudit(id) { return this.data.audits.find(a => a.id === id); }

  addAudit(audit) {
    audit.id = this.generateId();
    audit.createdAt = new Date().toISOString();
    // audit.date is passed in
    this.data.audits.push(audit);
    this.save();
    return audit;
  }

  updateAudit(id, updates) {
    const index = this.data.audits.findIndex(a => a.id === id);
    if (index !== -1) {
      this.data.audits[index] = { ...this.data.audits[index], ...updates };
      this.save();
    }
  }

  deleteAudit(id) {
    this.data.audits = this.data.audits.filter(a => a.id !== id);
    // Delete linked goals (where auditId matches)
    const relatedGoals = this.data.goals.filter(g => g.auditId === id);
    relatedGoals.forEach(g => this.deleteGoal(g.id));
    this.save();
  }

  // Goals
  getGoals(category = 'all') {
    if (category === 'all') return this.data.goals;
    return this.data.goals.filter(g => g.category === category);
  }

  getGoal(id) { return this.data.goals.find(g => g.id === id); }

  addGoal(goal) {
    goal.id = this.generateId();
    goal.createdAt = new Date().toISOString();
    this.data.goals.push(goal);
    this.save();
  }

  updateGoal(id, updates) {
    const index = this.data.goals.findIndex(g => g.id === id);
    if (index !== -1) {
      this.data.goals[index] = { ...this.data.goals[index], ...updates };
      this.save();
    }
  }

  deleteGoal(id) {
    this.data.goals = this.data.goals.filter(g => g.id !== id);
    const relatedTasks = this.data.tasks.filter(t => t.goalId === id);
    const relatedHabits = this.data.habits.filter(h => h.goalId === id);
    relatedTasks.forEach(t => this.deleteTask(t.id));
    relatedHabits.forEach(h => this.deleteHabit(h.id));
    this.save();
  }

  // Tasks
  getTasks(category = 'all') {
    if (category === 'all') return this.data.tasks;
    return this.data.tasks.filter(t => t.category === category);
  }

  getTask(id) { return this.data.tasks.find(t => t.id === id); }

  addTask(task) {
    task.id = this.generateId();
    task.createdAt = new Date().toISOString();
    this.data.tasks.push(task);
    this.save();
  }

  updateTask(id, updates) {
    const index = this.data.tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      this.data.tasks[index] = { ...this.data.tasks[index], ...updates };
      this.save();
    }
  }

  deleteTask(id) {
    this.data.tasks = this.data.tasks.filter(t => t.id !== id);
    this.save();
  }

  // Habits
  getHabits(category = 'all') {
    if (category === 'all') return this.data.habits;
    return this.data.habits.filter(h => h.category === category);
  }

  getHabit(id) { return this.data.habits.find(h => h.id === id); }

  addHabit(habit) {
    habit.id = this.generateId();
    habit.createdAt = new Date().toISOString();
    this.data.habits.push(habit);
    this.data.habitCheckins[habit.id] = {};
    this.save();
  }

  updateHabit(id, updates) {
    const index = this.data.habits.findIndex(h => h.id === id);
    if (index !== -1) {
      this.data.habits[index] = { ...this.data.habits[index], ...updates };
      this.save();
    }
  }

  deleteHabit(id) {
    this.data.habits = this.data.habits.filter(h => h.id !== id);
    delete this.data.habitCheckins[id];
    this.save();
  }

  // Habit Check-ins
  toggleHabitCheckin(habitId, date) {
    if (!this.data.habitCheckins[habitId]) {
      this.data.habitCheckins[habitId] = {};
    }
    const dateStr = date.toISOString().split('T')[0];
    const newState = !this.data.habitCheckins[habitId][dateStr];
    if (newState) {
      this.data.habitCheckins[habitId][dateStr] = true;
    } else {
      delete this.data.habitCheckins[habitId][dateStr];
    }
    this.save();
    return newState;
  }

  getHabitCheckin(habitId, date) {
    if (!this.data.habitCheckins[habitId]) return false;
    const dateStr = date.toISOString().split('T')[0];
    return !!this.data.habitCheckins[habitId][dateStr];
  }

  getHabitStreak(habitId) {
    if (!this.data.habitCheckins[habitId]) return 0;
    const checkins = this.data.habitCheckins[habitId];
    const today = new Date();
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      if (i === 0 && !checkins[dateStr]) continue;
      if (checkins[dateStr]) streak++;
      else break;
    }
    return streak;
  }

  // Utility
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  exportData() {
    return JSON.stringify(this.data, null, 2);
  }

  importData(jsonData) {
    try {
      const imported = JSON.parse(jsonData);
      this.data = imported;
      this.save();
      return true;
    } catch (error) {
      console.error('Import failed:', error);
      return false;
    }
  }
}

// ==========================================
// UI MANAGER
// ==========================================

class UIManager {
  constructor(dataStore) {
    this.dataStore = dataStore;
    this.currentSection = 'audits';
    this.currentCategory = 'all';
    this.theme = localStorage.getItem('theme') || 'light';
    this.goalDraft = null; // { title, description, ..., pendingItems: [] }

    this.init();
  }

  init() {
    this.setTheme(this.theme);
    this.setupNavigation();
    this.setupCategoryFilter();
    this.setupModals();
    this.setupSettings();
    this.render();
  }

  // Theme Handling
  setTheme(theme) {
    this.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('theme-toggle').innerHTML = theme === 'light' ? '🌙' : '☀️';
    localStorage.setItem('theme', theme);
  }

  toggleTheme() {
    this.setTheme(this.theme === 'light' ? 'dark' : 'light');
  }

  // Navigation
  setupNavigation() {
    document.querySelectorAll('.nav-chip').forEach(chip => {
      chip.addEventListener('click', () => this.switchSection(chip.dataset.section));
    });
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
      item.addEventListener('click', () => this.switchSection(item.dataset.section));
    });
    document.getElementById('fab-btn').addEventListener('click', () => this.handleQuickAdd());
    document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
  }

  switchSection(section) {
    this.currentSection = section;
    document.querySelectorAll('.nav-chip').forEach(el =>
      el.classList.toggle('active', el.dataset.section === section));
    document.querySelectorAll('.bottom-nav-item').forEach(el =>
      el.classList.toggle('active', el.dataset.section === section));
    document.querySelectorAll('.section').forEach(el =>
      el.classList.toggle('active', el.id === `${section}-section`));

    const tabs = document.querySelector('.category-tabs');
    // Hide category filter for Audits (since audits show all categories) and Settings
    if (section === 'settings' || section === 'audits') tabs.classList.add('hidden');
    else tabs.classList.remove('hidden');

    this.render();
  }

  // Category Filter
  setupCategoryFilter() {
    const tabs = document.querySelectorAll('.category-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentCategory = tab.dataset.category;
        this.render();
      });
    });
  }

  // Rendering
  render() {
    switch (this.currentSection) {
      case 'audits': this.renderAudits(); break;
      case 'goals': this.renderGoals(); break;
      case 'tasks': this.renderTasks(); break;
      case 'habits': this.renderHabits(); break;
    }
  }

  // NEW: Consolidate Audits Rendering
  renderAudits() {
    const container = document.getElementById('audits-container');
    const audits = this.dataStore.getAudits();

    if (audits.length === 0) {
      container.innerHTML = this.getEmptyState('Audits', '📝', 'Create your first comprehensive Life Audit.');
      return;
    }

    container.innerHTML = audits.map(audit => `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${this.escapeHtml(audit.title)}</h3>
          <span>${this.formatDate(audit.date)}</span>
        </div>
        <div class="card-body audit-card">
          ${this.renderAuditSection(audit, 'health', '💚 Health')}
          ${this.renderAuditSection(audit, 'wealth', '💰 Wealth')}
          ${this.renderAuditSection(audit, 'responsibility', '🎓 Responsibility')}
          ${this.renderAuditSection(audit, 'personal-growth', '🌱 Personal Growth')}
        </div>
        <div class="card-footer">
          <div class="card-actions">
            <button class="btn btn-icon btn-sm" onclick="ui.openAuditModal('${audit.id}')">✏️</button>
            <button class="btn btn-icon btn-sm btn-danger" onclick="ui.deleteAudit('${audit.id}')">🗑️</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  renderAuditSection(audit, key, title) {
    const content = audit.content && (audit.content[key] || audit.content[key.replace('-', '_')]);
    if (!content) return '';
    return `
        <div class="audit-section ${key}">
            <div class="audit-section-title">${title}</div>
            <p style="margin:0; font-size:0.95rem; white-space: pre-wrap;">${this.escapeHtml(content)}</p>
        </div>
      `;
  }

  renderGoals() {
    const container = document.getElementById('goals-container');
    const goals = this.dataStore.getGoals(this.currentCategory);
    if (goals.length === 0) {
      container.innerHTML = this.getEmptyState('Goals', '🎯', 'Set goals connected to your audits.');
      return;
    }
    container.innerHTML = goals.map(goal => {
      const progress = this.calculateGoalProgress(goal.id);
      return `
        <div class="card ${goal.category}">
          <div class="card-header">
            <h3 class="card-title">${this.escapeHtml(goal.title)}</h3>
            <span class="badge ${goal.category}">${goal.category}</span>
          </div>
          <div class="card-body">
            <p>${this.escapeHtml(goal.description)}</p>
            <div class="progress-bar"><div class="progress-fill" style="width: ${progress}%"></div></div>
          </div>
          <div class="card-footer">
            <div class="card-actions">
                <button class="btn btn-icon btn-sm" onclick="ui.openGoalModal('${goal.id}')">✏️</button>
                <button class="btn btn-icon btn-sm btn-danger" onclick="ui.deleteGoal('${goal.id}')">🗑️</button>
            </div>
            <span>${progress}% Done</span>
          </div>
        </div>
      `;
    }).join('');
  }

  renderTasks() {
    const container = document.getElementById('tasks-container');
    const tasks = this.dataStore.getTasks(this.currentCategory);
    if (tasks.length === 0) {
      container.innerHTML = this.getEmptyState('Tasks', '✅', 'Break down goals into tasks.');
      return;
    }
    container.innerHTML = tasks.map(task => `
      <div class="card ${task.category}">
        <div class="card-header">
          <div style="display:flex; align-items:center; gap:12px">
            <input type="checkbox" style="width:20px; height:20px; cursor:pointer;" 
                   ${task.completed ? 'checked' : ''} onchange="ui.toggleTaskComplete('${task.id}')">
            <h3 class="card-title" style="${task.completed ? 'text-decoration: line-through; opacity: 0.6;' : ''}">
                ${this.escapeHtml(task.title)}
            </h3>
          </div>
        </div>
        <div class="card-body" style="padding-left: 32px;"><p>${this.escapeHtml(task.description)}</p></div>
        <div class="card-footer">
          <div class="card-actions">
            <button class="btn btn-icon btn-sm" onclick="ui.openTaskModal('${task.id}')">✏️</button>
            <button class="btn btn-icon btn-sm btn-danger" onclick="ui.deleteTask('${task.id}')">🗑️</button>
          </div>
          ${task.deadline ? `<span>${this.formatDate(task.deadline)}</span>` : ''}
        </div>
      </div>
    `).join('');
  }

  renderHabits() {
    const container = document.getElementById('habits-container');
    const habits = this.dataStore.getHabits(this.currentCategory);
    if (habits.length === 0) {
      container.innerHTML = this.getEmptyState('Habits', '🔄', 'Build consistency with daily habits.');
      return;
    }
    container.innerHTML = habits.map(habit => {
      const streak = this.dataStore.getHabitStreak(habit.id);
      const todayChecked = this.dataStore.getHabitCheckin(habit.id, new Date());
      return `
      <div class="card ${habit.category}">
        <div class="card-header">
          <h3 class="card-title">${this.escapeHtml(habit.title)}</h3>
          <span class="badge ${habit.category}">${habit.category}</span>
        </div>
        <div class="card-body">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-weight:600; color:var(--md-sys-color-primary);">🔥 ${streak} Days</span>
            <button class="btn btn-sm ${todayChecked ? 'btn-primary' : 'btn-secondary'}" 
                    onclick="ui.toggleHabitCheckin('${habit.id}')">${todayChecked ? '✓ Completed' : 'Check In'}</button>
          </div>
          ${this.renderHabitCalendar(habit.id)}
        </div>
        <div class="card-footer">
          <div class="card-actions">
            <button class="btn btn-icon btn-sm" onclick="ui.openHabitModal('${habit.id}')">✏️</button>
            <button class="btn btn-icon btn-sm btn-danger" onclick="ui.deleteHabit('${habit.id}')">🗑️</button>
          </div>
          <span>${habit.frequency}</span>
        </div>
      </div>
    `}).join('');
  }

  renderHabitCalendar(habitId) {
    let days = '';
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const isChecked = this.dataStore.getHabitCheckin(habitId, d);
      days += `<div class="calendar-day ${isChecked ? 'completed' : ''} ${i === 0 ? 'today' : ''}" 
                      onclick="ui.toggleHabitCheckinDate('${habitId}', '${d.toISOString()}')">${d.getDate()}</div>`;
    }
    return `<div class="habit-calendar">${days}</div>`;
  }

  getEmptyState(title, icon, text) {
    return `<div class="empty-state"><div class="empty-icon">${icon}</div><h3>No ${title} Yet</h3><p>${text}</p></div>`;
  }

  // Modals
  setupModals() {
    this.closeModal = () => document.getElementById('modal-container').innerHTML = '';
  }

  // NEW: Multi-section Audit Modal
  openAuditModal(id = null) {
    const audit = id ? this.dataStore.getAudit(id) : null;
    const content = audit?.content || {};

    this.renderModal('Audit', audit, `
        <div class="form-group">
            <label class="form-label">Audit Title (e.g. Q1 2024)</label>
            <input type="text" class="form-input" name="title" value="${audit?.title || ''}" required>
        </div>
        <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" class="form-input" name="date" value="${audit?.date ? audit.date.split('T')[0] : new Date().toISOString().split('T')[0]}" required>
        </div>
        
        <div class="modal-tabs">
            <button type="button" class="modal-tab active" onclick="ui.switchModalTab('health')">Health</button>
            <button type="button" class="modal-tab" onclick="ui.switchModalTab('wealth')">Wealth</button>
            <button type="button" class="modal-tab" onclick="ui.switchModalTab('responsibility')">Responsibility</button>
            <button type="button" class="modal-tab" onclick="ui.switchModalTab('personal-growth')">Growth</button>
        </div>

        <div id="tab-health" class="modal-tab-content active">
            <div class="form-group">
                <label class="form-label">Review: Health 💚</label>
                <textarea class="form-textarea" name="content_health" placeholder="Physical & Mental Health review...">${content.health || ''}</textarea>
            </div>
        </div>
        <div id="tab-wealth" class="modal-tab-content">
            <div class="form-group">
                <label class="form-label">Review: Wealth 💰</label>
                <textarea class="form-textarea" name="content_wealth" placeholder="Financial review...">${content.wealth || ''}</textarea>
            </div>
        </div>
        <div id="tab-responsibility" class="modal-tab-content">
            <div class="form-group">
                <label class="form-label">Review: Responsibility 🎓</label>
                <textarea class="form-textarea" name="content_responsibility" placeholder="Duties & Career review...">${content.responsibility || ''}</textarea>
            </div>
        </div>
        <div id="tab-personal-growth" class="modal-tab-content">
            <div class="form-group">
                <label class="form-label">Review: Personal Growth 🌱</label>
                <textarea class="form-textarea" name="content_personal_growth" placeholder="Self-improvement review...">${content['personal-growth'] || content['personal_growth'] || ''}</textarea>
            </div>
        </div>
      `, (data) => {
      // Flatten form data into content object
      const newAudit = {
        title: data.title,
        date: data.date,
        content: {
          health: data.content_health,
          wealth: data.content_wealth,
          responsibility: data.content_responsibility,
          "personal-growth": data.content_personal_growth
        }
      };
      id ? this.dataStore.updateAudit(id, newAudit) : this.dataStore.addAudit(newAudit);
    });
  }

  switchModalTab(tabId) {
    document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.modal-tab-content').forEach(c => c.classList.remove('active'));

    const btn = event.target;
    btn.classList.add('active');
    document.getElementById(`tab-${tabId}`).classList.add('active');
  }

  // Simplified Open Goal/Task/Habit Modals
  openGoalModal(id = null, restoreDraft = false) {
    const isEdit = !!id;
    // If restoring draft, use draft data. If edit, use store data. Else empty.
    let goal = id ? this.dataStore.getGoal(id) : null;

    // Draft State Restoration
    let pendingItems = [];
    if (restoreDraft && this.goalDraft) {
      goal = { ...this.goalDraft }; // Restore form values
      pendingItems = this.goalDraft.pendingItems || [];
    } else if (!isEdit) {
      // New clean goal, reset draft
      this.goalDraft = { pendingItems: [] };
    }

    const audits = this.dataStore.getAudits();

    // Linked Items Logic
    let linkedItemsHtml = '';

    // 1. Existing Linked Items (only if editing an existing goal)
    if (isEdit) {
      const tasks = this.dataStore.getTasks().filter(t => t.goalId === id);
      const habits = this.dataStore.getHabits().filter(h => h.goalId === id);

      if (tasks.length > 0 || habits.length > 0) {
        linkedItemsHtml += `
                <div class="linked-items-section">
                    <div class="linked-items-header"><h4>Linked Items</h4></div>
                    ${tasks.map(t => this.renderLinkedItem(t, 'task', true)).join('')}
                    ${habits.map(h => this.renderLinkedItem(h, 'habit', true)).join('')}
                </div>`;
      }
    }

    // 2. Pending Items (New items added during creation)
    if (pendingItems.length > 0) {
      linkedItemsHtml += `
            <div class="linked-items-section">
                <div class="linked-items-header"><h4>Pending Items (Unsaved)</h4></div>
                ${pendingItems.map((item, idx) => this.renderLinkedItem(item.data, item.type, false, idx)).join('')}
            </div>`;
    }

    // 3. Actions Area (Always show for both New and Edit)
    linkedItemsHtml += `
        <div class="linked-items-section" style="border:none; padding-top:0;">
            <div class="linked-items-header">
                <h4 style="opacity:0">Actions</h4>
                <div class="linked-items-actions">
                     <button type="button" class="btn btn-sm btn-secondary" onclick="ui.handleNestedCreate('habit', '${id || ''}')">+ Habit</button>
                     <button type="button" class="btn btn-sm btn-secondary" onclick="ui.handleNestedCreate('task', '${id || ''}')">+ Task</button>
                </div>
            </div>
            ${(!isEdit && pendingItems.length === 0) ? '<p class="form-hint">Add tasks or habits now, they will be saved when you save the goal.</p>' : ''}
        </div>
    `;

    this.renderModal('Goal', goal, `
        <div class="form-group">
            <label class="form-label">Link Audit (Context)</label>
            <select class="form-select" name="auditId">
                <option value="">Select Audit...</option>
                ${audits.map(a => `<option value="${a.id}" ${goal?.auditId == a.id ? 'selected' : ''}>${a.title}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-select" name="category">
                <option value="health" ${goal?.category == 'health' ? 'selected' : ''}>Health</option>
                <option value="wealth" ${goal?.category == 'wealth' ? 'selected' : ''}>Wealth</option>
                <option value="responsibility" ${goal?.category == 'responsibility' ? 'selected' : ''}>Responsibility</option>
                <option value="personal-growth" ${goal?.category == 'personal-growth' ? 'selected' : ''}>Personal Growth</option>
            </select>
        </div>
        <div class="form-group">
            <label class="form-label">Title</label>
            <input type="text" class="form-input" name="title" value="${goal?.title || ''}" required>
        </div>
        <div class="form-group">
            <label class="form-label">Description</label>
            <textarea class="form-textarea" name="description">${goal?.description || ''}</textarea>
        </div>
        ${linkedItemsHtml}
      `, (data) => {
      // SAVE HANDLER
      if (id) {
        // Edit mode: just update goal
        this.dataStore.updateGoal(id, data);
      } else {
        // 1. Create the Goal
        this.dataStore.addGoal(data);
        const newGoalId = this.dataStore.data.goals[this.dataStore.data.goals.length - 1].id;

        // 2. Create Pending Items linked to new Goal
        if (this.goalDraft && this.goalDraft.pendingItems) {
          this.goalDraft.pendingItems.forEach(item => {
            item.data.goalId = newGoalId;
            // Ensure category matches goal if not set
            if (!item.data.category) item.data.category = data.category;

            if (item.type === 'task') this.dataStore.addTask(item.data);
            if (item.type === 'habit') this.dataStore.addHabit(item.data);
          });
        }
        this.goalDraft = null; // Clear draft
      }
    });
  }

  // Helper to render linked item row
  renderLinkedItem(item, type, isSaved, index = null) {
    const icon = type === 'task' ? (item.completed ? '✅' : '⬜') : '🔄';
    const label = type === 'task' ? 'Task' : 'Habit';
    const onClick = isSaved
      ? `ui.open${type === 'task' ? 'Task' : 'Habit'}Modal('${item.id}')`
      : ''; // Editing pending items not implemented for simplicity, or could allow removing

    return `
        <div class="linked-item ${item.completed ? 'completed' : ''}">
            <div class="linked-item-content">
                <div class="linked-item-title">${icon} ${this.escapeHtml(item.title)} <span style="font-size:0.7em; opacity:0.7">(${label})</span></div>
            </div>
            ${isSaved ? `<button type="button" class="btn btn-icon btn-sm" onclick="${onClick}">✏️</button>` : '<span style="font-size:0.8rem; opacity:0.7">Pending</span>'}
        </div>
      `;
  }

  // Nested Creation Handler
  handleNestedCreate(type, parentGoalId) {
    // 1. Capture current form state to draft
    const form = document.getElementById('modal-form');
    if (form) {
      const formData = new FormData(form);
      const currentData = Object.fromEntries(formData);
      this.goalDraft = {
        ...currentData,
        pendingItems: this.goalDraft?.pendingItems || []
      };
    }

    // 2. Close Goal Modal (temporarily)
    // We don't clear draft here

    // 3. Open Child Modal
    const onSaveChild = (childData) => {
      // Instead of saving to store, add to draft
      if (parentGoalId) {
        // If goal already exists, just save normally? 
        // User request implied creating NEW tasks for NEW goals. 
        // But if editing, we probably want to save immediately or draft?
        // Let's support immediate save for existing goals to keep simple.
        childData.goalId = parentGoalId;
        if (type === 'task') this.dataStore.addTask(childData);
        else this.dataStore.addHabit(childData);
        this.showToast(`${type} added!`);
        // Re-open modal to refresh list
        this.openGoalModal(parentGoalId);
      } else {
        // Draft mode for new Goal
        this.goalDraft.pendingItems.push({ type, data: childData });

        // Re-open Goal Modal (Restoring Draft)
        this.openGoalModal(null, true);
      }
    };

    if (type === 'task') this.openTaskModal(null, parentGoalId, onSaveChild);
    else this.openHabitModal(null, parentGoalId, onSaveChild);
  }

  openTaskModal(id = null, prefillGoalId = null, customSave = null) {
    const task = id ? this.dataStore.getTask(id) : null;
    const goals = this.dataStore.getGoals();
    const selectedGoalId = task?.goalId || prefillGoalId;

    // Auto-select category based on pre-filled goal
    let prefillCategory = 'health';
    if (selectedGoalId && selectedGoalId !== 'null' && selectedGoalId !== '') { // Check 'null' string just in case
      const goal = this.dataStore.getGoal(selectedGoalId);
      if (goal) prefillCategory = goal.category;
    }

    this.renderModal('Task', task, `
        <div class="form-group">
            <label class="form-label">Link Goal</label>
            <select class="form-select" name="goalId" onchange="ui.autoSetCategory(this)">
                <option value="">Select Goal...</option>
                ${goals.map(g => `<option value="${g.id}" data-cat="${g.category}" ${selectedGoalId == g.id ? 'selected' : ''}>${g.title}</option>`).join('')}
            </select>
            ${!selectedGoalId && customSave ? '<p class="form-hint">Note: Task will be linked to the new goal.</p>' : ''}
        </div>
        <input type="hidden" name="category" value="${task?.category || prefillCategory}">
        <div class="form-group">
            <label class="form-label">Title</label>
            <input type="text" class="form-input" name="title" value="${task?.title || ''}" required>
        </div>
        <div class="form-group"><label class="form-label">Description</label><textarea class="form-textarea" name="description">${task?.description || ''}</textarea></div>
        <div class="form-group"><label class="form-label">Deadline</label><input type="date" class="form-input" name="deadline" value="${task?.deadline?.split('T')[0] || ''}"></div>
      `, (data) => {
      if (customSave) {
        customSave(data);
      } else {
        data.completed = task?.completed || false;
        id ? this.dataStore.updateTask(id, data) : this.dataStore.addTask(data);
      }
    });
  }

  openHabitModal(id = null, prefillGoalId = null, customSave = null) {
    const habit = id ? this.dataStore.getHabit(id) : null;
    const goals = this.dataStore.getGoals();
    const selectedGoalId = habit?.goalId || prefillGoalId;

    let prefillCategory = 'health';
    if (selectedGoalId && selectedGoalId !== 'null') {
      const goal = this.dataStore.getGoal(selectedGoalId);
      if (goal) prefillCategory = goal.category;
    }

    this.renderModal('Habit', habit, `
        <div class="form-group">
            <label class="form-label">Link Goal</label>
            <select class="form-select" name="goalId" onchange="ui.autoSetCategory(this)">
                <option value="">Select Goal...</option>
                ${goals.map(g => `<option value="${g.id}" data-cat="${g.category}" ${selectedGoalId == g.id ? 'selected' : ''}>${g.title}</option>`).join('')}
            </select>
             ${!selectedGoalId && customSave ? '<p class="form-hint">Note: Habit will be linked to the new goal.</p>' : ''}
        </div>
        <input type="hidden" name="category" value="${habit?.category || prefillCategory}">
        <div class="form-group"><label class="form-label">Title</label><input type="text" class="form-input" name="title" value="${habit?.title || ''}" required></div>
        <div class="form-group"><label class="form-label">Frequency</label><select class="form-select" name="frequency"><option value="Daily">Daily</option><option value="Weekly">Weekly</option></select></div>
      `, (data) => {
      if (customSave) {
        customSave(data);
      } else {
        id ? this.dataStore.updateHabit(id, data) : this.dataStore.addHabit(data);
      }
    });
  }

  renderModal(type, entity, fields, onSave) {
    document.getElementById('modal-container').innerHTML = `
        <div class="modal-backdrop" onclick="if(event.target===this) ui.closeModal()">
            <div class="modal">
                <div class="modal-header"><h3>${entity ? 'Edit' : 'New'} ${type}</h3><button class="btn btn-icon" onclick="ui.closeModal()">✕</button></div>
                <div class="modal-body"><form id="modal-form">${fields}</form></div>
                <div class="modal-footer"><button class="btn btn-secondary" onclick="ui.closeModal()">Cancel</button><button class="btn btn-primary" onclick="ui.handleSave('${type}')">Save</button></div>
            </div>
        </div>`;
    this.currentSaveHandler = onSave;
  }

  handleSave(type) {
    const form = document.getElementById('modal-form');
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    this.currentSaveHandler(Object.fromEntries(formData));
    this.closeModal(); this.render(); this.showToast(`${type} saved!`);
  }

  autoSetCategory(select) {
    const opt = select.options[select.selectedIndex];
    if (opt.dataset.cat) select.form.querySelector('input[name="category"]').value = opt.dataset.cat;
  }

  deleteAudit(id) { if (confirm('Delete audit?')) { this.dataStore.deleteAudit(id); this.render(); } }
  deleteGoal(id) { if (confirm('Delete goal?')) { this.dataStore.deleteGoal(id); this.render(); } }
  deleteTask(id) { if (confirm('Delete task?')) { this.dataStore.deleteTask(id); this.render(); } }
  deleteHabit(id) { if (confirm('Delete habit?')) { this.dataStore.deleteHabit(id); this.render(); } }

  toggleTaskComplete(id) { const t = this.dataStore.getTask(id); this.dataStore.updateTask(id, { completed: !t.completed }); this.render(); }
  toggleHabitCheckin(id) { this.dataStore.toggleHabitCheckin(id, new Date()); this.render(); }
  toggleHabitCheckinDate(id, ds) { this.dataStore.toggleHabitCheckin(id, new Date(ds)); this.render(); }
  handleQuickAdd() { const s = this.currentSection; if (s == 'audits') this.openAuditModal(); else if (s == 'goals') this.openGoalModal(); else if (s == 'tasks') this.openTaskModal(); else this.openHabitModal(); }

  setupSettings() {
    document.getElementById('export-data-btn').addEventListener('click', () => {
      const blob = new Blob([this.dataStore.exportData()], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'life-audit.json'; a.click();
    });
    document.getElementById('import-data-btn').addEventListener('click', () => document.getElementById('import-file-input').click());
    document.getElementById('import-file-input').addEventListener('change', (e) => {
      const reader = new FileReader();
      reader.onload = (evt) => { if (this.dataStore.importData(evt.target.result)) { this.showToast('Imported!'); this.render(); } };
      if (e.target.files[0]) reader.readAsText(e.target.files[0]);
    });
  }

  calculateGoalProgress(gid) {
    const tasks = this.dataStore.getTasks().filter(t => t.goalId === gid);
    return tasks.length ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) : 0;
  }

  formatDate(s) { return s ? new Date(s).toLocaleDateString() : ''; }
  escapeHtml(t) { return t ? t.replace(/&/g, "&amp;").replace(/</g, "&lt;") : ''; }
  showToast(m) { const t = document.createElement('div'); t.className = 'toast'; t.innerText = m; document.getElementById('toast-container').appendChild(t); setTimeout(() => t.remove(), 3000); }
}

window.addEventListener('DOMContentLoaded', () => { ui = new UIManager(new DataStore()); });
