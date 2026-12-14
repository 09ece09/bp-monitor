/**
 * iPhone-style bottom tab bar (mobile only).
 * Rendered once into <body> and updated with the active page on every header render.
 */
const ICONS = {
  home: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1v-9.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    </svg>`,
  analytics: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 19.5h16M7 16v-4M12 16V7M17 16v-6.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    </svg>`,
  history: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2"/>
      <path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  add: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
  settings: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle cx="15" cy="7" r="2" stroke="currentColor" stroke-width="2"/>
      <circle cx="9" cy="12" r="2" stroke="currentColor" stroke-width="2"/>
      <circle cx="17" cy="17" r="2" stroke="currentColor" stroke-width="2"/>
    </svg>`,
};

const ITEMS = [
  { key: 'home', label: 'Home', href: './index.html' },
  { key: 'analytics', label: 'Analytics', href: './analytics.html' },
  { key: 'add', label: 'Add', href: './add-reading.html', isPrimary: true },
  { key: 'history', label: 'History', href: './history.html' },
  { key: 'settings', label: 'Settings', href: './settings.html' },
];

/**
 * Hides the bottom tab bar while the on-screen keyboard is open
 * (Android Chrome & iPhone) so it never covers form inputs.
 */
let keyboardWatchAttached = false;

function isTextField(el) {
  if (!el) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  return !['button', 'submit', 'reset', 'checkbox', 'radio'].includes(el.type);
}

function attachKeyboardWatch() {
  if (keyboardWatchAttached) return;
  keyboardWatchAttached = true;

  document.addEventListener('focusin', (event) => {
    if (isTextField(event.target)) {
      document.body.classList.add('keyboard-open');
    }
  });

  document.addEventListener('focusout', (event) => {
    if (!isTextField(event.target)) return;
    setTimeout(() => {
      if (!isTextField(document.activeElement)) {
        document.body.classList.remove('keyboard-open');
      }
    }, 60);
  });
}

export function renderBottomNav(activePage = '') {
  attachKeyboardWatch();

  let nav = document.getElementById('bottom-nav');
  if (!nav) {
    nav = document.createElement('nav');
    nav.id = 'bottom-nav';
    nav.className = 'bottom-nav';
    nav.setAttribute('aria-label', 'Main navigation');
    document.body.appendChild(nav);
  }

  nav.innerHTML = ITEMS.map((item) => {
    const classes = [
      'bottom-nav-item',
      item.isPrimary ? 'bottom-nav-add' : '',
      activePage === item.key ? 'active' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return `
      <a href="${item.href}" class="${classes}" ${activePage === item.key ? 'aria-current="page"' : ''}>
        <span class="bottom-nav-icon">${ICONS[item.key]}</span>
        <span class="bottom-nav-label">${item.label}</span>
      </a>
    `;
  }).join('');
}
