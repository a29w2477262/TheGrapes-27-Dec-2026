(function () {
  const STATE_KEY = 'tgi_support_widget_state_v2';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgIcon(paths, size = 16) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of paths) {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function isMobilePath() {
    return window.location.pathname.toLowerCase().includes('-mobile');
  }

  function getLang() {
    return window.TGI_I18N?.getLang?.() === 'ur' ? 'ur' : 'en';
  }

  function loadWidgetState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        mode: ['float', 'aside', 'full'].includes(parsed.mode) ? parsed.mode : 'float',
        hiddenToHeader: Boolean(parsed.hiddenToHeader),
        asideWidth: Number.isFinite(parsed.asideWidth) ? Math.max(360, Math.min(960, parsed.asideWidth)) : 500,
        floatPos: parsed.floatPos && Number.isFinite(parsed.floatPos.left) && Number.isFinite(parsed.floatPos.top)
          ? { left: parsed.floatPos.left, top: parsed.floatPos.top }
          : null,
        topicsExpanded: Boolean(parsed.topicsExpanded)
      };
    } catch {
      return { mode: 'float', hiddenToHeader: false, asideWidth: 500, floatPos: null, topicsExpanded: false };
    }
  }

  function saveWidgetState(state) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  async function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(new Error('Could not read file.'));
      r.readAsDataURL(file);
    });
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  async function initSupportWidget() {
    if (document.getElementById('tgiSupportLauncher')) return;
    if (!window.TGIApi) return;

    let widgetCfg = null;
    let currentUser = null;
    try {
      const [cfgRes, meRes] = await Promise.all([
        window.TGIApi.getSupportWidgetConfig(),
        window.TGIApi.me().catch(() => null)
      ]);
      widgetCfg = cfgRes?.data || null;
      currentUser = meRes?.data?.user || null;
    } catch {
      return;
    }

    const uiState = loadWidgetState();
    let isOpen = false;
    let topicsExpanded = uiState.topicsExpanded;

    // ── ROOT CONTAINER & PANEL ──────────────────────────────────────────────
    const root = document.createElement('div');
    root.id = 'tgiSupportLauncher';
    root.className = 'fixed bottom-5 right-5 z-[9950] flex items-center gap-2';

    const panel = el(
      'aside',
      'hidden fixed z-[9960] bg-white border border-[#D4D0C8] shadow-2xl overflow-hidden flex-col text-[#18181B]'
    );
    panel.id = 'tgiSupportWidgetPanel';
    panel.setAttribute('aria-label', 'The Grapes Support Desk');
    panel.style.boxShadow = '0 24px 60px rgba(20, 33, 61, 0.22), 0 4px 16px rgba(20, 33, 61, 0.12)';

    // Resize handle on left edge when docked as right-side aside
    const resizeHandle = el(
      'div',
      'hidden absolute top-0 left-0 bottom-0 w-2 cursor-ew-resize z-20 hover:bg-[#B43F71]/25 transition-colors'
    );
    resizeHandle.title = 'Drag to resize support panel width';
    panel.appendChild(resizeHandle);

    // ── PROFESSIONAL HEADER (DRAGGABLE IN FLOAT MODE) ───────────────────────
    const head = el('div', 'bg-[#14213D] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 select-none');

    const headLeft = el('div', 'flex items-center gap-2.5 min-w-0 flex-1');
    headLeft.style.touchAction = 'none';

    const dragGrip = el('span', 'text-white/55 hover:text-white shrink-0 flex items-center');
    dragGrip.appendChild(svgIcon(['M9 6h.01', 'M9 12h.01', 'M9 18h.01', 'M15 6h.01', 'M15 12h.01', 'M15 18h.01'], 16));

    const headAvatar = el('span', 'w-8 h-8 rounded-lg bg-[#15803D] flex items-center justify-center shrink-0 border border-white/20');
    headAvatar.appendChild(svgIcon(['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'], 16));

    const headTitle = el('div', 'flex flex-col min-w-0');
    headTitle.appendChild(el('span', 'font-["Archivo",sans-serif] text-[14px] font-bold leading-tight truncate', 'The Grapes Support Desk'));
    const statusRow = el('div', 'flex items-center gap-1.5 text-[11px] text-white/80 leading-tight mt-0.5 truncate');
    const liveDot = el('span', 'w-1.5 h-1.5 rounded-full bg-[#4ADE80] shrink-0');
    const statusLine = el(
      'span',
      'truncate',
      widgetCfg?.whatsapp?.whatsapp_support_available
        ? 'Online • Bot, Live Chat & WhatsApp'
        : '24/7 Smart Bot & Ticket Desk'
    );
    statusRow.append(liveDot, statusLine);
    headTitle.appendChild(statusRow);
    headLeft.append(dragGrip, headAvatar, headTitle);

    // Header action controls: Aside / Full / Hide / Close
    const headActions = el('div', 'flex items-center gap-1 shrink-0');

    function makeHeaderBtn(title, paths, textLabel) {
      const b = el(
        'button',
        'inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer'
      );
      b.type = 'button';
      b.title = title;
      b.setAttribute('aria-label', title);
      b.appendChild(svgIcon(paths, 14));
      if (textLabel) {
        const t = el('span', 'hidden sm:inline', textLabel);
        b.appendChild(t);
      }
      return b;
    }

    const asideBtn = makeHeaderBtn(
      'Dock full-height on right side',
      ['M3 3h18v18H3z', 'M14 3v18'],
      'Aside'
    );
    const fullBtn = makeHeaderBtn(
      'Expand to full screen',
      ['M15 3h6v6', 'M9 21H3v-6', 'M21 3l-7 7', 'M3 21l7-7'],
      ''
    );
    const hideBtn = makeHeaderBtn(
      'Hide support button next to language switcher',
      ['M18 12H6'],
      'Hide'
    );
    const closeBtn = makeHeaderBtn(
      'Minimize support desk',
      ['M18 6L6 18', 'M6 6l12 12'],
      ''
    );

    headActions.append(asideBtn, fullBtn, hideBtn, closeBtn);
    head.append(headLeft, headActions);
    panel.appendChild(head);

    // ── TAB STRIP ───────────────────────────────────────────────────────────
    const tabRow = el('div', 'grid grid-cols-4 border-b border-[#E4E2DC] bg-[#FAF9F6] text-[12px] font-semibold shrink-0');
    const tabs = [
      { id: 'bot', label: 'Chatbot' },
      { id: 'chat', label: 'Live Chat' },
      { id: 'wa', label: 'WhatsApp' },
      { id: 'ticket', label: 'Ticket' }
    ];
    const tabBtns = {};
    const tabViews = {};
    const bodyWrap = el('div', 'flex-1 min-h-0 overflow-hidden flex flex-col bg-white');

    function switchTab(activeId) {
      for (const t of tabs) {
        const isOn = t.id === activeId;
        tabBtns[t.id].className = isOn
          ? 'py-2.5 px-2 text-center bg-white text-[#14213D] border-b-2 border-[#B43F71] font-bold transition-colors cursor-pointer'
          : 'py-2.5 px-2 text-center text-[#52525B] hover:bg-white/70 hover:text-[#14213D] transition-colors cursor-pointer';
        tabViews[t.id].classList.toggle('hidden', !isOn);
        tabViews[t.id].classList.toggle('flex', isOn);
      }
      if (activeId === 'chat' && currentUser && isOpen) {
        loadWidgetLiveChat();
      }
    }

    for (const t of tabs) {
      const btn = el('button', '', t.label);
      btn.type = 'button';
      btn.addEventListener('click', () => switchTab(t.id));
      tabBtns[t.id] = btn;
      tabRow.appendChild(btn);
    }
    panel.appendChild(tabRow);
    panel.appendChild(bodyWrap);

    // ── TAB 1: BILINGUAL EN/UR CHATBOT ──────────────────────────────────────
    const botView = el('div', 'flex-1 min-h-0 flex flex-col p-4 gap-3');
    const botTop = el('div', 'flex items-center justify-between gap-2 text-[12px] shrink-0');
    botTop.appendChild(el('span', 'text-[#52525B] font-medium truncate', 'Instant Smart Bot (EN / اردو)'));
    const botTopRight = el('div', 'flex items-center gap-1.5 shrink-0');

    const topicsToggleBtn = el(
      'button',
      'px-2.5 py-1 rounded-md border border-[#D4D0C8] bg-[#FAF9F6] hover:bg-[#ECE8DF] text-[#14213D] text-[11px] font-semibold cursor-pointer',
      topicsExpanded ? 'Hide Topics' : 'Topics'
    );
    topicsToggleBtn.type = 'button';

    const botLangBtn = el(
      'button',
      'px-2.5 py-1 rounded-md bg-[#B43F71] hover:opacity-95 text-white text-[11px] font-semibold cursor-pointer',
      getLang() === 'ur' ? 'English' : 'اردو میں جواب'
    );
    botLangBtn.type = 'button';
    let botLang = getLang();
    botLangBtn.addEventListener('click', () => {
      botLang = botLang === 'ur' ? 'en' : 'ur';
      botLangBtn.textContent = botLang === 'ur' ? 'English' : 'اردو میں جواب';
      renderBotTopics();
    });
    botTopRight.append(topicsToggleBtn, botLangBtn);
    botTop.appendChild(botTopRight);

    // Spacious primary reading area — takes almost the entire panel height
    const botMessages = el('div', 'flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 pr-1.5');
    botMessages.style.overscrollBehavior = 'contain';

    // Compact horizontal strip by default so it never crowds messages; expandable on click
    const botTopicsWrap = el('div', 'shrink-0 pt-2 border-t border-[#E4E2DC] flex gap-1.5');
    function applyTopicsLayout() {
      if (topicsExpanded) {
        botTopicsWrap.className = 'shrink-0 pt-2 border-t border-[#E4E2DC] flex flex-wrap gap-1.5 max-h-36 overflow-y-auto';
        topicsToggleBtn.textContent = 'Hide Topics';
      } else {
        botTopicsWrap.className = 'shrink-0 pt-2 border-t border-[#E4E2DC] flex items-center gap-1.5 overflow-x-auto pb-1';
        topicsToggleBtn.textContent = 'All Topics';
      }
    }
    applyTopicsLayout();
    topicsToggleBtn.addEventListener('click', () => {
      topicsExpanded = !topicsExpanded;
      uiState.topicsExpanded = topicsExpanded;
      saveWidgetState(uiState);
      applyTopicsLayout();
    });

    function appendBotBubble(text, isUser, actionObj, escalations) {
      const box = el(
        'div',
        isUser
          ? 'self-end max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2.5 bg-[#14213D] text-white text-[13.5px] leading-relaxed shadow-sm'
          : 'self-start max-w-[92%] rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-[#F4F2EE] border border-[#E6E2DA] text-[#18181B] text-[13.5px] flex flex-col gap-2'
      );
      if (botLang === 'ur' && !isUser) box.setAttribute('dir', 'rtl');
      box.appendChild(el('div', 'whitespace-pre-line leading-relaxed', text));
      if (!isUser && actionObj && actionObj.url) {
        const link = el('a', 'inline-flex self-start items-center gap-1 px-3 py-1.5 rounded-md bg-[#14213D] text-white text-[12px] font-semibold hover:opacity-95', actionObj.label || 'Open Guide');
        link.href = actionObj.url;
        box.appendChild(link);
      }
      if (!isUser && escalations) {
        const escRow = el('div', 'flex flex-wrap gap-1.5 pt-1');
        const liveBtn = el('button', 'px-2.5 py-1 rounded-md bg-[#B43F71] text-white text-[11px] font-semibold cursor-pointer', botLang === 'ur' ? 'لائیو چیٹ' : 'Live Chat');
        liveBtn.type = 'button';
        liveBtn.addEventListener('click', () => switchTab('chat'));
        const tktBtn = el('button', 'px-2.5 py-1 rounded-md border border-[#D4D0C8] bg-white text-[#14213D] text-[11px] font-semibold cursor-pointer', botLang === 'ur' ? 'سپورٹ ٹکٹ' : 'Create Ticket');
        tktBtn.type = 'button';
        tktBtn.addEventListener('click', () => switchTab('ticket'));
        escRow.append(liveBtn, tktBtn);
        if (escalations.whatsapp_url) {
          const waA = el('a', 'px-2.5 py-1 rounded-md bg-[#15803D] text-white text-[11px] font-semibold', 'WhatsApp');
          waA.href = escalations.whatsapp_url;
          waA.target = '_blank';
          waA.rel = 'noopener noreferrer';
          escRow.appendChild(waA);
        }
        box.appendChild(escRow);
      }
      botMessages.appendChild(box);
      botMessages.scrollTop = botMessages.scrollHeight;
    }

    function appendRecoveryForm() {
      const box = el('form', 'self-start w-[96%] rounded-xl p-3.5 bg-white border border-[#14213D]/25 text-[#18181B] text-[13px] flex flex-col gap-2.5 shadow-sm');
      if (botLang === 'ur') box.setAttribute('dir', 'rtl');
      box.appendChild(el('div', 'font-bold text-[#14213D]', botLang === 'ur' ? 'ایڈمن کو پاس ورڈ ریکوری ٹکٹ بھیجیں' : 'Open Password Recovery Ticket to Admin'));

      const fName = el('input', 'px-3 py-2 rounded-md border border-[#D4D0C8] text-[13px]');
      fName.type = 'text';
      fName.required = true;
      fName.placeholder = botLang === 'ur' ? 'آپ کا پورا نام *' : 'Your Full Name *';

      const fId = el('input', 'px-3 py-2 rounded-md border border-[#D4D0C8] text-[13px]');
      fId.type = 'text';
      fId.required = true;
      fId.placeholder = botLang === 'ur' ? 'رجسٹرڈ ای میل یا اسٹیٹک آئی ڈی *' : 'Registered Email or Static ID *';

      const fPhone = el('input', 'px-3 py-2 rounded-md border border-[#D4D0C8] text-[13px]');
      fPhone.type = 'text';
      fPhone.placeholder = botLang === 'ur' ? 'فون / واٹس ایپ نمبر (اختیاری)' : 'Phone / WhatsApp (optional)';

      const fNote = el('textarea', 'px-3 py-2 rounded-md border border-[#D4D0C8] text-[13px]');
      fNote.rows = 2;
      fNote.placeholder = botLang === 'ur' ? 'اضافی تفصیل (اختیاری)' : 'Optional note for Admin...';

      const fBtn = el('button', 'py-2 rounded-md bg-[#B43F71] text-white font-semibold text-[13px] cursor-pointer', botLang === 'ur' ? 'ریکوری ٹکٹ جمع کروائیں' : 'Submit Recovery Ticket');
      fBtn.type = 'submit';
      const fStatus = el('div', 'hidden text-[12px] font-semibold');

      box.append(fName, fId, fPhone, fNote, fBtn, fStatus);
      box.addEventListener('submit', async (e) => {
        e.preventDefault();
        fBtn.disabled = true;
        try {
          const out = await window.TGIApi.openPasswordRecoveryTicket({
            full_name: fName.value.trim(),
            email_or_id: fId.value.trim(),
            phone: fPhone.value.trim(),
            note: fNote.value.trim()
          });
          fStatus.textContent = out.message;
          fStatus.className = 'text-[12px] font-semibold text-green-700';
          box.reset();
        } catch (err) {
          fStatus.textContent = err.message || 'Unable to submit recovery ticket.';
          fStatus.className = 'text-[12px] font-semibold text-red-700';
        } finally {
          fBtn.disabled = false;
        }
      });

      botMessages.appendChild(box);
      botMessages.scrollTop = botMessages.scrollHeight;
    }

    appendBotBubble(
      botLang === 'ur'
        ? 'السلام علیکم! میں کورسز اور فیس، ایجنٹ کمیشن کے اصول، سائن اپ طریقہ کار اور پاس ورڈ ریکوری ٹکٹ میں آپ کی مدد کر سکتا ہوں۔ سیکیورٹی کی وجہ سے مجھے ایڈمن یا کسی طالب علم کی نجی معلومات تک رسائی حاصل نہیں ہے۔'
        : 'Assalam-o-Alaikum! I can help you with Courses & Pricing, Agent Commission rates, How to Sign Up, and opening a Password Recovery Ticket to Admin. For privacy, I have no access to Admin or Student account details.',
      false
    );

    async function askBot({ message = '', topicKey = '' }) {
      if (message) appendBotBubble(message, true);
      try {
        const res = await window.TGIApi.askChatbot({ message, topic_key: topicKey, language: botLang });
        const d = res?.data || {};
        appendBotBubble(d.reply || 'Please ask about courses, agent commission, signup, or password recovery.', false, d.action, d.escalations);
        if (d.open_recovery_form) {
          appendRecoveryForm();
        }
      } catch (err) {
        appendBotBubble(err.message || 'Unable to query chatbot.', false);
      }
    }

    function renderBotTopics() {
      clear(botTopicsWrap);
      const liveShortcuts = [
        { q: botLang === 'ur' ? 'تمام کورسز کی فہرست' : 'all courses', label: botLang === 'ur' ? 'تمام کورسز' : 'All Courses' },
        { q: botLang === 'ur' ? 'ایجنٹ کمیشن' : 'agent commission', label: botLang === 'ur' ? 'ایجنٹ کمیشن' : 'Agent Commission' },
        { q: botLang === 'ur' ? 'سائن اپ طریقہ کار' : 'how to signup', label: botLang === 'ur' ? 'سائن اپ' : 'How to Sign Up' },
        { topicKey: 'password_recovery', label: botLang === 'ur' ? 'پاس ورڈ ریکوری' : 'Recover Password' }
      ];
      for (const sc of liveShortcuts) {
        const chip = el('button', 'shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-full bg-[#14213D]/10 hover:bg-[#14213D]/20 border border-[#14213D]/20 text-[11.5px] text-[#14213D] font-semibold cursor-pointer transition-colors', sc.label);
        chip.type = 'button';
        chip.addEventListener('click', () => {
          if (sc.topicKey) {
            appendBotBubble(sc.label, true);
            askBot({ topicKey: sc.topicKey });
          } else {
            askBot({ message: sc.q });
          }
        });
        botTopicsWrap.appendChild(chip);
      }
      const topics = widgetCfg?.chatbot?.topics || [];
      for (const tp of topics.slice(0, 8)) {
        const chip = el('button', 'shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-full bg-[#FAF9F6] hover:bg-[#ECE8DF] border border-[#D4D0C8] text-[11.5px] text-[#14213D] cursor-pointer transition-colors', botLang === 'ur' ? (tp.question_ur || tp.topic_key) : (tp.topic_key.replace(/_/g, ' ')));
        chip.type = 'button';
        chip.title = botLang === 'ur' ? tp.question_ur : tp.question_en;
        chip.addEventListener('click', () => {
          appendBotBubble(botLang === 'ur' ? tp.question_ur : tp.question_en, true);
          askBot({ topicKey: tp.topic_key });
        });
        botTopicsWrap.appendChild(chip);
      }
    }
    renderBotTopics();

    const botForm = el('form', 'flex gap-2 pt-2 border-t border-[#E4E2DC] shrink-0');
    const botInput = el('input', 'flex-1 px-3 py-2.5 rounded-lg border border-[#D4D0C8] focus:border-[#14213D] focus:outline-none text-[13.5px]');
    botInput.type = 'text';
    botInput.placeholder = 'Ask about courses, commission, signup...';
    const botSend = el('button', 'px-4 py-2.5 rounded-lg bg-[#14213D] hover:opacity-95 text-white text-[13px] font-semibold cursor-pointer shrink-0', 'Ask');
    botSend.type = 'submit';
    botForm.append(botInput, botSend);
    botForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = botInput.value.trim();
      if (!q) return;
      botInput.value = '';
      askBot({ message: q });
    });

    botView.append(botTop, botMessages, botTopicsWrap, botForm);
    tabViews.bot = botView;

    // ── TAB 2: LIVE CHAT WITH PERSISTENCE & WEBSOCKET/SSE ───────────────────
    const chatView = el('div', 'hidden flex-1 min-h-0 flex-col p-4 gap-2.5');
    let activeConv = null;

    async function loadWidgetLiveChat() {
      clear(chatView);
      if (!currentUser) {
        chatView.appendChild(el('div', 'p-4 rounded-xl bg-[#FAF9F6] border border-[#E4E2DC] text-[13.5px] leading-relaxed text-[#18181B]', 'Sign in with your Student, Agent, Faculty, or Admin account to start a real-time persisted live chat with Institute Support.'));
        const loginA = el('a', 'self-start px-4 py-2 rounded-lg bg-[#14213D] text-white text-[13px] font-semibold hover:opacity-95', 'Sign In for Live Chat');
        loginA.href = isMobilePath() ? '/login-mobile/LoginMobile.html' : '/login/Login.html';
        chatView.appendChild(loginA);
        return;
      }

      if (currentUser.role === 'ADMIN') {
        chatView.appendChild(el('div', 'p-4 rounded-xl bg-[#FAF9F6] border border-[#E4E2DC] text-[13.5px] leading-relaxed', 'Manage all Student, Agent & Faculty live chat conversations in the SuperAdmin Live Chat Desk.'));
        const admBtn = el('a', 'self-start px-4 py-2 rounded-lg bg-[#B43F71] text-white text-[13px] font-semibold hover:opacity-95', 'Open Admin Live Chat Desk');
        admBtn.href = isMobilePath() ? '/admin-dashboard-mobile/AdminDashboardMobile.html#live_chat' : '/admin-dashboard/AdminDashboard.html#live_chat';
        chatView.appendChild(admBtn);
        return;
      }

      const topInfo = el('div', 'flex items-center justify-between text-[12px] text-[#52525B] shrink-0');
      topInfo.appendChild(el('span', 'font-semibold text-[#14213D]', widgetCfg?.live_chat?.support_online ? 'Advisor Online' : 'Support Queue Active'));
      const convertBtn = el('button', 'px-2.5 py-1 rounded-md border border-[#D4D0C8] bg-[#FAF9F6] text-[11px] font-semibold text-[#14213D] cursor-pointer hover:bg-[#ECE8DF]', 'Convert to Ticket');
      convertBtn.type = 'button';
      topInfo.appendChild(convertBtn);

      const msgBox = el('div', 'flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 p-3 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6]');
      const typingLine = el('div', 'hidden text-[12px] italic text-[#B43F71] shrink-0');
      const form = el('form', 'flex flex-col gap-2 shrink-0');
      const inputRow = el('div', 'flex gap-2');
      const txtInput = el('input', 'flex-1 px-3 py-2 rounded-lg border border-[#D4D0C8] focus:border-[#14213D] focus:outline-none text-[13.5px]');
      txtInput.type = 'text';
      txtInput.placeholder = 'Message Institute Support...';
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.jpg,.jpeg,.png,.webp,.pdf';
      fileInput.className = 'text-[11px] w-48';
      const sendBtn = el('button', 'px-4 py-2 rounded-lg bg-[#14213D] text-white text-[13px] font-semibold shrink-0 cursor-pointer', 'Send');
      sendBtn.type = 'submit';
      inputRow.append(txtInput, sendBtn);
      form.append(inputRow, fileInput);
      chatView.append(topInfo, msgBox, typingLine, form);

      async function refreshMessages() {
        if (!activeConv) return;
        const mRes = await window.TGIApi.getChatMessages(activeConv.id);
        activeConv = mRes.data.conversation;
        const msgs = mRes.data.messages || [];
        clear(msgBox);
        if (!msgs.length) {
          msgBox.appendChild(el('div', 'text-[13px] text-[#52525B]', 'Start typing below — our support team sees your message immediately.'));
        }
        for (const m of msgs) {
          const mine = m.sender_user_id === currentUser.id;
          const b = el('div', mine ? 'self-end max-w-[85%] px-3 py-2 rounded-xl bg-[#14213D] text-white text-[13.5px] leading-relaxed' : 'self-start max-w-[85%] px-3 py-2 rounded-xl bg-white border border-[#E4E2DC] text-[#18181B] text-[13.5px] leading-relaxed');
          b.appendChild(el('div', 'text-[10.5px] opacity-75 font-semibold mb-0.5', `${m.sender_name} • ${new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`));
          b.appendChild(el('div', 'whitespace-pre-line', m.body));
          if (m.attachment_url) {
            const a = el('a', 'underline text-[12px] block mt-1', m.attachment_name || 'View Attachment');
            a.href = m.attachment_url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            b.appendChild(a);
          }
          msgBox.appendChild(b);
        }
        msgBox.scrollTop = msgBox.scrollHeight;
        window.TGIApi.markChatRead(activeConv.id).catch(() => {});
      }

      try {
        const listRes = await window.TGIApi.getChatConversations();
        const openConv = (listRes.data?.conversations || []).find((c) => ['OPEN', 'ASSIGNED'].includes(c.status));
        if (openConv) {
          activeConv = openConv;
        } else {
          const cr = await window.TGIApi.createChatConversation({ subject: 'Quick Support Live Chat', category: 'GENERAL' });
          activeConv = cr.data.conversation;
        }
        window.TGIRealtime?.joinChatRoom(activeConv.id);
        await refreshMessages();
      } catch (err) {
        msgBox.appendChild(el('div', 'text-[13px] text-red-700', err.message));
      }

      txtInput.addEventListener('input', () => {
        if (activeConv) window.TGIRealtime?.sendTyping(activeConv.id, Boolean(txtInput.value.trim()));
      });

      convertBtn.addEventListener('click', async () => {
        if (!activeConv) return;
        try {
          const out = await window.TGIApi.convertChatToTicket(activeConv.id, {});
          typingLine.textContent = out.message;
          typingLine.classList.remove('hidden');
          await refreshMessages();
        } catch (err) {
          typingLine.textContent = err.message;
          typingLine.classList.remove('hidden');
        }
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!activeConv) return;
        const msgText = txtInput.value.trim();
        const file = fileInput.files?.[0] || null;
        if (!msgText && !file) return;
        sendBtn.disabled = true;
        try {
          let attachment_url = '';
          let attachment_name = '';
          if (file) {
            const b64 = await readFileAsDataUrl(file);
            const up = await window.TGIApi.uploadChatAttachment(file.name, b64);
            attachment_url = up.data.file_url;
            attachment_name = up.data.file_name;
          }
          await window.TGIApi.sendChatMessage(activeConv.id, {
            message: msgText,
            attachment_url,
            attachment_name,
            reopen: true
          });
          txtInput.value = '';
          fileInput.value = '';
          window.TGIRealtime?.sendTyping(activeConv.id, false);
          await refreshMessages();
        } catch (err) {
          typingLine.textContent = err.message;
          typingLine.classList.remove('hidden');
        } finally {
          sendBtn.disabled = false;
        }
      });

      const unsubMsg = window.TGIRealtime?.on('chat:message', (p) => {
        if (activeConv && Number(p?.conversation_id || p?.message?.conversation_id) === activeConv.id) {
          refreshMessages().catch(() => {});
        }
      });
      const unsubType = window.TGIRealtime?.on('chat:typing', (p) => {
        if (activeConv && Number(p?.conversation_id) === activeConv.id && p.user_id !== currentUser.id) {
          typingLine.textContent = `${p.full_name} is typing...`;
          typingLine.classList.toggle('hidden', !p.is_typing);
        }
      });
      chatView.dataset.wired = '1';
      void unsubMsg;
      void unsubType;
    }

    tabViews.chat = chatView;

    // ── TAB 3: WHATSAPP SUPPORT INTEGRATION ─────────────────────────────────
    const waView = el('div', 'hidden flex-1 min-h-0 flex-col p-5 gap-3.5 overflow-y-auto');
    const wa = widgetCfg?.whatsapp || {};
    waView.appendChild(el('div', 'px-3 py-1 self-start rounded-full text-[12px] font-semibold ' + (wa.whatsapp_support_available ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'), wa.whatsapp_support_available ? 'WhatsApp Advisors Available' : 'After-Hours — Leave a Message'));
    waView.appendChild(el('div', 'font-semibold text-[15px] text-[#14213D] leading-snug', wa.whatsapp_welcome_message || 'Welcome to The Grapes Institute WhatsApp Support.'));
    waView.appendChild(el('div', 'text-[13px] text-[#52525B]', `Support Number: ${wa.whatsapp_display || '+923309996272'}${wa.whatsapp_business_hours ? ' • ' + wa.whatsapp_business_hours : ''}`));
    const waMsgInput = el('textarea', 'w-full p-3 rounded-lg border border-[#D4D0C8] focus:border-[#15803D] focus:outline-none text-[13.5px]');
    waMsgInput.rows = 4;
    waMsgInput.value = wa.whatsapp_default_message || 'Assalam-o-Alaikum! I need help with The Grapes Institute.';
    const waLink = el('a', 'w-full py-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-center font-semibold text-[14px] shadow-sm transition-colors', 'Start Chat on WhatsApp');
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    const syncWaHref = () => {
      const digits = wa.whatsapp_number || '923309996272';
      waLink.href = `https://wa.me/${digits}?text=${encodeURIComponent(waMsgInput.value.trim() || wa.whatsapp_default_message || '')}`;
    };
    syncWaHref();
    waMsgInput.addEventListener('input', syncWaHref);
    waView.append(waMsgInput, waLink);
    tabViews.wa = waView;

    // ── TAB 4: QUICK TICKET ESCALATION ──────────────────────────────────────
    const tktView = el('div', 'hidden flex-1 min-h-0 flex-col p-5 gap-3 overflow-y-auto');
    if (currentUser) {
      tktView.appendChild(el('div', 'font-semibold text-[15px] text-[#14213D]', 'Open Formal Support Ticket'));
      const tktForm = el('form', 'flex flex-col gap-3');
      const tSub = el('input', 'px-3 py-2.5 rounded-lg border border-[#D4D0C8] text-[13.5px]');
      tSub.placeholder = 'Ticket Subject *';
      tSub.required = true;
      const tCat = document.createElement('select');
      tCat.className = 'px-3 py-2.5 rounded-lg border border-[#D4D0C8] text-[13.5px] bg-white';
      ['GENERAL', 'FEES_CREDITS', 'ADMISSIONS', 'TECHNICAL', 'BATCH_SCHEDULE'].forEach((c) => {
        const o = document.createElement('option');
        o.value = c;
        o.textContent = c;
        tCat.appendChild(o);
      });
      const tBody = el('textarea', 'px-3 py-2.5 rounded-lg border border-[#D4D0C8] text-[13.5px]');
      tBody.rows = 5;
      tBody.placeholder = 'Describe your issue or payment query...';
      tBody.required = true;
      const tBtn = el('button', 'py-2.5 rounded-lg bg-[#14213D] hover:opacity-95 text-white text-[13.5px] font-semibold cursor-pointer', 'Submit Support Ticket');
      tBtn.type = 'submit';
      const tMsg = el('div', 'hidden text-[13px] font-semibold');
      tktForm.append(tSub, tCat, tBody, tBtn, tMsg);
      tktForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        tBtn.disabled = true;
        try {
          const out = await window.TGIApi.createTicket({
            subject: tSub.value.trim(),
            category: tCat.value,
            priority: 'HIGH',
            message: tBody.value.trim()
          });
          tMsg.textContent = out.message;
          tMsg.className = 'text-[13px] font-semibold text-green-700';
          tktForm.reset();
        } catch (err) {
          tMsg.textContent = err.message;
          tMsg.className = 'text-[13px] font-semibold text-red-700';
        } finally {
          tBtn.disabled = false;
        }
      });
      tktView.appendChild(tktForm);
    } else {
      tktView.appendChild(el('div', 'text-[13.5px] leading-relaxed text-[#52525B]', 'Guests can submit an inquiry on our Contact Desk or sign in to track formal Support Tickets.'));
      const contactA = el('a', 'self-start px-4 py-2.5 rounded-lg bg-[#14213D] text-white text-[13px] font-semibold hover:opacity-95', 'Open Contact & FAQ Desk');
      contactA.href = isMobilePath() ? '/resources-faq-contact-mobile/ResourcesFaqContactMobile.html' : '/resources-faq-contact/ResourcesFaqContact.html';
      tktView.appendChild(contactA);
    }
    tabViews.ticket = tktView;

    bodyWrap.append(botView, chatView, waView, tktView);
    switchTab('bot');

    // ── FLOATING LAUNCHER (WITH QUICK HIDE BUTTON) ──────────────────────────
    const launcherBtn = el(
      'button',
      'flex items-center gap-2 px-4 py-3 rounded-full bg-[#15803D] hover:bg-[#166534] text-white shadow-xl font-["Archivo",sans-serif] text-[13px] font-bold border-2 border-white cursor-pointer transition-all'
    );
    launcherBtn.type = 'button';
    const dot = el('span', 'w-2.5 h-2.5 rounded-full bg-[#86EFAC] inline-block shrink-0');
    const lbl = el('span', '', 'Help • Chat & WhatsApp');
    launcherBtn.append(dot, lbl);

    const launcherHideBtn = el(
      'button',
      'w-8 h-8 rounded-full bg-[#14213D] hover:bg-[#1f3159] text-white shadow-lg border border-white/80 flex items-center justify-center cursor-pointer transition-colors'
    );
    launcherHideBtn.type = 'button';
    launcherHideBtn.title = 'Hide support button next to language switcher';
    launcherHideBtn.setAttribute('aria-label', 'Hide support button');
    launcherHideBtn.appendChild(svgIcon(['M18 6L6 18', 'M6 6l12 12'], 14));

    // ── HEADER-DOCKED BUTTON (PLACED TO THE LEFT OF LANGUAGE CHANGE BUTTON) ─
    const headerDockBtn = el(
      'button',
      'hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#15803D] hover:bg-[#166534] text-white font-label text-[12px] font-semibold shadow-sm cursor-pointer shrink-0 whitespace-nowrap transition-colors'
    );
    headerDockBtn.id = 'tgiSupportHeaderBtn';
    headerDockBtn.type = 'button';
    headerDockBtn.title = 'Open The Grapes Support Desk';
    headerDockBtn.setAttribute('aria-label', 'Open The Grapes Support Desk');
    const dockDot = el('span', 'w-2 h-2 rounded-full bg-[#86EFAC] shrink-0');
    const dockIcon = svgIcon(['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'], 14);
    const dockText = el('span', 'hidden sm:inline', 'Support');
    headerDockBtn.append(dockDot, dockIcon, dockText);

    function mountHeaderDockButton() {
      const langBtn = document.querySelector('#langToggleBtn, [data-lang-toggle]');
      if (langBtn && langBtn.parentNode) {
        if (headerDockBtn.parentNode !== langBtn.parentNode || headerDockBtn.nextSibling !== langBtn) {
          langBtn.parentNode.insertBefore(headerDockBtn, langBtn);
        }
        headerDockBtn.style.position = '';
        headerDockBtn.style.top = '';
        headerDockBtn.style.right = '';
        headerDockBtn.style.zIndex = '';
      } else if (!headerDockBtn.parentNode) {
        headerDockBtn.style.position = 'fixed';
        headerDockBtn.style.top = '12px';
        headerDockBtn.style.right = '12px';
        headerDockBtn.style.zIndex = '9955';
        document.body.appendChild(headerDockBtn);
      }
    }
    mountHeaderDockButton();

    // ── LAYOUT ENGINE (FLOAT / RIGHT ASIDE / FULL / HIDDEN) ─────────────────
    function applyPanelLayout() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isFloat = uiState.mode === 'float';
      const isAside = uiState.mode === 'aside';
      const isFull = uiState.mode === 'full';

      resizeHandle.classList.toggle('hidden', !isAside || vw < 640);
      headLeft.classList.toggle('cursor-move', isFloat);
      dragGrip.classList.toggle('hidden', !isFloat);

      asideBtn.classList.toggle('bg-[#B43F71]', isAside);
      asideBtn.classList.toggle('bg-white/10', !isAside);
      asideBtn.title = isAside ? 'Switch to floating window' : 'Dock full-height on right side';

      fullBtn.classList.toggle('bg-[#B43F71]', isFull);
      fullBtn.classList.toggle('bg-white/10', !isFull);
      fullBtn.title = isFull ? 'Exit full screen' : 'Expand to full screen';

      if (isFull) {
        panel.style.left = '0px';
        panel.style.top = '0px';
        panel.style.right = '0px';
        panel.style.bottom = '0px';
        panel.style.width = '100vw';
        panel.style.height = '100vh';
        panel.style.maxWidth = '100vw';
        panel.style.maxHeight = '100vh';
        panel.style.borderRadius = '0px';
        panel.style.borderWidth = '0px';
      } else if (isAside) {
        const w = vw < 640 ? vw : clamp(uiState.asideWidth, 360, Math.max(360, vw - 48));
        panel.style.left = 'auto';
        panel.style.top = '0px';
        panel.style.right = '0px';
        panel.style.bottom = '0px';
        panel.style.width = `${w}px`;
        panel.style.height = '100vh';
        panel.style.maxWidth = '100vw';
        panel.style.maxHeight = '100vh';
        panel.style.borderRadius = vw < 640 ? '0px' : '12px 0 0 12px';
        panel.style.borderWidth = vw < 640 ? '0px' : '0 0 0 1px';
      } else {
        const w = Math.min(460, vw - 24);
        const h = Math.min(650, vh - 40);
        panel.style.width = `${w}px`;
        panel.style.height = `${h}px`;
        panel.style.maxWidth = 'calc(100vw - 16px)';
        panel.style.maxHeight = 'calc(100vh - 24px)';
        panel.style.borderRadius = '16px';
        panel.style.borderWidth = '1px';

        if (uiState.floatPos) {
          const left = clamp(uiState.floatPos.left, 8, Math.max(8, vw - w - 8));
          const top = clamp(uiState.floatPos.top, 8, Math.max(8, vh - h - 8));
          panel.style.left = `${left}px`;
          panel.style.top = `${top}px`;
          panel.style.right = 'auto';
          panel.style.bottom = 'auto';
        } else {
          panel.style.left = 'auto';
          panel.style.top = 'auto';
          panel.style.right = '20px';
          panel.style.bottom = '20px';
        }
      }
    }

    function syncVisibility() {
      panel.classList.toggle('hidden', !isOpen);
      panel.classList.toggle('flex', isOpen);

      if (isOpen) {
        // Hide bottom-right floating pill while panel is open so nothing overlaps reading area
        root.classList.add('hidden');
        root.classList.remove('flex');
        headerDockBtn.classList.toggle('hidden', !uiState.hiddenToHeader);
      } else if (uiState.hiddenToHeader) {
        root.classList.add('hidden');
        root.classList.remove('flex');
        mountHeaderDockButton();
        headerDockBtn.classList.remove('hidden');
      } else {
        root.classList.remove('hidden');
        root.classList.add('flex');
        headerDockBtn.classList.add('hidden');
      }
    }

    function openPanel(tabId) {
      isOpen = true;
      applyPanelLayout();
      syncVisibility();
      if (tabId) switchTab(tabId);
      else if (currentUser && !tabViews.chat.classList.contains('hidden')) loadWidgetLiveChat();
    }

    function minimizePanel() {
      isOpen = false;
      syncVisibility();
    }

    function hideToHeader() {
      isOpen = false;
      uiState.hiddenToHeader = true;
      saveWidgetState(uiState);
      syncVisibility();
    }

    function toggleAside() {
      uiState.mode = uiState.mode === 'aside' ? 'float' : 'aside';
      saveWidgetState(uiState);
      applyPanelLayout();
    }

    function toggleFull() {
      uiState.mode = uiState.mode === 'full' ? 'aside' : 'full';
      saveWidgetState(uiState);
      applyPanelLayout();
    }

    // ── DRAG SUPPORT (FLOAT MODE HEADER) ────────────────────────────────────
    let dragCtx = null;
    headLeft.addEventListener('pointerdown', (e) => {
      if (uiState.mode !== 'float') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const rect = panel.getBoundingClientRect();
      dragCtx = {
        pointerId: e.pointerId,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top
      };
      panel.style.left = `${rect.left}px`;
      panel.style.top = `${rect.top}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      try { headLeft.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    });
    headLeft.addEventListener('pointermove', (e) => {
      if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
      const rect = panel.getBoundingClientRect();
      const left = clamp(e.clientX - dragCtx.offsetX, 8, Math.max(8, window.innerWidth - rect.width - 8));
      const top = clamp(e.clientY - dragCtx.offsetY, 8, Math.max(8, window.innerHeight - rect.height - 8));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
      uiState.floatPos = { left, top };
    });
    function endDrag(e) {
      if (!dragCtx || (e && e.pointerId !== dragCtx.pointerId)) return;
      dragCtx = null;
      saveWidgetState(uiState);
    }
    headLeft.addEventListener('pointerup', endDrag);
    headLeft.addEventListener('pointercancel', endDrag);

    // ── RESIZE SUPPORT (ASIDE MODE LEFT EDGE) ───────────────────────────────
    let resizeCtx = null;
    resizeHandle.addEventListener('pointerdown', (e) => {
      if (uiState.mode !== 'aside') return;
      resizeCtx = { pointerId: e.pointerId };
      try { resizeHandle.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    });
    resizeHandle.addEventListener('pointermove', (e) => {
      if (!resizeCtx || e.pointerId !== resizeCtx.pointerId) return;
      const newWidth = clamp(window.innerWidth - e.clientX, 360, Math.min(960, window.innerWidth - 48));
      uiState.asideWidth = Math.round(newWidth);
      panel.style.width = `${uiState.asideWidth}px`;
    });
    function endResize(e) {
      if (!resizeCtx || (e && e.pointerId !== resizeCtx.pointerId)) return;
      resizeCtx = null;
      saveWidgetState(uiState);
    }
    resizeHandle.addEventListener('pointerup', endResize);
    resizeHandle.addEventListener('pointercancel', endResize);

    // Double-click header toggles float ↔ right-side aside
    headLeft.addEventListener('dblclick', toggleAside);

    // Keep panel inside viewport on window resize
    window.addEventListener('resize', () => {
      if (isOpen) applyPanelLayout();
      if (uiState.hiddenToHeader && !isOpen) mountHeaderDockButton();
    });

    // Wire buttons
    launcherBtn.addEventListener('click', () => openPanel());
    launcherHideBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      hideToHeader();
    });
    headerDockBtn.addEventListener('click', () => {
      if (isOpen) minimizePanel();
      else openPanel();
    });
    asideBtn.addEventListener('click', toggleAside);
    fullBtn.addEventListener('click', toggleFull);
    hideBtn.addEventListener('click', hideToHeader);
    closeBtn.addEventListener('click', minimizePanel);

    root.append(launcherBtn, launcherHideBtn);
    document.body.append(panel, root);

    applyPanelLayout();
    syncVisibility();

    window.TGISupportWidget = {
      openTab: (tabId) => openPanel(tabId || 'bot'),
      dockAside: () => {
        uiState.mode = 'aside';
        saveWidgetState(uiState);
        openPanel();
      },
      hideToHeader,
      showLauncher: () => {
        uiState.hiddenToHeader = false;
        isOpen = false;
        saveWidgetState(uiState);
        syncVisibility();
      }
    };
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(initSupportWidget, 250);
  });
})();
