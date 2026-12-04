// 상단 진행 바 — 보이는 장면을 기준으로 1~7단계를 표시합니다.
(function () {
  const groups = [['intro'], ['question'], ['world'], ['wardrobe'], ['purchases', 'receipt'], ['ecosystem'], ['solutions']];
  const sections = id => document.getElementById(id);
  const links = [...document.querySelectorAll('.progress a')];
  const fill = document.querySelector('.progress-fill');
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

  addEventListener('scroll', updateProgress, { passive: true });
  addEventListener('resize', updateProgress);
  addEventListener('load', updateProgress);
  updateProgress();
})();
