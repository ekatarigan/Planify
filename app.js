const KEY_NOTIFIED = "planify_notified";

const MONTH_NAMES_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

let tasks = [];
let exams = [];
let userName = "";
let currentUser = null;
let authMode = "login";
let notifEnabled = false;
let currentFilterStatus = "all";
let currentFilterPriority = "all";
let currentFilterCourse = "all";
let searchQuery = "";
let editingTaskId = null;
let isInitialLoading = true;
let loadErrorMessage = "";

const todayDate = new Date();
let calYear = todayDate.getFullYear();
let calMonth = todayDate.getMonth();
let selectedDateKey = formatLocalDateKey(todayDate);
let activeViewMode = "cards";

let pomoSettings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15
};

let pomoMode = "focus";
let pomoTimeLeft = 25 * 60;
let pomoIsRunning = false;
let pomoTimerInterval = null;
let pomoEndTime = 0;

let pomoStats = {
  date: formatLocalDateKey(new Date()),
  completedSessions: 0,
  totalFocusMinutes: 0
};

let toastTimer = null;

const elements = {
  brandHomeLink: document.getElementById("brandHomeLink"),
  headerActions: document.getElementById("headerActions"),
  authSection: document.getElementById("authSection"),
  mainContent: document.getElementById("mainContent"),
  authLoginTab: document.getElementById("authLoginTab"),
  authRegisterTab: document.getElementById("authRegisterTab"),
  authCardTitle: document.getElementById("authCardTitle"),
  authCardSubtitle: document.getElementById("authCardSubtitle"),
  authError: document.getElementById("authError"),
  authForm: document.getElementById("authForm"),
  authUserInput: document.getElementById("authUserInput"),
  authDisplayNameGroup: document.getElementById("authDisplayNameGroup"),
  authDisplayNameInput: document.getElementById("authDisplayNameInput"),
  authPasswordInput: document.getElementById("authPasswordInput"),
  authSubmitBtn: document.getElementById("authSubmitBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  userProfileBtn: document.getElementById("userProfileBtn"),
  headerUserAvatar: document.getElementById("headerUserAvatar"),
  headerUserName: document.getElementById("headerUserName"),
  openAddModalBtn: document.getElementById("openAddModalBtn"),

  greetingTitle: document.getElementById("greetingTitle"),
  greetingSubtitle: document.getElementById("greetingSubtitle"),
  quickFocusBtn: document.getElementById("quickFocusBtn"),
  quickTodayBtn: document.getElementById("quickTodayBtn"),

  statTotalTasks: document.getElementById("statTotalTasks"),
  statPendingTasks: document.getElementById("statPendingTasks"),
  statCompletedTasks: document.getElementById("statCompletedTasks"),
  statOverdueTasks: document.getElementById("statOverdueTasks"),
  progressPercentage: document.getElementById("progressPercentage"),
  progressBarFill: document.getElementById("progressBarFill"),
  progressTrack: document.getElementById("progressTrack"),
  progressDetailText: document.getElementById("progressDetailText"),

  upcomingSection: document.getElementById("upcomingSection"),
  upcomingTotalBadge: document.getElementById("upcomingTotalBadge"),
  upcomingGroupsContainer: document.getElementById("upcomingGroupsContainer"),

  viewCardsBtn: document.getElementById("viewCardsBtn"),
  viewCalendarBtn: document.getElementById("viewCalendarBtn"),
  viewPomodoroBtn: document.getElementById("viewPomodoroBtn"),
  controlsSection: document.getElementById("controlsSection"),
  tasksSection: document.getElementById("tasksSection"),
  calendarSection: document.getElementById("calendarSection"),
  pomodoroSection: document.getElementById("pomodoroSection"),

  filterTabs: document.querySelectorAll(".filter-tabs .tab-btn"),
  courseFilterSelect: document.getElementById("courseFilterSelect"),
  priorityFilterSelect: document.getElementById("priorityFilterSelect"),
  searchInput: document.getElementById("searchInput"),

  loadingState: document.getElementById("loadingState"),
  errorState: document.getElementById("errorState"),
  errorStateMessage: document.getElementById("errorStateMessage"),
  retryLoadBtn: document.getElementById("retryLoadBtn"),
  tasksGrid: document.getElementById("tasksGrid"),
  emptyState: document.getElementById("emptyState"),
  emptyStateTitle: document.getElementById("emptyStateTitle"),
  emptyStateDesc: document.getElementById("emptyStateDesc"),
  emptyStateResetBtn: document.getElementById("emptyStateResetBtn"),
  emptyStateAddBtn: document.getElementById("emptyStateAddBtn"),
  syncStatusText: document.getElementById("syncStatusText"),

  calendarMonthTitle: document.getElementById("calendarMonthTitle"),
  prevMonthBtn: document.getElementById("prevMonthBtn"),
  nextMonthBtn: document.getElementById("nextMonthBtn"),
  todayBtn: document.getElementById("todayBtn"),
  calendarDaysGrid: document.getElementById("calendarDaysGrid"),
  selectedDayCard: document.getElementById("selectedDayCard"),
  selectedDayTitle: document.getElementById("selectedDayTitle"),
  selectedDaySubtitle: document.getElementById("selectedDaySubtitle"),
  selectedDayTasksList: document.getElementById("selectedDayTasksList"),
  addForDateBtn: document.getElementById("addForDateBtn"),

  pomoFocusBtn: document.getElementById("pomoFocusBtn"),
  pomoShortBreakBtn: document.getElementById("pomoShortBreakBtn"),
  pomoLongBreakBtn: document.getElementById("pomoLongBreakBtn"),
  pomoTimerDisplay: document.getElementById("pomoTimerDisplay"),
  pomoTaskSelect: document.getElementById("pomoTaskSelect"),
  pomoStartPauseBtn: document.getElementById("pomoStartPauseBtn"),
  pomoResetBtn: document.getElementById("pomoResetBtn"),
  pomoSkipBtn: document.getElementById("pomoSkipBtn"),
  pomoSessionsCompleted: document.getElementById("pomoSessionsCompleted"),
  pomoTotalTime: document.getElementById("pomoTotalTime"),

  taskModal: document.getElementById("taskModal"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelModalBtn: document.getElementById("cancelModalBtn"),
  modalHeading: document.getElementById("modalHeading"),
  taskForm: document.getElementById("taskForm"),
  editTaskId: document.getElementById("editTaskId"),
  taskNameInput: document.getElementById("taskNameInput"),
  courseInput: document.getElementById("courseInput"),
  deadlineInput: document.getElementById("deadlineInput"),
  priorityInput: document.getElementById("priorityInput"),
  statusInput: document.getElementById("statusInput"),
  taskNotesInput: document.getElementById("taskNotesInput"),
  taskSubtasksInput: document.getElementById("taskSubtasksInput"),
  saveTaskBtn: document.getElementById("saveTaskBtn"),
  nameError: document.getElementById("nameError"),
  courseError: document.getElementById("courseError"),
  deadlineError: document.getElementById("deadlineError"),

  onboardingModal: document.getElementById("onboardingModal"),
  onboardingForm: document.getElementById("onboardingForm"),
  onboardingNameInput: document.getElementById("onboardingNameInput"),

  settingsModal: document.getElementById("settingsModal"),
  settingsForm: document.getElementById("settingsForm"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  cancelSettingsBtn: document.getElementById("cancelSettingsBtn"),
  settingsNameInput: document.getElementById("settingsNameInput"),
  settingsFocusDuration: document.getElementById("settingsFocusDuration"),
  settingsShortBreakDuration: document.getElementById("settingsShortBreakDuration"),
  settingsLongBreakDuration: document.getElementById("settingsLongBreakDuration"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  clearAllDataBtn: document.getElementById("clearAllDataBtn"),
  exportDataBtn: document.getElementById("exportDataBtn"),
  importDataBtn: document.getElementById("importDataBtn"),
  importFileInput: document.getElementById("importFileInput"),
  enableNotifBtn: document.getElementById("enableNotifBtn"),

  examForm: document.getElementById("examForm"),
  examCourseInput: document.getElementById("examCourseInput"),
  examTypeInput: document.getElementById("examTypeInput"),
  examDateInput: document.getElementById("examDateInput"),
  examList: document.getElementById("examList"),

  toast: document.getElementById("toastNotification")
};

// ── API client ──

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error((data && data.error) || `Permintaan gagal (${res.status}).`);
  }
  return data;
}

function setSyncStatus(text) {
  if (elements.syncStatusText) {
    elements.syncStatusText.textContent = text;
  }
}

// ── Bootstrap ──

document.addEventListener("DOMContentLoaded", () => {
  initPlanify();
});

async function initPlanify() {
  applyTheme();
  setupEventListeners();
  await checkAuthAndBoot();
  startReminderLoop();
}

function showAuthView() {
  currentUser = null;
  elements.authSection?.classList.remove("hidden");
  elements.mainContent?.classList.add("hidden");
  elements.headerActions?.classList.add("hidden");
  elements.onboardingModal?.classList.add("hidden");
  setSyncStatus("Masuk untuk menyinkronkan data");
  elements.authUserInput?.focus();
}

function showWorkspaceView() {
  elements.authSection?.classList.add("hidden");
  elements.mainContent?.classList.remove("hidden");
  elements.headerActions?.classList.remove("hidden");
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegister = mode === "register";

  elements.authLoginTab?.classList.toggle("active", !isRegister);
  elements.authLoginTab?.setAttribute("aria-selected", String(!isRegister));
  elements.authRegisterTab?.classList.toggle("active", isRegister);
  elements.authRegisterTab?.setAttribute("aria-selected", String(isRegister));
  elements.authDisplayNameGroup?.classList.toggle("hidden", !isRegister);
  elements.authError?.classList.add("hidden");

  if (elements.authCardTitle) {
    elements.authCardTitle.textContent = isRegister ? "Buat Akun Planify" : "Masuk ke Akun Planify";
  }
  if (elements.authCardSubtitle) {
    elements.authCardSubtitle.textContent = isRegister
      ? "Daftar dengan username dan password baru."
      : "Masukkan username dan password akunmu.";
  }
  if (elements.authSubmitBtn) {
    elements.authSubmitBtn.textContent = isRegister ? "Daftar & Masuk" : "Masuk";
  }
  if (elements.authPasswordInput) {
    elements.authPasswordInput.setAttribute("autocomplete", isRegister ? "new-password" : "current-password");
  }
}

function showAuthError(message) {
  if (!elements.authError) return;
  elements.authError.textContent = message;
  elements.authError.classList.remove("hidden");
}

async function checkAuthAndBoot() {
  try {
    const res = await apiRequest("/api/auth/me");
    if (res.authenticated && res.user) {
      currentUser = res.user;
      showWorkspaceView();
      await loadStateFromBackend();
      return;
    }
  } catch {
    // Fall back to auth view if session check fails.
  }
  showAuthView();
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  elements.authError?.classList.add("hidden");

  const user = elements.authUserInput?.value.trim() || "";
  const password = elements.authPasswordInput?.value || "";
  const displayName = elements.authDisplayNameInput?.value.trim() || "";

  if (!user || !password) {
    showAuthError("Username dan password wajib diisi.");
    return;
  }

  const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
  const payload = authMode === "register"
    ? { user, password, displayName }
    : { user, password };

  if (elements.authSubmitBtn) {
    elements.authSubmitBtn.disabled = true;
    elements.authSubmitBtn.textContent = "Memproses...";
  }

  try {
    const res = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    currentUser = res.user;
    elements.authForm?.reset();
    showWorkspaceView();
    await loadStateFromBackend();
    showToast(`Selamat datang, ${res.user.displayName || res.user.username}.`);
  } catch (err) {
    showAuthError(err.message || "Autentikasi gagal.");
  } finally {
    if (elements.authSubmitBtn) {
      elements.authSubmitBtn.disabled = false;
      elements.authSubmitBtn.textContent = authMode === "register" ? "Daftar & Masuk" : "Masuk";
    }
  }
}

async function handleLogout() {
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
  } catch {
    // Proceed to clear client state even if network fails.
  }
  tasks = [];
  exams = [];
  userName = "";
  closeTaskModal();
  closeSettingsModal();
  setAuthMode("login");
  showAuthView();
  showToast("Kamu telah keluar dari akun.");
}

async function loadStateFromBackend() {
  isInitialLoading = true;
  loadErrorMessage = "";
  renderLoadingOrErrorState();
  setSyncStatus("Menyinkronkan data...");

  try {
    const todayKey = formatLocalDateKey(new Date());
    const data = await apiRequest(`/api/state?date=${encodeURIComponent(todayKey)}`);

    const profile = data.profile || {};
    userName = (profile.userName || "").trim();
    notifEnabled = Boolean(profile.notifEnabled);

    if (profile.pomoSettings) {
      pomoSettings = {
        focusDuration: profile.pomoSettings.focusDuration || 25,
        shortBreakDuration: profile.pomoSettings.shortBreakDuration || 5,
        longBreakDuration: profile.pomoSettings.longBreakDuration || 15
      };
    }

    tasks = Array.isArray(data.tasks) ? data.tasks : [];
    exams = Array.isArray(data.exams) ? data.exams : [];
    pomoStats = data.pomoStats || {
      date: todayKey,
      completedSessions: 0,
      totalFocusMinutes: 0
    };

    isInitialLoading = false;
    updateUserDisplay();
    resetPomoTimer();
    updatePomoStatsDisplay();
    updateNotifButton();
    renderApp();
    checkFirstTimeOnboarding();
    setSyncStatus("Tersinkronisasi dengan PostgreSQL");
  } catch (err) {
    isInitialLoading = false;
    loadErrorMessage = err.message || "Tidak dapat terhubung ke server.";
    renderLoadingOrErrorState();
    setSyncStatus("Sinkronisasi gagal");
  }
}

function renderLoadingOrErrorState() {
  if (isInitialLoading) {
    elements.loadingState?.classList.remove("hidden");
    elements.errorState?.classList.add("hidden");
    elements.emptyState?.classList.add("hidden");
    if (elements.tasksGrid) elements.tasksGrid.innerHTML = "";
    return;
  }

  elements.loadingState?.classList.add("hidden");

  if (loadErrorMessage) {
    elements.errorState?.classList.remove("hidden");
    elements.emptyState?.classList.add("hidden");
    if (elements.errorStateMessage) elements.errorStateMessage.textContent = loadErrorMessage;
    if (elements.tasksGrid) elements.tasksGrid.innerHTML = "";
  } else {
    elements.errorState?.classList.add("hidden");
  }
}

// ── Theme & profile ──

function applyTheme() {
  document.documentElement.setAttribute("data-theme", "light");
}

function updateUserDisplay() {
  const displayName = userName || "Student";
  if (elements.headerUserName) elements.headerUserName.textContent = displayName;
  if (elements.headerUserAvatar) elements.headerUserAvatar.textContent = displayName.charAt(0).toUpperCase();

  const hour = new Date().getHours();
  let timeGreeting = "Good morning";
  if (hour >= 12 && hour < 17) {
    timeGreeting = "Good afternoon";
  } else if (hour >= 17 || hour < 5) {
    timeGreeting = "Good evening";
  }

  if (elements.greetingTitle) {
    elements.greetingTitle.textContent = `${timeGreeting}, ${displayName}!`;
  }
  if (elements.greetingSubtitle) {
    elements.greetingSubtitle.textContent = "Here's your study plan for today.";
  }
}

function checkFirstTimeOnboarding() {
  if (!userName || userName.trim() === "") {
    if (elements.onboardingModal) {
      elements.onboardingModal.classList.remove("hidden");
      elements.onboardingNameInput?.focus();
    }
  }
}

// ── Deadline & overdue rules ──

// Completed tasks are never counted as overdue.
function isTaskOverdue(task) {
  if (task.status === "Completed") return false;
  if (!task.deadline) return false;
  const deadlineDate = new Date(task.deadline);
  return !isNaN(deadlineDate.getTime()) && deadlineDate.getTime() < Date.now();
}

function formatDeadline(isoString) {
  if (!isoString) return { text: "-", isOverdue: false };

  const deadlineDate = new Date(isoString);
  if (isNaN(deadlineDate.getTime())) return { text: "-", isOverdue: false };

  const now = new Date();
  const diffMs = deadlineDate.getTime() - now.getTime();
  const dateFormatted = deadlineDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });

  if (diffMs < 0) {
    return { text: `Terlewat (${dateFormatted})`, isOverdue: true };
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTomorrow = startOfToday + 86400000;
  const startOfDayAfter = startOfToday + 86400000 * 2;
  const targetTime = deadlineDate.getTime();

  if (targetTime >= startOfToday && targetTime < startOfTomorrow) {
    return { text: `Hari ini, ${dateFormatted}`, isOverdue: false };
  }
  if (targetTime >= startOfTomorrow && targetTime < startOfDayAfter) {
    return { text: `Besok, ${dateFormatted}`, isOverdue: false };
  }
  return { text: dateFormatted, isOverdue: false };
}

// ── Dashboard & upcoming tasks ──

function updateDashboard() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const pending = tasks.filter(t => t.status === "To Do" || t.status === "In Progress").length;
  const overdue = tasks.filter(t => isTaskOverdue(t)).length;

  if (elements.statTotalTasks) elements.statTotalTasks.textContent = total;
  if (elements.statPendingTasks) elements.statPendingTasks.textContent = pending;
  if (elements.statCompletedTasks) elements.statCompletedTasks.textContent = completed;
  if (elements.statOverdueTasks) elements.statOverdueTasks.textContent = overdue;

  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  if (elements.progressPercentage) elements.progressPercentage.textContent = `${percentage}%`;
  if (elements.progressBarFill) elements.progressBarFill.style.width = `${percentage}%`;
  if (elements.progressTrack) elements.progressTrack.setAttribute("aria-valuenow", String(percentage));
  if (elements.progressDetailText) {
    elements.progressDetailText.textContent = `${completed} dari ${total} tugas selesai`;
  }

  renderUpcomingTasks();
}

function renderUpcomingTasks() {
  if (!elements.upcomingGroupsContainer) return;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 86400000 - 1;
  const endOfTomorrow = endOfToday + 86400000;
  const endOfWeek = startOfToday + 86400000 * 7;

  const activeTasks = tasks.filter(t => t.status !== "Completed");
  const overdueList = [];
  const todayList = [];
  const tomorrowList = [];
  const thisWeekList = [];

  activeTasks.forEach(task => {
    if (!task.deadline) return;
    const time = new Date(task.deadline).getTime();
    if (time < now.getTime()) overdueList.push(task);
    else if (time <= endOfToday) todayList.push(task);
    else if (time <= endOfTomorrow) tomorrowList.push(task);
    else if (time <= endOfWeek) thisWeekList.push(task);
  });

  const totalUpcoming = overdueList.length + todayList.length + tomorrowList.length + thisWeekList.length;
  if (elements.upcomingTotalBadge) {
    elements.upcomingTotalBadge.textContent = `${totalUpcoming} Tugas Perhatian`;
  }

  const sortByDeadline = (a, b) => new Date(a.deadline) - new Date(b.deadline);
  overdueList.sort(sortByDeadline);
  todayList.sort(sortByDeadline);
  tomorrowList.sort(sortByDeadline);
  thisWeekList.sort(sortByDeadline);

  function createUpcomingColumnHTML(title, list, isOverdueCol = false) {
    const itemsHtml = list.length === 0
      ? `<div class="upcoming-empty">Tidak ada tugas</div>`
      : list.map(t => {
        const dInfo = formatDeadline(t.deadline);
        return `
          <div class="upcoming-item ${isOverdueCol ? "is-overdue" : ""}" data-task-id="${escapeHtml(t.id)}">
            <div class="upcoming-item-left">
              <span class="upcoming-item-title" title="${escapeHtml(t.name)}">${escapeHtml(t.name)}</span>
              <div class="upcoming-item-meta">
                <span class="upcoming-course">${escapeHtml(t.course)}</span> &bull;
                <span>${escapeHtml(dInfo.text)}</span>
              </div>
            </div>
            <button class="upcoming-item-btn" data-action="toggle-complete" data-id="${escapeHtml(t.id)}"
              title="Tandai Selesai" aria-label="Tandai ${escapeHtml(t.name)} selesai" type="button">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </button>
          </div>
        `;
      }).join("");

    return `
      <div class="upcoming-column">
        <div class="upcoming-col-title ${isOverdueCol && list.length > 0 ? "is-overdue-heading" : ""}">
          <span>${title}</span>
          <span class="upcoming-col-count ${isOverdueCol && list.length > 0 ? "is-overdue-count" : ""}">${list.length}</span>
        </div>
        ${itemsHtml}
      </div>
    `;
  }

  elements.upcomingGroupsContainer.innerHTML = `
    ${createUpcomingColumnHTML("Overdue", overdueList, true)}
    ${createUpcomingColumnHTML("Hari Ini", todayList)}
    ${createUpcomingColumnHTML("Besok", tomorrowList)}
    ${createUpcomingColumnHTML("Minggu Ini", thisWeekList)}
  `;
}

// ── Filters & task cards ──

function updateCourseFilterOptions() {
  if (!elements.courseFilterSelect) return;

  const currentVal = elements.courseFilterSelect.value;
  const courses = Array.from(new Set(tasks.map(t => t.course.trim()).filter(Boolean))).sort();

  let optionsHTML = '<option value="all">Semua Mata Kuliah</option>';
  courses.forEach(c => {
    const isSelected = c === currentVal ? "selected" : "";
    optionsHTML += `<option value="${escapeHtml(c)}" ${isSelected}>${escapeHtml(c)}</option>`;
  });

  elements.courseFilterSelect.innerHTML = optionsHTML;
}

function getFilteredTasks() {
  return tasks.filter(task => {
    let matchStatus = true;
    if (currentFilterStatus === "Overdue") {
      matchStatus = isTaskOverdue(task);
    } else if (currentFilterStatus !== "all") {
      matchStatus = task.status === currentFilterStatus;
    }

    const matchPriority = currentFilterPriority === "all" || task.priority === currentFilterPriority;
    const matchCourse = currentFilterCourse === "all" || task.course.toLowerCase() === currentFilterCourse.toLowerCase();

    const query = searchQuery.trim().toLowerCase();
    const matchSearch = query === "" ||
      task.name.toLowerCase().includes(query) ||
      task.course.toLowerCase().includes(query);

    return matchStatus && matchPriority && matchCourse && matchSearch;
  });
}

function hasActiveFilters() {
  return currentFilterStatus !== "all" ||
    currentFilterPriority !== "all" ||
    currentFilterCourse !== "all" ||
    searchQuery.trim() !== "";
}

function renderApp() {
  renderLoadingOrErrorState();
  if (isInitialLoading || loadErrorMessage) return;

  updateDashboard();
  updateCourseFilterOptions();
  updatePomoTaskDropdown();
  renderExams();

  const filteredTasks = getFilteredTasks().sort((a, b) =>
    (a.status === "Completed") - (b.status === "Completed") ||
    new Date(a.deadline) - new Date(b.deadline)
  );

  if (filteredTasks.length === 0) {
    if (elements.tasksGrid) elements.tasksGrid.innerHTML = "";
    if (elements.emptyState) {
      elements.emptyState.classList.remove("hidden");
      const filteredOut = tasks.length > 0 && hasActiveFilters();
      if (elements.emptyStateTitle) {
        elements.emptyStateTitle.textContent = filteredOut
          ? "Tidak ada tugas yang cocok dengan filter saat ini."
          : "Belum ada tugas. Yuk, tambahkan tugas pertamamu!";
      }
      if (elements.emptyStateDesc) {
        elements.emptyStateDesc.textContent = filteredOut
          ? "Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh tugas."
          : "Mulai rencanakan studimu dengan menambahkan tugas kuliah di sini.";
      }
      elements.emptyStateResetBtn?.classList.toggle("hidden", !filteredOut);
    }
  } else {
    elements.emptyState?.classList.add("hidden");
    if (elements.tasksGrid) {
      elements.tasksGrid.innerHTML = filteredTasks.map(createTaskCardHTML).join("");
    }
  }

  renderCalendar();
  renderSelectedDayTasks();
}

function subtasksHTML(task) {
  const subs = Array.isArray(task.subtasks) ? task.subtasks : [];
  if (!subs.length) return "";
  const done = subs.filter(s => s.done).length;
  return `<div class="subtask-list">
    <div class="subtask-progress">${done}/${subs.length} subtugas selesai</div>
    ${subs.map((s, idx) =>
      `<label class="subtask-item ${s.done ? "is-done" : ""}">
        <input type="checkbox" data-action="toggle-subtask" data-id="${escapeHtml(task.id)}" data-sub-idx="${idx}" ${s.done ? "checked" : ""}>
        <span>${escapeHtml(s.text)}</span>
      </label>`
    ).join("")}
  </div>`;
}

function createTaskCardHTML(task) {
  const isCompleted = task.status === "Completed";
  const overdue = isTaskOverdue(task);
  const priorityClass = `priority-${task.priority.toLowerCase()}`;
  const deadlineFormatted = formatDeadline(task.deadline);

  let statusBadgeClass = "status-todo";
  if (task.status === "In Progress") statusBadgeClass = "status-progress";
  if (task.status === "Completed") statusBadgeClass = "status-completed";

  const toggleBtnTitle = isCompleted ? "Batalkan tanda selesai" : "Tandai tugas sebagai selesai";

  return `
    <article class="task-card ${isCompleted ? "is-completed" : ""}" data-task-id="${escapeHtml(task.id)}">
      <div>
        <div class="card-header">
          <span class="course-tag" title="${escapeHtml(task.course)}">${escapeHtml(task.course)}</span>
          <span class="priority-badge ${priorityClass}">${escapeHtml(task.priority)}</span>
        </div>

        <h3 class="task-title">${escapeHtml(task.name)}</h3>
        ${task.notes ? `<p class="task-notes">${escapeHtml(task.notes)}</p>` : ""}
        ${subtasksHTML(task)}

        <div class="deadline-info ${overdue ? "is-overdue" : ""}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <span>${escapeHtml(deadlineFormatted.text)}</span>
        </div>
      </div>

      <div class="card-footer">
        <span class="status-pill ${statusBadgeClass}">${escapeHtml(task.status)}</span>

        <div class="card-actions">
          <button class="action-btn" data-action="focus-task" data-id="${escapeHtml(task.id)}"
            title="Fokus pada tugas ini" aria-label="Fokus pada ${escapeHtml(task.name)}" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          </button>

          <button class="action-btn btn-complete-toggle" data-action="toggle-complete" data-id="${escapeHtml(task.id)}"
            title="${toggleBtnTitle}" aria-label="${toggleBtnTitle}" type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </button>

          <button class="action-btn" data-action="edit" data-id="${escapeHtml(task.id)}"
            title="Edit Tugas" aria-label="Edit ${escapeHtml(task.name)}" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>

          <button class="action-btn btn-delete" data-action="delete" data-id="${escapeHtml(task.id)}"
            title="Hapus Tugas" aria-label="Hapus ${escapeHtml(task.name)}" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  `;
}

// ── Calendar ──

function formatLocalDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateKeyFromISO(isoString) {
  if (!isoString) return "";
  return formatLocalDateKey(new Date(isoString));
}

function getTasksForDateKey(dateKey) {
  return tasks.filter(t => getDateKeyFromISO(t.deadline) === dateKey);
}

function renderCalendar() {
  if (!elements.calendarDaysGrid) return;

  if (elements.calendarMonthTitle) {
    elements.calendarMonthTitle.textContent = `${MONTH_NAMES_ID[calMonth]} ${calYear}`;
  }

  const todayKey = formatLocalDateKey(new Date());
  const firstDayOfMonth = new Date(calYear, calMonth, 1);
  const lastDayOfMonth = new Date(calYear, calMonth + 1, 0);

  let startDayIndex = firstDayOfMonth.getDay() - 1;
  if (startDayIndex === -1) startDayIndex = 6;

  const totalDaysCurrentMonth = lastDayOfMonth.getDate();
  const prevMonthLastDay = new Date(calYear, calMonth, 0).getDate();
  const totalCells = Math.ceil((startDayIndex + totalDaysCurrentMonth) / 7) * 7;

  let cellsHTML = "";
  for (let i = 0; i < totalCells; i++) {
    let dayNum;
    let cellDate;
    let isOtherMonth = false;

    if (i < startDayIndex) {
      dayNum = prevMonthLastDay - startDayIndex + i + 1;
      cellDate = new Date(calYear, calMonth - 1, dayNum);
      isOtherMonth = true;
    } else if (i < startDayIndex + totalDaysCurrentMonth) {
      dayNum = i - startDayIndex + 1;
      cellDate = new Date(calYear, calMonth, dayNum);
    } else {
      dayNum = i - (startDayIndex + totalDaysCurrentMonth) + 1;
      cellDate = new Date(calYear, calMonth + 1, dayNum);
      isOtherMonth = true;
    }

    const cellDateKey = formatLocalDateKey(cellDate);
    const isToday = cellDateKey === todayKey;
    const isSelected = cellDateKey === selectedDateKey;
    const dayTasks = getTasksForDateKey(cellDateKey);
    const taskCount = dayTasks.length;

    let pillsHTML = "";
    const maxVisiblePills = 2;
    dayTasks.slice(0, maxVisiblePills).forEach(task => {
      const pClass = `priority-${task.priority.toLowerCase()}`;
      const isComp = task.status === "Completed" ? "is-completed" : "";
      pillsHTML += `
        <span class="cal-task-pill ${pClass} ${isComp}" title="${escapeHtml(task.name)} (${escapeHtml(task.priority)})">
          <span>${escapeHtml(task.name)}</span>
        </span>
      `;
    });

    if (taskCount > maxVisiblePills) {
      pillsHTML += `<span class="cal-more-text">+${taskCount - maxVisiblePills} lagi</span>`;
    }

    let dotsHTML = "";
    dayTasks.slice(0, 3).forEach(task => {
      dotsHTML += `<span class="legend-dot dot-${task.priority.toLowerCase()}" aria-hidden="true"></span>`;
    });

    cellsHTML += `
      <button type="button"
        class="calendar-day-cell ${isOtherMonth ? "is-other-month" : ""} ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}"
        data-date-key="${cellDateKey}"
        aria-pressed="${isSelected ? "true" : "false"}"
        aria-label="${dayNum} ${MONTH_NAMES_ID[cellDate.getMonth()]} ${cellDate.getFullYear()}, ${taskCount} tugas">
        <span class="day-header-row">
          <span class="day-number">${dayNum}</span>
          ${taskCount > 0 ? `<span class="cal-task-count">${taskCount}</span>` : ""}
        </span>
        <span class="cal-tasks-container">${pillsHTML}</span>
        <span class="cal-dots-row">${dotsHTML}</span>
      </button>
    `;
  }

  elements.calendarDaysGrid.innerHTML = cellsHTML;
}

function renderSelectedDayTasks() {
  if (!elements.selectedDayTasksList) return;

  const [y, m, d] = selectedDateKey.split("-").map(Number);
  const selectedDateObj = new Date(y, m - 1, d);
  const formattedDateString = selectedDateObj.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  if (elements.selectedDayTitle) {
    elements.selectedDayTitle.textContent = `Tugas: ${formattedDateString}`;
  }

  const dayTasks = getTasksForDateKey(selectedDateKey);
  if (dayTasks.length === 0) {
    elements.selectedDayTasksList.innerHTML = `
      <div class="selected-empty-notice">
        Belum ada tugas dengan deadline pada tanggal ini.
      </div>
    `;
    return;
  }

  elements.selectedDayTasksList.innerHTML = dayTasks.map(task => {
    const isComp = task.status === "Completed";
    const pClass = `priority-${task.priority.toLowerCase()}`;
    const deadlineTime = new Date(task.deadline).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit"
    });

    return `
      <div class="selected-task-row ${isComp ? "is-completed" : ""}" data-task-id="${escapeHtml(task.id)}">
        <div class="selected-task-left">
          <button class="action-btn btn-complete-toggle" data-action="toggle-complete" data-id="${escapeHtml(task.id)}"
            title="Ubah Status" aria-label="Ubah status ${escapeHtml(task.name)}" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </button>
          <div>
            <div class="selected-task-title">${escapeHtml(task.name)}</div>
            <div class="selected-task-time">
              <span>${escapeHtml(task.course)}</span> &bull;
              <span>Pukul ${escapeHtml(deadlineTime)}</span>
            </div>
          </div>
        </div>
        <div class="selected-task-right">
          <span class="priority-badge ${pClass}">${escapeHtml(task.priority)}</span>
          <button class="action-btn" data-action="edit" data-id="${escapeHtml(task.id)}"
            title="Edit" aria-label="Edit ${escapeHtml(task.name)}" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="action-btn btn-delete" data-action="delete" data-id="${escapeHtml(task.id)}"
            title="Hapus" aria-label="Hapus ${escapeHtml(task.name)}" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// ── Focus mode / Pomodoro ──

function updatePomoTaskDropdown() {
  if (!elements.pomoTaskSelect) return;

  const currentVal = elements.pomoTaskSelect.value;
  const activeTasks = tasks.filter(t => t.status !== "Completed");

  let optionsHTML = '<option value="">General Study / Belajar Bebas</option>';
  activeTasks.forEach(t => {
    const isSelected = t.id === currentVal ? "selected" : "";
    optionsHTML += `<option value="${escapeHtml(t.id)}" ${isSelected}>${escapeHtml(t.course)} - ${escapeHtml(t.name)}</option>`;
  });

  elements.pomoTaskSelect.innerHTML = optionsHTML;
}

function setPomoMode(mode) {
  pomoMode = mode;
  pomoIsRunning = false;
  clearInterval(pomoTimerInterval);

  elements.pomoFocusBtn?.classList.toggle("active", mode === "focus");
  elements.pomoFocusBtn?.setAttribute("aria-selected", String(mode === "focus"));
  elements.pomoShortBreakBtn?.classList.toggle("active", mode === "shortBreak");
  elements.pomoShortBreakBtn?.setAttribute("aria-selected", String(mode === "shortBreak"));
  elements.pomoLongBreakBtn?.classList.toggle("active", mode === "longBreak");
  elements.pomoLongBreakBtn?.setAttribute("aria-selected", String(mode === "longBreak"));

  resetPomoTimer();
  updatePomoButtonUI();
}

function resetPomoTimer() {
  pomoIsRunning = false;
  clearInterval(pomoTimerInterval);

  if (pomoMode === "focus") {
    pomoTimeLeft = (pomoSettings.focusDuration || 25) * 60;
  } else if (pomoMode === "shortBreak") {
    pomoTimeLeft = (pomoSettings.shortBreakDuration || 5) * 60;
  } else {
    pomoTimeLeft = (pomoSettings.longBreakDuration || 15) * 60;
  }

  updatePomoModeLabels();
  updatePomoDisplay();
  updatePomoButtonUI();
  document.title = "Planify - Plan smarter, study better.";
}

function updatePomoModeLabels() {
  if (elements.pomoFocusBtn) elements.pomoFocusBtn.textContent = `Focus (${pomoSettings.focusDuration || 25}m)`;
  if (elements.pomoShortBreakBtn) elements.pomoShortBreakBtn.textContent = `Short Break (${pomoSettings.shortBreakDuration || 5}m)`;
  if (elements.pomoLongBreakBtn) elements.pomoLongBreakBtn.textContent = `Long Break (${pomoSettings.longBreakDuration || 15}m)`;
}

function updatePomoDisplay() {
  const mins = Math.floor(pomoTimeLeft / 60);
  const secs = pomoTimeLeft % 60;
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  if (elements.pomoTimerDisplay) {
    elements.pomoTimerDisplay.textContent = formatted;
  }

  if (pomoIsRunning) {
    const modeLabel = pomoMode === "focus" ? "Focus" : "Break";
    document.title = `(${formatted}) ${modeLabel} - Planify`;
  }
}

function updatePomoButtonUI() {
  if (!elements.pomoStartPauseBtn) return;
  if (pomoIsRunning) {
    elements.pomoStartPauseBtn.textContent = "Pause";
    elements.pomoStartPauseBtn.classList.remove("btn-primary");
    elements.pomoStartPauseBtn.classList.add("btn-secondary");
  } else {
    elements.pomoStartPauseBtn.textContent = pomoMode === "focus" ? "Mulai Fokus" : "Mulai Istirahat";
    elements.pomoStartPauseBtn.classList.add("btn-primary");
    elements.pomoStartPauseBtn.classList.remove("btn-secondary");
  }
}

function togglePomoStartPause() {
  if (pomoIsRunning) {
    pomoIsRunning = false;
    clearInterval(pomoTimerInterval);
    updatePomoButtonUI();
  } else {
    pomoIsRunning = true;
    updatePomoButtonUI();

    // Anchor end timestamp so background tab throttling does not drift the countdown.
    pomoEndTime = Date.now() + pomoTimeLeft * 1000;
    pomoTimerInterval = setInterval(() => {
      pomoTimeLeft = Math.max(0, Math.round((pomoEndTime - Date.now()) / 1000));
      updatePomoDisplay();

      if (pomoTimeLeft <= 0) {
        clearInterval(pomoTimerInterval);
        pomoIsRunning = false;
        handlePomoSessionComplete();
      }
    }, 500);
  }
}

async function handlePomoSessionComplete() {
  playChimeSound();

  if (pomoMode === "focus") {
    const todayKey = formatLocalDateKey(new Date());
    if (pomoStats.date !== todayKey) {
      pomoStats = { date: todayKey, completedSessions: 0, totalFocusMinutes: 0 };
    }
    pomoStats.completedSessions += 1;
    pomoStats.totalFocusMinutes += (pomoSettings.focusDuration || 25);
    updatePomoStatsDisplay();

    apiRequest("/api/pomo/stats", {
      method: "PUT",
      body: JSON.stringify(pomoStats)
    }).catch(() => {});

    const taskId = elements.pomoTaskSelect ? elements.pomoTaskSelect.value : "";
    const matchedTask = tasks.find(t => t.id === taskId);
    const taskName = matchedTask ? matchedTask.name : "Belajar Bebas";

    showToast(`Sesi fokus selesai untuk "${taskName}". Waktunya istirahat.`);
    setPomoMode("shortBreak");
  } else {
    showToast("Waktu istirahat selesai. Siap untuk sesi fokus berikutnya.");
    setPomoMode("focus");
  }
}

function skipPomoMode() {
  setPomoMode(pomoMode === "focus" ? "shortBreak" : "focus");
  showToast(`Beralih ke mode ${pomoMode === "focus" ? "Focus" : "Break"}.`);
}

function updatePomoStatsDisplay() {
  if (elements.pomoSessionsCompleted) {
    elements.pomoSessionsCompleted.textContent = pomoStats.completedSessions;
  }
  if (elements.pomoTotalTime) {
    elements.pomoTotalTime.textContent = `${pomoStats.totalFocusMinutes} Menit`;
  }
}

function playChimeSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      gain.gain.setValueAtTime(0, now + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.7);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.75);
    });
  } catch {
    // Ignore audio errors when autoplay policy blocks Web Audio.
  }
}

// ── Task CRUD & modal ──

function openAddTaskModal(prefillDateKey = null) {
  editingTaskId = null;
  elements.modalHeading.textContent = "Tambah Tugas Baru";
  elements.taskForm.reset();
  elements.editTaskId.value = "";
  resetFormErrors();

  if (prefillDateKey) {
    elements.deadlineInput.value = `${prefillDateKey}T23:59`;
  } else {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(23, 59, 0, 0);
    elements.deadlineInput.value = formatDateTimeLocal(d);
  }

  elements.priorityInput.value = "Medium";
  elements.statusInput.value = "To Do";
  elements.taskModal.classList.remove("hidden");
  elements.taskNameInput.focus();
}

function openEditTaskModal(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  editingTaskId = taskId;
  elements.modalHeading.textContent = "Edit Tugas";
  elements.editTaskId.value = task.id;
  elements.taskNameInput.value = task.name;
  elements.courseInput.value = task.course;
  elements.deadlineInput.value = formatDateTimeLocal(new Date(task.deadline));
  elements.priorityInput.value = task.priority;
  elements.statusInput.value = task.status;
  elements.taskNotesInput.value = task.notes || "";
  elements.taskSubtasksInput.value = (task.subtasks || []).map(s => s.text).join("\n");

  resetFormErrors();
  elements.taskModal.classList.remove("hidden");
  elements.taskNameInput.focus();
}

function closeTaskModal() {
  elements.taskModal.classList.add("hidden");
  editingTaskId = null;
  resetFormErrors();
}

function resetFormErrors() {
  elements.nameError?.classList.remove("visible");
  elements.courseError?.classList.remove("visible");
  elements.deadlineError?.classList.remove("visible");
}

function validateTaskForm() {
  let isValid = true;
  resetFormErrors();

  if (!elements.taskNameInput.value.trim()) {
    elements.nameError?.classList.add("visible");
    isValid = false;
  }
  if (!elements.courseInput.value.trim()) {
    elements.courseError?.classList.add("visible");
    isValid = false;
  }
  if (!elements.deadlineInput.value) {
    elements.deadlineError?.classList.add("visible");
    isValid = false;
  }

  return isValid;
}

async function handleTaskFormSubmit(e) {
  e.preventDefault();
  if (!validateTaskForm()) return;

  const name = elements.taskNameInput.value.trim();
  const course = elements.courseInput.value.trim();
  const deadline = new Date(elements.deadlineInput.value).toISOString();
  const priority = elements.priorityInput.value;
  const status = elements.statusInput.value;
  const notes = elements.taskNotesInput.value.trim();
  const prevSubs = tasks.find(t => t.id === editingTaskId)?.subtasks || [];
  const subtasks = elements.taskSubtasksInput.value
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean)
    .map(text => {
      const old = prevSubs.find(s => s.text === text);
      return { text, done: old ? Boolean(old.done) : false };
    });

  const payload = { name, course, deadline, priority, status, notes, subtasks };

  if (elements.saveTaskBtn) {
    elements.saveTaskBtn.disabled = true;
    elements.saveTaskBtn.textContent = "Menyimpan...";
  }

  try {
    if (editingTaskId) {
      const { task } = await apiRequest(`/api/tasks/${encodeURIComponent(editingTaskId)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      const idx = tasks.findIndex(t => t.id === editingTaskId);
      if (idx !== -1) tasks[idx] = task;
      showToast("Tugas berhasil diperbarui.");
    } else {
      const { task } = await apiRequest("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      tasks.unshift(task);
      showToast("Tugas baru berhasil ditambahkan.");
    }

    renderApp();
    closeTaskModal();
  } catch (err) {
    showToast(err.message || "Gagal menyimpan tugas.");
  } finally {
    if (elements.saveTaskBtn) {
      elements.saveTaskBtn.disabled = false;
      elements.saveTaskBtn.textContent = "Simpan Tugas";
    }
  }
}

async function toggleTaskComplete(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  const nextStatus = task.status === "Completed" ? "In Progress" : "Completed";
  const prevStatus = task.status;
  task.status = nextStatus;
  renderApp();

  try {
    const { task: updated } = await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PUT",
      body: JSON.stringify({ ...task, status: nextStatus })
    });
    const idx = tasks.findIndex(t => t.id === taskId);
    if (idx !== -1) tasks[idx] = updated;
    renderApp();
    showToast(
      nextStatus === "Completed"
        ? `Tugas "${task.name}" ditandai selesai.`
        : `Status "${task.name}" dikembalikan ke In Progress.`
    );
  } catch (err) {
    task.status = prevStatus;
    renderApp();
    showToast(err.message || "Gagal memperbarui status tugas.");
  }
}

async function toggleSubtask(taskId, subIdx) {
  const task = tasks.find(t => t.id === taskId);
  if (!task || !Array.isArray(task.subtasks) || !task.subtasks[subIdx]) return;

  task.subtasks[subIdx].done = !task.subtasks[subIdx].done;
  renderApp();

  try {
    await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PUT",
      body: JSON.stringify(task)
    });
  } catch (err) {
    task.subtasks[subIdx].done = !task.subtasks[subIdx].done;
    renderApp();
    showToast(err.message || "Gagal memperbarui subtugas.");
  }
}

async function deleteTask(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;
  if (!confirm(`Hapus tugas "${task.name}"?`)) return;

  try {
    await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, { method: "DELETE" });
    tasks = tasks.filter(t => t.id !== taskId);
    renderApp();
    showToast("Tugas telah dihapus.");
  } catch (err) {
    showToast(err.message || "Gagal menghapus tugas.");
  }
}

function formatDateTimeLocal(date) {
  const d = new Date(date);
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ── Settings & profile modal ──

function openSettingsModal() {
  if (elements.settingsNameInput) elements.settingsNameInput.value = userName;
  if (elements.settingsFocusDuration) elements.settingsFocusDuration.value = pomoSettings.focusDuration;
  if (elements.settingsShortBreakDuration) elements.settingsShortBreakDuration.value = pomoSettings.shortBreakDuration;
  if (elements.settingsLongBreakDuration) elements.settingsLongBreakDuration.value = pomoSettings.longBreakDuration;
  updateNotifButton();
  elements.settingsModal?.classList.remove("hidden");
  elements.settingsNameInput?.focus();
}

function closeSettingsModal() {
  elements.settingsModal?.classList.add("hidden");
}

async function handleSettingsSubmit(e) {
  e.preventDefault();

  const newName = elements.settingsNameInput?.value.trim() || userName;
  const focusDuration = parseInt(elements.settingsFocusDuration?.value, 10) || 25;
  const shortBreakDuration = parseInt(elements.settingsShortBreakDuration?.value, 10) || 5;
  const longBreakDuration = parseInt(elements.settingsLongBreakDuration?.value, 10) || 15;

  if (elements.saveSettingsBtn) {
    elements.saveSettingsBtn.disabled = true;
    elements.saveSettingsBtn.textContent = "Menyimpan...";
  }

  try {
    const { profile } = await apiRequest("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({
        userName: newName,
        pomoSettings: { focusDuration, shortBreakDuration, longBreakDuration }
      })
    });
    userName = profile.userName;
    pomoSettings = profile.pomoSettings;
    updateUserDisplay();
    resetPomoTimer();
    closeSettingsModal();
    showToast("Pengaturan berhasil disimpan.");
  } catch (err) {
    showToast(err.message || "Gagal menyimpan pengaturan.");
  } finally {
    if (elements.saveSettingsBtn) {
      elements.saveSettingsBtn.disabled = false;
      elements.saveSettingsBtn.textContent = "Simpan Pengaturan";
    }
  }
}

async function handleClearAllData() {
  const confirmed = confirm("Yakin ingin menghapus seluruh data Planify? Tindakan ini tidak dapat dibatalkan.");
  if (!confirmed) return;

  try {
    await apiRequest("/api/data", { method: "DELETE" });
    localStorage.removeItem(KEY_NOTIFIED);
    tasks = [];
    exams = [];
    userName = "";
    pomoSettings = { focusDuration: 25, shortBreakDuration: 5, longBreakDuration: 15 };
    pomoStats = { date: formatLocalDateKey(new Date()), completedSessions: 0, totalFocusMinutes: 0 };
    closeSettingsModal();
    updateUserDisplay();
    resetPomoTimer();
    updatePomoStatsDisplay();
    renderApp();
    checkFirstTimeOnboarding();
    showToast("Seluruh data telah dihapus.");
  } catch (err) {
    showToast(err.message || "Gagal menghapus data.");
  }
}

// ── Exam countdown ──

function daysUntil(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

function renderExams() {
  if (!elements.examList) return;
  if (!exams.length) {
    elements.examList.innerHTML = `<div class="exam-empty">Belum ada jadwal ujian. Tambahkan UTS, UAS, kuis, atau praktikum di atas.</div>`;
    return;
  }

  elements.examList.innerHTML = [...exams]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(ex => {
      const n = daysUntil(ex.date);
      const label = n < 0 ? "Selesai" : n === 0 ? "Hari ini" : `H-${n}`;
      const cls = n < 0 ? "is-past" : n <= 3 ? "is-soon" : "";
      const dateText = new Date(ex.date + "T00:00").toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long"
      });
      return `<div class="exam-item ${cls}">
        <div class="exam-count">${label}</div>
        <div class="exam-info">
          <strong>${escapeHtml(ex.course)}</strong>
          <span>${escapeHtml(ex.type)} &bull; ${escapeHtml(dateText)}</span>
        </div>
        <button class="upcoming-item-btn" data-action="delete-exam" data-id="${escapeHtml(ex.id)}"
          title="Hapus ujian" aria-label="Hapus jadwal ${escapeHtml(ex.course)}" type="button">&times;</button>
      </div>`;
    }).join("");
}

async function handleExamSubmit(e) {
  e.preventDefault();
  const course = elements.examCourseInput.value.trim();
  const date = elements.examDateInput.value;
  const type = elements.examTypeInput.value;
  if (!course || !date) return;

  try {
    const { exam } = await apiRequest("/api/exams", {
      method: "POST",
      body: JSON.stringify({ course, type, date })
    });
    exams.push(exam);
    renderExams();
    elements.examForm.reset();
    showToast("Jadwal ujian ditambahkan.");
  } catch (err) {
    showToast(err.message || "Gagal menambahkan jadwal ujian.");
  }
}

async function deleteExam(examId) {
  try {
    await apiRequest(`/api/exams/${encodeURIComponent(examId)}`, { method: "DELETE" });
    exams = exams.filter(ex => ex.id !== examId);
    renderExams();
    showToast("Jadwal ujian dihapus.");
  } catch (err) {
    showToast(err.message || "Gagal menghapus jadwal ujian.");
  }
}

// ── Deadline notifications ──

const notifSupported = () => "Notification" in window;

function updateNotifButton() {
  if (!elements.enableNotifBtn) return;
  const on = notifSupported() && Notification.permission === "granted" && notifEnabled;
  elements.enableNotifBtn.textContent = !notifSupported()
    ? "Browser tidak mendukung notifikasi"
    : on
      ? "Pengingat aktif (klik untuk matikan)"
      : "Aktifkan Pengingat Deadline";
}

async function toggleNotifications() {
  if (!notifSupported()) return showToast("Browser ini tidak mendukung notifikasi.");

  if (notifEnabled) {
    notifEnabled = false;
    await apiRequest("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({ notifEnabled: false })
    }).catch(() => {});
    updateNotifButton();
    showToast("Pengingat deadline dimatikan.");
    return;
  }

  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm === "granted") {
    notifEnabled = true;
    await apiRequest("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({ notifEnabled: true })
    }).catch(() => {});
    updateNotifButton();
    showToast("Pengingat deadline diaktifkan.");
    checkReminders();
  } else {
    showToast("Izin notifikasi ditolak. Aktifkan lewat pengaturan browser.");
  }
}

function checkReminders() {
  if (!notifSupported() || Notification.permission !== "granted" || !notifEnabled) return;
  let sent = {};
  try {
    sent = JSON.parse(localStorage.getItem(KEY_NOTIFIED) || "{}");
  } catch {
    sent = {};
  }

  const now = Date.now();
  const windows = [
    { key: "24h", min: 23 * 3600000, max: 24 * 3600000, label: "24 jam lagi" },
    { key: "1h", min: 0, max: 3600000, label: "kurang dari 1 jam lagi" }
  ];

  tasks.forEach(t => {
    if (t.status === "Completed" || !t.deadline) return;
    const diff = new Date(t.deadline).getTime() - now;
    windows.forEach(w => {
      const sentKey = `${t.id}_${w.key}`;
      if (diff > w.min && diff <= w.max && !sent[sentKey]) {
        new Notification(`Deadline ${w.label}: ${t.name}`, {
          body: `${t.course} (${formatDeadline(t.deadline).text})`,
          icon: "icons/icon-192.png"
        });
        sent[sentKey] = now;
      }
    });
  });

  localStorage.setItem(KEY_NOTIFIED, JSON.stringify(sent));
}

function startReminderLoop() {
  updateNotifButton();
  checkReminders();
  setInterval(checkReminders, 60000);
}

// ── JSON backup export & import ──

function exportData() {
  const payload = {
    app: "planify",
    version: 2,
    exportedAt: new Date().toISOString(),
    userName,
    pomoSettings,
    exams,
    tasks
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `planify-backup-${formatLocalDateKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Cadangan data berhasil diunduh.");
}

function isValidTask(t) {
  return Boolean(t) &&
    typeof t.name === "string" &&
    typeof t.course === "string" &&
    !isNaN(new Date(t.deadline).getTime()) &&
    (t.subtasks === undefined || Array.isArray(t.subtasks)) &&
    ["High", "Medium", "Low"].includes(t.priority) &&
    ["To Do", "In Progress", "Completed"].includes(t.status);
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.tasks) || !data.tasks.every(isValidTask)) {
        throw new Error("Format cadangan tidak valid.");
      }
      if (!confirm(`Pulihkan ${data.tasks.length} tugas dari cadangan? Data tugas saat ini akan diganti.`)) return;

      await apiRequest("/api/import", {
        method: "POST",
        body: JSON.stringify(data)
      });

      await loadStateFromBackend();
      closeSettingsModal();
      showToast("Data berhasil dipulihkan.");
    } catch (err) {
      showToast(err.message || "File cadangan tidak valid.");
    }
  };
  reader.readAsText(file);
}

// ── Event listeners ──

function setupEventListeners() {
  elements.authLoginTab?.addEventListener("click", () => setAuthMode("login"));
  elements.authRegisterTab?.addEventListener("click", () => setAuthMode("register"));
  elements.authForm?.addEventListener("submit", handleAuthSubmit);
  elements.logoutBtn?.addEventListener("click", handleLogout);

  elements.brandHomeLink?.addEventListener("click", () => switchViewMode("cards"));
  elements.retryLoadBtn?.addEventListener("click", loadStateFromBackend);
  elements.emptyStateResetBtn?.addEventListener("click", () => {
    currentFilterStatus = "all";
    currentFilterCourse = "all";
    currentFilterPriority = "all";
    searchQuery = "";
    if (elements.courseFilterSelect) elements.courseFilterSelect.value = "all";
    if (elements.priorityFilterSelect) elements.priorityFilterSelect.value = "all";
    if (elements.searchInput) elements.searchInput.value = "";
    elements.filterTabs?.forEach(t => {
      const isAll = t.getAttribute("data-status") === "all";
      t.classList.toggle("active", isAll);
      t.setAttribute("aria-selected", String(isAll));
    });
    renderApp();
  });

  elements.examForm?.addEventListener("submit", handleExamSubmit);
  elements.enableNotifBtn?.addEventListener("click", toggleNotifications);

  elements.userProfileBtn?.addEventListener("click", openSettingsModal);
  elements.closeSettingsBtn?.addEventListener("click", closeSettingsModal);
  elements.cancelSettingsBtn?.addEventListener("click", closeSettingsModal);
  elements.settingsForm?.addEventListener("submit", handleSettingsSubmit);
  elements.clearAllDataBtn?.addEventListener("click", handleClearAllData);
  elements.exportDataBtn?.addEventListener("click", exportData);
  elements.importDataBtn?.addEventListener("click", () => elements.importFileInput?.click());
  elements.importFileInput?.addEventListener("change", (e) => {
    importData(e.target.files[0]);
    e.target.value = "";
  });

  elements.onboardingForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inputName = elements.onboardingNameInput?.value.trim();
    if (!inputName) return;

    try {
      const { profile } = await apiRequest("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ userName: inputName })
      });
      userName = profile.userName;
      updateUserDisplay();
      elements.onboardingModal?.classList.add("hidden");
      showToast(`Selamat datang di Planify, ${userName}.`);
    } catch (err) {
      showToast(err.message || "Gagal menyimpan profil.");
    }
  });

  elements.openAddModalBtn?.addEventListener("click", () => openAddTaskModal());
  elements.emptyStateAddBtn?.addEventListener("click", () => openAddTaskModal());
  elements.closeModalBtn?.addEventListener("click", closeTaskModal);
  elements.cancelModalBtn?.addEventListener("click", closeTaskModal);
  elements.taskForm?.addEventListener("submit", handleTaskFormSubmit);

  elements.quickFocusBtn?.addEventListener("click", () => switchViewMode("pomodoro"));
  elements.quickTodayBtn?.addEventListener("click", () => {
    switchViewMode("calendar");
    calYear = todayDate.getFullYear();
    calMonth = todayDate.getMonth();
    selectedDateKey = formatLocalDateKey(todayDate);
    renderCalendar();
    renderSelectedDayTasks();
  });

  elements.viewCardsBtn?.addEventListener("click", () => switchViewMode("cards"));
  elements.viewCalendarBtn?.addEventListener("click", () => switchViewMode("calendar"));
  elements.viewPomodoroBtn?.addEventListener("click", () => switchViewMode("pomodoro"));

  elements.filterTabs?.forEach(tab => {
    tab.addEventListener("click", () => {
      elements.filterTabs.forEach(t => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      currentFilterStatus = tab.getAttribute("data-status");
      renderApp();
    });
  });

  elements.courseFilterSelect?.addEventListener("change", (e) => {
    currentFilterCourse = e.target.value;
    renderApp();
  });

  elements.priorityFilterSelect?.addEventListener("change", (e) => {
    currentFilterPriority = e.target.value;
    renderApp();
  });

  elements.searchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderApp();
  });

  elements.prevMonthBtn?.addEventListener("click", () => {
    calMonth--;
    if (calMonth < 0) {
      calMonth = 11;
      calYear--;
    }
    renderCalendar();
  });

  elements.nextMonthBtn?.addEventListener("click", () => {
    calMonth++;
    if (calMonth > 11) {
      calMonth = 0;
      calYear++;
    }
    renderCalendar();
  });

  elements.todayBtn?.addEventListener("click", () => {
    calYear = todayDate.getFullYear();
    calMonth = todayDate.getMonth();
    selectedDateKey = formatLocalDateKey(todayDate);
    renderCalendar();
    renderSelectedDayTasks();
  });

  elements.calendarDaysGrid?.addEventListener("click", (e) => {
    const cell = e.target.closest(".calendar-day-cell");
    if (!cell) return;
    selectedDateKey = cell.getAttribute("data-date-key");
    renderCalendar();
    renderSelectedDayTasks();
  });

  elements.addForDateBtn?.addEventListener("click", () => openAddTaskModal(selectedDateKey));

  elements.pomoFocusBtn?.addEventListener("click", () => setPomoMode("focus"));
  elements.pomoShortBreakBtn?.addEventListener("click", () => setPomoMode("shortBreak"));
  elements.pomoLongBreakBtn?.addEventListener("click", () => setPomoMode("longBreak"));
  elements.pomoStartPauseBtn?.addEventListener("click", togglePomoStartPause);
  elements.pomoResetBtn?.addEventListener("click", resetPomoTimer);
  elements.pomoSkipBtn?.addEventListener("click", skipPomoMode);

  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.getAttribute("data-action");
    const itemId = target.getAttribute("data-id");

    if (action === "toggle-complete") {
      toggleTaskComplete(itemId);
    } else if (action === "edit") {
      openEditTaskModal(itemId);
    } else if (action === "delete") {
      deleteTask(itemId);
    } else if (action === "delete-exam") {
      deleteExam(itemId);
    } else if (action === "toggle-subtask") {
      const subIdx = parseInt(target.getAttribute("data-sub-idx"), 10);
      if (!Number.isNaN(subIdx)) toggleSubtask(itemId, subIdx);
    } else if (action === "focus-task") {
      switchViewMode("pomodoro");
      if (elements.pomoTaskSelect) elements.pomoTaskSelect.value = itemId;
      showToast("Tugas dipilih untuk sesi fokus.");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeTaskModal();
      closeSettingsModal();
    }
  });

  elements.taskModal?.addEventListener("click", (e) => {
    if (e.target === elements.taskModal) closeTaskModal();
  });

  elements.settingsModal?.addEventListener("click", (e) => {
    if (e.target === elements.settingsModal) closeSettingsModal();
  });
}

function switchViewMode(mode) {
  activeViewMode = mode;

  elements.viewCardsBtn?.classList.toggle("active", mode === "cards");
  elements.viewCardsBtn?.setAttribute("aria-selected", String(mode === "cards"));
  elements.viewCalendarBtn?.classList.toggle("active", mode === "calendar");
  elements.viewCalendarBtn?.setAttribute("aria-selected", String(mode === "calendar"));
  elements.viewPomodoroBtn?.classList.toggle("active", mode === "pomodoro");
  elements.viewPomodoroBtn?.setAttribute("aria-selected", String(mode === "pomodoro"));

  elements.controlsSection?.classList.toggle("hidden", mode !== "cards");
  elements.tasksSection?.classList.toggle("hidden", mode !== "cards");
  elements.calendarSection?.classList.toggle("hidden", mode !== "calendar");
  elements.pomodoroSection?.classList.toggle("hidden", mode !== "pomodoro");

  if (mode === "pomodoro") {
    updatePomoTaskDropdown();
  }
}

function showToast(message, duration = 3000) {
  if (!elements.toast) return;
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");
  elements.toast.classList.add("is-visible");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    elements.toast.classList.remove("is-visible");
    setTimeout(() => {
      elements.toast.classList.add("hidden");
    }, 200);
  }, duration);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
