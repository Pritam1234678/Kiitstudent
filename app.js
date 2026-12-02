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
  let sectionByRoll = new Map();
  let databaseReady = false;
  const escapeHTML = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const normalizeRoll = (value) => String(value == null ? '' : value).trim().replace(/\s+/g, '').toUpperCase();
  function render() {
    const term = input.value.trim().toLocaleLowerCase('en');
    clearButton.hidden = !input.value;
    if (!databaseReady) {
      resultsTitle.innerHTML = 'Loading directory<span>.</span>';
      resultCount.textContent = 'PLEASE WAIT';
      results.innerHTML = '<div class="empty-state"><div class="empty-icon">⌕</div><strong>Loading student records</strong><span>Your search will appear as soon as the directory is ready.</span></div>';
      return;
    }
    if (!term) {
      resultsTitle.innerHTML = 'Ready when you are<span>.</span>';
      resultCount.textContent = 'NO SEARCH YET';
      results.innerHTML = '<div class="empty-state"><div class="empty-icon">⌕</div><strong>Your search starts here</strong><span>Type a name or roll number above to find a match.</span></div>';
      return;
    }
    const matches = students.filter((student) => student.name.toLocaleLowerCase('en').includes(term) || student.rollNumber.toLocaleLowerCase('en').includes(term)).slice(0, 100);
    resultCount.textContent = String(matches.length) + (matches.length === 100 ? '+' : '') + ' MATCH' + (matches.length === 1 ? '' : 'ES');
    resultsTitle.innerHTML = matches.length ? 'Search results<span>.</span>' : 'No matches<span>.</span>';
    if (!matches.length) {
      results.innerHTML = '<div class="empty-state"><div class="empty-icon">⌕</div><strong>No student found</strong><span>Try another spelling or check the roll number.</span></div>';
      return;
    }
    results.innerHTML = matches.map((student) => {
      const section = sectionByRoll.get(normalizeRoll(student.rollNumber));
      const sectionMarkup = section ? '<span class="section-tag">' + escapeHTML(section) + '</span>' : '<span class="section-unavailable">Section not available</span>';
      return '<article class="result-card"><div class="result-details"><div class="person-name">' + escapeHTML(student.name) + '</div><div class="result-section"><span class="section-label">SECTION</span>' + sectionMarkup + '</div></div><div class="roll-number">' + escapeHTML(student.rollNumber) + '</div></article>';
    }).join('');
  }
  async function loadStudents() {
    try {
      const urls = ['./data/students.json', './data/elective-sections.json'];
      const responses = await Promise.all(urls.map((path) => fetch(new URL(path, document.baseURI).href, { cache: 'no-store' })));
      const failed = responses.find((response) => !response.ok);
      if (failed) throw new Error('Directory data request failed: ' + failed.status);
      const data = await Promise.all(responses.map((response) => response.json()));
      if (!Array.isArray(data[0]) || !Array.isArray(data[1])) throw new Error('Directory data format is invalid');
      sectionByRoll = new Map();
      data[1].forEach((entry) => { if (entry && entry.rollNumber && entry.section) sectionByRoll.set(normalizeRoll(entry.rollNumber), String(entry.section).trim()); });
      students = data[0].filter((student) => student && typeof student === 'object').map((student) => ({ name: String(student.name || '').trim(), rollNumber: String(student.rollNumber || '').trim() })).filter((student) => student.name || student.rollNumber);
      databaseReady = true;
      if (loadError) loadError.hidden = true;
      recordCount.textContent = students.length.toLocaleString('en-IN');
      render();
    } catch (error) {
      console.error('Student directory load failed:', error);
      if (loadError) { loadError.hidden = false; loadError.textContent = 'Could not load student records. Please refresh and try again.'; }
      resultsTitle.innerHTML = 'Directory unavailable<span>.</span>';
      resultCount.textContent = 'LOAD ERROR';
      results.innerHTML = '<div class="empty-state"><strong>Student records could not be loaded</strong><span>Please refresh the page and try again.</span></div>';
      recordCount.textContent = '—';
    }
  }
  input.addEventListener('input', render);
  clearButton.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && document.activeElement === input && input.value) { input.value = ''; render(); } });
  render();
  loadStudents();
})();
