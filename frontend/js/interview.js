let session = {
  type: 'technical', difficulty: 'medium', questionCount: 5,
  questions: [], currentIndex: 0, responses: [],
  startTime: null, timerInterval: null,
  voiceRecognition: null, isRecording: false, apiKey: '',
};

document.addEventListener('DOMContentLoaded', () => {
  const user = JSON.parse(localStorage.getItem('current_user') || 'null');
  if (!user) { window.location.href = '../index.html'; return; }
  document.getElementById('user-greeting').textContent = `Hi, ${user.name} 👋`;
  const savedKey = sessionStorage.getItem('openai_api_key');
  if (savedKey) document.getElementById('api-key-input').value = savedKey;

  const ta = document.getElementById('answer-text');
  if (ta) {
    ta.addEventListener('input', () => {
      const words = ta.value.trim().split(/\s+/).filter(w => w).length;
      document.getElementById('word-count').textContent = `${words} word${words !== 1 ? 's' : ''}`;
    });
  }
});

function selectType(type) {
  session.type = type;
  document.querySelectorAll('.setup-card').forEach(c => c.classList.remove('selected'));
  document.getElementById('card-' + type).classList.add('selected');
  document.getElementById('session-type-badge').textContent =
    type === 'technical' ? 'Technical' : type === 'hr' ? 'HR / Behavioral' : 'Mixed';
}

function selectCount(n, btn) {
  session.questionCount = n;
  document.querySelectorAll('#q-count-select .pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
}

function selectDiff(diff, btn) {
  session.difficulty = diff;
  document.querySelectorAll('#diff-select .pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
}

function startInterview() {
  const apiKey = document.getElementById('api-key-input').value.trim();
  if (!apiKey) {
    alert('⚠️ Please enter your Anthropic API key.\n\nGet one at: console.anthropic.com');
    return;
  }
  session.apiKey = apiKey;
  sessionStorage.setItem('openai_api_key', apiKey);
  session.questions = getQuestions(session.type, session.difficulty, session.questionCount);
  session.currentIndex = 0;
  session.responses = [];
  session.startTime = Date.now();
  document.getElementById('setup-screen').classList.remove('active');
  document.getElementById('interview-screen').classList.add('active');
  document.getElementById('q-total').textContent = session.questionCount;
  startTimer();
  loadQuestion();
}

function startTimer() {
  session.timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - session.startTime) / 1000);
    const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const s = String(elapsed % 60).padStart(2, '0');
    document.getElementById('timer').textContent = `${m}:${s}`;
  }, 1000);
}

function loadQuestion() {
  const q = session.questions[session.currentIndex];
  const num = session.currentIndex + 1;
  document.getElementById('question-text').textContent = q.text;
  document.getElementById('q-category').textContent = q.category;
  document.getElementById('q-current').textContent = num;
  document.getElementById('progress-fill').style.width = ((num - 1) / session.questionCount * 100) + '%';
  document.getElementById('answer-text').value = '';
  document.getElementById('word-count').textContent = '0 words';
  document.getElementById('voice-transcript').textContent = 'Your speech will appear here...';
  document.getElementById('feedback-card').classList.add('hidden');
  document.getElementById('submit-btn').disabled = false;
  document.getElementById('submit-btn').textContent = 'Submit & Get Feedback';
  const card = document.getElementById('question-card');
  card.style.opacity = '0'; card.style.transform = 'translateY(10px)';
  setTimeout(() => {
    card.style.transition = 'opacity 0.3s, transform 0.3s';
    card.style.opacity = '1'; card.style.transform = 'translateY(0)';
  }, 50);
}

function clearAnswer() {
  document.getElementById('answer-text').value = '';
  document.getElementById('word-count').textContent = '0 words';
}

function switchMode(mode, btn) {
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.answer-mode').forEach(m => m.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(mode + '-mode').classList.add('active');
}

function toggleVoice() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    alert('Voice recognition is not supported. Please use Chrome.');
    return;
  }
  if (session.isRecording) { session.voiceRecognition.stop(); return; }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  session.voiceRecognition = new SpeechRecognition();
  session.voiceRecognition.continuous = true;
  session.voiceRecognition.interimResults = true;
  session.voiceRecognition.lang = 'en-US';
  let finalTranscript = '';

  session.voiceRecognition.onstart = () => {
    session.isRecording = true;
    document.getElementById('voice-btn').classList.add('recording');
    document.getElementById('voice-label').textContent = 'Recording...';
  };
  session.voiceRecognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript + ' ';
      else interim = event.results[i][0].transcript;
    }
    document.getElementById('voice-transcript').textContent = finalTranscript + interim || 'Listening...';
  };
  session.voiceRecognition.onend = () => {
    session.isRecording = false;
    document.getElementById('voice-btn').classList.remove('recording');
    document.getElementById('voice-label').textContent = 'Tap to Record';
    if (finalTranscript) {
      document.getElementById('answer-text').value = finalTranscript;
      switchMode('text', document.querySelector('[onclick*="text"]'));
    }
  };
  session.voiceRecognition.start();
}

async function submitAnswer() {
  const activeMode = document.querySelector('.answer-mode.active');
  let answer = activeMode.id === 'text-mode'
    ? document.getElementById('answer-text').value.trim()
    : document.getElementById('voice-transcript').textContent.trim();

  if (!answer || answer === 'Your speech will appear here...') {
    alert('Please provide an answer before submitting.');
    return;
  }

  const btn = document.getElementById('submit-btn');
  btn.disabled = true; btn.textContent = 'Analyzing...';
  const feedbackCard = document.getElementById('feedback-card');
  feedbackCard.classList.remove('hidden');
  document.getElementById('feedback-loading').classList.remove('hidden');
  document.getElementById('feedback-content').classList.add('hidden');
  feedbackCard.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const question = session.questions[session.currentIndex];
  try {
    const feedback = await getAIFeedback(question, answer, session.type);
    session.responses.push({ question: question.text, category: question.category, answer, feedback, timestamp: new Date().toISOString() });
    displayFeedback(feedback);
  } catch (err) {
    console.error('AI feedback error:', err);
    const fallback = evaluateLocally(question, answer, session.type);
    session.responses.push({ question: question.text, category: question.category, answer, feedback: fallback, timestamp: new Date().toISOString() });
    displayFeedback(fallback);
  }
}

async function getAIFeedback(question, answer, sessionType) {
  const systemPrompt = `You are an expert technical interviewer evaluating candidate answers.
Return ONLY a JSON object (no extra text):
{
  "overallScore": <0-100>,
  "technical": <0-100>,
  "communication": <0-100>,
  "completeness": <0-100>,
  "summary": "<2-3 sentence feedback>",
  "improvements": ["<tip 1>", "<tip 2>", "<tip 3>"]
}`;

  const userPrompt = `Question (${question.category}): "${question.text}"
Answer: "${answer}"
Session type: ${sessionType}. Return ONLY the JSON object.`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': session.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 600,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });

  if (!response.ok) throw new Error('API request failed: ' + response.status);
  const data = await response.json();
  const text = data.content[0].text.trim();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Invalid JSON response');
  return JSON.parse(jsonMatch[0]);
}

function evaluateLocally(question, answer, type) {
  const words = answer.trim().split(/\s+/).length;
  const sentences = answer.split(/[.!?]+/).filter(s => s.trim()).length;
  let technical = 50, communication = 50, completeness = 50;
  if (words > 100) { completeness += 25; communication += 10; }
  else if (words > 50) completeness += 15;
  else if (words < 20) completeness -= 20;
  if (sentences >= 3) communication += 15;
  if (answer.includes('example') || answer.includes('for instance')) { technical += 15; communication += 10; }
  if (answer.includes('because') || answer.includes('therefore')) communication += 10;
  const techKeywords = ['algorithm', 'complexity', 'function', 'class', 'api', 'database', 'array', 'stack', 'tree'];
  const kw = techKeywords.filter(k => answer.toLowerCase().includes(k)).length;
  if (type !== 'hr') technical += Math.min(kw * 5, 25);
  technical = Math.max(0, Math.min(100, technical));
  communication = Math.max(0, Math.min(100, communication));
  completeness = Math.max(0, Math.min(100, completeness));
  return {
    overallScore: Math.round((technical + communication + completeness) / 3),
    technical, communication, completeness,
    summary: `Your answer had ${words} words. ${words > 50 ? 'Good length.' : 'Try to be more detailed.'} ${kw > 0 ? 'You used relevant terms.' : 'Add more specific terminology.'}`,
    improvements: [
      "Use the STAR method: Situation, Task, Action, Result",
      "Provide concrete examples and real-world scenarios",
      "Quantify achievements where possible (e.g., 'reduced load time by 40%')"
    ]
  };
}

function displayFeedback(feedback) {
  document.getElementById('feedback-loading').classList.add('hidden');
  document.getElementById('feedback-content').classList.remove('hidden');
  const score = feedback.overallScore;
  const scoreBadge = document.getElementById('feedback-score');
  scoreBadge.textContent = score + '/100';
  scoreBadge.style.color = score >= 70 ? 'var(--green)' : score >= 50 ? 'var(--accent)' : 'var(--red)';
  setTimeout(() => {
    setBar('fb-technical', 'fb-technical-score', feedback.technical);
    setBar('fb-communication', 'fb-communication-score', feedback.communication);
    setBar('fb-completeness', 'fb-completeness-score', feedback.completeness);
  }, 100);
  document.getElementById('feedback-detail').textContent = feedback.summary;
  const list = document.getElementById('feedback-improvements-list');
  list.innerHTML = '';
  (feedback.improvements || []).forEach(imp => {
    const li = document.createElement('li');
    li.textContent = imp;
    list.appendChild(li);
  });
}

function setBar(fillId, scoreId, value) {
  document.getElementById(fillId).style.width = value + '%';
  document.getElementById(scoreId).textContent = value + '%';
}

function nextQuestion() {
  session.currentIndex++;
  if (session.currentIndex >= session.questionCount) finishSession();
  else { loadQuestion(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
}

function skipQuestion() {
  session.responses.push({
    question: session.questions[session.currentIndex].text,
    category: session.questions[session.currentIndex].category,
    answer: '[Skipped]',
    feedback: { overallScore: 0, technical: 0, communication: 0, completeness: 0, summary: 'Question was skipped.', improvements: [] },
    timestamp: new Date().toISOString()
  });
  nextQuestion();
}

function finishSession() {
  clearInterval(session.timerInterval);
  const answered = session.responses.filter(r => r.answer !== '[Skipped]');
  const avg = (key) => answered.length ? Math.round(answered.reduce((s, r) => s + (r.feedback[key] || 0), 0) / answered.length) : 0;
  const result = {
    type: session.type, difficulty: session.difficulty,
    date: new Date().toISOString(),
    totalQuestions: session.questionCount, answeredCount: answered.length,
    overallScore: avg('overallScore'), technical: avg('technical'),
    communication: avg('communication'), completeness: avg('completeness'),
    responses: session.responses,
    duration: Math.floor((Date.now() - session.startTime) / 1000)
  };
  localStorage.setItem('last_result', JSON.stringify(result));
  const history = JSON.parse(localStorage.getItem('session_history') || '[]');
  history.unshift(result);
  if (history.length > 10) history.pop();
  localStorage.setItem('session_history', JSON.stringify(history));
  window.location.href = 'results.html';
}

function endSession() {
  if (confirm('End this session? Progress will be saved.')) {
    session.responses.length > 0 ? finishSession() : window.location.href = '../index.html';
  }
}