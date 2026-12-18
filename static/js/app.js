(() => {
  "use strict";

  const STORAGE_KEY = "activerse360-data-v2";
  const seed = window.ActiVerseData;
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  const data = stored ? { ...seed, ...stored } : seed;

  const root = document.getElementById("app");
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);
  const facultyParam = params.get("type") || "normal";

  const state = {
    tab: "College Events",
    collegeView: "Open",
    clubView: "Open",
    posterIndex: 0,
    adminClub: null,
    coordinatorClub: null,
    coordinatorEvent: null,
    studentClub: null,
    studentEvent: null,
    facultyClub: null,
    facultyEvent: null,
    facultyFilter: "All",
    facultyClass: "All",
    openMenu: null,
    modal: null
  };

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const fmtDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short", day: "numeric", year: "numeric"
  }) : "—";
  const save = () => {
    // Future Flask API / MySQL call: persist the complete app state.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  };
  const findClub = (name) => data.clubs.find((club) => club.name === name);
  const findEvent = (club, name) => club?.events.find((event) => event.name === name);
  const challengeOpen = (challenge) => challenge.open !== false &&
    (!challenge.lastDate || challenge.lastDate >= new Date().toISOString().slice(0, 10));
  const roleLabel = page === "admin" ? "Admin" :
    page === "coordinator" ? "Coordinator" :
    page === "student" ? "Student" :
    page === "faculty" ? ({ advisor: "Class Advisor", hod: "HOD", normal: "Faculty" }[facultyParam] || "Faculty") : "";

  function header() {
    return `<header class="topbar">
      <a class="brand" href="/">Acti<span>Verse360</span></a>
      <div class="profile"><span>${esc(roleLabel)}</span><div class="avatar">${esc(roleLabel.charAt(0).toUpperCase())}</div></div>
    </header>`;
  }

  function shell(content) {
    root.innerHTML = `${header()}<main class="page-shell">${content}</main>`;
  }

  function tabs(items) {
    return `<nav class="tabs">${items.map((item) => `<button class="tab-button ${state.tab === item ? "active" : ""}" data-action="tab" data-tab="${esc(item)}">${esc(item)}</button>`).join("")}</nav>`;
  }

  function titleLayers(item) {
    return item.titleCard ?
      `<img class="title-card-image" src="${esc(item.titleCard)}" alt=""><span class="title-card-fade"></span>` : "";
  }

  function card(item, options = {}) {
    const count = options.count ?? 0;
    const meta = options.meta || "";
    const action = options.action || "";
    const menu = options.menu || "";
    const clickable = options.clickable ? `data-action="${esc(options.clickAction)}" ${Object.entries(options.clickData || {}).map(([key, value]) => `data-${esc(key)}="${esc(value)}"`).join(" ")}` : "";
    return `<article class="item-card ${item.titleCard ? "has-title-card" : ""} ${options.pinned ? "pinned-card" : ""}" ${clickable}>
      ${titleLayers(item)}
      <div class="item-main">${options.pinned ? `<span class="pinned-label"><span class="star">★</span>Your club</span>` : ""}<h3>${esc(item.name)}</h3><p class="item-meta">${esc(meta)}</p></div>
      <div class="item-actions">${action}${count > 0 ? `<span class="count-badge" aria-label="${count}">${count}</span>` : ""}${menu}</div>
    </article>`;
  }

  function menu(type, name, club = "", event = "") {
    const key = `${type}|${name}|${club}|${event}`;
    const items = type.startsWith("admin") ? ["In-charge", "Delete"] :
      type === "faculty" ? [] : ["Delete"];
    return `<div class="menu-area"><button class="menu-button" data-action="menu" data-key="${esc(key)}" aria-label="More actions">⋮</button>
      ${state.openMenu === key ? `<div class="menu-popover">${items.map((item) => `<button class="menu-item ${item === "Delete" ? "delete" : ""}" data-action="menu-option" data-type="${esc(type)}" data-name="${esc(name)}" data-club="${esc(club)}" data-event="${esc(event)}" data-option="${esc(item)}">${item}</button>`).join("")}</div>` : ""}</div>`;
  }

  function modal(title, description, body, submit, handler) {
    state.modal = { title, description, body, submit, handler };
    renderModal();
  }

  function renderModal() {
    let target = document.getElementById("modal-root");
    if (!target) {
      target = document.createElement("div");
      target.id = "modal-root";
      document.body.appendChild(target);
    }
    if (!state.modal) { target.innerHTML = ""; return; }
    target.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><form class="modal" id="modal-form">
      <h2>${esc(state.modal.title)}</h2><p class="subheading">${esc(state.modal.description || "")}</p>${state.modal.body}
      <div class="modal-actions"><button type="button" class="button secondary" data-action="close-modal">Cancel</button><button type="submit" class="button">${esc(state.modal.submit)}</button></div>
    </form></div>`;
    target.querySelector("#modal-form").addEventListener("submit", (event) => {
      event.preventDefault();
      state.modal.handler(new FormData(event.currentTarget), event.currentTarget);
    });
  }

  function closeModal() {
    state.modal = null;
    renderModal();
  }

  function field(name, label, type = "text", value = "", required = true) {
    return `<div class="form-field"><label for="${esc(name)}">${esc(label)}</label>
      <input id="${esc(name)}" name="${esc(name)}" type="${esc(type)}" value="${esc(value)}" ${required ? "required" : ""}></div>`;
  }

  function titleUpload(initial = "") {
    return `<div class="form-field"><label>Title card <span class="muted">(optional)</span></label>
      <input id="titleCardFile" name="titleCardFile" type="file" accept="image/*" hidden>
      <div id="titleCardPreview" class="title-card-upload ${initial ? "has-preview" : ""}">
        ${initial ? `<img src="${esc(initial)}" alt="Title card preview"><div class="title-card-upload-actions"><label for="titleCardFile">Change</label><button type="button" id="removeTitleCard">Remove</button></div>` : `<div class="title-card-upload-empty"><strong>Upload title card</strong><span>JPG or PNG</span></div>`}
      </div><label id="titleCardChoose" for="titleCardFile" class="${initial ? "hidden" : ""}"><span class="button secondary small title-card-choose">Choose image</span></label>
      <p class="title-card-upload-hint">Appears as a faded background on the card. Recommended 1584 x 396 px, JPG or PNG, max 2 MB</p><p id="titleCardError" class="title-card-error"></p>
    </div>`;
  }

  function setupTitleUpload(initial = "") {
    let result = initial;
    const input = document.getElementById("titleCardFile");
    const preview = document.getElementById("titleCardPreview");
    const error = document.getElementById("titleCardError");
    const choose = document.getElementById("titleCardChoose");
    if (!input) return () => result;
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) { error.textContent = "Please choose an image file."; input.value = ""; return; }
      if (file.size > 2 * 1024 * 1024) { error.textContent = "Image must be 2 MB or smaller."; input.value = ""; return; }
      error.textContent = "";
      const reader = new FileReader();
      reader.onload = () => {
        result = reader.result;
        // Flask API: upload the image to the server or MySQL and save its URL instead.
        preview.className = "title-card-upload has-preview";
        preview.innerHTML = `<img src="${esc(result)}" alt="Title card preview"><div class="title-card-upload-actions"><label for="titleCardFile">Change</label><button type="button" id="removeTitleCard">Remove</button></div>`;
        choose?.classList.add("hidden");
        document.getElementById("removeTitleCard").addEventListener("click", remove);
      };
      reader.readAsDataURL(file);
    });
    document.getElementById("removeTitleCard")?.addEventListener("click", remove);
    function remove() {
      result = "";
      input.value = "";
      preview.className = "title-card-upload";
      preview.innerHTML = `<div class="title-card-upload-empty"><strong>Upload title card</strong><span>JPG or PNG</span></div>`;
      choose?.classList.remove("hidden");
    }
    return () => result;
  }

  function posterSlider() {
    if (!data.posters.length) return "";
    const poster = data.posters[state.posterIndex % data.posters.length];
    return `<section class="section poster-section"><div class="section-heading"><div><h2>Upcoming Events</h2><p class="subheading">A glimpse of what's coming to campus</p></div></div>
      <div class="poster-wrap"><div class="poster ${esc(poster.tone || "poster-indigo")}">${poster.image ? `<img src="${esc(poster.image)}" alt="">` : ""}<div><h2>${esc(poster.title)}</h2><p>${esc(poster.detail || "")}</p></div></div>
      ${page === "admin" ? `<button class="button small poster-add" data-action="add-poster">Add Poster +</button>` : ""}
      <div class="poster-dots">${data.posters.map((_, index) => `<button class="poster-dot ${index === state.posterIndex % data.posters.length ? "active" : ""}" data-action="poster-dot" data-index="${index}" aria-label="Show poster ${index + 1}"></button>`).join("")}</div></div></section>`;
  }

  function eventRows(events, options = {}) {
    if (!events.length) return `<div class="empty-state panel">No upcoming events.</div>`;
    return `<div class="list">${events.filter((event) => event.open !== false).map((event) => {
      const count = event.challenges?.filter(challengeOpen).length || 0;
      let action = `<span class="registration-tag">Registration open</span>`;
      let menuHtml = "";
      if (options.admin) menuHtml = options.club ? menu("admin-club-event", event.name, options.club) : menu("admin-event", event.name);
      if (options.coordinator) menuHtml = menu("coordinator-event", event.name, options.club);
      if (options.student && options.club) action = `<button class="button small secondary" data-action="student-event-open" data-club="${esc(options.club)}" data-event="${esc(event.name)}">View challenges</button>`;
      else if (options.student) action = `<button class="button small" data-action="student-register-college" data-event="${esc(event.name)}">Register</button>`;
      if (options.faculty) action = `<button class="button small secondary" data-action="faculty-event" data-club="${esc(options.club || "")}" data-event="${esc(event.name)}">View challenges</button>`;
      return card(event, {
        count,
        meta: `${event.challenges?.length || 0} ${(event.challenges?.length || 0) === 1 ? "challenge" : "challenges"}`,
        action, menu: menuHtml,
        clickable: options.clickable,
        clickAction: "coordinator-event",
        clickData: { club: options.club || "", event: event.name }
      });
    }).join("")}</div>`;
  }

  function clubRows(clubs, options = {}) {
    if (!clubs.length) return `<div class="empty-state panel">No clubs.</div>`;
    return `<div class="list">${clubs.map((club) => {
      const count = club.events?.filter((event) => event.open !== false).length || 0;
      let action = "";
      if (options.admin) action = "";
      if (options.student) action = `<button class="button small secondary" data-action="student-club-open" data-club="${esc(club.name)}">View events</button>`;
      if (options.faculty) action = `<button class="button small secondary" data-action="faculty-club-open" data-club="${esc(club.name)}">View events</button>`;
      return card(club, {
        count, meta: `${count} upcoming ${count === 1 ? "event" : "events"}`,
        action,
        menu: options.admin ? menu("admin-club", club.name) : "",
        pinned: options.pinned,
        clickable: options.admin || options.coordinator,
        clickAction: options.admin ? "admin-club-open" : "coordinator-club-open",
        clickData: { club: club.name }
      });
    }).join("")}</div>`;
  }

  function challengeRows(challenges, options = {}) {
    if (!challenges.length) return `<div class="empty-state panel">No challenges.</div>`;
    return `<div class="list">${challenges.map((challenge) => {
      const open = challengeOpen(challenge);
      let action = `<span class="registration-tag">${open ? "Registration open" : "Registration closed"}</span>`;
      let menuHtml = options.coordinator ? menu("coordinator-challenge", challenge.name, options.club, options.event) : "";
      if (options.student) {
        const registered = data.registrations.some((row) =>
          row.club === (options.club || "College Event") && row.event === options.event &&
          row.challenge === challenge.name && row.studentName);
        action = registered ? `<button class="button small secondary" disabled>Registered</button>` :
          `<button class="button small" data-action="student-register" data-club="${esc(options.club || "")}" data-event="${esc(options.event)}" data-challenge="${esc(challenge.name)}" ${open ? "" : "disabled"}>${open ? "Register" : "Registration closed"}</button>`;
      }
      return card(challenge, {
        count: challenge.registrations || 0,
        meta: `Last date to register: ${fmtDate(challenge.lastDate)}`,
        action, menu: menuHtml
      });
    }).join("")}</div>`;
  }

  function completedTable(events) {
    if (!events.length) return `<div class="empty-state panel">No completed events.</div>`;
    return `<div class="table-wrap"><table><thead><tr><th>Event</th><th>Start date</th><th>End date</th><th>Registration opened</th><th>Registration closed</th><th>Event date</th><th>Students</th></tr></thead><tbody>
      ${events.filter((event) => event.open === false).map((event) => `<tr><td>${esc(event.name)}</td><td>${fmtDate(event.startDate)}</td><td>${fmtDate(event.endDate)}</td><td>${fmtDate(event.registrationOpened)}</td><td>${fmtDate(event.registrationClosed)}</td><td>${fmtDate(event.eventDate)}</td><td><button class="button small secondary" data-action="view-students" data-event="${esc(event.name)}">View students</button></td></tr>`).join("")}
    </tbody></table></div>`;
  }

  function toggle(selected, action) {
    return `<div class="toggle-group"><button class="toggle-button ${selected === "Open" ? "active" : ""}" data-action="${action}" data-view="Open">Open</button><button class="toggle-button ${selected === "Closed" ? "active" : ""}" data-action="${action}" data-view="Closed">Closed</button></div>`;
  }

  function renderLogin() {
    root.innerHTML = `<main class="login-shell"><form class="login-card" id="login-form">
      <div class="login-brand"><span class="brand">Acti<span>Verse360</span></span><p class="subheading">Smart Campus Club &amp; Event Management</p></div>
      <div class="form-field"><label for="role">I am signing in as</label><select id="role" name="role"><option value="admin">Admin</option><option value="coordinator">Coordinator</option><option value="faculty">Faculty</option><option value="student">Student</option></select></div>
      <div class="form-field"><label for="email">Email address</label><input id="email" name="email" type="email" required placeholder="you@campus.edu"></div>
      <div class="form-field"><label for="password">Password</label><input id="password" name="password" type="password" required placeholder="Enter your password"></div>
      <button class="button" type="submit">Sign in</button>
      <a class="signup-link" id="faculty-signup-link" href="/faculty-signup">Faculty sign up</a>
      <p class="login-footer">Demo interface · Sign-in details are not verified</p>
    </form></main>`;
    document.getElementById("login-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const role = form.get("role");
      if (role === "faculty") {
        const email = String(form.get("email")).trim().toLowerCase();
        const faculty = data.faculties.find((item) => item.email.toLowerCase() === email);
        const type = faculty?.role === "Class Advisor" ? "advisor" : faculty?.role === "HOD" ? "hod" : "normal";
        location.href = `/faculty?type=${type}&email=${encodeURIComponent(email)}`;
      } else location.href = `/${role}`;
    });
  }

  function renderFacultySignup() {
    root.innerHTML = `<main class="login-shell"><form class="login-card" id="signup-form">
      <div class="login-brand"><span class="brand">Faculty <span>sign up</span></span><p class="subheading">ActiVerse360</p></div>
      ${field("signupEmail", "Faculty email ID", "email")}
      ${field("signupPassword", "Password", "password")}
      <div class="form-field"><label for="signupRole">Role</label><select id="signupRole" name="signupRole"><option>Faculty</option><option>Class Advisor</option><option>HOD</option></select></div>
      <div class="form-field hidden" id="signupClassField"><label for="signupClass">Class</label><select id="signupClass" name="signupClass">${data.classes.map((item) => `<option>${esc(item)}</option>`).join("")}</select></div>
      <div class="form-field hidden" id="signupDepartmentField"><label for="signupDepartment">Department</label><select id="signupDepartment" name="signupDepartment">${data.departments.map((item) => `<option>${esc(item)}</option>`).join("")}</select></div>
      <button class="button" type="submit">Create faculty account</button><a class="signup-link" href="/">Back to sign in</a>
      <p class="login-footer">Frontend-only account setup</p>
    </form></main>`;
    const role = document.getElementById("signupRole");
    role.addEventListener("change", () => {
      document.getElementById("signupClassField").classList.toggle("hidden", role.value !== "Class Advisor");
      document.getElementById("signupDepartmentField").classList.toggle("hidden", role.value !== "HOD");
    });
    document.getElementById("signup-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const record = { email: String(form.get("signupEmail")).trim(), role: String(form.get("signupRole")) };
      if (record.role === "Class Advisor") record.className = String(form.get("signupClass"));
      if (record.role === "HOD") record.department = String(form.get("signupDepartment"));
      // Future Flask API / MySQL call: create the faculty account.
      data.faculties = data.faculties.filter((item) => item.email !== record.email);
      data.faculties.push(record);
      save();
      location.href = record.role === "Class Advisor" ? "/faculty?type=advisor&email=" + encodeURIComponent(record.email) :
        record.role === "HOD" ? "/faculty?type=hod&email=" + encodeURIComponent(record.email) :
        "/faculty?type=normal&email=" + encodeURIComponent(record.email);
    });
  }

  function renderAdmin() {
    shell(`<div class="page-heading"><div><h1>Admin dashboard</h1><p class="subheading">Manage campus events, clubs and faculty access.</p></div></div>${posterSlider()}
      ${tabs(["College Events", "Clubs", "Faculties"])}
      ${state.tab === "College Events" ? adminCollegeEvents() :
        state.tab === "Clubs" ? adminClubs() : adminFaculties()}`);
  }

  function adminCollegeEvents() {
    if (state.collegeView === "Closed") return `<section class="section"><div class="section-heading"><h2>College Events</h2>${toggle(state.collegeView, "college-view")}</div>${completedTable(data.collegeEvents)}</section>`;
    return `<section class="section"><div class="section-heading"><h2>College Events</h2><div class="inline-actions">${toggle(state.collegeView, "college-view")}<button class="button small" data-action="add-college-event">Add +</button></div></div>
      ${eventRows(data.collegeEvents, { admin: true })}</section>`;
  }

  function adminClubs() {
    if (state.adminClub) {
      const club = findClub(state.adminClub);
      if (!club) { state.adminClub = null; return adminClubs(); }
      return `<div class="breadcrumb"><button data-action="back-admin-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div>
        <section class="section"><div class="section-heading"><h2>${esc(club.name)}</h2>${toggle(state.clubView, "club-view")}</div>
        ${state.clubView === "Open" ? eventRows(club.events, { admin: true, club: club.name }) : completedTable(club.events)}</section>`;
    }
    return `<section class="section"><div class="section-heading"><h2>Clubs</h2><button class="button small" data-action="add-club">Add +</button></div>${clubRows(data.clubs, { admin: true })}</section>`;
  }

  function adminFaculties() {
    return `<section class="section"><div class="section-heading"><h2>Faculties</h2><button class="button small" data-action="add-faculty">Add +</button></div>
      ${data.faculties.length ? `<div class="list">${data.faculties.map((faculty, index) => {
        const detail = faculty.role === "Class Advisor" ? `Class Advisor · ${faculty.className}` :
          faculty.role === "HOD" ? `HOD · ${faculty.department}` : "Faculty";
        const key = `faculty|${index}`;
        return card({ name: faculty.email }, {
          meta: detail,
          menu: `<div class="menu-area"><button class="menu-button" data-action="menu" data-key="${esc(key)}" aria-label="Faculty actions">⋮</button>
            ${state.openMenu === key ? `<div class="menu-popover"><button class="menu-item" data-action="edit-faculty" data-index="${index}">Edit</button><button class="menu-item delete" data-action="delete-faculty" data-index="${index}">Delete</button></div>` : ""}</div>`
        });
      }).join("")}</div>` : `<div class="empty-state panel">No faculties.</div>`}</section>`;
  }

  function renderCoordinator() {
    shell(`<div class="page-heading"><div><h1>Coordinator dashboard</h1><p class="subheading">Coordinate campus activities.</p></div></div>${posterSlider()}
      ${tabs(["College Events", "Clubs"])}
      ${state.tab === "College Events" ? `<section class="section"><div class="section-heading"><h2>College Events</h2></div>${eventRows(data.collegeEvents, {})}</section>` : coordinatorClubs()}`);
  }

  function coordinatorClubs() {
    if (state.coordinatorEvent) {
      const club = findClub(state.coordinatorClub);
      const event = findEvent(club, state.coordinatorEvent);
      if (!club || !event) { state.coordinatorEvent = null; return coordinatorClubs(); }
      return `<div class="breadcrumb"><button data-action="back-coordinator-clubs">Clubs</button><span>›</span><button data-action="back-coordinator-event">${esc(club.name)}</button><span>›</span><span>${esc(event.name)}</span></div>
        <section class="section"><div class="section-heading"><h2>${esc(event.name)} · Challenges</h2><button class="button small" data-action="add-challenge" data-club="${esc(club.name)}" data-event="${esc(event.name)}">Add +</button></div>
        ${challengeRows(event.challenges, { coordinator: true, club: club.name, event: event.name })}</section>`;
    }
    if (state.coordinatorClub) {
      const club = findClub(state.coordinatorClub);
      if (!club) { state.coordinatorClub = null; return coordinatorClubs(); }
      return `<div class="breadcrumb"><button data-action="back-coordinator-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div>
        <section class="section"><div class="section-heading"><h2>${esc(club.name)}</h2><div class="inline-actions">${toggle(state.clubView, "club-view")}<button class="button small" data-action="add-club-event" data-club="${esc(club.name)}">Add +</button></div></div>
        ${state.clubView === "Open" ? eventRows(club.events, { coordinator: true, club: club.name, clickable: true }) : completedTable(club.events)}</section>`;
    }
    const own = data.clubs.filter((club) => club.inCharge);
    const others = data.clubs.filter((club) => !club.inCharge);
    return `<section class="section">${own.length ? `<h2 class="pinned-label"><span class="star">★</span>Your club</h2>${clubRows(own, { coordinator: true, pinned: true })}` : `<div class="empty-state panel">No club assigned to you yet.</div>`}
      <div class="section-heading clubs-heading"><h2>All clubs</h2></div>${clubRows(others, { coordinator: true })}</section>`;
  }

  function renderStudent() {
    if (state.studentEvent) {
      const club = findClub(state.studentClub);
      const event = findEvent(club, state.studentEvent);
      if (!club || !event) { state.studentEvent = null; return renderStudent(); }
      return shell(`<div class="breadcrumb"><button data-action="student-clubs">Clubs</button><span>›</span><button data-action="student-club">${esc(club.name)}</button><span>›</span><span>${esc(event.name)}</span></div>
        <section class="section"><div class="section-heading"><h1>${esc(event.name)}</h1></div>${challengeRows(event.challenges, { student: true, club: club.name, event: event.name })}</section>`);
    }
    if (state.studentClub) {
      const club = findClub(state.studentClub);
      if (!club) { state.studentClub = null; return renderStudent(); }
      return shell(`<div class="breadcrumb"><button data-action="student-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div>
        <section class="section"><div class="section-heading"><h1>${esc(club.name)}</h1></div>${eventRows(club.events, { student: true, club: club.name, clickable: true })}</section>`);
    }
    shell(`<div class="page-heading"><div><h1>Student dashboard</h1><p class="subheading">Find events and participate in challenges.</p></div></div>${posterSlider()}
      ${tabs(["College Events", "Clubs"])}
      ${state.tab === "College Events" ? `<section class="section"><div class="section-heading"><h2>College Events</h2></div>${eventRows(data.collegeEvents, { student: true })}</section>` :
        `<section class="section"><div class="section-heading"><h2>Clubs</h2></div>${clubRows(data.clubs, { student: true })}</section>`}`);
  }

  function facultyRoleConfig() {
    if (facultyParam === "advisor") return { label: "Class Advisor", title: "My Class Participation", ownClass: "III CSDA", ownDepartment: "", canDecide: true };
    if (facultyParam === "hod") return { label: "HOD", title: "Department Participation", ownClass: "", ownDepartment: "CSDA", canDecide: true };
    return { label: "Faculty", title: "Participation Status", ownClass: "", ownDepartment: "", canDecide: false };
  }

  function renderFaculty() {
    const config = facultyRoleConfig();
    if (state.facultyEvent) {
      const club = findClub(state.facultyClub);
      const event = club ? findEvent(club, state.facultyEvent) : data.collegeEvents.find((item) => item.name === state.facultyEvent);
      if (event) return shell(`<div class="breadcrumb"><button data-action="faculty-back">${club ? "Clubs" : "College Events"}</button><span>›</span><span>${esc(event.name)}</span></div>
        <section class="section"><div class="section-heading"><h2>${esc(event.name)} · Challenges</h2></div>${challengeRows(event.challenges, { club: club?.name || "", event: event.name })}</section>`);
    }
    if (state.facultyClub) {
      const club = findClub(state.facultyClub);
      if (club) return shell(`<div class="breadcrumb"><button data-action="faculty-back-clubs">Clubs</button><span>›</span><span>${esc(club.name)}</span></div>
        <section class="section"><div class="section-heading"><h1>${esc(club.name)}</h1></div>${eventRows(club.events, { faculty: true, club: club.name })}</section>`);
    }
    const emailFaculty = data.faculties.find((item) => item.email.toLowerCase() === String(params.get("email") || "").toLowerCase());
    if (emailFaculty?.role === "Class Advisor") config.ownClass = emailFaculty.className;
    if (emailFaculty?.role === "HOD") config.ownDepartment = emailFaculty.department;
    shell(`<div class="page-heading"><div><h1>${esc(config.label)} dashboard</h1><p class="subheading">Browse activities and review participation.</p></div></div>${posterSlider()}
      ${tabs(["College Events", "Clubs", config.title])}
      ${state.tab === "College Events" ? `<section class="section"><div class="section-heading"><h2>College Events</h2></div>${eventRows(data.collegeEvents, { faculty: true })}</section>` :
        state.tab === "Clubs" ? `<section class="section"><div class="section-heading"><h2>Clubs</h2></div>${clubRows(data.clubs, { faculty: true })}</section>` :
        participationTable(config)}`);
  }

  function participationTable(config) {
    let rows = data.registrations.slice();
    if (facultyParam === "advisor") rows = rows.filter((row) => row.className === config.ownClass);
    if (facultyParam === "hod") rows = rows.filter((row) => row.className.endsWith(` ${config.ownDepartment}`));
    if (state.facultyFilter !== "All") rows = rows.filter((row) => row.status === state.facultyFilter);
    if (state.facultyClass !== "All") rows = rows.filter((row) => row.className === state.facultyClass);
    const regKey = (row) => [row.studentName, row.className, row.club, row.event, row.challenge].join("|");
    return `<section class="section"><div class="section-heading"><h2>${esc(config.title)}</h2>
      ${facultyParam !== "advisor" ? `<div class="form-field class-filter"><label for="facultyClassFilter">Class</label><select id="facultyClassFilter"><option>All</option>${data.classes.map((item) => `<option ${state.facultyClass === item ? "selected" : ""}>${esc(item)}</option>`).join("")}</select></div>` : ""}</div>
      <div class="filters">${["All", "Pending", "Accepted", "Rejected"].map((filter) => `<button class="filter-chip ${state.facultyFilter === filter ? "active" : ""}" data-action="faculty-filter" data-filter="${filter}">${filter}</button>`).join("")}</div>
      ${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Student name</th><th>Class</th><th>Club</th><th>Event name</th><th>Challenge name</th><th>Status</th>${config.canDecide ? "<th>Action</th>" : ""}</tr></thead><tbody>
        ${rows.map((row) => `<tr><td>${esc(row.studentName)}</td><td>${esc(row.className)}</td><td>${esc(row.club)}</td><td>${esc(row.event)}</td><td>${esc(row.challenge)}</td><td><span class="status-tag ${row.status.toLowerCase()}">${esc(row.status)}</span></td>${config.canDecide ? `<td>${row.status === "Pending" ? `<div class="inline-actions"><button class="button small" data-action="decide" data-key="${esc(regKey(row))}" data-status="Accepted">Accept</button><button class="button small danger" data-action="decide" data-key="${esc(regKey(row))}" data-status="Rejected">Reject</button></div>` : `<span class="status-tag ${row.status.toLowerCase()}">${esc(row.status)}</span>`}</td>` : ""}</tr>`).join("")}
      </tbody></table></div>` : `<div class="empty-state panel">No registrations match these filters.</div>`}</section>`;
  }

  function refresh() {
    if (page === "login") renderLogin();
    else if (page === "faculty-signup") renderFacultySignup();
    else if (page === "admin") renderAdmin();
    else if (page === "coordinator") renderCoordinator();
    else if (page === "student") renderStudent();
    else if (page === "faculty") renderFaculty();
  }

  function openFacultyModal(index = null) {
    const existing = index === null ? null : data.faculties[index];
    const role = existing?.role || "Faculty";
    modal(existing ? "Edit faculty" : "Add faculty", "Assign a faculty role and access.", `
      ${field("facultyEmail", "Faculty email ID", "email", existing?.email || "")}
      <div class="form-field"><label for="facultyRole">Role</label><select id="facultyRole" name="facultyRole" required><option ${role === "Faculty" ? "selected" : ""}>Faculty</option><option ${role === "Class Advisor" ? "selected" : ""}>Class Advisor</option><option ${role === "HOD" ? "selected" : ""}>HOD</option></select></div>
      <div class="form-field ${role === "Class Advisor" ? "" : "hidden"}" id="facultyClassField"><label for="facultyClass">Class</label><select id="facultyClass" name="facultyClass" class="scroll-select">${data.classes.map((item) => `<option ${existing?.className === item ? "selected" : ""}>${esc(item)}</option>`).join("")}</select></div>
      <div class="form-field ${role === "HOD" ? "" : "hidden"}" id="facultyDepartmentField"><label for="facultyDepartment">Department</label><select id="facultyDepartment" name="facultyDepartment">${data.departments.map((item) => `<option ${existing?.department === item ? "selected" : ""}>${esc(item)}</option>`).join("")}</select></div>`,
      existing ? "Save changes" : "Add",
      (form) => {
        const record = { email: String(form.get("facultyEmail")).trim(), role: String(form.get("facultyRole")) };
        if (record.role === "Class Advisor") record.className = String(form.get("facultyClass"));
        if (record.role === "HOD") record.department = String(form.get("facultyDepartment"));
        // Future Flask API / MySQL call: save or update faculty access.
        if (existing) data.faculties[index] = record;
        else data.faculties.push(record);
        save(); closeModal(); refresh();
      });
    document.getElementById("facultyRole").addEventListener("change", (event) => {
      document.getElementById("facultyClassField").classList.toggle("hidden", event.target.value !== "Class Advisor");
      document.getElementById("facultyDepartmentField").classList.toggle("hidden", event.target.value !== "HOD");
    });
  }

  function openRegistration(club, eventName, challengeName) {
    modal("Register for challenge", "Enter your details to submit a pending registration.", `
      ${field("studentName", "Student name", "text")}
      <div class="form-field"><label for="studentClass">Class</label><select id="studentClass" name="studentClass" class="scroll-select" required>${data.classes.map((item) => `<option>${esc(item)}</option>`).join("")}</select></div>
      <div class="form-field"><label for="challengeName">Challenge name</label><input id="challengeName" name="challengeName" value="${esc(challengeName)}" readonly></div>`,
      "Register",
      (form) => {
        const record = {
          studentName: String(form.get("studentName")).trim(),
          className: String(form.get("studentClass")),
          club: club || "College Event",
          event: eventName,
          challenge: challengeName,
          status: "Pending"
        };
        // Future Flask API / MySQL call: create a pending registration.
        data.registrations.push(record);
        const container = club ? findEvent(findClub(club), eventName) : data.collegeEvents.find((item) => item.name === eventName);
        const challenge = container?.challenges.find((item) => item.name === challengeName);
        if (challenge) challenge.registrations = (challenge.registrations || 0) + 1;
        data.students.push({ name: record.studentName, rollNo: "", className: record.className, department: record.className.split(" ").slice(1).join(" "), email: "" });
        save(); closeModal(); refresh();
      });
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;

    if (action === "close-modal" || action === "backdrop-close") { if (action !== "backdrop-close") closeModal(); else if (event.target === button) closeModal(); return; }
    if (action === "tab") { state.tab = button.dataset.tab; state.adminClub = null; state.coordinatorClub = null; state.coordinatorEvent = null; }
    else if (action === "college-view") state.collegeView = button.dataset.view;
    else if (action === "club-view") state.clubView = button.dataset.view;
    else if (action === "poster-dot") state.posterIndex = Number(button.dataset.index);
    else if (action === "menu") state.openMenu = state.openMenu === button.dataset.key ? null : button.dataset.key;
    else if (action === "back-admin-clubs") state.adminClub = null;
    else if (action === "admin-club-open") { state.adminClub = button.dataset.club; state.clubView = "Open"; }
    else if (action === "back-coordinator-clubs") { state.coordinatorClub = null; state.coordinatorEvent = null; }
    else if (action === "back-coordinator-event") state.coordinatorEvent = null;
    else if (action === "coordinator-club-open") { state.coordinatorClub = button.dataset.club; state.clubView = "Open"; }
    else if (action === "coordinator-event") { state.coordinatorEvent = button.dataset.event; }
    else if (action === "student-clubs") { state.studentClub = null; state.studentEvent = null; }
    else if (action === "student-club") state.studentEvent = null;
    else if (action === "student-club-open") { state.studentClub = button.dataset.club; state.studentEvent = null; }
    else if (action === "student-event-open") { state.studentClub = button.dataset.club; state.studentEvent = button.dataset.event; }
    else if (action === "faculty-back") { state.facultyClub = null; state.facultyEvent = null; }
    else if (action === "faculty-back-clubs") { state.facultyClub = null; state.facultyEvent = null; state.tab = "Clubs"; }
    else if (action === "faculty-club-open") { state.facultyClub = button.dataset.club; state.facultyEvent = null; state.tab = "Clubs"; }
    else if (action === "faculty-event") { state.facultyClub = button.dataset.club || null; state.facultyEvent = button.dataset.event; }
    else if (action === "faculty-filter") state.facultyFilter = button.dataset.filter;
    else if (action === "decide") {
      const [studentName, className, club, eventName, challenge] = button.dataset.key.split("|");
      const row = data.registrations.find((item) => item.studentName === studentName && item.className === className && item.club === club && item.event === eventName && item.challenge === challenge);
      if (row) { row.status = button.dataset.status; save(); }
    }
    else if (action === "add-college-event") {
      let titleCard = "";
      modal("Add college event", "Create a new college event.", `${field("eventName", "Event name")}${titleUpload()}`, "Add", (form) => {
        const name = String(form.get("eventName")).trim();
        if (name) data.collegeEvents.push({ name, open: true, titleCard, challenges: [] });
        save(); closeModal(); refresh();
      });
      const getTitleCard = setupTitleUpload();
      state.modal.handler = (form) => {
        titleCard = getTitleCard();
        const name = String(form.get("eventName")).trim();
        if (name) data.collegeEvents.push({ name, open: true, titleCard, challenges: [] });
        save(); closeModal(); refresh();
      };
      return;
    }
    else if (action === "add-club") {
      let titleCard = "";
      modal("Add club", "Create a new campus club.", `${field("clubName", "Club name")}${titleUpload()}`, "Add", (form) => {
        titleCard = getTitleCard();
        const name = String(form.get("clubName")).trim();
        if (name) data.clubs.push({ name, inCharge: "", titleCard, events: [] });
        save(); closeModal(); refresh();
      });
      const getTitleCard = setupTitleUpload();
      return;
    }
    else if (action === "add-club-event") {
      let titleCard = "";
      modal("Add event", "Add an event to this club.", `${field("clubEventName", "Event name")}${titleUpload()}`, "Add", (form) => {
        titleCard = getTitleCard();
        const club = findClub(button.dataset.club);
        const name = String(form.get("clubEventName")).trim();
        if (club && name) club.events.push({ name, open: true, titleCard, challenges: [] });
        save(); closeModal(); refresh();
      });
      const getTitleCard = setupTitleUpload();
      return;
    }
    else if (action === "add-challenge") {
      let titleCard = "";
      modal("Add challenge", "Set challenge details and availability.", `${field("challengeName", "Challenge name")}${field("challengeLastDate", "Last date to register", "date")}<label class="check-field"><input type="checkbox" name="registrationOpen" checked> Open registration</label>${titleUpload()}`, "Add", (form) => {
        titleCard = getTitleCard();
        const club = findClub(button.dataset.club);
        const eventName = findEvent(club, button.dataset.event);
        const name = String(form.get("challengeName")).trim();
        if (eventName && name) eventName.challenges.push({ name, lastDate: String(form.get("challengeLastDate")), open: form.get("registrationOpen") === "on", registrations: 0, titleCard });
        save(); closeModal(); refresh();
      });
      const getTitleCard = setupTitleUpload();
      return;
    }
    else if (action === "add-faculty") { openFacultyModal(); return; }
    else if (action === "edit-faculty") { openFacultyModal(Number(button.dataset.index)); return; }
    else if (action === "delete-faculty") { data.faculties.splice(Number(button.dataset.index), 1); save(); }
    else if (action === "menu-option") {
      const type = button.dataset.type;
      const name = button.dataset.name;
      const clubName = button.dataset.club;
      const eventName = button.dataset.event;
      state.openMenu = null;
      if (button.dataset.option === "In-charge") {
        modal("Assign in-charge", "Enter the faculty email ID.", field("inChargeEmail", "Email ID", "email"), "Give access", (form) => {
          const email = String(form.get("inChargeEmail")).trim();
          if (type === "admin-club") {
            const club = findClub(name); if (club) club.inCharge = email;
          } else if (type === "admin-club-event") {
            const club = findClub(clubName);
            const item = findEvent(club, name); if (item) item.inCharge = email;
          } else if (type === "admin-event") {
            const item = data.collegeEvents.find((entry) => entry.name === name); if (item) item.inCharge = email;
          }
          save(); closeModal(); refresh();
        });
        return;
      }
      if (type === "admin-event") data.collegeEvents = data.collegeEvents.filter((item) => item.name !== name);
      else if (type === "admin-club-event") {
        const club = findClub(clubName); if (club) club.events = club.events.filter((item) => item.name !== name);
      }
      else if (type === "admin-club") data.clubs = data.clubs.filter((item) => item.name !== name);
      else if (type === "coordinator-event") {
        const club = findClub(clubName); if (club) club.events = club.events.filter((item) => item.name !== name);
      } else if (type === "coordinator-challenge") {
        const event = findEvent(findClub(clubName), eventName); if (event) event.challenges = event.challenges.filter((item) => item.name !== name);
      }
      save();
    }
    else if (action === "student-register-college") {
      const event = data.collegeEvents.find((item) => item.name === button.dataset.event);
      if (event?.challenges.length) openRegistration("", event.name, event.challenges[0].name);
      else modal("No challenges", "This college event does not have challenges yet.", "", "Close", closeModal);
      return;
    }
    else if (action === "student-register") openRegistration(button.dataset.club, button.dataset.event, button.dataset.challenge);
    else if (action === "add-poster") {
      modal("Add poster", "Upload an image for the upcoming events slider.", `${field("posterTitle", "Poster title")}${field("posterDetail", "Poster detail", "text", "", false)}<div class="form-field"><label for="posterFile">Poster image</label><input id="posterFile" name="posterFile" type="file" accept="image/*" required></div>`, "Add poster", (form) => {
        const file = form.get("posterFile");
        if (file && file.size) {
          const reader = new FileReader();
          reader.onload = () => { data.posters.push({ title: String(form.get("posterTitle")).trim(), detail: String(form.get("posterDetail")).trim(), image: reader.result, tone: "poster-indigo" }); save(); closeModal(); refresh(); };
          reader.readAsDataURL(file);
        }
      });
      return;
    }
    else if (action === "view-students") {
      const rows = data.registrations.filter((row) => row.event === button.dataset.event);
      modal("Event students", `Students registered for ${button.dataset.event}.`, `<div class="table-wrap"><table><thead><tr><th>#</th><th>Name</th><th>Roll no.</th><th>Department</th><th>Year</th><th>Email</th></tr></thead><tbody>${rows.length ? rows.map((row, index) => {
        const student = data.students.find((item) => item.name === row.studentName) || {};
        return `<tr><td>${index + 1}</td><td>${esc(row.studentName)}</td><td>${esc(student.rollNo || "—")}</td><td>${esc(row.className.split(" ").slice(1).join(" "))}</td><td>${esc(row.className.split(" ")[0])}</td><td>${esc(student.email || "—")}</td></tr>`;
      }).join("") : `<tr><td colspan="6">No students registered.</td></tr>`}</tbody></table></div>`, "Close", closeModal);
      return;
    }
    else return;
    state.openMenu = null;
    refresh();
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-action='menu']") && !event.target.closest(".menu-popover")) {
      if (state.openMenu) { state.openMenu = null; refresh(); }
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "facultyClassFilter") { state.facultyClass = event.target.value; refresh(); }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { if (state.modal) closeModal(); else if (state.openMenu) { state.openMenu = null; refresh(); } }
  });

  if (data.posters.length) {
    window.setInterval(() => {
      if (!root.querySelector(".poster-wrap")) return;
      state.posterIndex = (state.posterIndex + 1) % data.posters.length;
      const poster = data.posters[state.posterIndex];
      const panel = root.querySelector(".poster");
      if (panel) {
        panel.innerHTML = `${poster.image ? `<img src="${esc(poster.image)}" alt="">` : ""}<div><h2>${esc(poster.title)}</h2><p>${esc(poster.detail || "")}</p></div>`;
        panel.className = `poster ${esc(poster.tone || "poster-indigo")}`;
      }
      root.querySelectorAll(".poster-dot").forEach((dot, index) => dot.classList.toggle("active", index === state.posterIndex));
    }, 4000);
  }

  refresh();
})();
