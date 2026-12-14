// Every piece of resume text on the site, in one place.
//
// Edit this file to change what the page says. It is turned into plain
// HTML at build time (build/render-content.ts), so the text works without
// JavaScript and no script ever builds HTML in the browser.
//
// Links must start with https:// or mailto: (or be a link to a section,
// like #publication), or the build stops.
//
// Two markers work in project and job bullets, and in the publication's
// venue and role lines (anywhere else they stop the build):
//   **text**  highlights a phrase in pink (at most two per line; use sparingly)
//   `text`    shows a word as inline code, like `solve`
// Marked text is still escaped like all other text.

export interface Link {
  label: string;
  href: string;
}

export interface Job {
  role: string;
  org: string;
  place: string;
  dates: string;
  points: string[];
}

export interface Publication {
  title: string;
  venue: string;
  place: string;
  date: string;
  // My part in it, like "First author".
  role: string;
  citation: string;
  // A short line under the citation, such as where it can be found.
  note?: string;
  // The paper's page, such as its ACM DOI link.
  link?: Link;
}

export interface Project {
  name: string;
  // A short note shown after the name, like "in progress".
  note?: string;
  link?: Link;
  // The project's source code. Only https://github.com/Vaibhavi28/<name>
  // is accepted; it shows as a small "Source" link with the GitHub mark.
  repo?: string;
  dates: string;
  stack: string[];
  points: string[];
  // One short line linking to the Publication section.
  published?: Link;
}

export interface School {
  name: string;
  place: string;
  degree: string;
  grade: string;
  dates: string;
}

export interface SkillGroup {
  group: string;
  items: string;
}

export interface Certification {
  name: string;
  issuer: string;
}

export type ContactIcon = 'email' | 'github' | 'linkedin' | 'web';

export interface ContactLink {
  icon: ContactIcon;
  // Shown under the icon.
  label: string;
  // What screen readers announce. It must start with the label.
  name: string;
  href: string;
}

export interface Content {
  // The browser tab and link preview title.
  pageTitle: string;
  name: string;
  title: string;
  location: string;
  // One sentence for search results and link previews.
  summary: string;
  about: string[];
  projects: Project[];
  publication: Publication;
  experience: Job[];
  skills: SkillGroup[];
  education: School[];
  certifications: Certification[];
  // email is shown as selectable text under the icons.
  contact: { email: string; links: ContactLink[] };
}

export const content: Content = {
  pageTitle: 'Vaibhavi Kathepuri | Cybersecurity, Red Team, AI Security',
  name: 'Vaibhavi Sanjay Kathepuri',
  title: 'Cybersecurity | Red Team | AI Security',
  location: 'State College, PA',
  summary:
    'Vaibhavi Kathepuri: cybersecurity, red team and AI security. MS student at Penn State and builder of BinExplain.',

  about: [
    "I'm someone who needs to know how things work, and the fastest way I know to find out is to break them. Then comes my favorite part, fixing them my own way. That curiosity keeps me learning, and motivation is what drives me to keep building and getting better.",
    "Away from the screen, I'm happiest when I'm moving. I love riding bikes, I love cars, and one day I want to be the one in the pilot's seat of an aircraft. I'm adventurous and always up for something new. Music is on all the time, and I listen to just about every kind. Electric guitar is next on my list, purely for fun, and I want to learn surfing too.",
  ],

  projects: [
    {
      name: 'BinExplain',
      repo: 'https://github.com/Vaibhavi28/binexplain',
      link: { label: 'binexplain.com', href: 'https://binexplain.com' },
      dates: 'March 2026 to Present',
      stack: ['Python', 'FastAPI', 'React', 'GCP', 'AWS', 'Nginx', 'Claude API'],
      points: [
        'A secure-by-design, browser-based static binary analysis platform that detects **8 vulnerability categories** (including buffer overflow, format string, use-after-free, heap spray and ROP gadgets) and 10+ CTF flag formats, with AI-powered, evidence-bounded hints through a multi-provider LLM fallback chain (Groq, Gemini, OpenAI, Claude).',
        'Built with 3-layer file validation, magic byte verification, rate limiting, and **zero binary execution**, deployed through FastAPI, Nginx, and Certbot with CI/CD hardening on GCP and AWS.',
        'Includes a 24-category security knowledge base that makes binary analysis self-service for CTF players and reverse engineering learners.',
      ],
      published: { label: "Published at ACM SIGCITE '26", href: '#publication' },
    },
    {
      name: 'BinExplain CLI',
      note: 'in progress',
      repo: 'https://github.com/Vaibhavi28/binexplain-cli',
      dates: 'October 2026 to Present',
      stack: ['Python', 'radare2/rizin', 'Ghidra headless', 'angr', 'pwntools'],
      points: [
        'Built BinExplain CLI, a Python command-line tool that **automates binary exploitation** and reverse engineering for CTF challenges, standing on rizin, angr, pwntools, and Ghidra headless rather than reimplementing analysis engines.',
        'Designed an exploit-archetype classifier (ret2win, ret2libc, ROP, format-string) achieving **98.4% top-1 accuracy** (macro-F1 0.987) across a 63-binary benchmark.',
        'Implemented an end-to-end autopwn pipeline that performs recon, classifies the challenge, runs dynamic analysis, builds and executes the exploit, and verifies the captured flag, all behind a single `solve` command.',
        'Added leak-based solving (libc/PIE base resolution, one-gadget, angr symbolic fallback) and partial-overwrite ret2win for PIE binaries, with an honesty guard that reports "unsolved: <blocker>" instead of a false success when a challenge is out of scope.',
        'Backed the tool with a **129-test suite** and linting, and a design that separates verified facts from hypotheses and never claims a solve without a real captured flag.',
      ],
    },
    {
      name: 'RAGnark',
      note: 'open source, in progress',
      repo: 'https://github.com/Vaibhavi28/RagNark',
      dates: 'April 2026 to Present',
      stack: ['Python', 'RAG', 'LLM', 'MITRE ATLAS'],
      points: [
        'An open-source **AI security auditing** tool that tests RAG-based AI systems for prompt injection, data exfiltration, and access control bypass, with probes mapped to **MITRE ATLAS** technique IDs.',
        'Sources attack prompts from published research (HackAPrompt, JailbreakBench), filtering **600,000+ candidates** down to a validated set, plus **155 hand-built probes** validated against real target systems.',
      ],
    },
    {
      name: 'PhishGame',
      dates: 'Oct. 2025 to Dec. 2025',
      stack: ['Python', 'FastAPI', 'React', 'TailwindCSS', 'MongoDB', 'Google Gemini API'],
      points: [
        'A full-stack security awareness platform that uses the Google Gemini API to generate AI-driven phishing scenarios, with a scoring system that helps users spot and fix phishing risks on their own.',
      ],
    },
  ],

  // Newest first.
  publication: {
    title:
      'BinExplain: Artifact-First AI Scaffolding for Novice Binary Exploitation in Capture-the-Flag Education',
    venue: "**ACM SIGCITE '26**",
    place: 'Wilmington, NC',
    date: 'November 2026',
    role: '**First author**',
    citation:
      "Vaibhavi S. Kathepuri et al. BinExplain: Artifact-First AI Scaffolding for Novice Binary Exploitation in Capture-the-Flag Education. In Proceedings of the 27th ACM Annual Conference on Cybersecurity and Information Technology Education (SIGCITE '26). ACM, Wilmington, NC, USA. November 2026.",
    note: 'Published in the conference proceedings. ACM Digital Library link coming soon.',
    // TODO: add the ACM Digital Library link once the DOI is available, as
    // link: { label: 'Read the paper (ACM Digital Library)', href: 'https://doi.org/...' },
  },

  experience: [
    {
      role: 'Red Team Member',
      org: 'Competitive Cybersecurity Organization (CCSO), Penn State',
      place: 'State College, PA',
      dates: 'October 2026 to Present',
      points: [
        'Use **Sliver C2** to plant beacons on blue team infrastructure during semester-long **red vs. blue** competitions against other universities, disrupting their services with no prior knowledge of the environment.',
        'Pentest internal organizations as part of structured engagements, performing threat modeling to identify attack surfaces and producing findings reports with remediation guidance.',
        'Practice offensive security daily by solving **HackTheBox** machines and competing in CTF events, applying binary exploitation, web application attacks, and forensics.',
      ],
    },
    {
      role: 'Cyber Crime Investigator Intern',
      org: 'Maharashtra Cyber Police',
      place: 'Mumbai, India',
      dates: 'Aug. 2024 to Jan. 2025',
      points: [
        'Investigated **10+ cybercrime cases** (financial fraud, cryptocurrency scams, IP theft), tracing money trails and analyzing digital evidence, and helped recover **about 40% of stolen funds** on average.',
        'Produced structured investigation and remediation reports, coordinated legal takedowns with law enforcement, and issued cybersecurity awareness advisories.',
      ],
    },
    {
      role: 'Red Team Analyst Intern',
      org: 'Deepcytes Cyber Labs',
      place: 'London, UK (Remote)',
      dates: 'June 2024 to Dec. 2024',
      points: [
        'Developed **Python automation** scripts for penetration testing workflows, including vulnerability scanning, alert triage, and log parsing.',
        'Analyzed network traffic with Wireshark to identify data-exfiltration risks, and mapped CVE findings to the OWASP Top 10 and **MITRE ATT&CK** framework.',
      ],
    },
    {
      role: 'Information Security Analyst',
      org: 'V4WEB Cybersecurity',
      place: 'Mumbai, India',
      dates: 'Feb. 2024 to July 2024',
      points: [
        'Performed monthly application and cloud security audits for **2 enterprise clients**, reviewing firewall configurations, antivirus posture, and cloud backup integrity, and documenting findings with risk ratings and remediation guidance.',
        'Conducted forensic analysis on **7+ compromised machines** using Python scripts to parse logs and retrieve system artifacts, and implemented preventive and detective security controls.',
      ],
    },
  ],

  skills: [
    {
      group: 'Offensive security',
      items:
        'Red teaming, penetration testing, Sliver C2, binary exploitation, web application attacks, digital forensics, CTFs, HackTheBox',
    },
    {
      group: 'AI security',
      items:
        'LLM and RAG attack testing, prompt injection, data exfiltration, MITRE ATLAS, OWASP Top 10, MITRE ATT&CK',
    },
    { group: 'Reverse engineering', items: 'radare2/rizin, Ghidra, angr, pwntools' },
    {
      group: 'Build',
      items:
        'Python, FastAPI, React, TailwindCSS, MongoDB, Nginx, GCP, AWS, Claude, Gemini, Groq, and OpenAI APIs',
    },
    { group: 'Tools', items: 'Kali Linux, Wireshark' },
  ],

  education: [
    {
      name: 'Pennsylvania State University',
      place: 'State College, PA',
      degree: 'Master of Science in Cybersecurity Analytics and Operations',
      grade: 'GPA 4.0/4.0',
      dates: 'Aug. 2025 to May 2027',
    },
    {
      name: 'University of Mumbai',
      place: 'Mumbai, India',
      degree: 'Bachelor of Technology in Cybersecurity',
      grade: 'GPA 3.4/4.0',
      dates: 'Dec. 2021 to June 2025',
    },
  ],

  certifications: [
    { name: 'Certified Ethical Hacker (CEH)', issuer: 'EC-Council' },
    { name: 'Certified Web Penetration Tester', issuer: 'Encrypted Cyber Guards' },
    { name: 'Google Cybersecurity Professional', issuer: 'Google' },
    { name: 'Digital Forensics Essentials', issuer: 'EC-Council' },
    { name: 'AI Essentials', issuer: 'Google' },
  ],

  contact: {
    email: 'kathepurivaibhavi@gmail.com',
    links: [
      {
        icon: 'email',
        label: 'Email',
        name: 'Email: kathepurivaibhavi@gmail.com',
        href: 'mailto:kathepurivaibhavi@gmail.com',
      },
      {
        icon: 'github',
        label: 'GitHub',
        name: 'GitHub: github.com/Vaibhavi28',
        href: 'https://github.com/Vaibhavi28',
      },
      {
        icon: 'linkedin',
        label: 'LinkedIn',
        name: 'LinkedIn: linkedin.com/in/vaibhavi-kathepuri-8126661ba',
        href: 'https://www.linkedin.com/in/vaibhavi-kathepuri-8126661ba',
      },
      {
        icon: 'web',
        label: 'binexplain.com',
        name: 'binexplain.com, the BinExplain website',
        href: 'https://binexplain.com',
      },
    ],
  },
};
