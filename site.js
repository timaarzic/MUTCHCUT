'use strict';

const menuButton = document.querySelector('.menu');
const mobileNav = document.getElementById('mobile-nav');

const entranceElements = document.querySelectorAll('.story-gallery, [data-scarf]');
if (entranceElements.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const entranceObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: .2 });
  entranceElements.forEach(element => entranceObserver.observe(element));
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
window.matchMedia('(max-width: 720px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)')
  .addEventListener('change', () => setMenu(false));
window.addEventListener('pageshow', () => setMenu(false));
for (const link of mobileNav.querySelectorAll('a')) {
  link.addEventListener('click', () => setMenu(false));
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

const orderForm = document.getElementById('order-form');
if (orderForm) {
  const firstPosition = orderForm.querySelector('input[name="position"]');
  const recordingLink = document.getElementById('order-recording-link');
  const recordingUrl = document.getElementById('order-url');
  const preview = document.getElementById('order-preview');
  const copyButton = document.getElementById('order-copy');
  const status = document.getElementById('order-status');

  function updateOrder() {
    const sendLater = orderForm.elements.recording.value === 'Пришлю позже';
    recordingLink.hidden = sendLater;
    recordingUrl.disabled = sendLater;
    let linkError = '';
    if (!sendLater && recordingUrl.value && !recordingUrl.validity.typeMismatch && !recordingUrl.validity.patternMismatch) {
      try {
        const { username, password } = new URL(recordingUrl.value);
        if (username || password) linkError = 'Пришли ссылку для просмотра без логина и пароля в адресе.';
      } catch {
        linkError = 'Проверь адрес ссылки на запись.';
      }
    }
    recordingUrl.setCustomValidity(linkError);

    const fields = new FormData(orderForm);
    const positions = fields.getAll('position');
    firstPosition.setCustomValidity(positions.length ? '' : 'Выбери хотя бы одну позицию на поле.');
    const messageFields = [
      ['Имя', fields.get('player')],
      [positions.length > 1 ? 'Позиции' : 'Позиция', positions.join(', ')],
      ['Запись', fields.get('recording')],
      ['Ссылка', recordingUrl.validity.valid ? fields.get('recordingUrl') : ''],
      ['Номер', fields.get('number')],
      ['Цвет формы', fields.get('kit')],
      ['Комментарий', fields.get('notes')],
      ['Источник', leadSource],
    ];

    const lines = messageFields.flatMap(([label, value]) => value?.trim() ? [`${label}: ${value.trim()}`] : []);
    preview.value = `Привет, Тимур! Хочу заказать видеовизитку MATCHCUT.\n\n${lines.join('\n')}`;
    status.textContent = '';
  }

  orderForm.addEventListener('input', updateOrder);
  orderForm.addEventListener('invalid', event => {
    const extra = event.target.closest('details');
    if (extra) extra.open = true;
  }, true);
  window.addEventListener('pageshow', updateOrder);
  orderForm.addEventListener('submit', event => {
    event.preventDefault();
    updateOrder();
    const chat = new URL('https://t.me/Sellstrikk');
    chat.searchParams.set('text', preview.value);
    location.assign(chat.href);
  });
  copyButton.addEventListener('click', async () => {
    if (!orderForm.reportValidity()) return;
    updateOrder();
    const message = preview.value;
    try {
      await navigator.clipboard.writeText(message);
      if (preview.value === message) status.textContent = 'Заявка скопирована.';
    } catch {
      preview.focus();
      preview.select();
      status.textContent = 'Текст выделен. Выбери «Скопировать».';
    }
  });

  updateOrder();
  orderForm.hidden = false;
}
