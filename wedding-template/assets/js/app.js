/**
 * Renders the whole page out of `config.js`. No build step, no framework —
 * plain ES modules, so the folder can be served as-is.
 */

import { config } from './config.js';

/* ------------------------------------------------------------- helpers */

/** Reads a dotted path like 'couple.groom.name' out of an object. */
const get = (obj, path) =>
  path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj);

/** Makes an element with text and classes in one call. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const TRADITION_LABEL = {
  gujarati: 'Gujarati ritual',
  bengali: 'Bengali ritual',
  both: 'Both families',
};

/* --------------------------------------------------------------- bind */

/**
 * Fills every `[data-bind="path"]` element from the config. `data-bind-lang`
 * points at a second path holding a BCP-47 tag, so Gujarati and Bengali text
 * gets the right `lang` attribute (and therefore the right font).
 */
function bindText() {
  document.querySelectorAll('[data-bind]').forEach((node) => {
    const value = get(config, node.dataset.bind);
    if (value != null && value !== '') node.textContent = value;

    const langPath = node.dataset.bindLang;
    if (langPath) {
      const lang = get(config, langPath);
      if (lang) node.setAttribute('lang', lang);
    }
  });
}

/* ---------------------------------------------------------- countdown */

function renderCountdown() {
  const host = document.getElementById('countdown');
  if (!host) return;

  const target = new Date(config.weddingDate);
  if (Number.isNaN(target.getTime())) {
    host.remove();
    return;
  }

  const units = [
    ['Days', 86400000],
    ['Hours', 3600000],
    ['Minutes', 60000],
    ['Seconds', 1000],
  ];

  const tick = () => {
    let remaining = target.getTime() - Date.now();

    if (remaining <= 0) {
      host.replaceChildren(
        el('p', 'countdown__married', 'Married, at last — thank you for being there.')
      );
      window.clearInterval(timer);
      return;
    }

    const cells = units.map(([label, ms]) => {
      const value = Math.floor(remaining / ms);
      remaining -= value * ms;

      const cell = el('div', 'countdown__cell');
      cell.append(
        el('span', 'countdown__num', String(value).padStart(2, '0')),
        el('span', 'countdown__label', label)
      );
      return cell;
    });

    host.replaceChildren(...cells);
  };

  tick();
  const timer = window.setInterval(tick, 1000);
}

/* -------------------------------------------------------------- story */

function renderStory() {
  const host = document.getElementById('storyList');
  if (!host) return;

  host.replaceChildren(
    ...config.story.map((item) => {
      const li = el('li', 'reveal');
      li.append(
        el('p', 'timeline__date', item.date),
        el('h3', 'timeline__title', item.title),
        el('p', 'timeline__text', item.text)
      );
      return li;
    })
  );
}

/* ------------------------------------------------------------- events */

function eventCard(event) {
  const card = el('article', `event event--${event.tradition} reveal`);
  card.dataset.tradition = event.tradition;

  card.append(el('span', 'event__flag', TRADITION_LABEL[event.tradition] || 'Celebration'));
  card.append(el('h3', 'event__name', event.name));

  if (event.script) {
    const script = el('p', 'event__script', event.script);
    if (event.scriptLang) script.setAttribute('lang', event.scriptLang);
    card.append(script);
  }

  const meta = el('ul', 'event__meta');
  [
    ['When', event.date],
    ['Time', event.time],
    ['Where', event.venue],
    ['Wear', event.dress],
  ].forEach(([key, value]) => {
    if (!value) return;
    const li = document.createElement('li');
    li.append(el('span', 'event__key', key), el('span', 'event__val', value));
    meta.append(li);
  });
  card.append(meta);

  if (event.note) card.append(el('p', 'event__note', event.note));
  return card;
}

function renderEvents() {
  const host = document.getElementById('eventList');
  if (!host) return;

  host.replaceChildren(...config.events.map(eventCard));

  const tabs = Array.from(document.querySelectorAll('.tab'));
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.filter;

      tabs.forEach((other) => {
        const active = other === tab;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-selected', String(active));
      });

      host.querySelectorAll('.event').forEach((card) => {
        // 'both' events belong to each single-tradition view too.
        const tradition = card.dataset.tradition;
        const show =
          filter === 'all' ||
          tradition === filter ||
          (tradition === 'both' && filter !== 'all');
        card.classList.toggle('is-hidden', !show);
      });
    });
  });
}

/* ------------------------------------------------------------ gallery */

const PAISLEY =
  '<svg class="gallery__paisley" viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M24 44c11-4 16-12 16-21C40 13 33 6 24 6S8 13 8 23c0 6 4 11 10 11 5 0 8-3 8-7 0-3-2-5-5-5"/>' +
  '<path d="M24 12c-6 0-11 5-11 11"/></svg>';

function renderGallery() {
  const host = document.getElementById('galleryGrid');
  if (!host) return;

  host.replaceChildren(
    ...config.gallery.map((photo) => {
      const figure = el('figure', 'gallery__item reveal');

      if (photo.src) {
        const img = document.createElement('img');
        img.src = photo.src;
        img.alt = photo.alt || '';
        img.loading = 'lazy';
        img.decoding = 'async';
        figure.append(img);
      } else {
        // No photo dropped in yet — show a motif tile instead of a broken image.
        figure.classList.add('gallery__item--empty');
        figure.insertAdjacentHTML('beforeend', PAISLEY);
      }

      if (photo.caption) figure.append(el('figcaption', null, photo.caption));
      return figure;
    })
  );
}

/* ------------------------------------------------------------- travel */

function renderTravel() {
  const stays = document.getElementById('stayList');
  if (stays) {
    stays.replaceChildren(
      ...config.travel.stays.map((stay) => {
        const li = document.createElement('li');
        const name = el('span', 'stay__name');

        if (stay.link) {
          const link = el('a', null, stay.name);
          link.href = stay.link;
          link.rel = 'noopener noreferrer';
          link.target = '_blank';
          name.append(link);
        } else {
          name.textContent = stay.name;
        }

        li.append(name, el('span', 'stay__detail', stay.detail));
        return li;
      })
    );
  }

  const getting = document.getElementById('gettingList');
  if (getting) {
    getting.replaceChildren(
      ...config.travel.getting.map((line) => el('li', null, line))
    );
  }
}

/* ---------------------------------------------------------------- faq */

function renderFaq() {
  const host = document.getElementById('faqList');
  if (!host) return;

  host.replaceChildren(
    ...config.faq.map((item) => {
      const details = document.createElement('details');
      details.className = 'reveal';
      details.append(el('summary', null, item.q), el('p', null, item.a));
      return details;
    })
  );
}

/* ----------------------------------------------------------- contacts */

function renderContacts() {
  const host = document.getElementById('contactList');
  if (!host) return;

  host.replaceChildren(
    ...config.contacts.map((person) => {
      const li = document.createElement('li');
      li.append(
        el('span', 'contact__name', person.name),
        el('span', 'contact__role', person.role)
      );

      if (person.phone) {
        const link = el('a', null, person.phone);
        link.href = `tel:${person.phone.replace(/[^\d+]/g, '')}`;
        li.append(link);
      }
      return li;
    })
  );
}

/* --------------------------------------------------------------- rsvp */

function renderRsvp() {
  const checks = document.getElementById('rsvpEventChecks');
  if (checks) {
    checks.replaceChildren(
      ...config.events.map((event, i) => {
        const label = el('label', 'check');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.name = 'events';
        input.value = event.name;
        input.id = `rsvpEvent${i}`;
        label.append(input, el('span', null, `${event.name} — ${event.date}`));
        return label;
      })
    );
  }

  const form = document.getElementById('rsvpForm');
  const status = document.getElementById('rsvpStatus');
  if (!form || !status) return;

  const setStatus = (message, kind) => {
    status.textContent = message;
    status.className = `form__status${kind ? ` is-${kind}` : ''}`;
  };

  form.addEventListener('submit', async (submitEvent) => {
    submitEvent.preventDefault();

    // Mark whatever failed, so the message isn't the only signal.
    const required = ['rsvpName', 'rsvpEmail', 'rsvpAttending'].map((id) =>
      document.getElementById(id)
    );
    let firstBad = null;
    required.forEach((field) => {
      const ok = field.checkValidity() && field.value.trim() !== '';
      field.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstBad) firstBad = field;
    });

    if (firstBad) {
      setStatus('Name, email and whether you can make it, please.', 'error');
      firstBad.focus();
      return;
    }

    const data = new FormData(form);
    const events = data.getAll('events');

    if (!config.rsvp.endpoint) {
      // No form backend configured — hand the reply to the guest's mail client.
      const lines = [
        `Name: ${data.get('name')}`,
        `Email: ${data.get('email')}`,
        `Attending: ${data.get('attending')}`,
        `Party size: ${data.get('guests')}`,
        `Events: ${events.length ? events.join(', ') : '—'}`,
        `Meal: ${data.get('meal')}`,
        `Song request: ${data.get('song') || '—'}`,
        '',
        String(data.get('note') || ''),
      ];
      const subject = `RSVP — ${data.get('name')}`;
      window.location.href =
        `mailto:${config.rsvp.fallbackEmail}` +
        `?subject=${encodeURIComponent(subject)}` +
        `&body=${encodeURIComponent(lines.join('\n'))}`;
      setStatus('Opening your email app to send the RSVP…');
      return;
    }

    setStatus('Sending…');
    try {
      const response = await fetch(config.rsvp.endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      form.reset();
      setStatus('Thank you — your RSVP is in. We will be in touch.', 'done');
    } catch (error) {
      setStatus(
        `Could not send that (${error.message}). Please email ${config.rsvp.fallbackEmail} instead.`,
        'error'
      );
    }
  });
}

/* ------------------------------------------------------- nav & reveals */

function setupNav() {
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Close the mobile menu after a jump.
  links.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      links.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Underline the section currently in view.
  const anchors = new Map();
  links.querySelectorAll('a[href^="#"]').forEach((link) => {
    const section = document.querySelector(link.getAttribute('href'));
    if (section) anchors.set(section, link);
  });

  if (!('IntersectionObserver' in window) || anchors.size === 0) return;

  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        anchors.forEach((link) => link.classList.remove('is-current'));
        anchors.get(entry.target)?.classList.add('is-current');
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  anchors.forEach((_link, section) => spy.observe(section));
}

function setupReveals() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) return; // leave everything visible

  // Opting in from JS means a broken script can never hide the content.
  document.documentElement.classList.add('js-reveals');

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
  );
  items.forEach((item) => observer.observe(item));
}

/* --------------------------------------------------------------- boot */

function init() {
  bindText();
  renderCountdown();
  renderStory();
  renderEvents();
  renderGallery();
  renderTravel();
  renderFaq();
  renderContacts();
  renderRsvp();
  setupNav();
  setupReveals(); // after render, so generated .reveal nodes are observed
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
