(() => {
  const STORAGE_KEY = "year-in-motion-2027-v1";
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const shortDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const makeId = () => window.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const parseDate = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  };
  const isoDate = (date) => dateKey(date);
  const addDays = (date, amount) => {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    return next;
  };
  const yearStart = new Date(2027, 0, 1, 12);
  const yearEnd = new Date(2027, 11, 31, 12);
  const safeText = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

  function seedState() {
    const tasks = [
      { title: "Move your body — gym, run or strength", date: "2027-01-01", repeat: "daily", category: "Health" },
      { title: "Practice a cybersecurity skill", date: "2027-01-04", repeat: "weekly", category: "Career" },
      { title: "Study something new", date: "2027-01-05", repeat: "weekly", category: "Learning" },
      { title: "Choose this month’s trip", date: "2027-01-01", repeat: "monthly", category: "Travel" },
      { title: "Review savings and increase SIP", date: "2027-01-01", repeat: "monthly", category: "Money" },
      { title: "Set up the garden", date: "2027-01-03", repeat: "once", category: "Home" },
    ].map((task) => ({ ...task, id: makeId(), person: "", dependency: "", notes: "", doneDates: [] }));
    return { name: "Vishnu", people: [], tasks };
  }

  let state;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    state = saved ? JSON.parse(saved) : seedState();
    if (!state || !Array.isArray(state.tasks) || !Array.isArray(state.people)) state = seedState();
    if (typeof state.name !== "string" || !state.name.trim()) state.name = "Vishnu";
    state.tasks.forEach((task) => {
      if (!Array.isArray(task.doneDates)) task.doneDates = [];
      if (!task.repeat) task.repeat = "once";
      if (typeof task.person !== "string") task.person = "";
      if (typeof task.dependency !== "string") task.dependency = "";
      if (typeof task.notes !== "string") task.notes = "";
    });
  } catch (error) {
    console.error("Could not load your saved 2027 planner.", error);
    state = seedState();
  }
  let selectedDate = new Date(2027, 0, 1, 12);
  let period = "day";
  let toastTimer;
  let simpleSubmit;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save your 2027 planner.", error);
      showToast("Couldn’t save changes. Check your browser storage.");
    }
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function dueOn(task, date) {
    const start = parseDate(task.date);
    if (date < start || date.getFullYear() !== 2027) return false;
    if (task.repeat === "daily") return true;
    if (task.repeat === "weekly") return date.getDay() === start.getDay();
    if (task.repeat === "monthly") return date.getDate() === start.getDate() || (start.getDate() > 28 && date.getMonth() !== start.getMonth() && date.getDate() === new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate());
    return isoDate(date) === task.date;
  }

  function occurrenceDone(task, date) {
    return task.doneDates.includes(isoDate(date));
  }

  function isBlocked(task, date) {
    if (!task.dependency) return false;
    const dependency = state.tasks.find((candidate) => candidate.id === task.dependency);
    if (!dependency) return false;
    return !dependency.doneDates.some((completedDate) => completedDate <= isoDate(date));
  }

  function tasksForDate(date) {
    return state.tasks.filter((task) => dueOn(task, date));
  }

  function formatDate(date, options = { weekday: "long", month: "long", day: "numeric" }) {
    return new Intl.DateTimeFormat("en", options).format(date);
  }

  function renderTask(task, date, compact = false) {
    const done = occurrenceDone(task, date);
    const blocked = isBlocked(task, date);
    const dependency = state.tasks.find((candidate) => candidate.id === task.dependency);
    const meta = [
      task.category ? `<span>${safeText(task.category.toUpperCase())}</span>` : "",
      task.person ? `<span class="task-person">FOR ${safeText(task.person)}</span>` : "",
      blocked && dependency ? `<span class="task-dep">WAITING ON: ${safeText(dependency.title)}</span>` : "",
      task.repeat !== "once" ? `<span>↻ ${safeText(task.repeat)}</span>` : "",
    ].filter(Boolean).join("");
    return `<div class="task-row${done ? " done" : ""}${blocked ? " task-blocked" : ""}" data-task-id="${safeText(task.id)}" data-date="${isoDate(date)}">
      <button class="task-check" data-action="toggle" aria-label="${done ? "Mark incomplete" : "Mark complete"}: ${safeText(task.title)}" ${blocked ? "disabled title=\"Complete the prerequisite first\"" : ""}>${done ? "✓" : ""}</button>
      <div class="task-copy"><span class="task-name">${safeText(task.title)}</span>${meta ? `<span class="task-meta">${meta}</span>` : ""}${!compact && task.notes ? `<span class="task-meta">${safeText(task.notes)}</span>` : ""}</div>
      <button class="task-delete" data-action="delete" aria-label="Delete ${safeText(task.title)}" title="Delete task">×</button>
    </div>`;
  }

  function renderToday() {
    const today = new Date(2027, 0, 1, 12);
    const list = tasksForDate(today);
    const done = list.filter((task) => occurrenceDone(task, today)).length;
    const percent = list.length ? Math.round((done / list.length) * 100) : 0;
    $("#today-count").textContent = `${done} of ${list.length} complete`;
    $("#today-percent").textContent = `${percent}%`;
    $("#today-progress-bar").style.width = `${percent}%`;
    $("#today-task-list").innerHTML = list.length
      ? list.map((task) => renderTask(task, today, true)).join("")
      : '<p class="empty-tasks">Your day is open. Add a task to get started.</p>';
  }

  function periodRange() {
    const date = new Date(selectedDate);
    if (period === "day") return [date, date];
    if (period === "week") {
      const start = addDays(date, -((date.getDay() + 6) % 7));
      return [start, addDays(start, 6)];
    }
    return [new Date(date.getFullYear(), date.getMonth(), 1, 12), new Date(date.getFullYear(), date.getMonth() + 1, 0, 12)];
  }

  function datesBetween(start, end) {
    const dates = [];
    for (let date = new Date(start); date <= end; date = addDays(date, 1)) dates.push(new Date(date));
    return dates;
  }

  function renderPlanner() {
    const [start, end] = periodRange();
    const dates = datesBetween(start, end).filter((date) => date.getFullYear() === 2027);
    const entries = dates.flatMap((date) => tasksForDate(date).map((task) => ({ task, date })));
    const completed = entries.filter(({ task, date }) => occurrenceDone(task, date)).length;
    const percent = entries.length ? Math.round((completed / entries.length) * 100) : 0;
    $("#period-title").textContent = period === "day"
      ? formatDate(selectedDate, { month: "long", day: "numeric", year: "numeric" })
      : period === "week"
        ? `${formatDate(start, { month: "short", day: "numeric" })} – ${formatDate(end, { month: "short", day: "numeric", year: "numeric" })}`
        : `${monthNames[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
    $("#period-focus").textContent = `${entries.length} ${entries.length === 1 ? "task" : "tasks"}`;
    $("#period-completed").textContent = `${percent}%`;
    $("#period-progress-bar").style.width = `${percent}%`;
    $("#planner-content").innerHTML = dates.map((date) => {
      const dayTasks = tasksForDate(date);
      if (period === "month" && !dayTasks.length) return "";
      const heading = period === "day" ? "YOUR DAY" : `${dayNames[date.getDay()].toUpperCase()} · ${formatDate(date, { month: "short", day: "numeric" }).toUpperCase()}`;
      const content = dayTasks.length
        ? `<div class="task-list">${dayTasks.map((task) => renderTask(task, date)).join("")}</div>`
        : '<div class="task-list"><p class="empty-tasks">Nothing planned here yet. Make this time yours.</p></div>';
      return `<article class="planner-day"><div class="planner-day-heading"><strong>${heading}</strong><span>${dayTasks.length} ${dayTasks.length === 1 ? "TASK" : "TASKS"}</span></div>${content}<button class="add-inline planner-day-add" data-add-date="${isoDate(date)}">＋ Add a task</button></article>`;
    }).join("") || '<p class="empty-tasks">No tasks planned for this period. Add one whenever you’re ready.</p>';
    renderPeople();
  }

  function renderPeople() {
    $("#people-list").innerHTML = state.people.length
      ? `<div class="people-list">${state.people.map((person, index) => `<div class="person-row"><span>${safeText(person)}</span><button data-remove-person="${index}" aria-label="Remove ${safeText(person)}">×</button></div>`).join("")}</div>`
      : '<p class="empty-tasks">Add someone to share the plan.</p>';
  }

  function allOccurrences() {
    const occurrences = [];
    state.tasks.forEach((task) => {
      const start = parseDate(task.date);
      const end = task.repeat === "once" ? start : yearEnd;
      for (let date = start; date <= end; date = addDays(date, 1)) {
        if (dueOn(task, date)) occurrences.push({ task, date: isoDate(date), done: occurrenceDone(task, date) });
      }
    });
    return occurrences;
  }

  function renderReports() {
    const occurrences = allOccurrences();
    const reportThrough = new Date();
    const yearToDateOccurrences = occurrences.filter(({ date }) => {
      const occurrenceDate = parseDate(date);
      return occurrenceDate <= reportThrough && occurrenceDate.getFullYear() === 2027;
    });
    const yearToDateCompleted = yearToDateOccurrences.filter((item) => item.done);
    const activeDays = new Set(yearToDateCompleted.map((item) => item.date)).size;
    const rate = yearToDateOccurrences.length ? Math.round((yearToDateCompleted.length / yearToDateOccurrences.length) * 100) : 0;
    const achievements = [
      { icon: "✳", title: "First step", detail: "Complete your very first task.", unlocked: yearToDateCompleted.length >= 1 },
      { icon: "↗", title: "Finding your rhythm", detail: "Show up on 7 different days.", unlocked: activeDays >= 7 },
      { icon: "◉", title: "A month of momentum", detail: "Complete 30 tasks.", unlocked: yearToDateCompleted.length >= 30 },
      { icon: "⌘", title: "Building your future", detail: "Complete 10 career tasks.", unlocked: yearToDateCompleted.filter(({ task }) => task.category === "Career").length >= 10 },
      { icon: "✦", title: "The long game", detail: "Complete 100 tasks this year.", unlocked: yearToDateCompleted.length >= 100 },
    ];
    $("#report-done").textContent = yearToDateCompleted.length;
    $("#report-rate").textContent = `${rate}%`;
    $("#report-active").textContent = activeDays;
    $("#report-achievements").textContent = achievements.filter((item) => item.unlocked).length;
    $("#monthly-chart").innerHTML = monthNames.map((name, month) => {
      const monthOccurrences = yearToDateOccurrences.filter(({ date }) => Number(date.slice(5, 7)) === month + 1);
      const monthDone = monthOccurrences.filter((item) => item.done).length;
      const height = monthOccurrences.length ? Math.max(4, Math.round((monthDone / monthOccurrences.length) * 100)) : 0;
      return `<div class="chart-column" title="${name}: ${monthDone} of ${monthOccurrences.length} tasks complete"><div class="chart-bar-wrap"><div class="chart-bar" style="height:${height}%"></div></div><span>${name.slice(0, 1)}</span></div>`;
    }).join("");
    $("#achievement-list").innerHTML = achievements.map((item) => `<div class="achievement-row${item.unlocked ? "" : " locked"}"><span class="achievement-badge">${item.icon}</span><div><strong>${item.title}</strong><small>${item.detail}${item.unlocked ? " · Unlocked" : ""}</small></div></div>`).join("");
    $("#report-achievements").textContent = `${achievements.filter((item) => item.unlocked).length}/${achievements.length}`;
  }

  function refresh() {
    renderToday();
    renderPlanner();
    renderReports();
    updateAvatar();
  }

  function updateAvatar() {
    const initials = state.name.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "V";
    $("#profile-button").textContent = initials;
    $("#profile-button").title = `Edit profile: ${state.name}`;
  }

  function setView(view) {
    $$(".view").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
    $$(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
    $("#crumb-current").textContent = view.replace("-", " ").toUpperCase();
    if (view === "planner") renderPlanner();
    if (view === "reports") renderReports();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function populateTaskForm(date = selectedDate, preset = {}) {
    $("#task-date").value = isoDate(date);
    $("#task-title").value = "";
    $("#task-repeat").value = "once";
    $("#task-category").value = preset.category || "Personal";
    $("#task-person").value = "";
    $("#task-notes").value = "";
    $("#form-error").textContent = "";
    const dependencies = state.tasks.filter((task) => !preset.taskId || task.id !== preset.taskId);
    $("#task-dependency").innerHTML = '<option value="">No dependency</option>' + dependencies.map((task) => `<option value="${safeText(task.id)}">${safeText(task.title)}</option>`).join("");
    $("#people-options").innerHTML = state.people.map((person) => `<option value="${safeText(person)}"></option>`).join("");
    $("#task-modal-title").textContent = "Add a task";
    $("#task-dialog").showModal();
    $("#task-title").focus();
  }

  function openSimple({ title, description, label, value = "", submit, placeholder = "" }) {
    $("#simple-title").textContent = title;
    $("#simple-description").textContent = description;
    $("#simple-field-label").firstChild.textContent = label;
    $("#simple-input").value = value;
    $("#simple-input").placeholder = placeholder;
    simpleSubmit = submit;
    $("#simple-dialog").showModal();
    $("#simple-input").focus();
  }

  function toggleTask(id, date) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    if (isBlocked(task, parseDate(date))) {
      showToast("Complete the prerequisite task first.");
      return;
    }
    task.doneDates = Array.isArray(task.doneDates) ? task.doneDates : [];
    task.doneDates = task.doneDates.includes(date) ? task.doneDates.filter((item) => item !== date) : [...task.doneDates, date];
    saveState();
    refresh();
  }

  function handleTaskClick(event) {
    const toggle = event.target.closest('[data-action="toggle"]');
    if (toggle) {
      const row = toggle.closest(".task-row");
      toggleTask(row.dataset.taskId, row.dataset.date);
      return;
    }
    const remove = event.target.closest('[data-action="delete"]');
    if (remove) {
      const row = remove.closest(".task-row");
      state.tasks = state.tasks.filter((task) => task.id !== row.dataset.taskId);
      state.tasks.forEach((task) => { if (task.dependency === row.dataset.taskId) task.dependency = ""; });
      saveState();
      refresh();
      showToast("Task deleted.");
    }
  }

  document.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-view]");
    if (nav) setView(nav.dataset.view);
    const go = event.target.closest("[data-go]");
    if (go) setView(go.dataset.go);
    const addDate = event.target.closest("[data-add-date]");
    if (addDate) populateTaskForm(parseDate(addDate.dataset.addDate));
  });
  $$(".task-list").forEach((list) => list.addEventListener("click", handleTaskClick));
  $("#planner-content").addEventListener("click", handleTaskClick);

  $("#add-task-button").addEventListener("click", () => populateTaskForm(selectedDate));
  $("#quick-add").addEventListener("click", () => { setView("planner"); populateTaskForm(selectedDate); });
  $("#trip-button").addEventListener("click", () => { setView("planner"); populateTaskForm(selectedDate, { category: "Travel" }); });
  $("#cancel-task").addEventListener("click", () => $("#task-dialog").close());
  $("#task-dialog").addEventListener("click", (event) => { if (event.target === $("#task-dialog")) $("#task-dialog").close(); });
  $("#task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const title = $("#task-title").value.trim();
    if (!title) {
      $("#form-error").textContent = "Give your task a name before saving.";
      $("#task-title").focus();
      return;
    }
    const date = $("#task-date").value;
    if (!date || parseDate(date).getFullYear() !== 2027) {
      $("#form-error").textContent = "Choose a date in 2027.";
      return;
    }
    const person = $("#task-person").value.trim();
    const task = {
      id: makeId(), title, date, repeat: $("#task-repeat").value,
      category: $("#task-category").value, person,
      dependency: $("#task-dependency").value, notes: $("#task-notes").value.trim(), doneDates: [],
    };
    state.tasks.push(task);
    if (person && !state.people.some((name) => name.toLowerCase() === person.toLowerCase())) state.people.push(person);
    saveState();
    $("#task-dialog").close();
    refresh();
    showToast("Task added to your plan.");
  });

  $$(".period-tab").forEach((button) => button.addEventListener("click", () => {
    period = button.dataset.period;
    $$(".period-tab").forEach((tab) => tab.classList.toggle("active", tab === button));
    renderPlanner();
  }));
  $("#period-prev").addEventListener("click", () => {
    selectedDate = period === "day" ? addDays(selectedDate, -1) : period === "week" ? addDays(selectedDate, -7) : new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1, 12);
    selectedDate = new Date(Math.max(yearStart.getTime(), Math.min(yearEnd.getTime(), selectedDate.getTime())));
    renderPlanner();
  });
  $("#period-next").addEventListener("click", () => {
    selectedDate = period === "day" ? addDays(selectedDate, 1) : period === "week" ? addDays(selectedDate, 7) : new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1, 12);
    selectedDate = new Date(Math.max(yearStart.getTime(), Math.min(yearEnd.getTime(), selectedDate.getTime())));
    renderPlanner();
  });
  $("#period-today").addEventListener("click", () => { selectedDate = new Date(2027, 0, 1, 12); renderPlanner(); });
  $("#manage-people").addEventListener("click", () => openSimple({
    title: "Add someone", description: "Add a person to assign tasks to. You can remove them from your planner later.", label: "Their name", placeholder: "e.g. Alex",
    submit: (value) => {
      const name = value.trim();
      if (!name) return showToast("Enter a name first.");
      if (!state.people.some((person) => person.toLowerCase() === name.toLowerCase())) state.people.push(name);
      saveState(); refresh(); showToast(`${name} added to your people.`);
    },
  }));
  $("#people-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-person]");
    if (!button) return;
    const index = Number(button.dataset.removePerson);
    const name = state.people[index];
    state.people.splice(index, 1);
    saveState(); refresh(); showToast(`${name} removed from your people.`);
  });
  $("#profile-button").addEventListener("click", () => openSimple({
    title: "Your space", description: "Choose the name you’d like to see on your 2027 planner.", label: "Your name", value: state.name,
    submit: (value) => {
      const name = value.trim();
      if (!name) return showToast("Enter a name first.");
      state.name = name;
      saveState(); refresh(); showToast("Your profile is updated.");
    },
  }));
  $("#cancel-simple").addEventListener("click", () => $("#simple-dialog").close());
  $("#simple-dialog").addEventListener("click", (event) => { if (event.target === $("#simple-dialog")) $("#simple-dialog").close(); });
  $("#simple-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (simpleSubmit) simpleSubmit($("#simple-input").value);
    $("#simple-dialog").close();
  });

  $("#today-label").textContent = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
  refresh();
})();
