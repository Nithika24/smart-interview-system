const QUESTIONS = {
  technical: {
    easy: [
      { text: "What is the difference between == and === in JavaScript?", category: "JavaScript" },
      { text: "Explain what a REST API is and how it works.", category: "Web Dev" },
      { text: "What is the difference between an array and a linked list?", category: "DSA" },
      { text: "What does HTML stand for and what is its purpose?", category: "HTML" },
      { text: "What is a variable and how do you declare one in Python?", category: "Python" },
      { text: "What is the purpose of CSS and how does it relate to HTML?", category: "CSS" },
      { text: "What is a function? Why do we use functions in programming?", category: "Programming" },
      { text: "What is the difference between GET and POST HTTP methods?", category: "HTTP" },
      { text: "Explain what a database is and give two examples.", category: "Database" },
      { text: "What is Git and why is version control important?", category: "DevOps" },
      { text: "What is a stack? Describe its LIFO property.", category: "DSA" },
      { text: "Explain what a queue is and give a real-world example.", category: "DSA" },
      { text: "What is recursion? Give a simple example.", category: "Programming" },
      { text: "What is the difference between frontend and backend development?", category: "Web Dev" },
      { text: "What is an API? Explain in simple terms.", category: "Concepts" },
    ],
    medium: [
      { text: "Explain the concept of Big O notation and why it matters.", category: "DSA" },
      { text: "What is the difference between SQL and NoSQL databases?", category: "Database" },
      { text: "Explain how HTTP cookies and sessions work.", category: "Web Dev" },
      { text: "What is a binary search tree? How does insertion work?", category: "DSA" },
      { text: "Describe the MVC architectural pattern.", category: "Architecture" },
      { text: "What is the difference between synchronous and asynchronous programming?", category: "Programming" },
      { text: "Explain React's Virtual DOM and its benefits.", category: "React" },
      { text: "What is hashing? How is it used in password storage?", category: "Security" },
      { text: "Describe the difference between TCP and UDP protocols.", category: "Networking" },
      { text: "What is a closure in JavaScript? Give an example.", category: "JavaScript" },
      { text: "Explain the difference between stack memory and heap memory.", category: "Memory" },
      { text: "What is polymorphism in OOP? Give a real-world example.", category: "OOP" },
      { text: "How does a hash map work internally?", category: "DSA" },
      { text: "What is CORS and why does it exist?", category: "Web Dev" },
      { text: "Explain the concept of database indexing.", category: "Database" },
    ],
    hard: [
      { text: "Design a URL shortening service like bit.ly. Walk through the system design.", category: "System Design" },
      { text: "Explain the CAP theorem and how it applies to distributed systems.", category: "Distributed Systems" },
      { text: "What is a deadlock? How would you detect and prevent it?", category: "OS" },
      { text: "Explain how garbage collection works in Java/Python.", category: "Memory Management" },
      { text: "Design a caching system. What eviction policies would you consider?", category: "System Design" },
      { text: "Explain the difference between optimistic and pessimistic locking.", category: "Database" },
      { text: "How would you design a rate limiter for an API?", category: "System Design" },
      { text: "What is the difference between process and thread?", category: "OS" },
      { text: "Explain consistent hashing and when you'd use it.", category: "Distributed Systems" },
      { text: "How does HTTPS work? Walk through the TLS handshake.", category: "Security" },
    ]
  },
  hr: {
    easy: [
      { text: "Tell me about yourself.", category: "Introduction" },
      { text: "Why do you want to work here?", category: "Motivation" },
      { text: "What are your strengths?", category: "Self-awareness" },
      { text: "What are your weaknesses?", category: "Self-awareness" },
      { text: "Where do you see yourself in 5 years?", category: "Career Goals" },
      { text: "Why are you leaving your current job?", category: "Transition" },
      { text: "What is your greatest achievement?", category: "Accomplishments" },
      { text: "Describe your ideal work environment.", category: "Culture Fit" },
      { text: "What motivates you in your work?", category: "Motivation" },
      { text: "Do you prefer working alone or in a team?", category: "Teamwork" },
    ],
    medium: [
      { text: "Tell me about a time you faced a significant challenge and how you overcame it.", category: "Problem Solving" },
      { text: "Describe a situation where you had to work with a difficult team member.", category: "Conflict Resolution" },
      { text: "Give an example of when you demonstrated leadership without a formal title.", category: "Leadership" },
      { text: "Tell me about a time you failed. What did you learn?", category: "Resilience" },
      { text: "Describe a situation where you had to meet a tight deadline.", category: "Time Management" },
      { text: "How do you prioritize tasks when you have multiple urgent deadlines?", category: "Organization" },
      { text: "Tell me about a time you had to adapt to a major change at work.", category: "Adaptability" },
      { text: "Describe a time you went above and beyond for a customer or colleague.", category: "Initiative" },
      { text: "How do you handle constructive criticism?", category: "Growth Mindset" },
      { text: "Tell me about a successful project you led. What made it successful?", category: "Leadership" },
    ],
    hard: [
      { text: "Describe a time you had to make a difficult decision with incomplete information.", category: "Decision Making" },
      { text: "Tell me about a time you disagreed with your manager. How did you handle it?", category: "Communication" },
      { text: "How have you managed multiple high-priority projects simultaneously?", category: "Project Management" },
      { text: "Describe a situation where you had to influence someone without authority.", category: "Influence" },
      { text: "Tell me about a time you introduced a process improvement with measurable impact.", category: "Innovation" },
    ]
  }
};

function getQuestions(type, difficulty, count) {
  let pool = [];
  if (type === 'technical') {
    pool = [...(QUESTIONS.technical[difficulty] || QUESTIONS.technical.medium)];
  } else if (type === 'hr') {
    pool = [...(QUESTIONS.hr[difficulty] || QUESTIONS.hr.medium)];
  } else {
    pool = [...(QUESTIONS.technical[difficulty] || QUESTIONS.technical.medium),
            ...(QUESTIONS.hr[difficulty] || QUESTIONS.hr.medium)];
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}