'use strict';

const menuButton = document.querySelector('.menu');
const mobileNav = document.getElementById('mobile-nav');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileNav.hidden = !open;
}

menuButton.addEventListener('click', () => setMenu(mobileNav.hidden));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});
window.matchMedia('(max-width:720px)').addEventListener('change', () => setMenu(false));
window.addEventListener('pageshow', () => setMenu(false));

const comparison = document.querySelector('.comparison');
if (comparison) {
  const video = comparison.querySelector('video');
  const control = comparison.querySelector('.clip-control');
  const label = control.querySelector('span');
  const status = comparison.querySelector('.mode-text');
  const options = document.querySelectorAll('[data-mode]');

  for (const option of options) {
    option.addEventListener('click', () => {
      comparison.dataset.view = option.dataset.mode;
      for (const item of options) item.setAttribute('aria-pressed', String(item === option));
      status.textContent = option.dataset.mode === 'cut' ? 'С отметкой игрока' : 'Оригинальный кадр';
    });
  }

  function syncPlayer() {
    const atStart = video.currentTime < 0.08;
    comparison.classList.toggle('in-motion', !atStart);
    label.textContent = video.paused ? (atStart ? 'Смотреть эпизод' : 'Продолжить') : 'Пауза';
  }

  control.addEventListener('click', async () => {
    if (!video.paused) {
      video.pause();
      return;
    }
    try {
      await video.play();
    } catch {
      label.textContent = 'Повторить запуск';
    }
  });

  for (const event of ['playing', 'pause', 'timeupdate', 'seeked']) video.addEventListener(event, syncPlayer);
  video.addEventListener('ended', () => {
    video.currentTime = 0;
    syncPlayer();
  });
}

const copyButton = document.querySelector('.copy');
if (copyButton) {
  copyButton.addEventListener('click', async () => {
    const message = document.getElementById('message');
    const status = document.querySelector('.copy-status');
    try {
      await navigator.clipboard.writeText(message.textContent);
      status.textContent = 'Текст скопирован.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(message);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Текст выделен. Выбери «Скопировать».';
    }
  });
}

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-active');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12 });
  for (const section of document.querySelectorAll('.section h2, .steps li')) observer.observe(section);
}

const artwork = document.querySelector('.art');
const pointerMotion = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
if (artwork) {
  let frame = 0;
  artwork.addEventListener('pointermove', event => {
    if (!pointerMotion.matches || frame) return;
    frame = requestAnimationFrame(() => {
      const box = artwork.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width - 0.5) * 12;
      const y = ((event.clientY - box.top) / box.height - 0.5) * 8;
      artwork.style.setProperty('--art-x', x.toFixed(1) + 'px');
      artwork.style.setProperty('--art-y', y.toFixed(1) + 'px');
      frame = 0;
    });
  });
  artwork.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    artwork.style.removeProperty('--art-x');
    artwork.style.removeProperty('--art-y');
  });
}
