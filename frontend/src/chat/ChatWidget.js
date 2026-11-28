/**
 * ChatWidget.js — SafePath FAQ Chatbot (Hierarchical 3-Level Navigator)
 *
 * Level 1: Main menu — 5 categories
 * Level 2: Subquestions — 4-5 per category
 * Level 3: Answer display with back navigation
 * Support: Customer support form
 *
 * No WebLLM. No AI. No GPU. Pure structured FAQ navigation.
 */

import { FAQ_CATEGORIES } from './faqData.js';
import { submitSupportRequest } from './ChatController.js';

// ─── Navigation state ─────────────────────────────────────────────────────────
// view: 'menu' | 'subquestions' | 'answer' | 'support'
let currentView      = 'menu';
let currentCategory  = null;   // FAQ_CATEGORIES entry
let currentQuestion  = null;   // question object inside category
let isOpen           = false;
let chatHistory      = [];     // { type: 'q'|'a'|'nav', text, html }

// ─── DOM refs ─────────────────────────────────────────────────────────────────
let windowEl, messagesEl, navAreaEl, headerTitleEl, backBtn, menuBtn;

// ─── Mount (called once from main.js) ─────────────────────────────────────────
export function mount() {
    injectHTML();
    cacheRefs();
    bindEvents();
}

// ─── Shell HTML (FAB + window frame only — content rendered dynamically) ───────
function injectHTML() {
    const el = document.createElement('div');
    el.id = 'sp-chat-root';
    el.innerHTML = `
        <button id="sp-chat-fab" class="sp-chat-fab" title="SafePath Help" aria-label="Open Help Chat">
            <i class="fa-solid fa-comments"></i>
        </button>

        <div id="sp-chat-window" class="sp-chat-window" style="display:none" role="dialog" aria-label="SafePath Help">

            <!-- Header -->
            <div class="sp-chat-header">
                <div class="sp-chat-header-left">
                    <button id="sp-back-btn" class="sp-nav-btn sp-back-btn" title="Back" style="display:none">
                        <i class="fa-solid fa-arrow-left"></i>
                    </button>
                    <div class="sp-chat-avatar">
                        <i class="fa-solid fa-shield-halved"></i>
                    </div>
                    <div class="sp-chat-title-group">
                        <span class="sp-chat-title">SafePath Help</span>
                        <span id="sp-header-subtitle" class="sp-chat-subtitle">How can we help you?</span>
                    </div>
                </div>
                <div class="sp-chat-header-right">
                    <button id="sp-menu-btn" class="sp-nav-btn" title="Main Menu" style="display:none">
                        <i class="fa-solid fa-house"></i>
                    </button>
                    <button id="sp-chat-close" class="sp-nav-btn" title="Close">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>

            <!-- Chat history (scrollable) -->
            <div id="sp-chat-messages" class="sp-chat-messages" aria-live="polite"></div>

            <!-- Interactive navigation area (rendered per view) -->
            <div id="sp-nav-area" class="sp-nav-area"></div>

        </div>
    `;
    document.body.appendChild(el);
}

function cacheRefs() {
    windowEl       = document.getElementById('sp-chat-window');
    messagesEl     = document.getElementById('sp-chat-messages');
    navAreaEl      = document.getElementById('sp-nav-area');
    headerTitleEl  = document.getElementById('sp-header-subtitle');
    backBtn        = document.getElementById('sp-back-btn');
    menuBtn        = document.getElementById('sp-menu-btn');
}

function bindEvents() {
    document.getElementById('sp-chat-fab').addEventListener('click', toggleChat);
    document.getElementById('sp-chat-close').addEventListener('click', toggleChat);
    backBtn.addEventListener('click', onBack);
    menuBtn.addEventListener('click', goToMenu);
}

// ─── Open / Close ─────────────────────────────────────────────────────────────
function toggleChat() {
    isOpen = !isOpen;
    windowEl.style.display = isOpen ? 'flex' : 'none';
    if (isOpen && currentView === 'menu' && chatHistory.length === 0) {
        goToMenu();
    }
}

// ─── Back navigation ──────────────────────────────────────────────────────────
function onBack() {
    if (currentView === 'subquestions') {
        goToMenu();
    } else if (currentView === 'answer') {
        goToSubquestions(currentCategory);
    } else if (currentView === 'support') {
        goToMenu();
    }
}

// ─── LEVEL 1: Main Menu ───────────────────────────────────────────────────────
function goToMenu() {
    currentView     = 'menu';
    currentCategory = null;
    currentQuestion = null;

    setHeader('How can we help you?', false, false);

    navAreaEl.innerHTML = `
        <div class="sp-menu-intro">
            <p>Select a topic to get started:</p>
        </div>
        <div class="sp-btn-list" id="sp-menu-list"></div>
        <div class="sp-support-row">
            <button class="sp-support-link" id="sp-support-btn">
                <i class="fa-solid fa-headset"></i>
                Contact Customer Support
            </button>
        </div>
    `;

    const list = document.getElementById('sp-menu-list');
    FAQ_CATEGORIES.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'sp-menu-item';
        btn.innerHTML = `
            <span class="sp-menu-item-icon"><i class="fa-solid ${cat.icon}"></i></span>
            <span class="sp-menu-item-text">${cat.title}</span>
            <i class="fa-solid fa-chevron-right sp-menu-chevron"></i>
        `;
        btn.addEventListener('click', () => goToSubquestions(cat));
        list.appendChild(btn);
    });

    document.getElementById('sp-support-btn').addEventListener('click', goToSupport);

    animateNavArea();
}

// ─── LEVEL 2: Subquestions ────────────────────────────────────────────────────
function goToSubquestions(category) {
    currentView     = 'subquestions';
    currentCategory = category;
    currentQuestion = null;

    setHeader(category.title, true, true);

    navAreaEl.innerHTML = `
        <div class="sp-section-label">
            <i class="fa-solid ${category.icon}"></i>
            <span>${category.title}</span>
        </div>
        <div class="sp-btn-list" id="sp-sub-list"></div>
        <div class="sp-support-row">
            <button class="sp-support-link" id="sp-support-btn-sub">
                <i class="fa-solid fa-headset"></i>
                Contact Customer Support
            </button>
        </div>
    `;

    const list = document.getElementById('sp-sub-list');
    category.questions.forEach(q => {
        const btn = document.createElement('button');
        btn.className = 'sp-sub-item';
        btn.innerHTML = `
            <i class="fa-solid fa-circle-question sp-sub-icon"></i>
            <span>${q.q}</span>
        `;
        btn.addEventListener('click', () => showAnswer(category, q));
        list.appendChild(btn);
    });

    document.getElementById('sp-support-btn-sub').addEventListener('click', goToSupport);

    animateNavArea();
}

// ─── LEVEL 3: Answer ─────────────────────────────────────────────────────────
function showAnswer(category, question) {
    currentView     = 'answer';
    currentQuestion = question;

    setHeader(category.title, true, true);

    // Push to chat history
    addHistoryBubble('question', question.q);
    addHistoryBubble('answer', question.a);
    renderHistory();

    // Nav area: back options + support link
    navAreaEl.innerHTML = `
        <div class="sp-answer-actions">
            <button class="sp-action-btn sp-action-back-sub" id="sp-btn-back-sub">
                <i class="fa-solid fa-arrow-left"></i>
                Back to: ${category.title}
            </button>
            <button class="sp-action-btn sp-action-menu" id="sp-btn-menu-ans">
                <i class="fa-solid fa-house"></i>
                Main Menu
            </button>
        </div>
        <div class="sp-support-row">
            <button class="sp-support-link" id="sp-support-btn-ans">
                <i class="fa-solid fa-headset"></i>
                Contact Customer Support
            </button>
        </div>
    `;

    document.getElementById('sp-btn-back-sub').addEventListener('click', () => goToSubquestions(category));
    document.getElementById('sp-btn-menu-ans').addEventListener('click', goToMenu);
    document.getElementById('sp-support-btn-ans').addEventListener('click', goToSupport);

    animateNavArea();
    scrollHistory();
}

// ─── Customer Support Form ────────────────────────────────────────────────────
function goToSupport() {
    currentView = 'support';
    setHeader('Customer Support', true, true);

    navAreaEl.innerHTML = `
        <div class="sp-support-form-wrap">
            <p class="sp-support-desc">
                Fill in the form below and we'll respond within 24 hours.
            </p>
            <form id="sp-support-form" class="sp-support-form" novalidate>
                <input  type="text"  id="sp-sup-name"    class="sp-form-input" placeholder="Full Name *" maxlength="80" autocomplete="name">
                <input  type="email" id="sp-sup-email"   class="sp-form-input" placeholder="Email Address *" maxlength="120" autocomplete="email">
                <input  type="text"  id="sp-sup-subject" class="sp-form-input" placeholder="Subject *" maxlength="120">
                <textarea            id="sp-sup-desc"    class="sp-form-textarea" placeholder="Describe your issue *" rows="3" maxlength="1000"></textarea>
                <div id="sp-form-error" class="sp-form-error" style="display:none"></div>
                <div id="sp-form-success" class="sp-form-success" style="display:none"></div>
                <button type="submit" id="sp-sup-submit" class="sp-submit-btn">
                    <i class="fa-solid fa-paper-plane"></i>
                    Submit Request
                </button>
            </form>
        </div>
    `;

    document.getElementById('sp-support-form').addEventListener('submit', onSupportSubmit);
    animateNavArea();
}

async function onSupportSubmit(e) {
    e.preventDefault();

    const name        = document.getElementById('sp-sup-name').value;
    const email       = document.getElementById('sp-sup-email').value;
    const subject     = document.getElementById('sp-sup-subject').value;
    const description = document.getElementById('sp-sup-desc').value;
    const errorEl     = document.getElementById('sp-form-error');
    const successEl   = document.getElementById('sp-form-success');
    const submitBtn   = document.getElementById('sp-sup-submit');

    errorEl.style.display   = 'none';
    successEl.style.display = 'none';

    // Disable button during submission
    submitBtn.disabled   = true;
    submitBtn.innerHTML  = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

    const result = await submitSupportRequest({ name, email, subject, description });

    submitBtn.disabled  = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Request';

    if (result.ok) {
        successEl.style.display = 'block';
        successEl.innerHTML = `
            <i class="fa-solid fa-circle-check"></i>
            Request submitted! Ticket ID: <strong>${result.ticketId}</strong><br>
            ${result.message}
        `;
        // Clear form fields
        ['sp-sup-name','sp-sup-email','sp-sup-subject','sp-sup-desc']
            .forEach(id => { document.getElementById(id).value = ''; });
    } else {
        errorEl.style.display   = 'block';
        errorEl.textContent     = result.message;
    }
}

// ─── Header helper ────────────────────────────────────────────────────────────
function setHeader(subtitle, showBack, showMenu) {
    if (headerTitleEl) headerTitleEl.textContent = subtitle;
    if (backBtn) backBtn.style.display = showBack ? 'flex' : 'none';
    if (menuBtn) menuBtn.style.display = showMenu ? 'flex' : 'none';
}

// ─── Chat history bubbles ─────────────────────────────────────────────────────
function addHistoryBubble(type, text) {
    chatHistory.push({ type, text });
}

function renderHistory() {
    if (!messagesEl) return;
    messagesEl.innerHTML = '';
    chatHistory.forEach(item => {
        const wrapper = document.createElement('div');
        wrapper.className = item.type === 'question'
            ? 'sp-msg sp-msg-user'
            : 'sp-msg sp-msg-assistant';

        const bubble = document.createElement('div');
        bubble.className = 'sp-bubble';

        if (item.type === 'answer') {
            bubble.innerHTML = formatAnswer(item.text);
        } else {
            bubble.textContent = item.text;
        }

        wrapper.appendChild(bubble);
        messagesEl.appendChild(wrapper);
    });
}

// Convert \n and bullet chars into readable HTML
function formatAnswer(text) {
    if (!text) return '';
    return text
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/^[•] (.+)$/gm, '<li>$1</li>')
        .replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        .replace(/^(.+)$/s, '<p>$1</p>');
}

function scrollHistory() {
    if (messagesEl) messagesEl.scrollTop = messagesEl.scrollHeight;
}

// ─── Slide-in animation ───────────────────────────────────────────────────────
function animateNavArea() {
    if (!navAreaEl) return;
    navAreaEl.classList.remove('sp-nav-slide-in');
    // Force reflow to restart animation
    void navAreaEl.offsetWidth;
    navAreaEl.classList.add('sp-nav-slide-in');
}
