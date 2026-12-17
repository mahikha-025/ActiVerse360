(() => {
  "use strict";

  const data = JSON.parse(localStorage.getItem("activerse360-data")) || window.ActiVerseData;
  const root = document.getElementById("app");
  const roleConfig = {
    admin: { label: "Admin", route: "/admin" },
    coordinator: { label: "Coordinator", route: "/coordinator" },
    student: { label: "Student", route: "/student" },
    faculty: {
      label: "Faculty",
      route: "/faculty",
      subtypes: {
        normal: { label: "Faculty", participationTitle: "Participation Status", canDecide: false },
        advisor: { label: "Class Advisor", participationTitle: "My Class Participation", canDecide: true },
        hod: { label: "HOD", participationTitle: "Department Participation", canDecide: true }
      }
    }
  };
  const page = document.body.dataset.page;
  const params = new URLSearchParams(window.location.search);
  const facultyType = ["normal", "advisor", "hod"].includes(params.get("type")) ? params.get("type") : "normal";
  const state = {
    role: page,
    facultyType,
    adminTab: "College Events",
    coordinatorTab: "College Events",
    facultyTab: "College Events",
    collegeView: "Open",
    clubView: "Open",
    coordinatorClubView: "Open",
    adminClub: null,
    coordinatorClub: null,
    coordinatorEvent: null,
    studentView: "College Events",
    studentClub: null,
    studentEvent: null,
    facultyClub: null,
    facultyEvent: null,
    facultyFilter: "All",
    facultyClass: "All",
    posterIndex: 0,
    openMenu: "",
    modal: null
  };

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const fmtDate = (date) => date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";
  const isChallengeOpen = (challenge) => challenge.open !== false && (!challenge.lastDate || challenge.lastDate >= new Date().toISOString().slice(0, 10));
  const findClub = (name) => data.clubs.find((club) => club.name === name);
  const findEvent = (club, name) => club && club.events.find((event) => event.name === name);
  const isCoordinator = () => state.role === "coordinator";
  const isStudent = () => state.role === "student";
  const isFaculty = () => state.role === "faculty";
  const isAdmin = () => state.role === "admin";
  const facultyConfig = roleConfig.faculty.subtypes[state.facultyType];
  const ownClass = state.facultyType === "advisor" ? "III CSDA" : "";
  const ownDepartment = state.facultyType === "hod" ? "CSDA" : "";
  const roleLabel = isFaculty() ? facultyConfig.label : (roleConfig[state.role] ? roleConfig[state.role].label : "");
  const registrationKey = (r) => [r.studentName, r.className, r.club, r.event, r.challenge].join("|");
  const userRegistrationKey = (name, className, club, event, challenge) => [name, className, club, event, challenge].join("|");

  function renderHeader() {
    return `<header class="topbar"><a class="brand" href="/">Acti<span>Verse360</span></a><div class="profile"><span>${esc(roleLabel)}</span><div class="avatar">${esc(roleLabel.slice(0, 1))}</div></div></header>`;
  }

  function renderLogin() {
    root.innerHTML = `<div class="login-shell">
      <div class="login-brand"><span class="brand">Acti<span>Verse360</span></span></div>
      <form class="login-card" id="login-form">
        <h1>Welcome back</h1><p class="subheading">Smart Campus Club &amp; Event Management</p>
        <div class="form-field"><label for="login-role">I am signing in as</label><select id="login-role" name="role">
          <option value="admin">Admin</option><option value="coordinator">Coordinator</option><option value="faculty">Faculty</option><option value="student">Student</option>
        </select></div>
        <div class="form-field hidden" id="faculty-type-field"><label for="faculty-type">Faculty view</label><select id="faculty-type" name="type">
          <option value="normal">Normal</option><option value="advisor">Class Advisor</option><option value="hod">HOD</option>
        </select></div>
        <div class="form-field"><label for="login-email">Email address</label><input id="login-email" name="email" type="email" placeholder="you@campus.edu" required></div>
        <div class="form-field"><label for="login-password">Password</label><input id="login-password" name="password" type="password" placeholder="Enter your password" required></div>
        <button class="button" type="submit">Sign in</button>
        <p class="login-footer">Demo interface · Sign-in details are not verified</p>
      </form>
    </div>`;
    document.getElementById("login-role").addEventListener("change", (event) => {
      document.getElementById("faculty-type-field").classList.toggle("hidden", event.target.value !== "faculty");
    });
    document.getElementById("login-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const role = form.get("role");
      window.location.href = role === "faculty"
        ? `${roleConfig.faculty.route}?type=${encodeURIComponent(form.get("type"))}`
        : roleConfig[role].route;
    });
  }

  function renderDashboard() {
    localStorage.setItem("activerse360-data", JSON.stringify(data));
    root.innerHTML = `${renderHeader()}<div class="page-shell">${renderMain()}</div>`;
    attachPosterTimer();
  }

  function renderMain() {
    if (isAdmin()) return renderAdmin();
    if (isCoordinator()) return renderCoordinator();
    if (isFaculty()) return renderFaculty();
    return renderStudent();
  }

  function renderPoster() {
    const poster = data.posters[state.posterIndex % data.posters.length];
    return `<section class="section">
      <div class="section-heading"><div><h2>Upcoming Events</h2><p class="subheading">A glimpse of what's coming to campus</p></div></div>
      <div class="poster-wrap">
        <div class="poster ${esc(poster.tone)}" ${poster.image ? `style="background-image:linear-gradient(120deg,#252a4380,#252a4380),url('${esc(poster.image)}');background-size:cover;background-position:center"` : ""}><h2>${esc(poster.title)}</h2><p>${esc(poster.detail)}</p></div>
        ${isAdmin() ? `<button class="button small poster-add" data-action="add-poster">Add Poster +</button>` : ""}
        <div class="poster-dots">${data.posters.map((_, index) => `<button aria-label="Show poster ${index + 1}" class="poster-dot ${index === state.posterIndex % data.posters.length ? "active" : ""}" data-action="poster-dot" data-index="${index}"></button>`).join("")}</div>
      </div>
    </section>`;
  }

  function renderTabs(tabs, selected, action) {
    return `<nav class="tabs" aria-label="Dashboard sections">${tabs.map((tab) =>
      `<button class="tab-button ${selected === tab ? "active" : ""}" data-action="${action}" data-tab="${esc(tab)}">${esc(tab)}</button>`
    ).join("")}</nav>`;
  }

  function renderAdmin() {
    const tabs = ["College Events", "Clubs", "Faculties"];
    return `<div class="page-heading"><div><h1>Admin dashboard</h1><p class="subheading">Manage campus events, clubs and faculty access.</p></div></div>
      ${renderPoster()}
      ${renderTabs(tabs, state.adminTab, "admin-tab")}
      ${state.adminTab === "College Events" ? renderAdminCollegeEvents() : ""}
      ${state.adminTab === "Clubs" ? renderAdminClubs() : ""}
      ${state.adminTab === "Faculties" ? renderFaculties() : ""}`;
  }

  function renderViewToggle(selected, action) {
    return `<div class="toggle-group"><button class="toggle-button ${selected === "Open" ? "active" : ""}" data-action="${action}" data-view="Open">Open</button><button class="toggle-button ${selected === "Closed" ? "active" : ""}" data-action="${action}" data-view="Closed">Closed</button></div>`;
  }

  function renderAdminCollegeEvents() {
    return `<section class="section">
      <div class="section-heading"><h2>College Events</h2><div class="inline-actions">${renderViewToggle(state.collegeView, "college-view")}<button class="button small" data-action="add-college-event">Add +</button></div></div>
      ${state.collegeView === "Open" ? renderEventList(data.collegeEvents.filter((event) => event.open), { menu: "admin-college" }) : renderCompletedTable(data.collegeEvents.filter((event) => !event.open), "college")}
    </section>`;
  }

  function renderAdminClubs() {
    if (state.adminClub) {
      const club = findClub(state.adminClub);
      if (!club) { state.adminClub = null; return renderAdminClubs(); }
      return `<div class="breadcrumb"><button data-action="back-admin-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div>
        <section class="section">
          <div class="section-heading"><h2>${esc(club.name)}</h2>${renderViewToggle(state.clubView, "club-view")}</div>
          ${state.clubView === "Open" ? renderEventList(club.events.filter((event) => event.open), { menu: "admin-club-event", club: club.name }) : renderCompletedTable(club.events.filter((event) => !event.open), "club")}
        </section>`;
    }
    return `<section class="section">
      <div class="section-heading"><h2>Clubs</h2><button class="button small" data-action="add-club">Add +</button></div>
      ${renderClubList(data.clubs, { menu: "admin-club", admin: true })}
    </section>`;
  }

  function renderCoordinator() {
    const tabs = ["College Events", "Clubs"];
    return `<div class="page-heading"><div><h1>Coordinator dashboard</h1><p class="subheading">Your campus activities at a glance.</p></div></div>
      ${renderPoster()}${renderTabs(tabs, state.coordinatorTab, "coordinator-tab")}
      ${state.coordinatorTab === "College Events" ? `<section class="section"><div class="section-heading"><h2>College Events</h2></div>${renderEventList(data.collegeEvents.filter((event) => event.open), { readOnly: true })}</section>` : renderCoordinatorClubs()}`;
  }

  function renderCoordinatorClubs() {
    if (state.coordinatorEvent) {
      const club = findClub(state.coordinatorClub);
      const event = findEvent(club, state.coordinatorEvent);
      if (!club || !event) { state.coordinatorEvent = null; return renderCoordinatorClubs(); }
      return `<div class="breadcrumb"><button data-action="back-coordinator-clubs">Clubs</button><span>›</span><button data-action="back-coordinator-event">${esc(club.name)}</button><span>›</span><span>${esc(event.name)}</span></div>
        <section class="section"><div class="section-heading"><div><h2>${esc(event.name)} · Challenges</h2><p class="subheading">Registration closes automatically after the last date.</p></div><button class="button small" data-action="add-challenge">Add +</button></div>${renderChallenges(event.challenges, { menu: "coordinator-challenge", club: club.name, event: event.name })}</section>`;
    }
    if (state.coordinatorClub) {
      const club = findClub(state.coordinatorClub);
      if (!club) { state.coordinatorClub = null; return renderCoordinatorClubs(); }
      return `<div class="breadcrumb"><button data-action="back-coordinator-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div>
        <section class="section"><div class="section-heading"><h2>${esc(club.name)}</h2>${renderViewToggle(state.coordinatorClubView, "coordinator-club-view")}</div>
        ${state.coordinatorClubView === "Open" ? `<div class="section-heading"><span></span><button class="button small" data-action="add-club-event">Add +</button></div>${renderEventList(club.events.filter((event) => event.open), { menu: "coordinator-event", club: club.name, clickable: true })}` : renderCompletedTable(club.events.filter((event) => !event.open), "coordinator")}</section>`;
    }
    const ownClub = findClub("Photography Club");
    const otherClubs = data.clubs.filter((club) => club.name !== "Photography Club");
    return `<section class="section"><h2 class="pinned-label"><span class="star">★</span>Your club</h2>${ownClub ? renderClubList([ownClub], { pinned: true, coordinator: true }) : `<div class="empty-state">Your club is not available.</div>`}
      <div class="section-heading" style="margin-top:24px"><h2>All clubs</h2></div>${otherClubs.length ? renderClubList(otherClubs, { readOnly: true }) : `<p class="muted">No other clubs yet.</p>`}</section>`;
  }

  function renderStudent() {
    if (state.studentEvent) {
      const club = findClub(state.studentClub);
      const event = findEvent(club, state.studentEvent);
      if (!club || !event) { state.studentEvent = null; return renderStudent(); }
      return `<div class="page-heading"><div><div class="breadcrumb"><button data-action="student-clubs">Clubs</button><span>›</span><button data-action="student-club">${esc(club.name)}</button><span>›</span><span>${esc(event.name)}</span></div><h1>${esc(event.name)}</h1><p class="subheading">Choose a challenge to participate in.</p></div></div>${renderChallenges(event.challenges, { student: true, club: club.name, event: event.name })}`;
    }
    if (state.studentClub) {
      const club = findClub(state.studentClub);
      if (!club) { state.studentClub = null; return renderStudent(); }
      return `<div class="page-heading"><div><div class="breadcrumb"><button data-action="student-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div><h1>${esc(club.name)}</h1><p class="subheading">Upcoming events from this club.</p></div></div>${renderEventList(club.events.filter((event) => event.open), { student: true, club: club.name, clickable: true })}`;
    }
    const tabs = ["College Events", "Clubs"];
    return `<div class="page-heading"><div><h1>Student dashboard</h1><p class="subheading">Find an event, take on a challenge and get involved.</p></div></div>
      ${renderPoster()}${renderTabs(tabs, state.studentView, "student-tab")}
      ${state.studentView === "College Events" ? `<section class="section"><div class="section-heading"><h2>College Events</h2></div>${renderEventList(data.collegeEvents.filter((event) => event.open), { student: true, college: true })}</section>` : `<section class="section"><div class="section-heading"><h2>Clubs</h2></div>${renderClubList(data.clubs, { student: true })}</section>`}`;
  }

  function renderFaculty() {
    const tabs = ["College Events", "Clubs", facultyConfig.participationTitle];
    if (state.facultyEvent) {
      const club = findClub(state.facultyClub);
      const event = club ? findEvent(club, state.facultyEvent) : data.collegeEvents.find((item) => item.name === state.facultyEvent);
      if (event) return `<div class="breadcrumb"><button data-action="${club ? "faculty-clubs" : "faculty-college-events"}">${club ? "Clubs" : "College Events"}</button>${club ? `<span>›</span><button data-action="faculty-club">${esc(club.name)}</button>` : ""}<span>›</span><span>${esc(event.name)}</span></div><section class="section"><div class="section-heading"><h2>${esc(event.name)} · Challenges</h2></div>${renderChallenges(event.challenges, { club: club?.name || "", event: event.name })}</section>`;
      state.facultyEvent = null;
    }
    if (state.facultyClub) {
      const club = findClub(state.facultyClub);
      if (club) return `<div class="breadcrumb"><button data-action="faculty-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div><section class="section"><div class="section-heading"><h2>${esc(club.name)}</h2></div>${renderEventList(club.events.filter((event) => event.open), { faculty: true, club: club.name })}</section>`;
      state.facultyClub = null;
    }
    return `<div class="page-heading"><div><h1>${esc(facultyConfig.label)} dashboard</h1><p class="subheading">Browse campus activities and review participation.</p></div></div>
      ${renderPoster()}${renderTabs(tabs, state.facultyTab, "faculty-tab")}
      ${state.facultyTab === "College Events" ? `<section class="section"><div class="section-heading"><h2>College Events</h2></div>${renderEventList(data.collegeEvents.filter((event) => event.open), { readOnly: true, faculty: true, college: true })}</section>` : ""}
      ${state.facultyTab === "Clubs" ? `<section class="section"><div class="section-heading"><h2>Clubs</h2></div>${renderClubList(data.clubs, { readOnly: true, faculty: true })}</section>` : ""}
      ${state.facultyTab === facultyConfig.participationTitle ? renderParticipationTable() : ""}`;
  }

  function renderEventList(events, options = {}) {
    if (!events.length) return `<div class="empty-state panel">No ${options.readOnly ? "upcoming" : "open"} events yet.</div>`;
    return `<div class="list">${events.map((event) => {
      const openCount = (event.challenges || []).filter(isChallengeOpen).length;
      const menu = options.menu ? renderMenu(options.menu, event.name, options.club) : "";
      let action = `<span class="registration-tag">Registration open</span>`;
      if (options.student && options.college) action = `<button class="button small" data-action="student-open-college" data-event="${esc(event.name)}">Register</button>`;
      if (options.faculty && options.college) action = `<button class="button small secondary" data-action="faculty-college-event" data-event="${esc(event.name)}">View challenges</button>`;
      if (options.student && options.club) action = `<button class="button small secondary" data-action="student-event" data-club="${esc(options.club)}" data-event="${esc(event.name)}">View challenges</button>`;
      if (options.faculty && options.club) action = `<button class="button small secondary" data-action="faculty-event" data-club="${esc(options.club)}" data-event="${esc(event.name)}">View challenges</button>`;
      return `<article class="item-card ${options.clickable && !options.student ? "clickable" : ""}" ${options.clickable && !options.student ? `data-action="coordinator-event-open" data-club="${esc(options.club)}" data-event="${esc(event.name)}"` : ""}>
        <div class="item-main"><h3>${esc(event.name)}</h3><p class="item-meta">${event.challenges?.length || 0} ${event.challenges?.length === 1 ? "challenge" : "challenges"}</p></div>
        <div class="item-actions">${action}<span class="count-badge" aria-label="${openCount} upcoming/open">${openCount}</span>${menu}</div>
      </article>`;
    }).join("")}</div>`;
  }

  function renderClubList(clubs, options = {}) {
    if (!clubs.length) return `<div class="empty-state panel">No clubs yet.</div>`;
    return `<div class="list">${clubs.map((club) => {
      const count = club.events.filter((event) => event.open).length;
      const menu = options.menu ? renderMenu(options.menu, club.name) : "";
      const action = options.student ? `<button class="button small secondary" data-action="student-open-club" data-club="${esc(club.name)}">View events</button>` :
        options.faculty ? `<button class="button small secondary" data-action="faculty-open-club" data-club="${esc(club.name)}">View events</button>` : `<span class="muted">Upcoming events</span>`;
      return `<article class="item-card ${options.pinned ? "pinned-card" : ""} ${options.coordinator || options.admin ? "clickable" : ""}" ${options.admin ? `data-action="admin-open-club" data-club="${esc(club.name)}"` : ""}>
        <div class="item-main"><h3>${options.pinned ? `<span class="star">★</span>` : ""}${esc(club.name)}</h3><p class="item-meta">${count} ${count === 1 ? "upcoming event" : "upcoming events"}</p></div>
        <div class="item-actions">${action}<span class="count-badge" aria-label="${count} upcoming/open">${count}</span>${menu}
        ${options.coordinator ? `<button class="button small secondary" data-action="coordinator-club" data-club="${esc(club.name)}">Open club</button>` : ""}</div>
      </article>`;
    }).join("")}</div>`;
  }

  function renderChallenges(challenges, options = {}) {
    if (!challenges.length) return `<div class="empty-state panel">No challenges yet.</div>`;
    return `<div class="list">${challenges.map((challenge) => {
      const open = isChallengeOpen(challenge);
      const count = challenge.registrations || data.registrations.filter((registration) => registration.club === options.club && registration.event === options.event && registration.challenge === challenge.name).length;
      const menu = options.menu ? renderMenu(options.menu, challenge.name, options.club, options.event) : "";
      let action = `<span class="registration-tag">${open ? "Registration open" : "Registration closed"}</span>`;
      if (options.student) {
        const registered = hasCurrentRegistration(options.club, options.event, challenge.name);
        action = registered ? `<button class="button small secondary" disabled>Registered</button>` :
          `<button class="button small" data-action="register" data-club="${esc(options.club)}" data-event="${esc(options.event)}" data-challenge="${esc(challenge.name)}" ${open ? "" : "disabled"}>${open ? "Register" : "Registration closed"}</button>`;
      }
      return `<article class="item-card"><div class="item-main"><h3>${esc(challenge.name)}</h3><p class="item-meta">Last date to register: ${fmtDate(challenge.lastDate)}</p></div><div class="item-actions">${action}<span class="muted">${count} registered</span>${menu}</div></article>`;
    }).join("")}</div>`;
  }

  function hasCurrentRegistration(club, event, challenge) {
    const currentName = sessionStorage.getItem("activerse-student-name") || "";
    const currentClass = sessionStorage.getItem("activerse-student-class") || "";
    return data.registrations.some((registration) => registrationKey(registration) === userRegistrationKey(currentName, currentClass, club || "College Event", event, challenge));
  }

  function renderMenu(type, name, club = "", event = "") {
    const key = [type, name, club, event].join("::");
    const options = type === "admin-college" || type === "admin-club" ? ["In-charge", "Delete"] :
      type === "admin-club-event" ? ["In-charge", "Delete"] : ["Delete"];
    return `<div class="menu-area"><button class="menu-button" aria-label="More actions" data-action="menu" data-menu="${esc(key)}">⋮</button>${state.openMenu === key ? `<div class="menu-popover">${options.map((option) => `<button class="menu-item ${option === "Delete" ? "delete" : ""}" data-action="menu-option" data-menu-type="${esc(type)}" data-name="${esc(name)}" data-club="${esc(club)}" data-event="${esc(event)}" data-option="${esc(option)}">${option}</button>`).join("")}</div>` : ""}</div>`;
  }

  function renderCompletedTable(events, mode) {
    if (!events.length) return `<div class="empty-state panel">No completed events yet.</div>`;
    return `<div class="table-wrap"><table><thead><tr><th>Event</th><th>Start date</th><th>End date</th><th>Registration opened</th><th>Registration closed</th><th>Event date</th><th>Students</th></tr></thead><tbody>${events.map((event) => `<tr><td>${esc(event.name)}</td><td>${fmtDate(event.startDate)}</td><td>${fmtDate(event.endDate)}</td><td>${fmtDate(event.registrationOpened)}</td><td>${fmtDate(event.registrationClosed)}</td><td>${fmtDate(event.eventDate)}</td><td><button class="button secondary small" data-action="view-students" data-event="${esc(event.name)}" data-mode="${esc(mode)}">View students</button></td></tr>`).join("")}</tbody></table></div>`;
  }

  function renderFaculties() {
    return `<section class="section"><div class="section-heading"><h2>Faculties</h2><button class="button small" data-action="add-faculty">Add +</button></div>
      ${data.faculties.length ? `<div class="list">${data.faculties.map((faculty, index) => `<article class="item-card"><div class="item-main"><h3>${esc(faculty.email)}</h3><p class="item-meta">${faculty.role === "Class Advisor" ? `Class Advisor · ${esc(faculty.className)}` : faculty.role === "HOD" ? `HOD · ${esc(faculty.department)}` : ""}</p></div><div class="item-actions">${renderFacultyMenu(index)}</div></article>`).join("")}</div>` : `<div class="empty-state panel">No faculties added yet.</div>`}</section>`;
  }

  function renderFacultyMenu(index) {
    const key = `faculty::${index}`;
    return `<div class="menu-area"><button class="menu-button" aria-label="Faculty actions" data-action="menu" data-menu="${key}">⋮</button>${state.openMenu === key ? `<div class="menu-popover"><button class="menu-item" data-action="edit-faculty" data-index="${index}">Edit</button><button class="menu-item delete" data-action="delete-faculty" data-index="${index}">Delete</button></div>` : ""}</div>`;
  }

  function renderParticipationTable() {
    let rows = data.registrations.slice();
    if (state.facultyType === "advisor") rows = rows.filter((row) => row.className === ownClass);
    if (state.facultyType === "hod") rows = rows.filter((row) => row.className.endsWith(` ${ownDepartment}`));
    if (state.facultyFilter !== "All") rows = rows.filter((row) => row.status === state.facultyFilter);
    if (state.facultyType === "normal" && state.facultyClass !== "All") rows = rows.filter((row) => row.className === state.facultyClass);
    const canDecide = facultyConfig.canDecide;
    return `<section class="section"><div class="section-heading"><h2>${esc(facultyConfig.participationTitle)}</h2>${state.facultyType === "normal" || state.facultyType === "hod" ? `<div class="form-field" style="margin:0;min-width:160px"><label class="hidden" for="participation-class">Class filter</label><select id="participation-class" data-action="faculty-class"><option>All</option>${data.classes.map((className) => `<option ${state.facultyClass === className ? "selected" : ""}>${esc(className)}</option>`).join("")}</select></div>` : ""}</div>
      <div class="filters" style="margin-bottom:14px">${["All", "Pending", "Accepted", "Rejected"].map((filter) => `<button class="filter-chip ${state.facultyFilter === filter ? "active" : ""}" data-action="faculty-filter" data-filter="${filter}">${filter}</button>`).join("")}</div>
      ${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Student name</th><th>Class</th><th>Club</th><th>Event name</th><th>Challenge name</th><th>Status</th>${canDecide ? "<th>Action</th>" : ""}</tr></thead><tbody>${rows.map((row) => `<tr><td>${esc(row.studentName)}</td><td>${esc(row.className)}</td><td>${esc(row.club)}</td><td>${esc(row.event)}</td><td>${esc(row.challenge)}</td><td><span class="status-tag ${row.status.toLowerCase()}">${esc(row.status)}</span></td>${canDecide ? `<td>${row.status === "Pending" ? `<div class="inline-actions"><button class="button small" data-action="decide" data-key="${esc(registrationKey(row))}" data-status="Accepted">Accept</button><button class="button small danger" data-action="decide" data-key="${esc(registrationKey(row))}" data-status="Rejected">Reject</button></div>` : `<span class="status-tag ${row.status.toLowerCase()}">${esc(row.status)}</span>`}</td>` : ""}</tr>`).join("")}</tbody></table></div>` : `<div class="empty-state panel">No registrations match these filters.</div>`}</section>`;
  }

  function showModal(title, description, body, submitLabel = "Save", onSubmit = null) {
    state.modal = { title, description, body, submitLabel, onSubmit };
    renderModal();
  }

  function renderModal() {
    const modalRoot = document.getElementById("modal-root");
    if (!state.modal) { if (modalRoot) modalRoot.remove(); return; }
    const target = modalRoot || document.createElement("div");
    target.id = "modal-root";
    target.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><form class="modal" id="modal-form">
      <h2>${esc(state.modal.title)}</h2><p class="subheading">${esc(state.modal.description || "")}</p>${state.modal.body}
      <div class="modal-actions"><button type="button" class="button secondary" data-action="close-modal">Cancel</button><button type="submit" class="button">${esc(state.modal.submitLabel)}</button></div>
    </form></div>`;
    if (!modalRoot) document.body.appendChild(target);
    target.querySelector(".modal-backdrop").addEventListener("click", (event) => {
      if (event.target === event.currentTarget) closeModal();
    });
    target.querySelector("#modal-form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (state.modal?.onSubmit) state.modal.onSubmit(new FormData(event.currentTarget), event.currentTarget);
    });
  }

  function closeModal() {
    state.modal = null;
    renderModal();
  }

  function textField(id, label, placeholder = "", type = "text", value = "") {
    return `<div class="form-field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" placeholder="${placeholder}" value="${esc(value)}" required></div>`;
  }

  function openRegistrationModal(club, event, challenge) {
    showModal("Register for challenge", "Enter your details to submit a pending registration.", `${textField("studentName", "Student name", "Your full name")}${`<div class="form-field"><label for="className">Class</label><select id="className" class="scroll-select" name="className" required size="5">${data.classes.map((className) => `<option>${esc(className)}</option>`).join("")}</select></div>`}<div class="form-field"><label for="challengeName">Challenge name</label><input id="challengeName" name="challengeName" value="${esc(challenge)}" readonly></div>`, "Register", (form) => {
      const studentName = String(form.get("studentName")).trim();
      const className = String(form.get("className"));
      // Future Flask API / MySQL call: create the pending challenge registration.
      data.registrations.push({ studentName, className, club: club || "College Event", event, challenge, status: "Pending" });
      sessionStorage.setItem("activerse-student-name", studentName);
      sessionStorage.setItem("activerse-student-class", className);
      const item = club ? findEvent(findClub(club), event) : data.collegeEvents.find((entry) => entry.name === event);
      const itemChallenge = item?.challenges.find((entry) => entry.name === challenge);
      if (itemChallenge) itemChallenge.registrations = (itemChallenge.registrations || 0) + 1;
      closeModal();
      renderDashboard();
    });
  }

  function openAddFaculty(facultyIndex = null) {
    const existing = facultyIndex === null ? null : data.faculties[facultyIndex];
    const selectedRole = existing?.role || "Faculty";
    const fields = `<div class="form-field"><label for="facultyEmail">Faculty email ID</label><input id="facultyEmail" name="facultyEmail" type="email" value="${esc(existing?.email || "")}" placeholder="name@campus.edu" required></div>
      <div class="form-field"><label for="facultyRole">Role</label><select id="facultyRole" name="facultyRole"><option ${selectedRole === "Faculty" ? "selected" : ""}>Faculty</option><option ${selectedRole === "Class Advisor" ? "selected" : ""}>Class Advisor</option><option ${selectedRole === "HOD" ? "selected" : ""}>HOD</option></select></div>
      <div class="form-field ${selectedRole === "Class Advisor" ? "" : "hidden"}" id="faculty-class-field"><label for="facultyClass">Class</label><select id="facultyClass" class="scroll-select" name="facultyClass" size="5">${data.classes.map((className) => `<option ${existing?.className === className ? "selected" : ""}>${esc(className)}</option>`).join("")}</select></div>
      <div class="form-field ${selectedRole === "HOD" ? "" : "hidden"}" id="faculty-department-field"><label for="facultyDepartment">Department</label><select id="facultyDepartment" name="facultyDepartment">${data.departments.map((department) => `<option ${existing?.department === department ? "selected" : ""}>${esc(department)}</option>`).join("")}</select></div>`;
    showModal(existing ? "Edit faculty" : "Add faculty", "Assign faculty access for the campus portal.", fields, existing ? "Save changes" : "Add", (form) => {
      const role = String(form.get("facultyRole"));
      const record = { email: String(form.get("facultyEmail")).trim(), role };
      if (role === "Class Advisor") record.className = String(form.get("facultyClass"));
      if (role === "HOD") record.department = String(form.get("facultyDepartment"));
      // Future Flask API / MySQL call: save this faculty access record.
      if (existing) data.faculties[facultyIndex] = record;
      else data.faculties.push(record);
      closeModal();
      renderDashboard();
    });
    const roleSelect = document.getElementById("facultyRole");
    roleSelect.addEventListener("change", () => {
      document.getElementById("faculty-class-field").classList.toggle("hidden", roleSelect.value !== "Class Advisor");
      document.getElementById("faculty-department-field").classList.toggle("hidden", roleSelect.value !== "HOD");
    });
  }

  function openInChargeModal(type, name, club) {
    showModal("Assign in-charge", "Enter the faculty email ID to give access.", textField("inChargeEmail", "Email ID", "name@campus.edu", "email"), "Give access", (form) => {
      const email = String(form.get("inChargeEmail")).trim();
      if (type === "admin-college") {
        const event = data.collegeEvents.find((entry) => entry.name === name);
        if (event) event.inCharge = email;
      } else {
        const targetClub = findClub(type === "admin-club-event" ? club : name);
        if (type === "admin-club-event") {
          const targetEvent = findEvent(targetClub, name);
          if (targetEvent) targetEvent.inCharge = email;
        } else if (targetClub) targetClub.inCharge = email;
      }
      closeModal();
      renderDashboard();
    });
  }

  function attachPosterTimer() {
    window.clearInterval(window.activersePosterTimer);
    if (!data.posters.length) return;
    window.activersePosterTimer = window.setInterval(() => {
      if (!document.body.contains(root)) return;
      state.posterIndex = (state.posterIndex + 1) % data.posters.length;
      const posterSection = root.querySelector(".poster-wrap");
      if (posterSection) {
        const poster = data.posters[state.posterIndex];
        const panel = posterSection.querySelector(".poster");
        panel.className = `poster ${esc(poster.tone)}`;
        panel.style.backgroundImage = poster.image ? `linear-gradient(120deg,#252a4380,#252a4380),url('${poster.image}')` : "";
        panel.style.backgroundSize = poster.image ? "cover" : "";
        panel.style.backgroundPosition = poster.image ? "center" : "";
        panel.innerHTML = `<h2>${esc(poster.title)}</h2><p>${esc(poster.detail)}</p>`;
        posterSection.querySelectorAll(".poster-dot").forEach((dot, index) => dot.classList.toggle("active", index === state.posterIndex));
      }
    }, 4000);
  }

  function refresh() {
    renderDashboard();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "close-modal") { closeModal(); return; }
    if (action === "backdrop-close") return;
    if (action === "admin-tab") { state.adminTab = button.dataset.tab; state.adminClub = null; }
    else if (action === "coordinator-tab") { state.coordinatorTab = button.dataset.tab; state.coordinatorClub = null; state.coordinatorEvent = null; }
    else if (action === "faculty-tab") state.facultyTab = button.dataset.tab;
    else if (action === "student-tab") state.studentView = button.dataset.tab;
    else if (action === "college-view") state.collegeView = button.dataset.view;
    else if (action === "club-view") state.clubView = button.dataset.view;
    else if (action === "coordinator-club-view") state.coordinatorClubView = button.dataset.view;
    else if (action === "back-admin-clubs") state.adminClub = null;
    else if (action === "back-coordinator-clubs") { state.coordinatorClub = null; state.coordinatorEvent = null; }
    else if (action === "back-coordinator-event") state.coordinatorEvent = null;
    else if (action === "student-clubs") { state.studentClub = null; state.studentEvent = null; }
    else if (action === "student-club") state.studentEvent = null;
    else if (action === "student-open-club") { state.studentClub = button.dataset.club; state.studentEvent = null; }
    else if (action === "student-event") { state.studentClub = button.dataset.club; state.studentEvent = button.dataset.event; }
    else if (action === "faculty-clubs") { state.facultyClub = null; state.facultyEvent = null; state.facultyTab = "Clubs"; }
    else if (action === "faculty-college-events") { state.facultyClub = null; state.facultyEvent = null; state.facultyTab = "College Events"; }
    else if (action === "faculty-club") state.facultyEvent = null;
    else if (action === "faculty-open-club") { state.facultyClub = button.dataset.club; state.facultyEvent = null; }
    else if (action === "faculty-event") { state.facultyClub = button.dataset.club; state.facultyEvent = button.dataset.event; }
    else if (action === "faculty-college-event") { state.facultyClub = null; state.facultyEvent = button.dataset.event; }
    else if (action === "admin-open-club") { state.adminTab = "Clubs"; state.adminClub = button.dataset.club; state.clubView = "Open"; }
    else if (action === "student-open-college") {
      const selectedEvent = data.collegeEvents.find((item) => item.name === button.dataset.event);
      if (selectedEvent?.challenges?.length) {
        state.studentClub = null;
        state.studentEvent = null;
        showModal("Choose a challenge", `Register for ${selectedEvent.name}.`, selectedEvent.challenges.map((challenge) => {
          const registered = hasCurrentRegistration("", selectedEvent.name, challenge.name);
          const available = isChallengeOpen(challenge);
          const label = registered ? "Registered" : available ? "Register" : "Registration closed";
          return `<div class="item-card" style="margin:10px 0;padding:14px"><div class="item-main"><h3>${esc(challenge.name)}</h3><p class="item-meta">Last date: ${fmtDate(challenge.lastDate)}</p></div><button type="button" class="button small ${registered ? "secondary" : ""}" data-action="register-from-modal" data-event="${esc(selectedEvent.name)}" data-challenge="${esc(challenge.name)}" ${registered || !available ? "disabled" : ""}>${label}</button></div>`;
        }).join(""), "Close");
        document.querySelector("#modal-form .modal-actions").innerHTML = `<button type="button" class="button secondary" data-action="close-modal">Close</button>`;
      }
      return;
    }
    else if (action === "register-from-modal") {
      const eventName = button.dataset.event;
      const challengeName = button.dataset.challenge;
      closeModal();
      openRegistrationModal("", eventName, challengeName);
      return;
    }
    else if (action === "coordinator-club") { state.coordinatorClub = button.dataset.club; state.coordinatorEvent = null; state.coordinatorClubView = "Open"; }
    else if (action === "coordinator-event-open") { state.coordinatorClub = button.dataset.club; state.coordinatorEvent = button.dataset.event; }
    else if (action === "student-event-open") { state.studentEvent = button.dataset.event; }
    else if (action === "menu") { state.openMenu = state.openMenu === button.dataset.menu ? "" : button.dataset.menu; }
    else if (action === "menu-option") { handleMenuOption(button); return; }
    else if (action === "add-college-event") {
      showModal("Add college event", "Create a new college event.", textField("name", "Event name", "Enter event name"), "Add", (form) => {
        const name = String(form.get("name")).trim();
        if (name) data.collegeEvents.push({ name, open: true, challenges: [], startDate: "", endDate: "", registrationOpened: "", registrationClosed: "", eventDate: "", inCharge: "" });
        closeModal(); refresh();
      }); return;
    }
    else if (action === "add-club") {
      showModal("Add club", "Create a new campus club.", textField("name", "Club name", "Enter club name"), "Add", (form) => {
        const name = String(form.get("name")).trim();
        if (name) data.clubs.push({ name, inCharge: "", events: [] });
        closeModal(); refresh();
      }); return;
    }
    else if (action === "add-club-event") {
      showModal("Add event", "Add an event to your club.", textField("name", "Event name", "Enter event name"), "Add", (form) => {
        const club = findClub(state.coordinatorClub);
        const name = String(form.get("name")).trim();
        if (club && name) club.events.push({ name, open: true, challenges: [], startDate: "", endDate: "", registrationOpened: "", registrationClosed: "", eventDate: "" });
        closeModal(); refresh();
      }); return;
    }
    else if (action === "add-challenge") {
      showModal("Add challenge", "Set a registration deadline and availability.", `${textField("name", "Challenge name", "Enter challenge name")}${textField("lastDate", "Last date to register", "", "date")}<label class="check-field"><input type="checkbox" name="registrationOpen" checked> Open registration</label>`, "Add", (form) => {
        const event = findEvent(findClub(state.coordinatorClub), state.coordinatorEvent);
        const name = String(form.get("name")).trim();
        if (event && name) event.challenges.push({ name, lastDate: String(form.get("lastDate")), open: form.get("registrationOpen") === "on", registrations: 0 });
        closeModal(); refresh();
      }); return;
    }
    else if (action === "add-faculty") { openAddFaculty(); return; }
    else if (action === "edit-faculty") { openAddFaculty(Number(button.dataset.index)); return; }
    else if (action === "delete-faculty") { data.faculties.splice(Number(button.dataset.index), 1); }
    else if (action === "add-poster") {
      showModal("Add poster", "Upload an image for the upcoming events slider.", `<div class="form-field"><label for="posterTitle">Poster title</label><input id="posterTitle" name="posterTitle" required></div><div class="form-field"><label for="posterFile">Poster image</label><input id="posterFile" name="posterFile" type="file" accept="image/*" required></div>`, "Add poster", (form) => {
        const file = form.get("posterFile");
        const title = String(form.get("posterTitle")).trim();
        if (file && file.size && title) {
          const reader = new FileReader();
          reader.onload = () => {
            data.posters.push({ title, detail: "Upcoming on campus", tone: "poster-indigo", image: reader.result });
            closeModal(); refresh();
          };
          reader.readAsDataURL(file);
        }
      }); return;
    }
    else if (action === "poster-dot") state.posterIndex = Number(button.dataset.index);
    else if (action === "register") { openRegistrationModal(button.dataset.club, button.dataset.event, button.dataset.challenge); return; }
    else if (action === "faculty-filter") state.facultyFilter = button.dataset.filter;
    else if (action === "decide") {
      const registration = data.registrations.find((row) => registrationKey(row) === button.dataset.key);
      if (registration) registration.status = button.dataset.status;
      // Future Flask API / MySQL call: persist the participation decision.
    }
    else if (action === "view-students") {
      const related = data.registrations.filter((row) => row.event === button.dataset.event);
      showModal("Event students", `Students registered for ${button.dataset.event}.`, `<div class="table-wrap"><table><thead><tr><th>#</th><th>Name</th><th>Roll no.</th><th>Department</th><th>Year</th><th>Email</th></tr></thead><tbody>${related.length ? related.map((row, index) => {
        const student = data.students.find((person) => person.name === row.studentName) || { name: row.studentName, rollNo: "—", department: row.className.split(" ").slice(1).join(" "), email: "—" };
        return `<tr><td>${index + 1}</td><td>${esc(student.name)}</td><td>${esc(student.rollNo)}</td><td>${esc(student.department)}</td><td>${esc(row.className.split(" ")[0])}</td><td>${esc(student.email)}</td></tr>`;
      }).join("") : `<tr><td colspan="6">No students registered.</td></tr>`}</tbody></table></div>`, "Close");
      document.querySelector("#modal-form .modal-actions").innerHTML = `<button type="button" class="button secondary" data-action="close-modal">Close</button>`;
      return;
    }
    else return;
    state.openMenu = "";
    refresh();
  });

  document.addEventListener("change", (event) => {
    if (event.target.matches("#participation-class")) {
      state.facultyClass = event.target.value;
      refresh();
    }
    if (event.target.matches("#facultyRole")) {
      document.getElementById("faculty-class-field")?.classList.toggle("hidden", event.target.value !== "Class Advisor");
      document.getElementById("faculty-department-field")?.classList.toggle("hidden", event.target.value !== "HOD");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.modal) closeModal();
  });

  function handleMenuOption(button) {
    const { menuType, name, club, event, option } = button.dataset;
    state.openMenu = "";
    if (option === "In-charge") { openInChargeModal(menuType, name, club); return; }
    if (menuType === "admin-college") data.collegeEvents = data.collegeEvents.filter((item) => item.name !== name);
    else if (menuType === "admin-club") data.clubs = data.clubs.filter((item) => item.name !== name);
    else if (menuType === "admin-club-event") {
      const target = findClub(club);
      if (target) target.events = target.events.filter((item) => item.name !== name);
    } else if (menuType === "coordinator-event") {
      const target = findClub(club);
      if (target) target.events = target.events.filter((item) => item.name !== name);
    } else if (menuType === "coordinator-challenge") {
      const targetEvent = findEvent(findClub(club), event);
      if (targetEvent) targetEvent.challenges = targetEvent.challenges.filter((item) => item.name !== name);
    }
    refresh();
  }

  if (page === "login") renderLogin();
  else renderDashboard();
})();
