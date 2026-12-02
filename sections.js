(() => {
  'use strict';

  const sectionSelect = document.getElementById('sectionSelect');
  const rosterBody = document.getElementById('rosterBody');
  const rosterSearch = document.getElementById('rosterSearch');
  const distributionChart = document.getElementById('distributionChart');
  const timetableGrid = document.getElementById('timetableGrid');
  if (!sectionSelect || !rosterBody || !rosterSearch || !distributionChart || !timetableGrid) return;

  let students = [];
  let allocations = [];
  let timetable = { sections: {}, days: [] };
  let sectionStudents = [];

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const normalizeRoll = (value) => String(value ?? '').trim().replace(/\s+/g, '').toUpperCase();

  function renderDistribution() {
    const counts = {};
    allocations.forEach(({ section }) => {
      if (section) counts[section] = (counts[section] || 0) + 1;
    });
    const entries = Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
    const max = Math.max(1, ...entries.map(([, count]) => count));
    distributionChart.innerHTML = entries.map(([section, count]) => `
      <div class="bar-row">
        <span>${escapeHTML(section)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${count / max * 100}%"></div></div>
        <span class="bar-count">${count}</span>
      </div>`).join('');
  }

  function renderRoster() {
    const query = rosterSearch.value.trim().toLocaleLowerCase('en');
    const matches = sectionStudents.filter((student) =>
      student.name.toLocaleLowerCase('en').includes(query) ||
      student.rollNumber.toLocaleLowerCase('en').includes(query)
    );
    rosterBody.innerHTML = matches.length
      ? matches.map((student) => `<tr><td>${escapeHTML(student.name)}</td><td>${escapeHTML(student.rollNumber)}</td></tr>`).join('')
      : '<tr><td colspan="2" class="roster-empty">No students match this filter.</td></tr>';
  }

  function renderTimetable(section) {
    const schedule = timetable.sections[section] || {};
    const days = timetable.days
      .map((day) => ({ day, classes: Array.isArray(schedule[day]) ? schedule[day] : [] }))
      .filter(({ classes }) => classes.length);

    if (!days.length) {
      timetableGrid.innerHTML = '<div class="empty-state"><strong>No scheduled classes found</strong><span>There are no timetable entries for this section.</span></div>';
      return;
    }

    timetableGrid.innerHTML = days.map(({ day, classes }) => `
      <div class="day-column">
        <div class="day-title">${escapeHTML(day.toUpperCase())}</div>
        ${classes.slice().sort((a, b) => String(a.time || '').localeCompare(String(b.time || ''))).map((item) => {
          const period = String(item.period || '').match(/^P\d+/)?.[0] || item.period || 'CLASS';
          return `<div class="period">
            <div class="period-time">${escapeHTML(item.time || 'Time not listed')}</div>
            <div class="period-detail">${escapeHTML(item.detail || 'Class')}</div>
            <div class="period-label">${escapeHTML(period)}</div>
          </div>`;
        }).join('')}
      </div>`).join('');
  }

  function selectSection(section) {
    const namesByRoll = new Map(students.map((student) => [normalizeRoll(student.rollNumber), student.name]));
    sectionStudents = allocations
      .filter((allocation) => allocation.section === section)
      .map((allocation) => ({
        rollNumber: String(allocation.rollNumber ?? ''),
        name: namesByRoll.get(normalizeRoll(allocation.rollNumber)) || 'Name unavailable'
      }))
      .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));

    document.getElementById('sectionStudentCount').textContent = sectionStudents.length.toLocaleString('en-IN');
    document.getElementById('sectionMatchedCount').textContent = sectionStudents.filter((student) => student.name !== 'Name unavailable').length.toLocaleString('en-IN');
    document.getElementById('rosterTitle').textContent = `${section} · ${sectionStudents.length} students`;
    document.getElementById('timetableTitle').textContent = `${section} timetable`;
    rosterSearch.value = '';
    renderRoster();
    renderTimetable(section);
  }

  async function loadSectionData() {
    try {
      const files = ['students', 'elective-sections', 'timetable'];
      const responses = await Promise.all(files.map((file) =>
        fetch(new URL(`./data/${file}.json`, document.baseURI), { cache: 'no-store' })
      ));
      const failed = responses.find((response) => !response.ok);
      if (failed) throw new Error(`Section data request failed (${failed.status})`);

      const [studentData, allocationData, timetableData] = await Promise.all(responses.map((response) => response.json()));
      if (!Array.isArray(studentData) || !Array.isArray(allocationData) || !timetableData || typeof timetableData !== 'object') {
        throw new Error('Section data has an invalid format');
      }

      students = studentData;
      allocations = allocationData.filter((item) => item && item.section && item.rollNumber);
      timetable = {
        days: Array.isArray(timetableData.days) ? timetableData.days : [],
        sections: timetableData.sections && typeof timetableData.sections === 'object' ? timetableData.sections : {}
      };

      const sectionList = [...new Set(allocations.map((item) => String(item.section)))].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      );
      sectionSelect.innerHTML = sectionList.map((section) =>
        `<option value="${escapeHTML(section)}">${escapeHTML(section)}</option>`
      ).join('');
      document.getElementById('sectionTotalCount').textContent = sectionList.length.toLocaleString('en-IN');
      renderDistribution();
      if (sectionList.length) selectSection(sectionList[0]);
      else {
        sectionSelect.innerHTML = '<option value="">No sections available</option>';
        rosterBody.innerHTML = '<tr><td colspan="2">No section allocations found.</td></tr>';
      }
    } catch (error) {
      console.error('Section explorer could not be loaded:', error);
      sectionSelect.innerHTML = '<option value="">Could not load sections</option>';
      rosterBody.innerHTML = '<tr><td colspan="2">Could not load section data. Please refresh the page.</td></tr>';
      distributionChart.innerHTML = '<p class="chart-note">Section distribution is temporarily unavailable.</p>';
      timetableGrid.innerHTML = '<div class="empty-state"><strong>Timetable unavailable</strong><span>Please refresh the page and try again.</span></div>';
    }
  }

  sectionSelect.addEventListener('change', () => selectSection(sectionSelect.value));
  rosterSearch.addEventListener('input', renderRoster);
  loadSectionData();
})();
