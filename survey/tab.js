(() => {
  const target = '#student-survey';
  const section = document.querySelector(target);
  const form = document.getElementById('student-survey-form');
  const tab = document.querySelector('.nav-survey');
  let observer;

  function resizeForm() {
    const content = form.contentDocument?.getElementById('opencompute-survey');
    if (!section.hidden && content) {
      form.style.height = `${Math.ceil(content.getBoundingClientRect().height + 2)}px`;
    }
  }

  form.addEventListener('load', () => {
    observer?.disconnect();
    const content = form.contentDocument?.getElementById('opencompute-survey');
    if (!content) return;
    resizeForm();
    observer = new ResizeObserver(resizeForm);
    observer.observe(content);
  });

  function updateTab() {
    const isOpen = location.hash === target;
    section.hidden = !isOpen;
    if (isOpen) {
      tab.setAttribute('aria-current', 'location');
      if (!form.hasAttribute('src')) form.src = 'survey/form.html';
      else resizeForm();
      section.scrollIntoView({ block: 'start' });
    } else {
      tab.removeAttribute('aria-current');
    }
  }

  window.addEventListener('hashchange', updateTab);
  updateTab();
})();
