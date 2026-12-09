'use strict';

const menuButton = document.querySelector('.menu');
const mobileNav = document.getElementById('mobile-nav');

const storyGallery = document.querySelector('.story-gallery');
if (storyGallery && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const galleryObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    storyGallery.classList.add('is-in-view');
    galleryObserver.disconnect();
  }, { threshold: .2 });
  galleryObserver.observe(storyGallery);
}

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

for (const player of document.querySelectorAll('[data-player]')) {
  const video = player.querySelector('video');
  const play = player.querySelector('.film-play');
  const chapters = player.querySelector('[data-chapters]');
  const jumps = Array.from(chapters?.querySelectorAll('[data-time]') ?? []);
  const chapterTimes = jumps.map(button => Number(button.dataset.time));
  let pendingStart;

  function syncChapter() {
    if (!chapters) return;
    const nextChapter = chapterTimes.findIndex(time => time > video.currentTime);
    const active = nextChapter < 0 ? jumps.length - 1 : Math.max(0, nextChapter - 1);
    if (chapters.dataset.active === String(active)) return;

    chapters.dataset.active = String(active);
    jumps.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === active));
    });
  }

  async function playFilm(start) {
    if (start !== undefined) {
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
        video.currentTime = start;
        syncChapter();
      } else {
        pendingStart = start;
      }
    }
    try {
      await video.play();
    } catch (error) {
      if (error.name === 'AbortError') return;
      play.hidden = true;
      video.focus({ preventScroll: true });
    }
  }

  play.hidden = false;
  if (chapters) chapters.hidden = false;
  play.addEventListener('click', () => playFilm());
  for (const jump of jumps) {
    jump.addEventListener('click', () => playFilm(Number(jump.dataset.time)));
  }
  video.addEventListener('playing', () => {
    if (document.activeElement === play) video.focus({ preventScroll: true });
    play.hidden = true;
  });
  video.addEventListener('ended', () => { play.hidden = false; });
  video.addEventListener('loadedmetadata', () => {
    if (pendingStart !== undefined) {
      video.currentTime = pendingStart;
      pendingStart = undefined;
    }
    syncChapter();
  });
  for (const event of ['timeupdate', 'seeked']) {
    video.addEventListener(event, syncChapter);
  }
}

const leadChannels = new Map([
  ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['telegram', 'Telegram'],
  ['vk', 'ВКонтакте'], ['avito', 'Авито'], ['youtube', 'YouTube'],
]);
const requestedChannel = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
let leadSource = leadChannels.get(requestedChannel);
try {
  if (leadSource) sessionStorage.setItem('mutchcut-lead-channel', requestedChannel);
  else leadSource = leadChannels.get(sessionStorage.getItem('mutchcut-lead-channel'));
} catch {
  // A direct campaign link still works when storage is disabled.
}

if (leadSource) {
  for (const link of document.querySelectorAll('[data-telegram-draft]')) {
    const url = new URL(link.href);
    const draft = url.searchParams.get('text');
    url.searchParams.set('text', draft + '\nИсточник: ' + leadSource);
    link.href = url.href;
  }
}
