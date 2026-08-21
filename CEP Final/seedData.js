// Seed Data for FacultyGuide - Capstone & Project Guide Allocation System

const INITIAL_DOMAINS = [
    { 
        id: "fullstack", 
        name: "Full Stack Development", 
        icon: "code", 
        keywords: ["fullstack", "full stack", "web", "react", "node", "frontend", "backend", "express", "html", "css", "javascript"] 
    },
    { 
        id: "software_eng", 
        name: "Software Engineering", 
        icon: "engineering", 
        keywords: ["software engineering", "sdlc", "architecture", "design patterns", "agile", "testing", "software architecture"] 
    },
    { 
        id: "cloud_computing", 
        name: "Cloud Computing", 
        icon: "cloud", 
        keywords: ["cloud", "cloud computing", "aws", "azure", "docker", "kubernetes", "devops", "serverless", "microservices"] 
    },
    { 
        id: "cybersecurity", 
        name: "Cyber Security", 
        icon: "shield", 
        keywords: ["cyber security", "cybersecurity", "security", "cryptography", "network security", "ethical hacking", "forensics"] 
    },
    { 
        id: "ai_ml", 
        name: "Artificial Intelligence & Machine Learning", 
        icon: "psychology", 
        keywords: ["ai", "ml", "deep learning", "nlp", "computer vision", "neural networks", "pytorch", "tensorflow"] 
    }
];

const INITIAL_GUIDES = [
    {
        id: "guide-201",
        name: "Prof. P. S. Yawale",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "p.yawale@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Software Engineering"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.9,
        experienceYears: 10,
        officeHours: "Mon & Wed 10:00 AM - 12:00 PM"
    },
    {
        id: "guide-202",
        name: "Prof. S. S. Mamarde",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "s.mamarde@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Cloud Computing"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.8,
        experienceYears: 9,
        officeHours: "Tue & Thu 11:00 AM - 1:00 PM"
    },
    {
        id: "guide-203",
        name: "Prof. A. D. Chokhat",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "a.chokhat@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Cloud Computing"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.9,
        experienceYears: 11,
        officeHours: "Mon & Thu 2:00 PM - 4:00 PM"
    },
    {
        id: "guide-204",
        name: "Prof. S. R. Kale",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "s.kale@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Software Engineering", "Cyber Security"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.9,
        experienceYears: 12,
        officeHours: "Wed & Fri 10:00 AM - 12:00 PM"
    },
    {
        id: "guide-205",
        name: "Prof. S. M. Choudhari",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "s.choudhari@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Cyber Security"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.85,
        experienceYears: 8,
        officeHours: "Tue & Fri 2:00 PM - 4:00 PM"
    },
    {
        id: "guide-206",
        name: "Prof. D. D. Mehare",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "d.mehare@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Cloud Computing"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.8,
        experienceYears: 10,
        officeHours: "Mon & Wed 3:00 PM - 5:00 PM"
    },
    {
        id: "guide-207",
        name: "Dr. P.M. Jawandhiya",
        title: "Professor & Head of Department",
        email: "pm.jawandhiya@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "cybersecurity",
        skills: ["Cyber Security", "Full Stack Development"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.95,
        experienceYears: 18,
        officeHours: "Tue & Thu 11:00 AM - 1:00 PM"
    },
    {
        id: "guide-208",
        name: "Prof. H. D. Gujar",
        title: "Assistant Professor, Dept. of Computer Science & Engineering",
        email: "h.gujar@university.edu",
        department: "Computer Science & Engineering",
        primaryDomainId: "fullstack",
        skills: ["Full Stack Development", "Cloud Computing"],
        maxCapacity: 4,
        allocatedGroupIds: [],
        rating: 4.85,
        experienceYears: 9,
        officeHours: "Wed & Fri 1:00 PM - 3:00 PM"
    }
];

const INITIAL_GROUPS = [];

const INITIAL_USERS = [
    {
        id: "user-000",
        name: "Niraj Shivpuri (System Admin)",
        email: "shivpureniraj@gmail.com",
        password: "password123",
        role: "System Administrator",
        roleBadge: "Admin",
        department: "System Administration",
        avatar: "NS"
    },
    {
        id: "user-001",
        name: "OpenEye Admin",
        email: "openeye3572@gmail.com",
        password: "password123",
        role: "System Administrator",
        roleBadge: "Admin",
        department: "System Administration",
        avatar: "OE"
    },
    {
        id: "user-002",
        name: "Ronny Jiwani (System Admin)",
        email: "ronnyjiwani704@gmail.com",
        password: "password123",
        role: "System Administrator",
        roleBadge: "Admin",
        department: "System Administration",
        avatar: "RJ"
    }
];
