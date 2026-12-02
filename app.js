(() => {
  'use strict';

  const input = document.getElementById('searchInput');
  const results = document.getElementById('results');
  const resultCount = document.getElementById('resultCount');
  const resultsTitle = document.getElementById('resultsTitle');
  const recordCount = document.getElementById('recordCount');
  const clearButton = document.getElementById('clearButton');
  const loadError = document.getElementById('loadError');

  if (!input || !results || !resultCount || !resultsTitle || !recordCount || !clearButton) return;

  let students = [];
  let databaseReady = false;

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function render(query = input.value) {
    const term = String(query ?? '').trim().toLocaleLowerCase('en');
    clearButton.hidden = !input.value;

    if (!databaseReady) {
      resultsTitle.innerHTML = 'Loading directory<span>.</span>';
      resultCount.textContent = 'PLEASE WAIT';
      results.innerHTML = '<div class="empty-state"><div class="empty-icon">⌕</div><strong>Loading student records</strong><span>Your search will appear as soon as the directory is ready.</span></div>';
      return;
    }

    if (!term) {
      resultCount.textContent = 'NO SEARCH YET';
      resultsTitle.innerHTML = 'Ready when you are<span>.</span>';
      results.innerHTML = '<div class="empty-state"><div class="empty-icon">⌕</div><strong>Your search starts here</strong><span>Type a name or roll number above to find a match.</span></div>';
      return;
    }

    const matches = students.filter((student) => {
      const name = String(student.name ?? '').toLocaleLowerCase('en');
      const roll = String(student.rollNumber ?? '').toLocaleLowerCase('en');
      return name.includes(term) || roll.includes(term);
    }).slice(0, 100);

    resultCount.textContent = `${matches.length}${matches.length === 100 ? '+' : ''} MATCH${matches.length === 1 ? '' : 'ES'}`;
    resultsTitle.innerHTML = matches.length ? 'Search results<span>.</span>' : 'No matches<span>.</span>';
    results.innerHTML = matches.length
      ? matches.map((student, index) => `<article class="result-card" style="animation-delay:${Math.min(index * 18, 180)}ms"><div class="person-name">${escapeHTML(student.name)}</div><div class="roll-number">${escapeHTML(student.rollNumber)}</div></article>`).join('')
      : '<div class="empty-state"><div class="empty-icon">⌕</div><strong>No student found</strong><span>Try another spelling or check the roll number.</span></div>';
  }

  async function loadStudents() {
    const dataUrl = new URL('./data/students.json', document.baseURI);
    try {
      const response = await fetch(dataUrl.href, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Student data request failed (${response.status})`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('Student data must be a JSON array');

      students = data.filter((student) => student && typeof student === 'object')
        .map((student) => ({
          name: String(student.name ?? '').trim(),
          rollNumber: String(student.rollNumber ?? '').trim()
        }))
        .filter((student) => student.name || student.rollNumber);

      databaseReady = true;
      if (loadError) loadError.hidden = true;
      recordCount.textContent = students.length.toLocaleString('en-IN');
      render(input.value);
    } catch (error) {
      console.error('Student directory could not be loaded:', error);
      if (loadError) {
        loadError.hidden = false;
        loadError.textContent = 'Could not load the student database. Check your connection and refresh the page.';
      }
      recordCount.textContent = '—';
      resultsTitle.innerHTML = 'Directory unavailable<span>.</span>';
      resultCount.textContent = 'LOAD ERROR';
      results.innerHTML = '<div class="empty-state"><div class="empty-icon">!</div><strong>Student records could not be loaded</strong><span>Please refresh the page or try again in a moment.</span></div>';
    }
  }

  input.addEventListener('input', () => render(input.value));
  clearButton.addEventListener('click', () => {
    input.value = '';
    render('');
    input.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.activeElement === input && input.value) {
      input.value = '';
      render('');
    }
  });

  render('');
  loadStudents();
})();
