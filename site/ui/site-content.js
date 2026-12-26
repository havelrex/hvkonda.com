// Everything you'll edit regularly lives here. Swap the placeholders for your own.
// Put pictures in /assets/images/ and refer to them like "/assets/images/name.jpg".
const content = {
  // the words that glitch in and out at the top right
  titles: ["Builder", "Founder", "Developer", "Filmmaker"],

  // home page slides, after the cover. clip: a file in /assets/video/ (see scripts/prep-video.sh)
  slides: [
    { title: "About", text: "Who I am", link: "#about", clip: "about" },
    { title: "Dev", text: "Technical projects", link: "dev.html", clip: "dev" },
    { title: "Media", text: "Projects, promos, photography", link: "media.html", clip: "media" },
    { title: "Roles", text: "BeaverHacks, Oregon State, SAIF", link: "roles.html", clip: "roles" },
    { title: "Contact", text: "LinkedIn, Instagram", link: "contact.html", clip: "contact" },
  ],

  // link: the project's landing page, or its GitHub repo
  dev: [
    { title: "Project one", year: "Year", text: "One line on what it does and who it's for.", link: "", image: "" },
    { title: "Project two", year: "Year", text: "One line on what it does and who it's for.", link: "", image: "" },
    { title: "Project three", year: "Year", text: "One line on what it does and who it's for.", link: "", image: "" },
    { title: "Project four", year: "Year", text: "One line on what it does and who it's for.", link: "", image: "" },
  ],

  // video: an embed link, e.g. https://www.youtube.com/embed/ID or https://player.vimeo.com/video/ID
  projects: [
    { title: "Creative project one", year: "Year", text: "Your role", video: "" },
    { title: "Creative project two", year: "Year", text: "Your role", video: "" },
    { title: "Creative project three", year: "Year", text: "Your role", video: "" },
    { title: "Creative project four", year: "Year", text: "Your role", video: "" },
  ],
  promos: [
    { title: "Promo one", year: "Year", text: "Client", video: "" },
    { title: "Promo two", year: "Year", text: "Client", video: "" },
    { title: "Promo three", year: "Year", text: "Client", video: "" },
    { title: "Promo four", year: "Year", text: "Client", video: "" },
  ],

  // alt: a short description of the photo
  photography: [
    { image: "", alt: "Photo one" },
    { image: "", alt: "Photo two" },
    { image: "", alt: "Photo three" },
    { image: "", alt: "Photo four" },
  ],

  // Same order and wording as LinkedIn. The length ("3 yrs") is worked out from the dates.
  roles: [
    {
      title: "President", company: "BeaverHacks", logo: "/assets/images/logo-beaverhacks.png",
      from: "Jan 2024", to: "Present", place: "Corvallis, Oregon, United States",
      text: "Scaled BeaverHacks from 25 to 500 attendees, raised $100,000, secured sponsorships from leading tech companies, and generated over 1 million social media views.",
      skills: "Event Coordination, Marketing Strategy and +2 skills",
    },
    {
      title: "Web and Mobile Application Developer", company: "Oregon State University Honors College · Part-time", logo: "/assets/images/logo-honors-college.png",
      from: "May 2025", to: "Present", place: "Corvallis, Oregon, United States · Hybrid",
      text: "Led the campus-wide expansion of Oregon State’s events app, developing the mobile experience for clubs and organizations across OSU.",
      skills: "Mobile Application Development and React Native",
    },
    {
      title: "Software Development Engineer", company: "SAIF Corporation · Internship", logo: "/assets/images/logo-saif.png",
      from: "Apr 2026", to: "Sep 2026", place: "Salem, Oregon, United States · Hybrid",
      text: "Developed and supported production enterprise software, working across application logic, databases, automation, testing, and large-scale data remediation.",
      skills: "SQL, Oracle Database and +4 skills",
    },
    {
      title: "Student Research Assistant", company: "Oregon State University · Part-time", logo: "/assets/images/logo-oregon-state.png",
      from: "Mar 2025", to: "Jun 2025", place: "Corvallis, Oregon, United States · On-site",
      text: "Researched and produced a 9-video AI literacy series explaining topics like neural networks, LLMs, and AI bias to non-technical audiences.",
      skills: "Video Production, Scriptwriting and +2 skills",
    },
  ],

  contact: { linkedin: "https://linkedin.com/in/havelkonda", instagram: "https://instagram.com/havelkonda" },
};
