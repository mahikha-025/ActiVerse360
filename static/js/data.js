// Seed data for this frontend; replace with Flask API / MySQL calls when persistence is added.
window.ActiVerseData = {
  classes: [
    "I CSDA", "II CSDA", "III CSDA",
    "I IT", "II IT", "III IT",
    "I BCA", "II BCA", "III BCA"
  ],
  departments: ["CSDA", "IT", "BCA"],
  students: [
    { name: "Student 1", rollNo: "CSDA2301", className: "III CSDA", department: "CSDA", email: "student1@campus.edu" },
    { name: "Student 2", rollNo: "CSDA2302", className: "III CSDA", department: "CSDA", email: "student2@campus.edu" },
    { name: "Student 3", rollNo: "IT2301", className: "III IT", department: "IT", email: "student3@campus.edu" }
  ],
  faculties: [
    { email: "advisor@campus.edu", role: "Class Advisor", className: "III CSDA" },
    { email: "hod@campus.edu", role: "HOD", department: "CSDA" },
    { email: "faculty@campus.edu", role: "Faculty" }
  ],
  registrations: [
    {
      studentName: "Student 1",
      className: "III CSDA",
      club: "Photography Club",
      event: "Lights and Shadows",
      challenge: "Best Photography",
      status: "Accepted"
    },
    {
      studentName: "Student 2",
      className: "III CSDA",
      club: "Photography Club",
      event: "Lights and Shadows",
      challenge: "Best Video",
      status: "Pending"
    }
  ],
  collegeEvents: [
    {
      name: "Prayukti Fusion Festa",
      open: true,
      startDate: "2027-01-08",
      endDate: "2027-01-10",
      registrationOpened: "2026-12-01",
      registrationClosed: "2027-01-07",
      eventDate: "2027-01-10",
      inCharge: "",
      challenges: [
        { name: "Kolam", lastDate: "2027-01-05", open: true, registrations: 0 },
        { name: "Dance", lastDate: "2027-01-06", open: true, registrations: 0 }
      ]
    }
  ],
  clubs: [
    {
      name: "Photography Club",
      inCharge: "coordinator@campus.edu",
      events: [
        {
          name: "Lights and Shadows",
          open: true,
          startDate: "2027-02-10",
          endDate: "2027-02-12",
          registrationOpened: "2026-12-05",
          registrationClosed: "2027-02-08",
          eventDate: "2027-02-12",
          challenges: [
            { name: "Best Photography", lastDate: "2027-02-08", open: true, registrations: 1 },
            { name: "Best Video", lastDate: "2027-02-08", open: true, registrations: 1 }
          ]
        }
      ]
    }
  ],
  posters: [
    { title: "Campus moments", detail: "Discover what’s happening across campus", tone: "poster-indigo" },
    { title: "Make something memorable", detail: "Your next idea belongs on campus", tone: "poster-coral" },
    { title: "Find your people", detail: "A club, a challenge, a new experience", tone: "poster-teal" }
  ]
};
