// Curated skills dictionary: "Canonical|alias|alias".
// A leading "!" means the canonical name is too ambiguous to match on its own
// (e.g. "Go", "R"), so only its aliases are matched.
// To grow this list, ESCO (esco.ec.europa.eu) and O*NET (onetcenter.org) publish
// free skill/occupation datasets that can be converted into this format.

export const SKILL_GROUPS = {
  "Programming": [
    "JavaScript|JS|ES6|ECMAScript", "TypeScript|TS", "Python", "Java", "C#|C sharp|csharp", "C++|cpp",
    "!C|C programming|ANSI C", "!Go|Golang", "Rust", "Ruby", "PHP", "Kotlin", "Swift", "Objective-C",
    "Scala", "!R|R programming|RStudio", "MATLAB", "Perl", "Dart", "Bash|shell scripting|shell script",
    "PowerShell", "VBA|Excel VBA", "Solidity", "Lua", "Elixir", "Haskell",
  ],
  "Web & Mobile": [
    "React|React.js|ReactJS", "Next.js|NextJS", "Vue.js|Vue|VueJS", "Nuxt", "Angular|AngularJS", "Svelte",
    "Node.js|NodeJS", "Express.js|ExpressJS", "NestJS", "Django", "Flask", "FastAPI",
    "Spring Boot|Spring Framework", "Laravel", "Ruby on Rails|Rails", ".NET|dotnet|ASP.NET", "HTML|HTML5",
    "CSS|CSS3", "Sass|SCSS", "Tailwind CSS|Tailwind|TailwindCSS", "Bootstrap", "jQuery", "Redux",
    "GraphQL", "REST APIs|REST|RESTful|REST API|RESTful APIs", "WebSockets", "React Native", "Flutter",
    "Android", "iOS", "Vite", "Webpack", "WordPress", "Shopify", "Webflow", "Responsive design",
    "Web accessibility|WCAG|a11y", "SEO-friendly development",
  ],
  "Data & AI": [
    "SQL", "Machine learning|ML", "Deep learning", "Artificial intelligence|AI", "Generative AI|GenAI",
    "Large language models|LLM|LLMs", "Prompt engineering", "Natural language processing|NLP",
    "Computer vision", "Data analysis|data analytics", "Data science", "Data visualization|data visualisation",
    "Statistics|statistical analysis", "A/B testing|AB testing|split testing", "Pandas", "NumPy",
    "scikit-learn|sklearn", "TensorFlow", "PyTorch", "Keras", "Hugging Face", "LangChain", "RAG|retrieval-augmented generation",
    "Spark|Apache Spark|PySpark", "Hadoop", "Airflow|Apache Airflow", "dbt", "ETL|ELT|data pipelines",
    "Data engineering", "Data warehousing|data warehouse", "Snowflake", "BigQuery", "Redshift", "Databricks",
    "Tableau", "Power BI|PowerBI", "Looker", "Google Analytics|GA4", "Excel|Microsoft Excel|MS Excel",
    "Google Sheets", "Jupyter", "Forecasting", "Predictive modeling|predictive modelling",
  ],
  "Cloud & DevOps": [
    "AWS|Amazon Web Services", "Azure|Microsoft Azure", "Google Cloud|GCP|Google Cloud Platform",
    "Docker", "Kubernetes|K8s", "Terraform", "Ansible", "CI/CD|continuous integration|continuous delivery",
    "GitHub Actions", "Jenkins", "GitLab CI", "Git", "GitHub", "GitLab", "Linux", "Nginx", "Serverless",
    "Microservices", "DevOps", "Site reliability|SRE", "Monitoring|observability", "Prometheus", "Grafana",
    "Vercel", "Firebase", "Supabase", "Cybersecurity|information security|infosec", "Penetration testing|pentesting",
    "Networking|TCP/IP", "IAM|identity and access management", "SOC 2", "ISO 27001",
  ],
  "Databases": [
    "PostgreSQL|Postgres", "MySQL", "SQL Server|MSSQL", "Oracle Database|Oracle DB", "MongoDB", "Redis",
    "Elasticsearch", "DynamoDB", "SQLite", "Cassandra", "Database design|data modeling|data modelling",
  ],
  "Software practice": [
    "Agile", "Scrum", "Kanban", "Jira", "Confluence", "Unit testing|unit tests|unit test", "Test automation|automated testing|automated tests",
    "Selenium", "Cypress", "Playwright", "Jest", "Quality assurance|QA", "Code review", "System design",
    "Object-oriented programming|OOP", "Software architecture", "API design", "Debugging",
    "Technical documentation", "SDLC|software development life cycle",
  ],
  "Design": [
    "Figma", "Adobe XD", "Sketch", "Adobe Photoshop|Photoshop", "Adobe Illustrator|Illustrator",
    "Adobe InDesign|InDesign", "Adobe Premiere Pro|Premiere Pro", "After Effects", "Canva",
    "UI design|user interface design", "UX design|user experience", "UX research|user research",
    "Wireframing|wireframes", "Prototyping|prototypes", "Design systems|design system", "Usability testing",
    "Interaction design", "Graphic design", "Visual design", "Branding|brand identity", "Motion design",
    "Video editing", "Information architecture", "Design thinking",
  ],
  "Marketing": [
    "Digital marketing", "SEO|search engine optimization|search engine optimisation", "SEM|search engine marketing",
    "Google Ads|AdWords", "Meta Ads|Facebook Ads", "Social media marketing", "Social media management",
    "Content marketing", "Content strategy", "Copywriting", "Email marketing", "Marketing automation",
    "HubSpot", "Mailchimp", "Growth marketing|growth hacking", "Performance marketing", "Brand management",
    "Market research", "Public relations|PR", "Influencer marketing", "Affiliate marketing",
    "Conversion rate optimization|CRO", "Campaign management", "Marketing analytics", "Product marketing",
    "Go-to-market|GTM", "Event management|event planning", "Community management",
  ],
  "Sales & Customer": [
    "Sales", "B2B sales|B2B", "B2C", "Business development", "Lead generation", "Account management",
    "Key account management", "Salesforce", "CRM|customer relationship management", "Cold calling",
    "Negotiation", "Pipeline management", "Customer success", "Customer service|customer support",
    "Client relations|client relationship", "Upselling|cross-selling", "Zendesk", "Retail",
  ],
  "Finance & Accounting": [
    "Financial analysis", "Financial modeling|financial modelling", "Budgeting", "Forecasting & planning|FP&A",
    "Accounting", "Bookkeeping", "Accounts payable|AP", "Accounts receivable|AR", "Payroll", "Auditing|audit",
    "Tax|taxation", "GAAP", "IFRS", "QuickBooks", "Xero", "SAP", "Oracle NetSuite|NetSuite",
    "Reconciliation|bank reconciliation", "Cost analysis", "Risk management", "Compliance", "Valuation",
    "Investment analysis", "Treasury",
  ],
  "Business & Management": [
    "Project management", "Program management|programme management", "Product management",
    "Stakeholder management", "Strategic planning|strategy", "Business analysis", "Requirements gathering",
    "Process improvement", "Change management", "Operations management", "People management|team management",
    "Team leadership|leadership", "Mentoring|coaching", "Cross-functional collaboration|cross-functional",
    "Vendor management", "Contract management", "Budget management", "KPI|KPIs|OKRs", "Roadmapping|product roadmap",
    "PMP", "PRINCE2", "Six Sigma|Lean Six Sigma", "Lean", "Microsoft Office|MS Office", "PowerPoint",
    "Microsoft Word|MS Word", "Notion", "Trello", "Asana", "Slack", "Reporting",
  ],
  "Operations & Supply Chain": [
    "Supply chain management|supply chain", "Logistics", "Procurement|purchasing", "Inventory management",
    "Warehouse management", "Demand planning", "ERP", "Quality control", "Health and safety|HSE|OSHA",
    "Manufacturing", "Lean manufacturing", "Scheduling",
  ],
  "People & HR": [
    "Recruitment|recruiting|talent acquisition", "Onboarding", "Employee relations", "Performance management",
    "Compensation and benefits", "HRIS", "Training and development|L&D", "Workday", "Interviewing",
  ],
  "Healthcare & Education": [
    "Patient care", "Clinical research", "EMR|EHR|electronic health records", "HIPAA", "Nursing", "Pharmacology",
    "First aid|CPR", "Medical terminology", "Curriculum development", "Lesson planning", "Classroom management",
    "Teaching", "Tutoring", "E-learning|eLearning",
  ],
  "Soft skills": [
    "Communication|communication skills", "Problem solving|problem-solving", "Teamwork|collaboration",
    "Time management", "Attention to detail|detail-oriented", "Critical thinking", "Adaptability",
    "Presentation skills|presenting", "Public speaking", "Analytical skills|analytical thinking",
    "Organizational skills|organisational skills", "Multitasking", "Decision making|decision-making",
    "Creativity", "Customer focus|customer-centric", "Self-motivated|self-starter", "Conflict resolution",
    "Written communication", "Interpersonal skills",
  ],
};
