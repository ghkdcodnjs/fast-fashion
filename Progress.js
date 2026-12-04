// 상단 진행 바 — 보이는 장면을 기준으로 1~7단계를 표시하고, 장면형 구간은 가까운 장면 시작점에 스냅합니다.
(function () {
  const groups = [['intro'], ['question'], ['world'], ['wardrobe'], ['purchases', 'receipt'], ['ecosystem'], ['solutions']];
  const sections = id => document.getElementById(id);
  const links = [...document.querySelectorAll('.progress a')];
  const fill = document.querySelector('.progress-fill');
  const snapIds = ['world', 'wardrobe', 'purchases', 'receipt', 'ecosystem', 'solutions'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let snapTimer;

  function currentStep() {
    const mid = innerHeight / 2;
    let active = 0;
    groups.forEach((ids, step) => {
      for (const id of ids) {
        const el = sections(id);
        if (!el || el.hidden) continue;
        const box = el.getBoundingClientRect();
        if (box.top <= mid && box.bottom > mid) active = step;
      }
    });
    return active;
  }

  function updateProgress() {
    const step = currentStep();
    links.forEach((link, i) => {
      if (i === step) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    fill.style.width = (step / (groups.length - 1)) * 100 + '%';
  }

  function snapToChapter() {
    if (reduced.matches) return;
    const y = scrollY, limit = innerHeight * 0.5;
    const targets = [];
    for (const id of snapIds) {
      const el = sections(id);
      if (!el || el.hidden) continue;
      targets.push(el.getBoundingClientRect().top + scrollY);
    }
    const question = sections('question');
    if (question && question.classList.contains('answered')) {
      const top = question.getBoundingClientRect().top + scrollY;
      for (let k = 0; k <= 3; k++) targets.push(top + k * innerHeight);
    }
    let best = null, dist = Infinity;
    for (const t of targets) {
      const d = Math.abs(t - y);
      if (d < dist) { dist = d; best = t; }
    }
    if (best !== null && dist > 2 && dist < limit) scrollTo({ top: best, behavior: 'smooth' });
  }

  addEventListener('scroll', () => {
    updateProgress();
    clearTimeout(snapTimer);
    snapTimer = setTimeout(snapToChapter, 220);
  }, { passive: true });
  addEventListener('resize', updateProgress);
  addEventListener('load', updateProgress);
  updateProgress();
})();

// 스크롤 스냅 지점 — mandatory 스냅이 모든 구간에서 자연스럽게 멈추도록 장면 안에 정렬 지점을 둡니다.
(function () {
  const sections = [...document.querySelectorAll('main > section')];
  function build(section) {
    section.querySelectorAll(':scope > .snap-point').forEach(el => el.remove());
    if (section.hidden) return;
    const vh = innerHeight;
    const step = section.id === 'intro' ? vh / 2 : vh;
    const max = section.offsetHeight - vh;
    if (getComputedStyle(section).position === 'static') section.style.position = 'relative';
    for (let y = step; y <= max + 1; y += step) {
      const dot = document.createElement('i');
      dot.className = 'snap-point';
      dot.style.top = y + 'px';
      section.append(dot);
    }
  }
  const observer = new ResizeObserver(entries => entries.forEach(e => build(e.target)));
  sections.forEach(section => observer.observe(section));
  addEventListener('resize', () => sections.forEach(build));
})();

// S1 ↔ S2 경계 — 휠을 한 번만 굴려도 사막 장면 끝과 옷장 질문 시작 사이가 한 번에 넘어갑니다.
(function () {
  const intro = document.getElementById('intro'), question = document.getElementById('question');
  let locked = false;
  function jump(top) {
    locked = true;
    scrollTo({ top, behavior: 'instant' });
    setTimeout(() => { locked = false; }, 450);
  }
  addEventListener('wheel', event => {
    const introEnd = intro.offsetTop + intro.offsetHeight - innerHeight, questionTop = question.offsetTop;
    const atEnd = scrollY >= introEnd - innerHeight * 0.5 && scrollY < questionTop, atStart = Math.abs(scrollY - questionTop) < 80;
    if (locked && (atEnd || atStart || (scrollY > introEnd && scrollY < questionTop))) { event.preventDefault(); return; }
    if (atEnd && event.deltaY > 0) { event.preventDefault(); jump(questionTop); }
    else if (atStart && event.deltaY < 0) { event.preventDefault(); jump(introEnd); }
  }, { passive: false });
})();
