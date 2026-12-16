
(() => {
  const root = document.getElementById('opencompute-survey');
  const form = root.querySelector('form');
  const questions = {
    about: [
      [1, 'What area best describes your major or intended major?', 'select', ['Business, finance, or economics', 'Engineering', 'Computer science or data science', 'Natural sciences, math, or health', 'Arts, film, music, or media', 'Humanities, social sciences, or education', 'Undecided', 'Other']],
      [2, 'What year are you?', 'select', ['First-year', 'Sophomore', 'Junior', 'Senior', 'Graduate student', 'Other']],
      [3, 'What has taken the most time on your classwork or personal projects this semester?', 'checkbox', ['Keeping track of readings, deadlines, or what to study', 'Finding information or making sense of readings and notes', 'Making sense of data or survey responses', 'Editing audio, video, or images', 'Designing, building, or testing something', 'Something else', 'None of these'], 2],
      [4, 'What has made it harder to finish a class assignment or personal project this semester?', 'checkbox', ['I spent too much time doing repetitive work', 'I wasn’t sure where to start or which tool to use', 'The software I needed cost too much or was hard to access', 'The tool took too long to learn or set up', 'My computer struggled to run what I needed', 'Something else', 'None of these']]
    ],
    ideas: [
      [6, 'How useful would a free site like this be to you?', 'radio', ['1 — Not at all useful', '2 — Slightly useful', '3 — Moderately useful', '4 — Very useful', '5 — Extremely useful']],
      [7, 'What would you use OpenCompute Lab for?', 'radio', ['Classes', 'My own projects', 'Both', 'Neither']],
      [8, 'Would you use a place to showcase what you’ve built, for example to share with potential employers?', 'radio', ['Yes', 'Maybe', 'No']]
    ]
  };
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
    for (const [number, title, type, options, limit] of group) {
      const name = `oc-q${number}`;
      const heading = `<legend id="${name}-title">${title}</legend>`;
      const instruction = limit ? `Pick up to ${limit}.` : 'Select all that apply.';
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
    const limit = { 3: 2, 5: 3 }[number];
    const error = root.querySelector(`[data-error="${number}"]`);
    const isNone = input.value === 'None of these';
    const choices = selected(input.name);
    error.textContent = '';
    if (input.checked && isNone) {
      choices.filter(choice => choice !== input).forEach(choice => { choice.checked = false; });
    } else if (input.checked) {
      const none = choices.find(choice => choice.value === 'None of these');
      if (none) none.checked = false;
      if (limit && selected(input.name).length > limit) {
        input.checked = false;
        error.textContent = `Pick up to ${limit}. Uncheck an option to choose another.`;
      }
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
        : `${selected(input.name).length} of 3 selected`;
    }
  });

  tabs.forEach(tab => tab.addEventListener('click', () => showPage(Number(tab.dataset.step))));
  back.addEventListener('click', () => showPage(current - 1));
  next.addEventListener('click', () => showPage(current + 1));
  const responseId = crypto.randomUUID();
  const status = root.querySelector('[data-status]');
  const endpoint = 'https://opencompute-lab-survey-responses.awareorangutan64.chatgpt.site/responses';

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (current !== pages.length - 1 || submit.disabled) return;
    const answers = Array.from({ length: 8 }, (_, index) => {
      const controls = Array.from(form.querySelectorAll(`[name="oc-q${index + 1}"]`));
      if (controls[0] instanceof HTMLSelectElement) {
        return controls[0].selectedIndex > 0 ? [controls[0].selectedIndex - 1] : [];
      }
      return controls.flatMap((control, option) => control.checked ? [option] : []);
    });
    const missing = answers.findIndex(choices => choices.length === 0);
    if (missing >= 0) {
      showPage(missing < 4 ? 0 : missing === 4 ? 1 : 2);
      status.textContent = `Please answer question ${missing + 1} before submitting.`;
      form.querySelector(`[name="oc-q${missing + 1}"]`).focus();
      return;
    }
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
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: responseId, answers, email, jobs: form.elements.jobs.value }),
        signal: AbortSignal.timeout(12000)
      });
      if (!response.ok || !(await response.json()).saved) throw new Error('Save failed');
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
