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
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const normalizeRoll = (value) => String(value ?? '').trim().replace(/\s+/g, '').toUpperCase();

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

    const matches = students.filter((student) =>
      student.name.toLocaleLowerCase('en').includes(term) ||
      student.rollNumber.toLocaleLowerCase('en').includes(term)
    ).slice(0, 100);

    resultCount.textContent = \`\${matches.length}\${matches.length === 100 ? '+' : ''} MATCH\${matches.length === 1 ? '' : 'ES'}\`;
    resultsTitle.innerHTML = matches.length ? 'Search results<span>.</span>' : 'No matches<span>.</span>';
    results.innerHTML = matches.length ? matches.map((student, index) => {
      const section = sectionByRoll.get(normalizeRoll(student.rollNumber));
      const sectionMarkup = section
        ? \`<span class="section-tag">\${escapeHTML(section)}</span>\`
        : '<span class="section-unavailable">Section not available</span>';
      return \`<article class="result-card" style="animation-delay:\${Math.min(index * 18, 180)}ms">
        <div class="result-details">
          <div class="person-name">\${escapeHTML(student.name)}</div>
          <div class="result-section"><span class="section-label">SECTION</span>\${sectionMarkup}</div>
        </div>
        <div class="roll-number">\${escapeHTML(student.rollNumber)}</div>
      </article>\`;
    }).join('') : '<div class="empty-state"><div class="empty-icon">⌕</div><strong>No student found</strong><span>Try another spelling or check the roll number.</span></div>';
  }

  async function loadStudents() {
    try {
      const studentsUrl = new URL('./data/students.json', document.baseURI);
      const sectionsUrl = new URL('./data/elective-sections.json', document.baseURI);
      const [studentResponse, sectionResponse] = await Promise.all([
        fetch(studentsUrl.href, { cache: 'no-store' }),
        fetch(sectionsUrl.href, { cache: 'no-store' })
      ]);
      if (!studentResponse.ok) throw new Error(\`Student data request failed (\${studentResponse.status})\`);
      if (!sectionResponse.ok) throw new Error(\`Section data request failed (\${sectionResponse.status})\`);
      const [studentData, sectionData] = await Promise.all([studentResponse.json(), sectionResponse.json()]);
      if (!Array.isArray(studentData) || !Array.isArray(sectionData)) throw new Error('Student or section data has an invalid format');

      sectionByRoll = new Map();
      sectionData.forEach((entry) => {
        if (entry && entry.rollNumber && entry.section) {
          sectionByRoll.set(normalizeRoll(entry.rollNumber), String(entry.section).trim());
        }
      });
      students = studentData.filter((student) => student && typeof student === 'object')
        .map((student) => ({ name: String(student.name ?? '').trim(), rollNumber: String(student.rollNumber ?? '').trim() }))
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
  clearButton.addEventListener('click', () => { input.value = ''; render(''); input.focus(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.activeElement === input && input.value) {
      input.value = '';
      render('');
    }
  });
  render('');
  loadStudents();
})();
