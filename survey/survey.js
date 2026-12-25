
(() => {
  const root = document.getElementById('opencompute-survey');
  const form = root.querySelector('form');
  const questions = {
    about: [
      [1, 'What’s your major or intended major?', 'major'],
      [2, 'What year are you?', 'select', ['First-year', 'Sophomore', 'Junior', 'Senior', 'Graduate student', 'Other']],
      [3, 'What has taken up the most time in your classwork or personal projects this semester?', 'checkbox', ['Keeping track of readings or deadlines', 'Finding information or making sense of readings and notes', 'Making sense of data or survey responses', 'Editing audio, video, or images', 'Designing, building, or testing something', 'Understanding concepts', 'Not knowing what to study', 'Something else', 'None of these']],
      [4, 'What has made class assignments or personal projects harder to finish this semester?', 'checkbox', ['Too much repetitive work', 'Not knowing where to start or which tool to use', 'Software that cost too much or was hard to get', 'Tools that took too long to learn or set up', 'My computer couldn’t run what I needed', 'Something else', 'None of these']]
    ],
    ideas: [
      [6, 'How useful would a free site like this be to you?', 'radio', ['1 — Not at all useful', '2 — Slightly useful', '3 — Moderately useful', '4 — Very useful', '5 — Extremely useful']],
      [7, 'What would you use OpenCompute Lab for?', 'radio', ['Classes', 'My own projects', 'Both', 'Neither']],
      [8, 'Would you want a place to show off what you’ve made?', 'radio', ['Yes', 'Maybe', 'No']]
    ]
  };
  // Every undergraduate major in St. Thomas's Program Finder (Dec 2026), grouped by college.
  // The number is the old "area" answer (0 business, 1 engineering, 2 computing, 3 science and health,
  // 4 arts and media, 5 humanities, social sciences and education), kept so earlier responses still compare.
  const majorGroups = [
    ['Opus College of Business', 0, ['Business - Accounting', 'Business - Business Administration', 'Business - Business Communication', 'Business - Entrepreneurship', 'Business - Financial Management', 'Business - Human Resources Management', 'Business - International Business', 'Business - Law & Compliance', 'Business - Leadership & Management', 'Business - Marketing Management', 'Business - Operations and Supply Chain Management', 'Business - Real Estate Studies']],
    ['College of Engineering', 1, ['Engineering - Civil', 'Engineering - Computer', 'Engineering - Electrical', 'Engineering - Mechanical']],
    ['Computing, data and math', 2, ['Computer Science', 'Data Analytics', 'Data Science', 'Statistics', 'Mathematics', 'Actuarial Science']],
    ['Economics', 0, ['Economics', 'Economics - Business', 'Economics - International', 'Economics - Mathematical', 'Economics - Public Policy']],
    ['Natural sciences', 3, ['Biochemistry', 'Biology', 'Biology of Global Health', 'Chemistry', 'Environmental Science', 'Geographic Information Systems', 'Geology', 'Neuroscience', 'Physics']],
    ['Morrison Family College of Health', 3, ['Exercise Science', 'Health Promotion & Wellness', 'Nursing', 'Nutrition', 'Public Health', 'Social Work']],
    ['Arts, film, music and media', 4, ['Art History', 'Digital Media Arts', 'Film Studies', 'Journalism', 'Music', 'Music - Business', 'Music - Performance', 'Strategic Communication: Advertising and Public Relations']],
    ['Humanities and social sciences', 5, ['Catholic Studies', 'Classics', 'Communication Studies', 'Criminal Justice', 'English - Creative Writing', 'English - Literature and Writing', 'English - Professional Writing', 'Environmental Studies', 'Family Studies', 'French', 'German', 'History', 'International Studies', 'Justice and Peace Studies', 'Philosophy', 'Philosophy - Saint John Vianney', 'Political Science', 'Psychology', 'Sociology', 'Spanish', 'Theology', 'Women, Gender, and Sexuality Studies']],
    ['School of Education', 5, ['Education - Elementary Education', 'Education - Special Education', 'Chemistry (9-12)', 'Communication Arts and Literature (5-12)', 'Life Sciences Education (9-12)', 'Mathematics Education (5-12)', 'Physics Education (9-12)', 'Social Studies (5-12)', 'World Languages and Culture (K-12)']],
    ['Pre-professional tracks', 3, ['Pre-Medicine', 'Pre-Health Professions', 'Pre-Law']]
  ];
  const majorArea = new Map(majorGroups.flatMap(([, area, names]) => names.map(name => [name, area])));
  majorArea.set('Pre-Law', 5);
  const undecided = 'Undecided';
  const allMajors = [undecided, ...majorGroups.flatMap(([, , names]) => names)];

  const jobs = [
    ['calendar-days', 'Put every class deadline on one calendar.', 'Upload your syllabi to pull the due dates into one place.'],
    ['audio-lines', 'Turn a lecture recording into text.', 'Get a transcript you can search when studying.'],
    ['box', 'Make something you can 3D print.', 'Describe a phone stand, a custom controller mount, or a piece for a sculpture and get a printable design.'],
    ['bot', 'Test a robot you designed.', 'See whether its gripper can pick something up before you build it.'],
    ['rocket', 'Launch a virtual model rocket.', 'Change the design and see how it flies.'],
    ['camera', 'Turn photos into a 3D scene.', 'Recreate a room, a set, or a spot on campus from photos.'],
    ['clapperboard', 'Turn a script into a rough cut.', 'Get a first cut for a short film or video project.'],
    ['music-2', 'Take a song apart.', 'Separate the vocals and instruments to study the arrangement or make a remix.'],
    ['pen-tool', 'Turn a doodle into a repeating pattern.', 'Make a design for a poster, sticker, or club merch.'],
    ['chart-no-axes-combined', 'Test an investing idea.', 'See how your strategy would have performed using past market prices.'],
    ['brain-circuit', 'Train your own AI model.', 'Try it on a project you care about without writing code.'],
    ['minus', 'None of these', '']
  ];

  for (const [section, group] of Object.entries(questions)) {
    const container = root.querySelector(`[data-questions="${section}"]`);
    for (const [number, title, type, options] of group) {
      const name = `oc-q${number}`;
      const heading = `<legend id="${name}-title">${title}</legend>`;
      const instruction = 'Select all that apply.';
      if (type === 'major') {
        container.insertAdjacentHTML('beforeend', `<fieldset>${heading}<small>Start typing and pick your major, or type it in if it isn’t listed.</small><div class="oc-combo"><input type="text" name="${name}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${name}-list" aria-labelledby="${name}-title" maxlength="120" autocomplete="off" spellcheck="false" placeholder="For example, Biology"><ul class="oc-suggest" id="${name}-list" role="listbox" hidden></ul></div><p class="oc-error" data-error="${number}" role="alert"></p></fieldset>`);
        continue;
      }
      const choices = type === 'select'
        ? `<select name="${name}" aria-labelledby="${name}-title"><option value="">Choose one</option>${options.map(option => `<option>${option}</option>`).join('')}</select>`
        : options.map(option => `<label class="oc-choice"><input type="${type}" name="${name}" value="${option}"><span>${option}</span></label>`).join('');
      container.insertAdjacentHTML('beforeend', `<fieldset>${heading}${type === 'checkbox' ? `<small>${instruction}</small>` : ''}${choices}<p class="oc-error" data-error="${number}" role="alert"></p></fieldset>`);
    }
  }
  const hubs = [
    ['study', 'Study'], ['study', 'Study'], ['engineering', 'Robotics & engineering'],
    ['engineering', 'Robotics & engineering'], ['aerospace', 'Aerospace'],
    ['film', 'Film & media'], ['film', 'Film & media'], ['music', 'Music & audio'],
    ['art', 'Art & design'], ['business', 'Business & finance'], ['ai', 'Computer science & AI'],
    ['', '']
  ];
  const cardTitles = [
    'Syllabus calendar', 'Lecture transcript', '3D print a part', 'Test a robot',
    'Launch a rocket', 'Photos to 3D', 'Script to rough cut', 'Split a song',
    'Make a pattern', 'Test a strategy', 'Train a model', 'None of these'
  ];
  const cardTags = [
    'Due dates in one place', 'Search your notes', 'From words to a print', 'Test before you build',
    'See how high it flies', 'Rebuild a scene', 'Make a first cut', 'Pull a song apart',
    'From sketch to design', 'Run the numbers first', 'Train it yourself', ''
  ];
  root.querySelector('.oc-tools').innerHTML = jobs.map(([icon, title, detail], index) =>
    `<label class="oc-tool" data-hub="${hubs[index][0]}">
      <span class="oc-face">
        <span class="oc-hub">${hubs[index][1]}</span>
        <input type="checkbox" name="oc-q5" value="${title}" aria-label="${title}"${detail ? ` aria-describedby="oc-tool-detail-${index}"` : ''}>
        ${detail ? `<span class="oc-tool-icon" aria-hidden="true"><i data-lucide="${icon}"></i></span>` : ''}
        <strong>${cardTitles[index]}</strong>
        ${cardTags[index] ? `<span class="oc-tag" aria-hidden="true">${cardTags[index]}</span>` : ''}
      </span>
      ${detail ? `<small id="oc-tool-detail-${index}">${detail}</small>` : ''}
    </label>`
  ).join('');
  const iconPaths = {
    'cpu': 'M7 7h10v10H7zM10 1v6m4-6v6m-4 10v6m4-6v6M1 10h6m-6 4h6m10-4h6m-6 4h6',
    'clock-3': 'M12 6v6h5m5 0a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
    'lock-keyhole': 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
    'calendar-days': 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
    'audio-lines': 'M3 9v6m4-9v12m5-15v18m5-14v10m4-8v6',
    'box': 'm3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10',
    'bot': 'M4 8h16v13H4zm8-6v6M1 12v5m22-5v5M8 13v2m8-2v2m-7 3h6',
    'rocket': 'M7 13c2-7 7-10 15-11 0 8-4 13-11 15l-4-4Zm0 0-4 1-1 4 6-1m3 0-1 5 4-1 2-5m-12 4-2 2m14-14h.01',
    'camera': 'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    'clapperboard': 'M3 10h18v11H3zm0-1 17-6 1 4-18 5m4-8 2 3m4-5 2 3M3 14h18',
    'music-2': 'M9 18V5l11-2v13m-11 2a3 2 0 1 1-6 0 3 2 0 0 1 6 0Zm11-2a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z',
    'pen-tool': 'm4 20 3-10 8-4 3 3-4 8-10 3Zm0 0 7-7m3-8 3-3 5 5-3 3',
    'chart-no-axes-combined': 'm3 17 5-6 5 3 8-10m-6 0h6v6M3 21h18',
    'brain-circuit': 'M10 5a3 3 0 0 0-6 1c-3 1-3 5-1 7-1 3 1 6 4 6 0 3 5 4 5 0V5m0 0c2-3 6-2 6 2h3m-9 5h7m-7 6h5l3 3'
  };
  for (const icon of root.querySelectorAll('[data-lucide]')) {
    const path = iconPaths[icon.dataset.lucide];
    if (path) icon.outerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  }

  const pages = Array.from(root.querySelectorAll('[data-page]'));
  const tabs = Array.from(root.querySelectorAll('[data-step]'));
  const next = root.querySelector('[data-next]');
  const back = root.querySelector('[data-back]');
  const submit = root.querySelector('[data-submit]');
  const done = root.querySelector('.oc-done');
  const steps = root.querySelector('.oc-steps');
  const count = root.querySelector('#oc-tool-count');
  const gpuShowcase = root.querySelector('.oc-gpu-showcase');
  const gpuToggle = root.querySelector('.oc-gpu-toggle');
  gpuToggle.addEventListener('click', () => {
    const paused = gpuShowcase.toggleAttribute('data-paused');
    gpuToggle.textContent = paused ? 'Resume GPU animation' : 'Pause GPU animation';
  });
  const selectionTimers = new WeakMap();
  let current = 0;

  function showPage(index) {
    current = index;
    root.dataset.activePage = String(index);
    form.hidden = false;
    steps.hidden = false;
    done.hidden = true;
    pages.forEach((page, pageIndex) => { page.hidden = pageIndex !== index; });
    tabs.forEach((tab, tabIndex) => {
      if (tabIndex === index) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    back.hidden = index === 0;
    next.hidden = index === pages.length - 1;
    submit.hidden = !next.hidden;
    pages[index].querySelector('h2').focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }

  function selected(name) {
    return Array.from(form.elements.namedItem(name)).filter(input => input.checked);
  }

  form.addEventListener('change', event => {
    const input = event.target;
    if (input.type !== 'checkbox') return;
    const number = Number(input.name.slice(4));
    const error = root.querySelector(`[data-error="${number}"]`);
    const isNone = input.value === 'None of these';
    const choices = selected(input.name);
    error.textContent = '';
    if (input.checked && isNone) {
      choices.filter(choice => choice !== input).forEach(choice => { choice.checked = false; });
    } else if (input.checked) {
      const none = choices.find(choice => choice.value === 'None of these');
      if (none) none.checked = false;
    }
    if (number === 5) {
      if (input.checked && !isNone && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const card = input.closest('.oc-tool');
        card.setAttribute('data-selecting', '');
        clearTimeout(selectionTimers.get(card));
        selectionTimers.set(card, setTimeout(() => card.removeAttribute('data-selecting'), 340));
      }
      count.textContent = selected(input.name).some(choice => choice.value === 'None of these')
        ? 'None selected'
        : `${selected(input.name).length} selected`;
    }
  });

  const majorInput = form.elements.namedItem('oc-q1');
  const suggest = root.querySelector('#oc-q1-list');
  let matches = [];
  let active = -1;
  const fold = text => text.toLowerCase().normalize('NFKD').replace(/[^\w ]/g, ' ').replace(/\s+/g, ' ').trim();
  function findMajors(text) {
    const query = fold(text);
    if (!query) return [];
    const sorted = [...allMajors].sort((a, b) => a.localeCompare(b));
    const starts = sorted.filter(major => fold(major).startsWith(query));
    const words = sorted.filter(major => !starts.includes(major) && fold(major).split(' ').some(word => word.startsWith(query)));
    return [...starts, ...words];
  }
  function showSuggestions() {
    matches = findMajors(majorInput.value);
    active = -1;
    suggest.innerHTML = matches.map((major, index) => `<li role="option" id="oc-q1-opt-${index}" aria-selected="false">${major}</li>`).join('');
    const open = matches.length > 0 && !(matches.length === 1 && matches[0] === majorInput.value);
    suggest.hidden = !open;
    majorInput.setAttribute('aria-expanded', String(open));
    majorInput.removeAttribute('aria-activedescendant');
  }
  function closeSuggestions() {
    suggest.hidden = true;
    majorInput.setAttribute('aria-expanded', 'false');
    majorInput.removeAttribute('aria-activedescendant');
  }
  function choose(major) {
    majorInput.value = major;
    closeSuggestions();
  }
  function highlight(index) {
    active = index;
    suggest.querySelectorAll('li').forEach((item, itemIndex) => item.setAttribute('aria-selected', String(itemIndex === index)));
    if (index >= 0) {
      majorInput.setAttribute('aria-activedescendant', `oc-q1-opt-${index}`);
      suggest.children[index].scrollIntoView({ block: 'nearest' });
    }
  }
  majorInput.addEventListener('input', () => {
    root.querySelector('[data-error="1"]').textContent = '';
    showSuggestions();
  });
  majorInput.addEventListener('focus', showSuggestions);
  majorInput.addEventListener('keydown', event => {
    if (suggest.hidden) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); highlight((active + 1) % matches.length); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); highlight(active <= 0 ? matches.length - 1 : active - 1); }
    else if (event.key === 'Enter' && active >= 0) { event.preventDefault(); choose(matches[active]); }
    else if (event.key === 'Escape') closeSuggestions();
  });
  suggest.addEventListener('mousedown', event => event.preventDefault());
  suggest.addEventListener('click', event => {
    const item = event.target.closest('li');
    if (item) choose(item.textContent);
  });
  majorInput.addEventListener('blur', closeSuggestions);
  function majorText() {
    const typed = majorInput.value.trim();
    return allMajors.find(major => fold(major) === fold(typed)) ?? typed;
  }

  tabs.forEach(tab => tab.addEventListener('click', () => showPage(Number(tab.dataset.step))));
  back.addEventListener('click', () => showPage(current - 1));
  next.addEventListener('click', () => showPage(current + 1));
  const responseId = crypto.randomUUID();
  const status = root.querySelector('[data-status]');
  const endpoint = 'https://opencompute-lab-survey-responses.awareorangutan64.chatgpt.site/responses';

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (current !== pages.length - 1 || submit.disabled) return;
    // Full answers as words, so every new choice is kept.
    const picked = Array.from({ length: 8 }, (_, index) => {
      if (index === 0) return majorText() ? [majorText()] : [];
      const controls = Array.from(form.querySelectorAll(`[name="oc-q${index + 1}"]`));
      if (controls[0] instanceof HTMLSelectElement) return controls[0].value ? [controls[0].value] : [];
      return controls.filter(control => control.checked).map(control => control.value);
    });
    const missing = picked.findIndex(choices => choices.length === 0);
    if (missing >= 0) {
      showPage(missing < 4 ? 0 : missing === 4 ? 1 : 2);
      status.textContent = `Please answer question ${missing + 1} before submitting.`;
      form.querySelector(`[name="oc-q${missing + 1}"]`).focus();
      return;
    }
    // The same numbered answers the survey saved before, so old and new responses line up:
    // question 1 as its old area, and question 3's two new choices counted as "Something else".
    const major = picked[0][0];
    const area = major === undecided ? 6 : majorArea.has(major) ? majorArea.get(major) : 7;
    const q3Old = { 5: 5, 6: 5, 7: 5, 8: 6 };
    const answers = picked.map((choices, index) => {
      if (index === 0) return [area];
      const controls = Array.from(form.querySelectorAll(`[name="oc-q${index + 1}"]`));
      if (controls[0] instanceof HTMLSelectElement) return [controls[0].selectedIndex - 1];
      const numbers = controls.flatMap((control, option) => control.checked ? [option] : []);
      return index === 2 ? [...new Set(numbers.map(option => q3Old[option] ?? option))] : numbers;
    });
    const email = form.elements.pilot.value.trim();
    if (email && !/^[^\s@]+@stthomas\.edu$/i.test(email)) {
      status.textContent = 'Enter a St. Thomas email address or leave it blank.';
      form.elements.pilot.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Saving…';
    status.textContent = '';
    try {
      const jobs = form.elements.jobs.value;
      const save = async body => {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(12000)
        });
        return response.ok && (await response.json().catch(() => ({}))).saved === true;
      };
      let saved = await save({ id: responseId, answers, email, jobs, major, picked });
      if (!saved) {
        // If the saving service only takes the original fields and limits, save that form
        // (first 2 for question 3, first 3 tools) with the full picks written into the free-text answer.
        const limited = answers.map((choices, index) => index === 2 ? choices.slice(0, 2) : index === 4 ? choices.slice(0, 3) : choices);
        const note = `[Major: ${major}] [Q3: ${picked[2].join('; ')}] [Q4: ${picked[3].join('; ')}] [Tools: ${picked[4].join('; ')}]`;
        saved = await save({ id: responseId, answers: limited, email, jobs: `${jobs}\n\n${note}`.trim().slice(0, 1500) });
      }
      if (!saved) throw new Error('Save failed');
      form.hidden = true;
      steps.hidden = true;
      done.hidden = false;
      done.querySelector('h2').focus({ preventScroll: true });
      root.scrollIntoView({ block: 'start' });
    } catch {
      status.textContent = 'Your response could not be saved. Your answers are still here. Please try again.';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Submit survey';
    }
  });
})();
