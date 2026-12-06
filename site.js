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
for (const link of mobileNav.querySelectorAll('a')) {
  link.addEventListener('click', () => setMenu(false));
}

const comparison = document.querySelector('.comparison');
if (comparison) {
  const video = comparison.querySelector('video');
  const control = comparison.querySelector('.clip-control');
  const label = control.querySelector('span');
  const status = comparison.querySelector('.mode-text');
  const options = document.querySelectorAll('[data-mode]');

  for (const option of options) {
    option.addEventListener('click', () => {
      if (comparison.dataset.view === option.dataset.mode) return;
      video.pause();
      if (video.currentTime > 0) video.currentTime = 0;
      comparison.dataset.view = option.dataset.mode;
      for (const item of options) item.setAttribute('aria-pressed', String(item === option));
      status.textContent = option.dataset.mode === 'cut' ? 'С отметкой в начале' : 'Без отметки';
      syncPlayer();
    });
  }

  function syncPlayer() {
    const atStart = video.currentTime < 0.08;
    const preview = video.paused && atStart;
    comparison.classList.toggle('in-motion', !preview);
    label.textContent = video.paused ? (atStart ? 'Смотреть эпизод' : 'Продолжить') : 'Пауза';
    control.querySelector('.play').classList.toggle('pause', !video.paused);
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


for (const button of document.querySelectorAll('.button, .top-cta, .film-play')) {
  button.addEventListener('pointerup', () => button.classList.add('is-kicked'));
  button.addEventListener('animationend', () => button.classList.remove('is-kicked'));
}

const film = document.querySelector('.film');
if (film) {
  const video = film.querySelector('video');
  const play = film.querySelector('.film-play');
  const chapters = document.querySelector('.chapters');
  const jumps = Array.from(chapters.querySelectorAll('[data-time]'));
  const chapterTimes = jumps.map(button => Number(button.dataset.time));

  function syncChapter() {
    jumps.forEach((button, index) => {
      const start = chapterTimes[index];
      const end = chapterTimes[index + 1] ?? Infinity;
      const active = video.currentTime >= start && video.currentTime < end;
      if (button.getAttribute('aria-pressed') !== String(active)) {
        button.setAttribute('aria-pressed', String(active));
      }
    });
  }

  async function playFilm(start) {
    if (start !== undefined) video.currentTime = start;
    try {
      await video.play();
    } catch {
      play.hidden = true;
      video.focus();
    }
  }

  play.hidden = false;
  chapters.hidden = false;
  play.addEventListener('click', () => playFilm());
  for (const jump of jumps) {
    jump.addEventListener('click', () => playFilm(Number(jump.dataset.time)));
  }
  video.addEventListener('play', () => {
    if (document.activeElement === play) video.focus({ preventScroll: true });
    play.hidden = true;
  });
  video.addEventListener('ended', () => { play.hidden = false; });
  for (const event of ['timeupdate', 'seeked', 'loadedmetadata']) {
    video.addEventListener(event, syncChapter);
  }
}
