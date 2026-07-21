// Initial Seed Data for Lumina - Smart Guide Allocation System

const INITIAL_DOMAINS = [
    { id: "ai_ml", name: "Artificial Intelligence & Machine Learning", icon: "psychology", keywords: ["ai", "ml", "deep learning", "nlp", "computer vision", "neural networks", "pytorch", "tensorflow"] },
    { id: "web_cloud", name: "Web & Cloud Application Development", icon: "cloud", keywords: ["web", "cloud", "react", "node", "aws", "fullstack", "microservices", "docker", "devops"] },
    { id: "data_science", name: "Data Science & Big Data Analytics", icon: "analytics", keywords: ["data science", "big data", "analytics", "python", "spark", "hadoop", "predictive modeling", "statistics"] },
    { id: "cybersecurity", name: "Cybersecurity & Network Defense", icon: "shield", keywords: ["cybersecurity", "security", "network", "cryptography", "ethical hacking", "forensics", "zero trust"] },
    { id: "blockchain", name: "Blockchain & Decentralized Systems", icon: "currency_bitcoin", keywords: ["blockchain", "solidity", "smart contracts", "ethereum", "web3", "dapps", "cryptography"] },
    { id: "mobile_dev", name: "Mobile App & Cross-Platform Development", icon: "smartphone", keywords: ["mobile", "flutter", "react native", "ios", "android", "kotlin", "swift"] },
    { id: "iot_embedded", name: "IoT & Embedded Hardware Systems", icon: "hardware", keywords: ["iot", "embedded", "sensors", "raspberry pi", "arduino", "mqtt", "edge computing"] }
];

const INITIAL_GUIDES = [
    {
        id: "guide-101",
        name: "Dr. Sarah Jenkins",
        title: "Associate Professor, AI & Robotics Lab",
        email: "sarah.jenkins@university.edu",
        primaryDomainId: "ai_ml",
        skills: ["Artificial Intelligence & Machine Learning", "Deep Learning", "NLP", "PyTorch", "Data Science & Big Data Analytics"],
        maxCapacity: 4,
        allocatedGroupIds: ["group-001"],
        rating: 4.9,
        experienceYears: 12
    },
    {
        id: "guide-102",
        name: "Prof. Alex Rivera",
        title: "Head of Cloud & Distributed Systems",
        email: "alex.rivera@university.edu",
        primaryDomainId: "web_cloud",
        skills: ["Web & Cloud Application Development", "AWS / Azure Infrastructure", "Microservices Architecture", "Mobile App & Cross-Platform Development"],
        maxCapacity: 3,
        allocatedGroupIds: ["group-002"],
        rating: 4.8,
        experienceYears: 10
    },
    {
        id: "guide-103",
        name: "Dr. Marcus Vance",
        title: "Professor of Data Engineering & Statistics",
        email: "marcus.vance@university.edu",
        primaryDomainId: "data_science",
        skills: ["Data Science & Big Data Analytics", "Predictive Analytics", "Apache Spark", "Artificial Intelligence & Machine Learning"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.7,
        experienceYears: 14
    },
    {
        id: "guide-104",
        name: "Dr. Elena Rostova",
        title: "Cybersecurity Research Director",
        email: "elena.rostova@university.edu",
        primaryDomainId: "cybersecurity",
        skills: ["Cybersecurity & Network Defense", "Applied Cryptography", "Ethical Hacking & Audit", "Blockchain & Decentralized Systems"],
        maxCapacity: 3,
        allocatedGroupIds: ["group-003"],
        rating: 4.95,
        experienceYears: 15
    },
    {
        id: "guide-105",
        name: "Prof. David K. Chen",
        title: "Assistant Professor, Web3 & Cryptography",
        email: "david.chen@university.edu",
        primaryDomainId: "blockchain",
        skills: ["Blockchain & Decentralized Systems", "Smart Contracts (Solidity)", "Zero-Knowledge Proofs", "Web & Cloud Application Development"],
        maxCapacity: 3,
        allocatedGroupIds: [],
        rating: 4.85,
        experienceYears: 7
    },
    {
        id: "guide-106",
        name: "Dr. Priyadarshini Rao",
        title: "Lead Instructor, Mobile Computing",
        email: "priya.rao@university.edu",
        primaryDomainId: "mobile_dev",
        skills: ["Mobile App & Cross-Platform Development", "Flutter & Dart Architecture", "iOS / Swift", "UI/UX Systems Design"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.9,
        experienceYears: 9
    },
    {
        id: "guide-107",
        name: "Dr. Robert Sterling",
        title: "Director of Embedded Systems & Hardware",
        email: "robert.sterling@university.edu",
        primaryDomainId: "iot_embedded",
        skills: ["IoT & Embedded Hardware Systems", "Microcontrollers & C/C++", "Wireless Sensor Networks", "Cybersecurity & Network Defense"],
        maxCapacity: 3,
        allocatedGroupIds: [],
        rating: 4.75,
        experienceYears: 16
    }
];

const INITIAL_GROUPS = [
    {
        id: "group-001",
        name: "NeuraHealth Diagnostics",
        projectTitle: "AI-Powered Early Detection of Neurodegenerative Disorders",
        description: "Developing a deep neural network analyzing retinal scans and speech biomarkers to identify early cognitive decline.",
        domainId: "ai_ml",
        domainName: "Artificial Intelligence & Machine Learning",
        allocatedGuideId: "guide-101",
        matchConfidence: 98,
        matchReason: "Exact domain match with Dr. Sarah Jenkins (Expertise in Deep Learning & Healthcare AI).",
        allocationDate: "2026-07-20T10:30:00Z",
        members: [
            { id: "m1", name: "Aarav Patel", studentId: "STU2026001", email: "aarav.p@univ.edu", role: "Team Lead & ML Engineer" },
            { id: "m2", name: "Sofia Rodriguez", studentId: "STU2026002", email: "sofia.r@univ.edu", role: "Data Specialist" },
            { id: "m3", name: "Liam O'Connor", studentId: "STU2026003", email: "liam.o@univ.edu", role: "Backend Developer" },
            { id: "m4", name: "Chen Wei", studentId: "STU2026004", email: "chen.w@univ.edu", role: "Research Associate" }
        ]
    },
    {
        id: "group-002",
        name: "AegisCloud Micro-Gateway",
        projectTitle: "Serverless Edge API Orchestration with Zero-Trust Security",
        description: "A resilient distributed cloud gateway providing sub-millisecond API proxying with built-in JWT validation.",
        domainId: "web_cloud",
        domainName: "Web & Cloud Application Development",
        allocatedGuideId: "guide-102",
        matchConfidence: 94,
        matchReason: "Exact primary domain match with Prof. Alex Rivera (Microservices & AWS Infrastructure).",
        allocationDate: "2026-07-21T09:15:00Z",
        members: [
            { id: "m5", name: "Maya Lin", studentId: "STU2026010", email: "maya.l@univ.edu", role: "Lead Systems Architect" },
            { id: "m6", name: "Devon Brooks", studentId: "STU2026011", email: "devon.b@univ.edu", role: "DevOps Specialist" },
            { id: "m7", name: "Kaito Tanaka", studentId: "STU2026012", email: "kaito.t@univ.edu", role: "Fullstack Engineer" }
        ]
    },
    {
        id: "group-003",
        name: "ZeroVault Defense",
        projectTitle: "Post-Quantum Encrypted File Distribution Network",
        description: "Implementing lattice-based cryptography for secure file storage across un-trusted nodes.",
        domainId: "cybersecurity",
        domainName: "Cybersecurity & Network Defense",
        allocatedGuideId: "guide-104",
        matchConfidence: 99,
        matchReason: "Exact domain match with Dr. Elena Rostova (Cryptography & Security Research).",
        allocationDate: "2026-07-21T14:45:00Z",
        members: [
            { id: "m8", name: "Zoe Kravitz", studentId: "STU2026020", email: "zoe.k@univ.edu", role: "Security Researcher" },
            { id: "m9", name: "Tariq Mansoor", studentId: "STU2026021", email: "tariq.m@univ.edu", role: "Cryptography Lead" },
            { id: "m10", name: "Elena Gilbert", studentId: "STU2026022", email: "elena.g@univ.edu", role: "Protocol Tester" },
            { id: "m11", name: "Marcus Vance Jr.", studentId: "STU2026023", email: "marcus.j@univ.edu", role: "System Auditor" },
            { id: "m12", name: "Ananya Sharma", studentId: "STU2026024", email: "ananya.s@univ.edu", role: "UI/UX Designer" }
        ]
    }
];
