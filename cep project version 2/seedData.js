// Seed Data for FacultyGuide - Capstone & Project Guide Allocation System

const INITIAL_DOMAINS = [
    { 
        id: "ai_ml", 
        name: "Artificial Intelligence & Machine Learning", 
        icon: "psychology", 
        keywords: ["ai", "ml", "deep learning", "nlp", "computer vision", "neural networks", "pytorch", "tensorflow", "federated learning", "transformers"] 
    },
    { 
        id: "web_cloud", 
        name: "Web & Cloud Architecture", 
        icon: "cloud", 
        keywords: ["web", "cloud", "react", "node", "aws", "fullstack", "microservices", "docker", "kubernetes", "devops", "serverless"] 
    },
    { 
        id: "data_science", 
        name: "Data Engineering & Analytics", 
        icon: "analytics", 
        keywords: ["data science", "big data", "analytics", "python", "spark", "hadoop", "predictive modeling", "statistics", "data pipeline"] 
    },
    { 
        id: "cybersecurity", 
        name: "Cybersecurity & Cryptography", 
        icon: "shield", 
        keywords: ["cybersecurity", "security", "network", "cryptography", "ethical hacking", "forensics", "zero trust", "malware", "penetration testing"] 
    },
    { 
        id: "blockchain", 
        name: "Distributed Ledgers & Smart Contracts", 
        icon: "token", 
        keywords: ["blockchain", "solidity", "smart contracts", "ethereum", "web3", "dapps", "cryptography", "consensus"] 
    },
    { 
        id: "mobile_dev", 
        name: "Mobile & Edge Computing", 
        icon: "smartphone", 
        keywords: ["mobile", "flutter", "react native", "ios", "android", "kotlin", "swift", "edge ai"] 
    },
    { 
        id: "iot_embedded", 
        name: "IoT & Embedded Hardware Systems", 
        icon: "developer_board", 
        keywords: ["iot", "embedded", "sensors", "raspberry pi", "arduino", "mqtt", "edge computing", "rtos", "hardware"] 
    }
];

const INITIAL_GUIDES = [
    {
        id: "guide-101",
        name: "Dr. Sarah Jenkins",
        title: "Associate Professor, Dept. of Computer Science",
        email: "s.jenkins@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "ai_ml",
        skills: ["Artificial Intelligence & Machine Learning", "Deep Learning", "NLP", "PyTorch", "Data Engineering & Analytics"],
        maxCapacity: 4,
        allocatedGroupIds: ["group-001"],
        rating: 4.9,
        experienceYears: 12,
        officeHours: "Mon & Wed 2:00 PM - 4:00 PM"
    },
    {
        id: "guide-102",
        name: "Prof. Alex Rivera",
        title: "Professor & Cloud Systems Lab Director",
        email: "a.rivera@university.edu",
        department: "Information Technology",
        primaryDomainId: "web_cloud",
        skills: ["Web & Cloud Architecture", "AWS & Cloud Infrastructure", "Microservices", "Mobile & Edge Computing"],
        maxCapacity: 3,
        allocatedGroupIds: ["group-002"],
        rating: 4.8,
        experienceYears: 10,
        officeHours: "Tue & Thu 10:00 AM - 12:00 PM"
    },
    {
        id: "guide-103",
        name: "Dr. Marcus Vance",
        title: "Professor of Data Science & Applied Math",
        email: "m.vance@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "data_science",
        skills: ["Data Engineering & Analytics", "Predictive Modeling", "Apache Spark", "Artificial Intelligence & Machine Learning"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.7,
        experienceYears: 14,
        officeHours: "Fri 1:00 PM - 4:00 PM"
    },
    {
        id: "guide-104",
        name: "Dr. Elena Rostova",
        title: "Associate Professor, Cyber Defense Lab",
        email: "e.rostova@university.edu",
        department: "Cybersecurity & Network Systems",
        primaryDomainId: "cybersecurity",
        skills: ["Cybersecurity & Cryptography", "Applied Cryptography", "Network Forensics", "Distributed Ledgers & Smart Contracts"],
        maxCapacity: 3,
        allocatedGroupIds: ["group-003"],
        rating: 4.95,
        experienceYears: 15,
        officeHours: "Mon & Thu 3:00 PM - 5:00 PM"
    },
    {
        id: "guide-105",
        name: "Prof. David K. Chen",
        title: "Assistant Professor, Distributed Systems",
        email: "d.chen@university.edu",
        department: "Software Engineering",
        primaryDomainId: "blockchain",
        skills: ["Distributed Ledgers & Smart Contracts", "Solidity Architecture", "Zero-Knowledge Proofs", "Web & Cloud Architecture"],
        maxCapacity: 3,
        allocatedGroupIds: [],
        rating: 4.85,
        experienceYears: 7,
        officeHours: "Wed & Fri 11:00 AM - 1:00 PM"
    },
    {
        id: "guide-106",
        name: "Dr. Priyadarshini Rao",
        title: "Senior Lecturer, Mobile & Edge Computing",
        email: "p.rao@university.edu",
        department: "Information Technology",
        primaryDomainId: "mobile_dev",
        skills: ["Mobile & Edge Computing", "Flutter & Dart", "iOS Architecture", "Cross-Platform Frameworks"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.9,
        experienceYears: 9,
        officeHours: "Tue & Wed 2:00 PM - 4:00 PM"
    },
    {
        id: "guide-107",
        name: "Dr. Robert Sterling",
        title: "Professor of Embedded & Control Systems",
        email: "r.sterling@university.edu",
        department: "Electrical & Computer Engineering",
        primaryDomainId: "iot_embedded",
        skills: ["IoT & Embedded Hardware Systems", "Microcontrollers & C/C++", "Wireless Sensor Networks", "Cybersecurity & Cryptography"],
        maxCapacity: 3,
        allocatedGroupIds: [],
        rating: 4.75,
        experienceYears: 16,
        officeHours: "Mon 10:00 AM - 1:00 PM"
    }
];

const INITIAL_GROUPS = [
    {
        id: "group-001",
        name: "Neural Vision Research Team",
        projectTitle: "Automated Early Detection of Retinal Pathology using Vision Transformers",
        description: "Designing a lightweight Vision Transformer pipeline for automated classification of diabetic retinopathy from fundus imagery.",
        domainId: "ai_ml",
        domainName: "Artificial Intelligence & Machine Learning",
        allocatedGuideId: "guide-101",
        matchConfidence: 98,
        matchReason: "Direct primary domain specialization match with Dr. Sarah Jenkins (Deep Learning & Computer Vision focus).",
        allocationDate: "2026-07-18T10:30:00Z",
        members: [
            { id: "m1", name: "Aarav Patel", studentId: "2024-CS-101", email: "aarav.p@univ.edu", role: "Team Lead & ML Engineer" },
            { id: "m2", name: "Sofia Rodriguez", studentId: "2024-CS-102", email: "sofia.r@univ.edu", role: "Data Specialist" },
            { id: "m3", name: "Liam O'Connor", studentId: "2024-CS-103", email: "liam.o@univ.edu", role: "Backend Systems" },
            { id: "m4", name: "Chen Wei", studentId: "2024-CS-104", email: "chen.w@univ.edu", role: "Model Evaluator" }
        ]
    },
    {
        id: "group-002",
        name: "CloudGate Architectures",
        projectTitle: "Multi-Tenant Serverless API Gateway with Zero-Trust JWT Authorization",
        description: "Engineering a low-latency distributed microservices proxy supporting automated rate limiting and dynamic route discovery.",
        domainId: "web_cloud",
        domainName: "Web & Cloud Architecture",
        allocatedGuideId: "guide-102",
        matchConfidence: 95,
        matchReason: "Primary domain alignment with Prof. Alex Rivera (Cloud Systems & Microservices Specialist).",
        allocationDate: "2026-07-19T14:15:00Z",
        members: [
            { id: "m5", name: "Maya Lin", studentId: "2024-IT-201", email: "maya.l@univ.edu", role: "Lead Systems Architect" },
            { id: "m6", name: "Devon Brooks", studentId: "2024-IT-202", email: "devon.b@univ.edu", role: "DevOps Engineer" },
            { id: "m7", name: "Kaito Tanaka", studentId: "2024-IT-203", email: "kaito.t@univ.edu", role: "Full-Stack Developer" }
        ]
    },
    {
        id: "group-003",
        name: "CryptoShield Group",
        projectTitle: "Post-Quantum Encrypted Distributed File System over P2P Networks",
        description: "Implementing lattice-based cryptographic key exchange to secure file distribution across untrusted decentralized storage nodes.",
        domainId: "cybersecurity",
        domainName: "Cybersecurity & Cryptography",
        allocatedGuideId: "guide-104",
        matchConfidence: 99,
        matchReason: "Exact domain expertise match with Dr. Elena Rostova (Applied Cryptography & Cyber Defense).",
        allocationDate: "2026-07-20T09:45:00Z",
        members: [
            { id: "m8", name: "Zoe Kravitz", studentId: "2024-CY-301", email: "zoe.k@univ.edu", role: "Cryptographic Protocol Lead" },
            { id: "m9", name: "Tariq Mansoor", studentId: "2024-CY-302", email: "tariq.m@univ.edu", role: "Security Researcher" },
            { id: "m10", name: "Elena Gilbert", studentId: "2024-CY-303", email: "elena.g@univ.edu", role: "Network Auditor" },
            { id: "m11", name: "Marcus Vance Jr.", studentId: "2024-CY-304", email: "marcus.j@univ.edu", role: "System Tester" },
            { id: "m12", name: "Ananya Sharma", studentId: "2024-CY-305", email: "ananya.s@univ.edu", role: "Documentation Specialist" }
        ]
    }
];

const INITIAL_USERS = [
    {
        id: "user-000",
        name: "Ronny Jiwani (System Admin)",
        email: "ronnyjiwani704@gmail.com",
        password: "password123",
        role: "System Administrator",
        roleBadge: "Admin",
        department: "System Administration",
        avatar: "RJ"
    },
    {
        id: "user-001",
        name: "Dr. Alan Davies",
        email: "a.davies@university.edu",
        password: "password123",
        role: "Department Coordinator",
        roleBadge: "Coordinator",
        department: "Computer Science & Engineering",
        avatar: "AD"
    },
    {
        id: "user-002",
        name: "Dr. Sarah Jenkins",
        email: "s.jenkins@university.edu",
        password: "password123",
        role: "Faculty Guide",
        roleBadge: "Faculty",
        department: "Computer Science & Engineering",
        avatar: "SJ"
    },
    {
        id: "user-003",
        name: "Aarav Patel",
        email: "aarav.p@univ.edu",
        password: "password123",
        role: "Student Team Lead",
        roleBadge: "Student",
        department: "Computer Science & Engineering",
        avatar: "AP"
    }
];

