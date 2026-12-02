const input = document.getElementById('searchInput');
const results = document.getElementById('results');
const resultCount = document.getElementById('resultCount');
const resultsTitle = document.getElementById('resultsTitle');
const recordCount = document.getElementById('recordCount');
const clearButton = document.getElementById('clearButton');
const loadError = document.getElementById('loadError');
let students = [];

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function render(query = '') {
  const term = query.trim().toLocaleLowerCase();
  clearButton.hidden = !term;
  if (!term) {
    resultCount.textContent = 'NO SEARCH YET';
    resultsTitle.innerHTML = 'Ready when you are<span>.</span>';
    results.innerHTML = `<div class="empty-state"><div class="empty-icon">⌕</div><strong>Your search starts here</strong><span>Type a name or roll number above to find a match.</span></div>`;
    return;
  }

  const matches = students.filter(student =>
    student.name.toLocaleLowerCase().includes(term) ||
    student.rollNumber.toLocaleLowerCase().includes(term)
  ).slice(0, 100);

  resultCount.textContent = `${matches.length}${matches.length === 100 ? '+' : ''} MATCH${matches.length === 1 ? '' : 'ES'}`;
  resultsTitle.innerHTML = matches.length ? 'Search results<span>.</span>' : 'No matches<span>.</span>';

  if (!matches.length) {
    results.innerHTML = `<div class="empty-state"><div class="empty-icon">⌕</div><strong>No student found</strong><span>Try another spelling or check the roll number.</span></div>`;
    return;
  }

  results.innerHTML = matches.map((student, index) => `
    <article class="result-card" style="animation-delay:${Math.min(index * 18, 180)}ms">
      <div class="person-name">${escapeHTML(student.name)}</div>
      <div class="roll-number">${escapeHTML(student.rollNumber)}</div>
    </article>
  `).join('');
}

fetch('./data/students.json')
  .then(response => {
    if (!response.ok) throw new Error('Database request failed');
    return response.json();
  })
  .then(data => {
    students = data;
    recordCount.textContent = students.length.toLocaleString('en-IN');
    render(input.value);
  })
  .catch(() => {
    loadError.hidden = false;
    recordCount.textContent = '—';
  });

input.addEventListener('input', () => render(input.value));
clearButton.addEventListener('click', () => {
  input.value = '';
  render('');
  input.focus();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    input.value = '';
    render('');
    input.focus();
  }
});