document.addEventListener('DOMContentLoaded', () => {
  const user = JSON.parse(localStorage.getItem('current_user') || 'null');
  if (!user) { window.location.href = '../index.html'; return; }
  const result = JSON.parse(localStorage.getItem('last_result') || 'null');
  if (!result) { window.location.href = 'interview.html'; return; }
  renderResults(result);
  renderHistory();
});

function renderResults(r) {
  const score = r.overallScore;
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (score / 100) * circumference;

  setTimeout(() => {
    document.getElementById('score-ring-fill').style.strokeDashoffset = offset;
    animateNumber('final-score', 0, score, 1200);
  }, 300);

  let title, subtitle;
  if (score >= 85) { title = 'Outstanding! 🏆'; subtitle = 'You are well-prepared for this role.'; }
  else if (score >= 70) { title = 'Great Job! 🎯'; subtitle = 'Strong performance with room to grow.'; }
  else if (score >= 55) { title = 'Good Effort! 💪'; subtitle = 'Keep practicing to sharpen your skills.'; }
  else { title = 'Keep Going! 🌱'; subtitle = 'Every practice session makes you better.'; }
  document.getElementById('result-title').textContent = title;
  document.getElementById('result-subtitle').textContent = subtitle;

  const tags = document.getElementById('result-tags');
  const tagData = [
    { label: `${r.answeredCount}/${r.totalQuestions} Answered`, good: r.answeredCount === r.totalQuestions },
    { label: `${r.difficulty} Level`, good: true },
    { label: formatDuration(r.duration), good: true },
    { label: score >= 70 ? 'Pass ✓' : 'Needs Work', good: score >= 70 }
  ];
  tags.innerHTML = tagData.map(t => `<span class="tag ${t.good ? 'good' : 'bad'}">${t.label}</span>`).join('');

  setTimeout(() => {
    animateNumber('met-technical', 0, r.technical, 900);
    animateNumber('met-communication', 0, r.communication, 900);
    animateNumber('met-completeness', 0, r.completeness, 900);
  }, 500);
  document.getElementById('met-answered').textContent = `${r.answeredCount}/${r.totalQuestions}`;

  const reviewList = document.getElementById('review-list');
  r.responses.forEach((resp, i) => {
    const s = resp.feedback.overallScore || 0;
    const scoreClass = s >= 70 ? 'high' : s >= 50 ? 'mid' : 'low';
    const item = document.createElement('div');
    item.className = 'review-item';
    item.innerHTML = `
      <div class="review-item-header" onclick="toggleReview(this.parentElement)">
        <div>
          <div style="font-size:11px;color:var(--text3);margin-bottom:4px;text-transform:uppercase;letter-spacing:.06em">${resp.category}</div>
          <div class="review-q">Q${i + 1}: ${resp.question}</div>
        </div>
        <div class="review-score ${scoreClass}">${resp.answer === '[Skipped]' ? 'Skipped' : s + '/100'}</div>
      </div>
      <div class="review-fb">
        <strong>Your answer:</strong> ${resp.answer === '[Skipped]' ? '<em>Skipped</em>' : `"${resp.answer.substring(0, 200)}${resp.answer.length > 200 ? '...' : ''}"`}
        <br><br><strong>Feedback:</strong> ${resp.feedback.summary || 'N/A'}
      </div>`;
    reviewList.appendChild(item);
  });

  const allImprovements = r.responses.flatMap(r => r.feedback.improvements || []).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6);
  const defaultSuggestions = [
    "Practice the STAR method for behavioral questions",
    "Review fundamentals of data structures and algorithms",
    "Work on concise, structured communication",
    "Add more real-world examples to your answers",
    "Study system design patterns for senior roles",
    "Practice speaking answers aloud to build confidence"
  ];
  const suggestions = allImprovements.length > 0 ? allImprovements : defaultSuggestions;
  const suggList = document.getElementById('suggestions-list');
  suggestions.forEach(s => {
    const div = document.createElement('div');
    div.className = 'suggestion-item';
    div.textContent = s;
    suggList.appendChild(div);
  });
}

function toggleReview(el) { el.classList.toggle('expanded'); }

function renderHistory() {
  const history = JSON.parse(localStorage.getItem('session_history') || '[]');
  const list = document.getElementById('history-list');
  if (history.length === 0) { list.innerHTML = '<p style="color:var(--text3);font-size:14px">No past sessions yet.</p>'; return; }
  history.forEach(h => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div>
        <div class="history-type">${h.type} · ${h.difficulty} · ${h.totalQuestions}Q</div>
        <div class="history-date">${formatDate(h.date)}</div>
      </div>
      <div class="history-score">${h.overallScore}/100</div>`;
    list.appendChild(item);
  });
}

function animateNumber(id, from, to, duration) {
  const el = document.getElementById(id);
  const start = performance.now();
  function update(now) {
    const p = Math.min((now - start) / duration, 1);
    el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function formatDuration(s) {
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function downloadReport() {
  const r = JSON.parse(localStorage.getItem('last_result') || '{}');
  const u = JSON.parse(localStorage.getItem('current_user') || '{}');
  let report = `INTERVIEWAI — SESSION REPORT\n${'='.repeat(50)}\n\n`;
  report += `Candidate: ${u.name || 'N/A'}\nDate: ${formatDate(r.date)}\nType: ${r.type} | Difficulty: ${r.difficulty}\n\n`;
  report += `SCORES\n${'-'.repeat(30)}\nOverall: ${r.overallScore}/100\nTechnical: ${r.technical}/100\nCommunication: ${r.communication}/100\nCompleteness: ${r.completeness}/100\n\n`;
  report += `Q&A REVIEW\n${'-'.repeat(30)}\n\n`;
  r.responses?.forEach((resp, i) => {
    report += `Q${i+1} [${resp.category}]: ${resp.question}\nScore: ${resp.feedback.overallScore}/100\nAnswer: ${resp.answer}\nFeedback: ${resp.feedback.summary}\n\n`;
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([report], { type: 'text/plain' }));
  a.download = `InterviewAI_Report_${new Date().toISOString().split('T')[0]}.txt`;
  a.click();
}

function logout() {
  localStorage.removeItem('current_user');
  window.location.href = '../index.html';
}