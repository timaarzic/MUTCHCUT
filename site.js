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


const film = document.querySelector('.film');
if (film) {
  const video = film.querySelector('video');
  const play = film.querySelector('.film-play');
  play.hidden = false;
  play.addEventListener('click', async () => {
    try {
      await video.play();
    } catch {
      play.hidden = true;
      video.focus();
    }
  });
  video.addEventListener('play', () => { play.hidden = true; });
  video.addEventListener('ended', () => { play.hidden = false; });
}
