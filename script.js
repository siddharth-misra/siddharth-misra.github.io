// ===== Auto-calculate experience from dates =====
// Months are counted inclusively (Jan 2013 to Nov 2026 = 13 yrs 11 mo), the way LinkedIn counts them.
const CAREER_START = { year: 2013, month: 1 };

function monthsSince(year, month) {
    const now = new Date();
    return (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month) + 1;
}

function formatDuration(totalMonths) {
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    const parts = [];
    if (years > 0) parts.push(years + (years === 1 ? ' yr' : ' yrs'));
    if (months > 0) parts.push(months + ' mo');
    return parts.join(' ') || '1 mo';
}

// Rounded to the nearest year (13 yrs 11 mo shows as 14).
const yearsExp = Math.round(monthsSince(CAREER_START.year, CAREER_START.month) / 12);

document.querySelectorAll('.years-exp').forEach((el) => {
    el.dataset.count = String(yearsExp);
    el.textContent = String(yearsExp);
});

document.querySelectorAll('[data-since]').forEach((el) => {
    const [year, month] = el.dataset.since.split('-').map(Number);
    el.textContent = formatDuration(monthsSince(year, month));
});

const themeToggle = document.getElementById('themeToggle');
const prefersReducedMotion = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const navBackdrop = document.getElementById('navBackdrop');
const sections = document.querySelectorAll('section[id]');
const fadeElements = document.querySelectorAll('.fade-up');
const counters = document.querySelectorAll('.stat-number');
const statsSection = document.querySelector('.hero-stats');

let savedTheme = null;

try {
    savedTheme = localStorage.getItem('theme');
} catch (error) {
    savedTheme = null;
}

function updateThemeToggleState(dark) {
    if (!themeToggle) {
        return;
    }

    const nextTheme = dark ? 'light' : 'dark';
    themeToggle.setAttribute('aria-label', `Switch to ${nextTheme} mode`);
    themeToggle.setAttribute('title', `Switch to ${nextTheme} mode`);
    themeToggle.setAttribute('aria-pressed', String(dark));
}

function setTheme(dark, persist = true) {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    updateThemeToggleState(dark);

    if (!persist) {
        return;
    }

    try {
        localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch (error) {
        // Ignore storage failures and keep the in-memory theme.
    }
}

// Light is the default; dark only when the visitor picked it with the toggle.
setTheme(savedTheme === 'dark', false);

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const nextDark = !isDark;
        savedTheme = nextDark ? 'dark' : 'light';
        setTheme(nextDark);
    });
}

function setMenuOpen(open, returnFocus = false) {
    if (!navToggle || !navLinks) {
        return;
    }

    navToggle.classList.toggle('active', open);
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);

    if (navBackdrop) {
        navBackdrop.classList.toggle('open', open);
    }

    if (open) {
        // Move focus into sidebar so screen readers announce it
        const firstLink = navLinks.querySelector('a');
        if (firstLink) {
            firstLink.focus();
        }
    } else if (returnFocus) {
        navToggle.focus();
    }
}

function updateNavScrollState() {
    if (!nav) {
        return;
    }

    nav.classList.toggle('scrolled', globalThis.scrollY > 50);
}

let navTicking = false;

function onScroll() {
    if (navTicking) {
        return;
    }

    navTicking = true;
    requestAnimationFrame(() => {
        updateNavScrollState();
        updateActiveNav();
        navTicking = false;
    });
}

if (nav) {
    globalThis.addEventListener('scroll', onScroll, { passive: true });
    updateNavScrollState();
}

if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
        const isOpen = navLinks.classList.contains('open');
        setMenuOpen(!isOpen);
    });

    if (navBackdrop) {
        navBackdrop.addEventListener('click', () => setMenuOpen(false));
    }

    navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            setMenuOpen(false);
        });
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navLinks.classList.contains('open')) {
            setMenuOpen(false, true);
        }
    });
}

function updateActiveNav() {
    if (!navLinks) {
        return;
    }

    const scrollY = globalThis.scrollY + 100;

    sections.forEach((section) => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute('id');
        const link = navLinks?.querySelector(`a[href="#${id}"]`);

        if (!link) {
            return;
        }

        link.classList.toggle('active', scrollY >= top && scrollY < top + height);
    });
}

updateActiveNav();

function revealAllFadeElements() {
    fadeElements.forEach((element) => element.classList.add('visible'));
}

if ('IntersectionObserver' in globalThis) {
    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    fadeElements.forEach((element) => revealObserver.observe(element));
} else {
    revealAllFadeElements();
}

function animateCounters() {
    counters.forEach((counter) => {
        const target = Number.parseInt(counter.getAttribute('data-count') || '0', 10);

        if (prefersReducedMotion.matches) {
            counter.textContent = String(target);
            return;
        }

        counter.textContent = '0';
        const duration = 1500;
        const start = performance.now();

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            counter.textContent = String(Math.round(eased * target));

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    });
}

if (statsSection && counters.length > 0) {
    if ('IntersectionObserver' in globalThis) {
        const statsObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounters();
                        statsObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.5 }
        );

        statsObserver.observe(statsSection);
    } else {
        animateCounters();
    }
}

// ===== Toast =====

const toast = document.getElementById('successToast');
const toastClose = document.getElementById('toastClose');
const toastProg = document.getElementById('toastProgress');
let toastTimer;

function showContactToast() {
    if (!toast || !toastProg) return;
    clearTimeout(toastTimer);
    toast.classList.remove('toast--hide');
    toast.classList.add('toast--show');
    toastProg.style.animationName = 'none';
    toastProg.style.animationName = 'toastProgress';
    toastProg.style.animationDuration = '5s';
    toastProg.style.animationTimingFunction = 'linear';
    toastProg.style.animationFillMode = 'forwards';
    toastTimer = setTimeout(dismissToast, 5000);
}

function dismissToast() {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.classList.replace('toast--show', 'toast--hide');
    toast.addEventListener('animationend', () => toast.classList.remove('toast--hide'), { once: true });
}

if (toastClose) {
    toastClose.addEventListener('click', dismissToast);
}

// ===== Contact Form =====

(function () {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const btn = document.getElementById('formSubmitBtn');
    const btnText = btn.querySelector('.form-submit-text');
    const successDiv = document.getElementById('formSuccess');
    const errorMsg = document.getElementById('formError');
    const sendAgain = document.getElementById('formSendAnother');
    const counter = document.getElementById('msg-counter');
    const textarea = document.getElementById('contact-message');

    // ── Character counter ──────────────────────────────────────────
    textarea.addEventListener('input', function () {
        const len = this.value.length;
        counter.textContent = len + ' / 1000';
        counter.classList.toggle('counter-warn', len > 900);
    });

    // ── Per-field validation messages ──────────────────────────────
    const validators = {
        'contact-name':    { el: null, errEl: null, msg: 'Please enter your name.' },
        'contact-email':   { el: null, errEl: null, msg: 'Please enter a valid email address.' },
        'contact-message': { el: null, errEl: null, msg: 'Please write a message.' },
    };

    Object.keys(validators).forEach(id => {
        const v = validators[id];
        v.el = document.getElementById(id);
        v.errEl = document.getElementById('err-' + id.replace('contact-', ''));
        v.el.addEventListener('blur', () => validateField(v));
        v.el.addEventListener('input', () => {
            if (v.el.closest('.form-group').classList.contains('has-error')) validateField(v);
        });
    });

    function validateField(v) {
        const ok = v.el.checkValidity();
        const group = v.el.closest('.form-group');
        group.classList.toggle('has-error', !ok);
        group.classList.toggle('is-valid', ok && v.el.value.trim() !== '');
        v.errEl.textContent = ok ? '' : v.msg;
    }

    function validateAll() {
        let allOk = true;
        Object.values(validators).forEach(v => {
            validateField(v);
            if (!v.el.checkValidity()) allOk = false;
        });
        return allOk;
    }

    // ── Submission ─────────────────────────────────────────────────
    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!validateAll()) return;

        btn.disabled = true;
        btn.classList.add('loading');
        btnText.textContent = 'Sending\u2026';
        errorMsg.hidden = true;

        try {
            const res = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            });
            if (res.ok) {
                form.hidden = true;
                successDiv.hidden = false;
                successDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                showContactToast();
            } else {
                errorMsg.hidden = false;
                btn.disabled = false;
                btn.classList.remove('loading');
                btnText.textContent = 'Send Message';
            }
        } catch (err) {
            console.error('Form submission error:', err);
            errorMsg.hidden = false;
            btn.disabled = false;
            btn.classList.remove('loading');
            btnText.textContent = 'Send Message';
        }
    });

    // ── Send another ───────────────────────────────────────────────
    sendAgain.addEventListener('click', function () {
        form.reset();
        form.hidden = false;
        successDiv.hidden = true;
        btn.disabled = false;
        btn.classList.remove('loading');
        btnText.textContent = 'Send Message';
        counter.textContent = '0 / 1000';
        Object.values(validators).forEach(v => {
            v.el.closest('.form-group').classList.remove('has-error', 'is-valid');
            v.errEl.textContent = '';
        });
        form.querySelector('#contact-name').focus();
    });
})();

// ===== On this page (table of contents) =====
const pageToc = document.getElementById('pageToc');
const tocToggle = document.getElementById('tocToggle');
const tocLinks = pageToc ? Array.from(pageToc.querySelectorAll('.toc-list a')) : [];
const tocTargets = tocLinks
    .map((link) => ({ link, target: document.getElementById(link.getAttribute('href').slice(1)) }))
    .filter((entry) => entry.target);

function setTocOpen(open) {
    if (!pageToc || !tocToggle) {
        return;
    }
    pageToc.classList.toggle('open', open);
    tocToggle.setAttribute('aria-expanded', String(open));
}

if (tocToggle) {
    tocToggle.addEventListener('click', (event) => {
        event.stopPropagation();
        setTocOpen(!pageToc.classList.contains('open'));
    });
    tocLinks.forEach((link) => link.addEventListener('click', () => setTocOpen(false)));
    document.addEventListener('click', (event) => {
        if (!pageToc.contains(event.target)) {
            setTocOpen(false);
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && pageToc.classList.contains('open')) {
            setTocOpen(false);
            tocToggle.focus();
        }
    });
}

function updateTocActive() {
    if (tocTargets.length === 0) {
        return;
    }
    const line = globalThis.scrollY + 140;
    let current = tocTargets[0];
    tocTargets.forEach((entry) => {
        if (entry.target.getBoundingClientRect().top + globalThis.scrollY <= line) {
            current = entry;
        }
    });
    tocLinks.forEach((link) => link.classList.remove('active', 'active-parent'));
    current.link.classList.add('active');
    const parentItem = current.link.closest('ol')?.closest('li');
    parentItem?.querySelector(':scope > a')?.classList.add('active-parent');
}

let tocTicking = false;
globalThis.addEventListener('scroll', () => {
    if (!tocTicking) {
        tocTicking = true;
        requestAnimationFrame(() => {
            updateTocActive();
            tocTicking = false;
        });
    }
}, { passive: true });
updateTocActive();
