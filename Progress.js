// 상단 진행 바 — 보이는 장면을 기준으로 1~7단계를 표시하고, 장면형 구간은 가까운 장면 시작점에 스냅합니다.
(function () {
  const groups = [['intro'], ['question'], ['world'], ['wardrobe'], ['purchases', 'receipt'], ['ecosystem'], ['solutions']];
  const sections = id => document.getElementById(id);
  const links = [...document.querySelectorAll('.progress a')];
  const fill = document.querySelector('.progress-fill');
  const snapIds = ['world', 'wardrobe', 'purchases', 'receipt', 'ecosystem', 'solutions'];
  const question = sections('question');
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
    if (reduced.matches || question.getBoundingClientRect().top > 0) return;
    const y = scrollY, limit = innerHeight * 0.5;
    const targets = [];
    for (const id of snapIds) {
      const el = sections(id);
      if (!el || el.hidden) continue;
      targets.push(el.getBoundingClientRect().top + scrollY);
    }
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
