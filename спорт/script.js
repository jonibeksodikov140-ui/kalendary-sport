const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.nav');

menuButton?.addEventListener('click', () => {
  nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', nav.classList.contains('open'));
});

const adminModal = document.createElement('div');
adminModal.className = 'admin-modal';
adminModal.innerHTML = `
  <div class="admin-panel" role="dialog" aria-modal="true" aria-label="Аккаунт редактора">
    <div class="admin-panel-head">
      <h2>Редактор</h2>
      <button class="admin-close" type="button" aria-label="Закрыть">×</button>
    </div>
    <div data-admin-content></div>
  </div>`;
document.body.appendChild(adminModal);

const adminContent = adminModal.querySelector('[data-admin-content]');
let accountButtons = document.querySelectorAll('[data-open-admin]');
const isAdmin = () => sessionStorage.getItem('sportAdminSession') === 'admin';

if (nav && !document.querySelector('[data-open-admin]')) {
  const accountButton = document.createElement('button');
  accountButton.className = 'account-button';
  accountButton.type = 'button';
  accountButton.dataset.openAdmin = '';
  accountButton.textContent = 'Войти';
  nav.appendChild(accountButton);
}
if (nav && !nav.querySelector('a[href*="news.html"]')) {
  const newsLink = document.createElement('a');
  newsLink.href = document.body.dataset.sport ? '../news.html' : 'news.html';
  newsLink.textContent = 'Новости';
  const accountLink = nav.querySelector('[data-open-admin]');
  nav.insertBefore(newsLink, accountLink || null);
}
accountButtons = document.querySelectorAll('[data-open-admin]');

document.querySelectorAll('[data-open-admin]').forEach(button => {
  button.addEventListener('click', () => {
    if (isAdmin()) renderAdmin();
    else renderLogin();
    adminModal.classList.add('open');
  });
});

adminModal.querySelector('.admin-close').addEventListener('click', closeAdmin);
adminModal.addEventListener('click', event => {
  if (event.target === adminModal) closeAdmin();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeAdmin();
});

function closeAdmin() {
  adminModal.classList.remove('open');
}

function updateAccountButtons() {
  accountButtons.forEach(button => {
    button.textContent = isAdmin() ? 'Админ' : 'Войти';
  });
}

function renderLogin() {
  adminContent.innerHTML = `
    <form class="admin-form" data-admin-login>
      <label>Логин<input name="login" autocomplete="username" required></label>
      <label>Пароль<input name="password" type="password" autocomplete="current-password" required></label>
      <div class="admin-error" data-admin-error></div>
      <button class="button primary" type="submit">Войти</button>
    </form>`;
  adminContent.querySelector('[data-admin-login]').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('login') === 'admin' && form.get('password') === 'admin') {
      sessionStorage.setItem('sportAdminSession', 'admin');
      updateAccountButtons();
      renderAdmin();
    } else {
      adminContent.querySelector('[data-admin-error]').textContent = 'Неверный логин или пароль.';
    }
  });
}

function renderAdmin() {
  const sports = [
    ['bodibuilding', 'Бодибилдинг'], ['boxing', 'Бокс'], ['fresstayl_wrestling', 'Вольная борьба'],
    ['gayds_+30', 'Фитнес 30+'], ['grbling', 'Грэпплинг'], ['greco-romanwrestling', 'Греко-римская борьба'],
    ['kik-boxing', 'Кикбоксинг'], ['MMA', 'MMA'], ['muay-thai', 'Муай тай'], ['taekwando', 'Таэквондо'],
    ['fitnes', 'Фитнес'], ['futball', 'Футбол'], ['basketball', 'Баскетбол']
  ];
  const todayKey = new Date().toISOString().slice(0, 10);
  const sportOptions = sports.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  adminContent.innerHTML = `
    <div class="admin-session"><strong>Редактор сайта · admin</strong><button class="admin-close" type="button" data-admin-logout>Выйти</button></div>
    <h3 class="admin-section-title">Опубликовать новость</h3>
    <form class="admin-form admin-tools" data-admin-article>
      <label>Заголовок<input name="title" maxlength="100" required placeholder="Заголовок статьи"></label>
      <label>Краткое описание<textarea name="summary" rows="2" maxlength="240" required placeholder="Короткий анонс новости"></textarea></label>
      <label>Текст статьи<textarea name="body" rows="5" required placeholder="Текст новости"></textarea></label>
      <label>Вид спорта
        <select name="sport"><option value="">Общая новость</option>${sportOptions}</select>
      </label>
      <label>Изображение<input name="image" type="file" accept="image/*" required></label>
      <div class="admin-error" data-article-error></div>
      <button class="button primary" type="submit">Опубликовать статью</button>
    </form>
    <h3 class="admin-section-title">Добавить турнир</h3>
    <form class="admin-form admin-tools" data-admin-tournament>
      <label>Название турнира<input name="title" maxlength="100" required placeholder="Название соревнования"></label>
      <label>Вид спорта<select name="sport" required>${sportOptions}</select></label>
      <div class="admin-grid">
        <label>Начало<input name="start" type="date" value="${todayKey}" required></label>
        <label>Окончание<input name="end" type="date" value="${todayKey}" required></label>
      </div>
      <label>Место проведения<input name="location" maxlength="140" required placeholder="Город, адрес или спорткомплекс"></label>
      <label>Описание<input name="description" maxlength="240" placeholder="Краткая информация о турнире"></label>
      <div class="admin-error" data-tournament-error></div>
      <button class="button primary" type="submit">Добавить в календарь</button>
    </form>
    ${window.calendarEditor ? `
      <h3 class="admin-section-title">Добавить тренировку</h3>
      <form class="admin-form admin-tools" data-admin-add>
        <div class="admin-grid">
          <label>Дата<input name="date" type="date" value="${window.calendarEditor.dateKey(window.calendarEditor.getSelectedDate())}" required></label>
          <label>Время<input name="time" type="time" value="18:00" required></label>
        </div>
        <label>Название занятия<input name="name" required placeholder="Например: Бокс"></label>
        <label>Вид спорта<select name="sport">${sportOptions}</select></label>
        <button class="button primary" type="submit">Добавить тренировку</button>
      </form>` : ''}
    <h3 class="admin-section-title">Мои публикации</h3>
    <div class="admin-record-list" data-admin-records></div>`;
  adminContent.querySelector('[data-admin-logout]').addEventListener('click', () => {
    sessionStorage.removeItem('sportAdminSession');
    updateAccountButtons();
    renderLogin();
  });

  const articleForm = adminContent.querySelector('[data-admin-article]');
  articleForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(articleForm);
    const file = form.get('image');
    const error = adminContent.querySelector('[data-article-error]');
    error.textContent = '';
    if (!file.size) {
      error.textContent = 'Выберите изображение для статьи.';
      return;
    }
    if (!file.type.startsWith('image/')) {
      error.textContent = 'Выберите файл изображения.';
      return;
    }
    let image;
    try {
      image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
        reader.readAsDataURL(file);
      });
    } catch (readError) {
      error.textContent = readError.message;
      return;
    }
    const articles = getStoredList('sportClubArticles');
    articles.unshift({
      id: `${Date.now()}`,
      title: form.get('title').trim(),
      summary: form.get('summary').trim(),
      body: form.get('body').trim(),
      sport: form.get('sport'),
      image,
      publishedAt: new Date().toISOString()
    });
    try {
      localStorage.setItem('sportClubArticles', JSON.stringify(articles));
      renderNews();
      renderAdmin();
    } catch (storageError) {
      error.textContent = 'Не удалось сохранить статью в хранилище браузера.';
    }
  });

  adminContent.querySelector('[data-admin-tournament]').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const start = form.get('start');
    const end = form.get('end');
    const error = adminContent.querySelector('[data-tournament-error]');
    error.textContent = '';
    if (end < start) {
      error.textContent = 'Дата окончания не может быть раньше даты начала.';
      return;
    }
    const tournament = {
      id: `${Date.now()}`,
      title: form.get('title').trim(),
      sport: form.get('sport'),
      start,
      end,
      location: form.get('location').trim(),
      description: form.get('description').trim()
    };
    const tournaments = getStoredList('sportClubTournaments');
    tournaments.push(tournament);
    try {
      localStorage.setItem('sportClubTournaments', JSON.stringify(tournaments));
    } catch {
      error.textContent = 'Не удалось сохранить турнир. Освободите место в хранилище браузера.';
      return;
    }
    window.calendarEditor?.focusTournament(tournament);
    renderAdmin();
  });

  const trainingForm = adminContent.querySelector('[data-admin-add]');
  trainingForm?.addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(trainingForm);
    window.calendarEditor?.addEvent(form.get('date'), {
      time: form.get('time'),
      name: form.get('name'),
      sport: form.get('sport')
    });
  });
  renderAdminRecords();
}

updateAccountButtons();

function getStoredList(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function getSportName(key) {
  const sports = {
    bodibuilding: 'Бодибилдинг', boxing: 'Бокс', fresstayl_wrestling: 'Вольная борьба',
    'gayds_+30': 'Фитнес 30+', grbling: 'Грэпплинг', 'greco-romanwrestling': 'Греко-римская борьба',
    'kik-boxing': 'Кикбоксинг', MMA: 'MMA', 'muay-thai': 'Муай тай', taekwando: 'Таэквондо',
    fitnes: 'Фитнес', futball: 'Футбол', basketball: 'Баскетбол'
  };
  return sports[key] || 'Новости клуба';
}

function renderNews() {
  const localArticles = getStoredList('sportClubArticles');
  const seenIds = new Set();
  const articles = [...publishedArticles, ...localArticles]
    .filter(article => {
      if (seenIds.has(article.id)) return false;
      seenIds.add(article.id);
      return true;
    })
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
  document.querySelectorAll('[data-news-list]').forEach(container => {
    const limit = Number(container.dataset.newsLimit) || articles.length;
    container.replaceChildren();
    if (!articles.length) {
      const empty = document.createElement('p');
      empty.className = 'news-empty';
      empty.textContent = 'Пока новостей нет. Редактор может добавить первую публикацию.';
      container.appendChild(empty);
      return;
    }

    articles.slice(0, limit).forEach(article => {
      const card = document.createElement('article');
      card.className = 'news-card';
      const imageInfo = typeof article.image === 'string'
        ? { url: article.image, alt: article.title }
        : article.image;
      if (imageInfo?.url) {
        const image = document.createElement('img');
        image.className = 'news-image';
        image.src = imageInfo.url;
        image.alt = imageInfo.alt || article.title;
        image.loading = 'lazy';
        card.appendChild(image);
        image.addEventListener('error', () => {
          image.remove();
          card.classList.add('news-no-image');
        }, { once: true });
        if (imageInfo.artist || imageInfo.license) {
          const credit = document.createElement('div');
          credit.className = 'image-credit';
          credit.append(document.createTextNode(`Фото: ${imageInfo.artist || 'Wikimedia Commons'} · `));
          if (imageInfo.sourceUrl) {
            const imageSource = document.createElement('a');
            imageSource.href = imageInfo.sourceUrl;
            imageSource.target = '_blank';
            imageSource.rel = 'noopener noreferrer';
            imageSource.textContent = 'страница файла';
            credit.append(imageSource, document.createTextNode(' · '));
          }
          if (imageInfo.licenseUrl) {
            const license = document.createElement('a');
            license.href = imageInfo.licenseUrl;
            license.target = '_blank';
            license.rel = 'noopener noreferrer';
            license.textContent = imageInfo.license || 'лицензия';
            credit.appendChild(license);
          } else {
            credit.appendChild(document.createTextNode(imageInfo.license || 'лицензия указана на странице файла'));
          }
          card.appendChild(credit);
        }
      } else {
        card.classList.add('news-no-image');
      }
      const content = document.createElement('div');
      content.className = 'news-card-body';
      const meta = document.createElement('div');
      meta.className = 'news-meta';
      const category = document.createElement('span');
      category.textContent = getSportName(article.sport);
      const date = document.createElement('time');
      date.textContent = article.publishedAt
        ? new Date(article.publishedAt).toLocaleDateString('ru-RU')
        : '';
      meta.append(category, date);
      const heading = document.createElement('h3');
      heading.textContent = article.title;
      const summary = document.createElement('p');
      summary.textContent = article.summary || article.body;
      content.append(meta, heading, summary);
      if (article.titleEn || article.summaryEn) {
        const english = document.createElement('div');
        english.className = 'news-english';
        english.lang = 'en';
        const englishTitle = document.createElement('h4');
        englishTitle.textContent = article.titleEn || 'English summary';
        const englishSummary = document.createElement('p');
        englishSummary.textContent = article.summaryEn || '';
        english.append(englishTitle, englishSummary);
        content.appendChild(english);
      }
      if (!container.dataset.newsLimit && article.body && article.body !== article.summary) {
        const body = document.createElement('p');
        body.className = 'news-body';
        body.textContent = article.body;
        content.appendChild(body);
      }
      if (article.sourceUrl) {
        const source = document.createElement('a');
        source.className = 'news-source';
        source.href = article.sourceUrl;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = `Источник: ${article.sourceName || 'первоисточник'}`;
        content.appendChild(source);
      }
      card.appendChild(content);
      container.appendChild(card);
    });
  });
}

let publishedArticles = [];
async function loadPublishedNews() {
  if (location.protocol === 'file:') return;
  const script = document.querySelector('script[src$="script.js"]');
  if (!script) return;
  const scriptUrl = new URL(script.getAttribute('src'), document.baseURI);
  const feedUrl = new URL('content/news.json', scriptUrl);
  try {
    const response = await fetch(feedUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error(`News feed returned HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('content/news.json must contain a JSON array.');
    publishedArticles = data;
    renderNews();
  } catch (error) {
    console.error('Could not load published news:', error);
    renderNews();
    document.querySelectorAll('[data-news-list]').forEach(container => {
      const message = document.createElement('p');
      message.className = 'news-empty news-error';
      message.textContent = 'Не удалось загрузить ленту новостей. Попробуйте обновить страницу.';
      container.prepend(message);
    });
  }
}

function renderAdminRecords() {
  const container = adminContent.querySelector('[data-admin-records]');
  if (!container) return;
  container.replaceChildren();
  const records = [
    ...getStoredList('sportClubArticles').map(item => ({ ...item, type: 'article', label: `Статья: ${item.title}` })),
    ...getStoredList('sportClubTournaments').map(item => ({ ...item, type: 'tournament', label: `Турнир: ${item.title}` }))
  ];
  if (!records.length) {
    const empty = document.createElement('p');
    empty.className = 'admin-hint';
    empty.textContent = 'Публикаций и турниров пока нет.';
    container.appendChild(empty);
    return;
  }
  records.forEach(record => {
    const row = document.createElement('div');
    row.className = 'admin-record';
    const label = document.createElement('span');
    label.textContent = record.label;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'schedule-delete';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Удалить: ${record.label}`);
    remove.addEventListener('click', () => {
      const key = record.type === 'article' ? 'sportClubArticles' : 'sportClubTournaments';
      localStorage.setItem(key, JSON.stringify(getStoredList(key).filter(item => item.id !== record.id)));
      renderNews();
      loadPublishedNews();
      window.calendarEditor?.renderCalendar();
      renderAdmin();
    });
    row.append(label, remove);
    container.appendChild(row);
  });
}

renderNews();

document.querySelectorAll('.sport-card img').forEach((image, index) => {
  const showArtwork = () => {
    const card = image.closest('.sport-card');
    if (!card || card.classList.contains('no-photo')) return;
    card.classList.add('no-photo');
    image.remove();
    const artwork = document.createElement('span');
    artwork.className = 'sport-art';
    artwork.setAttribute('aria-hidden', 'true');
    artwork.textContent = String(index + 1).padStart(2, '0');
    card.prepend(artwork);
  };
  image.addEventListener('error', showArtwork, { once: true });
  if (image.complete && image.naturalWidth === 0) showArtwork();
});

const detailConfig = {
  'bodibuilding': {
    title: 'Бодибилдинг',
    subtitle: 'СИЛА. ФОРМА. ДИСЦИПЛИНА.',
    text: 'Программа для развития силы, контроля над телом и уверенности. Тренировки адаптируются под ваш уровень и цели.',
    image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1400&q=88'
  },
  'boxing': { title: 'Бокс', subtitle: 'СКОРОСТЬ. ТЕХНИКА. ВОЛЯ.', text: 'Освойте стойку, работу рук и защиту в динамичной программе бокса для любого уровня.', image: 'https://images.unsplash.com/photo-1549719386-74dfcbcf81af?auto=format&fit=crop&w=1400&q=88' },
  'fresstayl_wrestling': { title: 'Вольная борьба', subtitle: 'БЫСТРОТА. СИЛА. ВЫНОСЛИВОСТЬ.', text: 'Развивайте атлетизм и тактическое мышление в одном из самых динамичных видов борьбы.', image: 'https://images.unsplash.com/photo-1555597673-b21d5c935865?auto=format&fit=crop&w=1400&q=88' },
  'gayds_+30': { title: 'Фитнес 30+', subtitle: 'ЗДОРОВЬЕ НАДОЛГО.', text: 'Безопасные и эффективные тренировки для поддержания силы, энергии и мобильности после 30 лет.', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1400&q=88' },
  'grbling': { title: 'Грэпплинг', subtitle: 'ТЕХНИКА. ПОЗИЦИЯ. КОНТРОЛЬ.', text: 'Учитесь контролировать соперника, выигрывать позиции и уверенно работать на мате.', image: 'https://images.unsplash.com/photo-1591117207239-425bf02f7c5e?auto=format&fit=crop&w=1400&q=88' },
  'greco-romanwrestling': { title: 'Греко-римская борьба', subtitle: 'СИЛА В КАЖДОМ ДВИЖЕНИИ.', text: 'Классическая борьба стоя, которая развивает взрывную силу, баланс и характер.', image: 'https://images.unsplash.com/photo-1555597408-26bc8e548a46?auto=format&fit=crop&w=1400&q=88' },
  'kik-boxing': { title: 'Кикбоксинг', subtitle: 'МОЩЬ И КООРДИНАЦИЯ.', text: 'Комбинируйте удары руками и ногами в интенсивной тренировке с акцентом на технику.', image: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?auto=format&fit=crop&w=1400&q=88' },
  'MMA': { title: 'MMA', subtitle: 'ВСЕ СТИЛИ В ОДНОМ.', text: 'Универсальная система боя: стойка, борьба, переходы и работа в партере.', image: 'https://images.unsplash.com/photo-1591117207239-425bf02f7c5e?auto=format&fit=crop&w=1400&q=88' },
  'muay-thai': { title: 'Муай тай', subtitle: 'ИСКУССТВО ВОСЬМИ РУК.', text: 'Тренировки тайского бокса развивают ударную технику, выносливость и внутренний фокус.', image: 'https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=1400&q=88' },
  'taekwando': { title: 'Таэквондо', subtitle: 'БЫСТРЫЕ УДАРЫ. ТОЧНАЯ ТЕХНИКА.', text: 'Развивайте гибкость, скорость и контроль через традиционные формы и спортивные спарринги.', image: 'https://images.unsplash.com/photo-1555597673-b21d5c935865?auto=format&fit=crop&w=1400&q=88' },
  'fitnes': { title: 'Фитнес', subtitle: 'ДВИЖЕНИЕ БЕЗ ГРАНИЦ.', text: 'Силовые и кардионаправленные тренировки для стройности, выносливости и хорошего настроения.', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1400&q=88' },
  'basketball': { title: 'Баскетбол', subtitle: 'ИГРА НА ОДНОЙ ВОЛНЕ.', text: 'Тренируйте дриблинг, бросок, скорость и командное взаимодействие на профессиональном уровне.', image: 'https://images.unsplash.com/photo-1546519638-68e1094984d5?auto=format&fit=crop&w=1400&q=88' },
  'futball': { title: 'Футбол', subtitle: 'СКОРОСТЬ НА ПОЛЕ.', text: 'От техники первого касания до тактики команды — тренируем уверенную игру на поле.', image: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1400&q=88' }
};

const pageKey = document.body.dataset.sport;
const config = detailConfig[pageKey];
if (config) {
  document.title = `${config.title} — SPORT CLUB`;
  document.querySelector('[data-detail-title]').textContent = config.title;
  document.querySelector('[data-detail-subtitle]').textContent = config.subtitle;
  document.querySelector('[data-detail-text]').textContent = config.text;
  document.querySelector('[data-detail-media]').style.backgroundImage = `url("${config.image}")`;
}

const calendarEl = document.querySelector('[data-calendar]');
if (calendarEl) {
  const grid = document.querySelector('[data-calendar-grid]');
  const title = document.querySelector('[data-calendar-title]');
  const sidebarDate = document.querySelector('[data-schedule-date]');
  const scheduleList = document.querySelector('[data-schedule-list]');
  const tournamentList = document.querySelector('[data-tournament-list]');
  const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  let schedule = JSON.parse(localStorage.getItem('sportClubSchedule') || 'null') || {
    '2026-12-14': [{ time: '09:00', name: 'Силовая тренировка', sport: 'bodibuilding' }, { time: '18:30', name: 'Бокс', sport: 'boxing' }],
    '2026-12-16': [{ time: '11:00', name: 'Баскетбол', sport: 'basketball' }, { time: '19:00', name: 'MMA', sport: 'MMA' }],
    '2026-12-19': [{ time: '10:30', name: 'Йога и восстановление', sport: 'fitnes' }],
    '2026-12-22': [{ time: '18:00', name: 'Футбол', sport: 'futball' }],
    '2026-12-25': [{ time: '12:00', name: 'Силовая тренировка', sport: 'bodibuilding' }]
  };
  let viewDate = new Date();
  viewDate.setDate(1);
  let selectedDate = new Date();
  let activeSport = 'all';

  const pad = value => String(value).padStart(2, '0');
  const dateKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const sameDate = (a, b) => dateKey(a) === dateKey(b);
  const getTournaments = () => getStoredList('sportClubTournaments');
  const tournamentIsVisible = (tournament, key) =>
    tournament.start <= key && tournament.end >= key && (activeSport === 'all' || tournament.sport === activeSport);

  function renderSchedule(date) {
    const items = (schedule[dateKey(date)] || []).filter(item => activeSport === 'all' || item.sport === activeSport);
    const key = dateKey(date);
    const tournaments = getTournaments().filter(item => tournamentIsVisible(item, key));
    sidebarDate.textContent = date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    scheduleList.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'schedule-empty';
      empty.textContent = 'На этот день тренировок не запланировано.';
      scheduleList.appendChild(empty);
    }
    items.forEach((item, index) => {
      const entry = document.createElement('div');
      entry.className = 'schedule-item';
      const name = document.createElement('strong');
      name.textContent = item.name;
      const time = document.createElement('span');
      time.textContent = `${item.time} · ${getSportName(item.sport)}`;
      entry.append(name, time);
      if (isAdmin()) {
        const remove = document.createElement('button');
        remove.className = 'schedule-delete';
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('aria-label', 'Удалить занятие');
        remove.addEventListener('click', () => {
        const key = dateKey(date);
        const realIndex = (schedule[key] || []).indexOf(item);
        if (realIndex >= 0) schedule[key].splice(realIndex, 1);
        if (!schedule[key].length) delete schedule[key];
        localStorage.setItem('sportClubSchedule', JSON.stringify(schedule));
        renderCalendar();
        });
        entry.appendChild(remove);
      }
      scheduleList.appendChild(entry);
    });

    if (tournamentList) {
      tournamentList.replaceChildren();
      if (!tournaments.length) {
        const empty = document.createElement('p');
        empty.className = 'schedule-empty';
        empty.textContent = 'На эту дату турниров нет.';
        tournamentList.appendChild(empty);
      }
      tournaments.forEach(tournament => {
        const entry = document.createElement('div');
        entry.className = 'tournament-item';
        const name = document.createElement('strong');
        name.textContent = tournament.title;
        const sport = document.createElement('span');
        sport.textContent = getSportName(tournament.sport);
        const location = document.createElement('span');
        location.textContent = tournament.location;
        const period = document.createElement('span');
        period.textContent = tournament.start === tournament.end
          ? tournament.start
          : `${tournament.start} — ${tournament.end}`;
        entry.append(name, sport, location, period);
        if (tournament.description) {
          const description = document.createElement('span');
          description.textContent = tournament.description;
          entry.appendChild(description);
        }
        tournamentList.appendChild(entry);
      });
    }
  }

  function renderCalendar() {
    title.textContent = `${monthNames[viewDate.getMonth()]} ${viewDate.getFullYear()}`;
    grid.innerHTML = '';
    const first = new Date(viewDate);
    const mondayOffset = (first.getDay() + 6) % 7;
    first.setDate(first.getDate() - mondayOffset);
    const today = new Date();

    for (let i = 0; i < 42; i += 1) {
      const date = new Date(first);
      date.setDate(first.getDate() + i);
      const key = dateKey(date);
      const events = (schedule[key] || []).filter(item => activeSport === 'all' || item.sport === activeSport);
      const tournaments = getTournaments().filter(item => tournamentIsVisible(item, key));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-day';
      if (date.getMonth() !== viewDate.getMonth()) button.classList.add('outside');
      if (sameDate(date, today)) button.classList.add('today');
      if (sameDate(date, selectedDate)) button.classList.add('selected');
      const dayNumber = document.createElement('span');
      dayNumber.className = 'day-number';
      dayNumber.textContent = date.getDate();
      button.appendChild(dayNumber);
      if (events.length) {
        const event = document.createElement('span');
        event.className = `day-event${events.length > 1 ? ' orange' : ''}`;
        event.textContent = `${events[0].time} · ${events[0].name}`;
        button.appendChild(event);
      }
      if (tournaments.length) {
        const marker = document.createElement('span');
        marker.className = 'tournament-marker';
        marker.textContent = `Турнир · ${tournaments[0].title}`;
        button.appendChild(marker);
      }
      button.addEventListener('click', () => {
        selectedDate = date;
        if (date.getMonth() !== viewDate.getMonth()) {
          viewDate = new Date(date);
          viewDate.setDate(1);
        }
        renderCalendar();
        renderSchedule(date);
      });
      grid.appendChild(button);
    }
    renderSchedule(selectedDate);
  }

  document.querySelector('[data-calendar-prev]').addEventListener('click', () => {
    viewDate.setMonth(viewDate.getMonth() - 1);
    renderCalendar();
  });
  document.querySelector('[data-calendar-next]').addEventListener('click', () => {
    viewDate.setMonth(viewDate.getMonth() + 1);
    renderCalendar();
  });
  document.querySelector('[data-calendar-today]').addEventListener('click', () => {
    const today = new Date();
    viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedDate = today;
    renderCalendar();
  });
  document.querySelectorAll('[data-sport-filter]').forEach(button => {
    button.addEventListener('click', () => {
      activeSport = button.dataset.sportFilter;
      document.querySelectorAll('[data-sport-filter]').forEach(item => item.classList.remove('active'));
      button.classList.add('active');
      renderCalendar();
    });
  });
  window.calendarEditor = {
    getSelectedDate: () => selectedDate,
    dateKey,
    renderCalendar,
    focusTournament: tournament => {
      selectedDate = new Date(`${tournament.start}T12:00:00`);
      viewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
      renderCalendar();
    },
    addEvent: (key, item) => {
      if (!schedule[key]) schedule[key] = [];
      schedule[key].push(item);
      localStorage.setItem('sportClubSchedule', JSON.stringify(schedule));
      selectedDate = new Date(`${key}T12:00:00`);
      viewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
      renderCalendar();
      closeAdmin();
    }
  };
  renderCalendar();
}
