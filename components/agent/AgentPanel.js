/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/AgentPanel.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// Assistant chat panel for hayatibank.ru (spec HB-AGENT-3, ported from Niiv1 v5).
// Every server-supplied string is written with textContent, never innerHTML.
// Note: this site's translator is t(key, lang), not Niiv1's t(locale, key).

const MAX_TEXTAREA_HEIGHT = 104; // ~4 lines, then the textarea scrolls
const SVG_NS = 'http://www.w3.org/2000/svg';

// Small static stroke icon built via DOM (no innerHTML anywhere in the panel).
function makeIcon(d, size = 18) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  return svg;
}

export function createAgentPanel({ onClose, onSubmit, onChip }) {
  const el = document.createElement('div');
  el.className = 'agent-panel';
  el.dataset.open = 'false';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'false');
  el.inert = true;

  const head = document.createElement('div');
  head.className = 'agent-panel__head';
  const title = document.createElement('h2');
  title.className = 'agent-panel__title';
  title.id = 'agent-panel-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'agent-panel__close';
  closeBtn.appendChild(makeIcon('M6 6l12 12M18 6L6 18'));
  closeBtn.addEventListener('click', onClose);
  head.append(title, closeBtn);

  const msgsWrap = document.createElement('div');
  msgsWrap.className = 'agent-panel__msgs-wrap';
  const messagesEl = document.createElement('div');
  messagesEl.className = 'agent-panel__msgs';
  messagesEl.setAttribute('role', 'log');
  messagesEl.setAttribute('aria-live', 'polite');
  msgsWrap.appendChild(messagesEl);

  const foot = document.createElement('div');
  foot.className = 'agent-panel__foot';
  const chipsEl = document.createElement('div');
  chipsEl.className = 'agent-panel__chips';

  const form = document.createElement('form');
  form.className = 'agent-panel__form';
  const input = document.createElement('textarea');
  input.className = 'agent-panel__input';
  input.rows = 1;
  input.maxLength = 1000;
  input.setAttribute('autocomplete', 'off');
  const sendBtn = document.createElement('button');
  sendBtn.type = 'submit';
  sendBtn.className = 'agent-panel__send';
  sendBtn.appendChild(makeIcon('M4 12h15M13 6l6 6-6 6'));
  form.append(input, sendBtn);

  function grow() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }

  function resetHeight() {
    input.style.height = 'auto';
  }

  function syncSend() {
    sendBtn.disabled = input.disabled || !input.value.trim();
  }

  input.addEventListener('input', () => {
    grow();
    syncSend();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (form.requestSubmit) form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value || input.disabled) return;
    input.value = '';
    resetHeight();
    syncSend();
    onSubmit(value);
  });

  foot.append(chipsEl, form);
  el.append(head, msgsWrap, foot);
  el.setAttribute('aria-labelledby', title.id);

  return {
    el,
    update({ config, t, messages, busy, open, chips }) {
      el.dataset.open = open ? 'true' : 'false';
      el.inert = !open;
      el.setAttribute('aria-label', t('panelLabel'));
      title.textContent = (config && config.name) || '';
      closeBtn.setAttribute('aria-label', t('close'));
      sendBtn.setAttribute('aria-label', t('send'));
      input.placeholder = t('placeholder');
      input.setAttribute('aria-label', t('placeholder'));
      input.disabled = Boolean(busy);
      syncSend();

      // Messages (plain text only).
      messagesEl.textContent = '';
      for (const msg of messages) {
        const row = document.createElement('div');
        row.className = `agent-msg agent-msg--${msg.role}`;
        const bubble = document.createElement('div');
        bubble.className = 'agent-msg__bubble';
        bubble.textContent = msg.text;
        row.appendChild(bubble);
        messagesEl.appendChild(row);
      }

      // Typing status while the assistant is answering (never counted as an
      // assistant bubble: its row has no .agent-msg--assistant class).
      if (busy) {
        const row = document.createElement('div');
        row.className = 'agent-msg agent-msg--typing';
        row.setAttribute('role', 'status');
        const bubble = document.createElement('div');
        bubble.className = 'agent-msg__bubble agent-typing';
        const dots = document.createElement('span');
        dots.className = 'agent-typing__dots';
        dots.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 3; i += 1) {
          const dot = document.createElement('span');
          dot.className = 'agent-typing__dot';
          dots.appendChild(dot);
        }
        const label = document.createElement('span');
        label.className = 'agent-typing__label';
        label.textContent = t('typing');
        bubble.append(dots, label);
        row.appendChild(bubble);
        messagesEl.appendChild(row);
      }

      // Quick-question chips.
      chipsEl.textContent = '';
      for (const chip of chips || []) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agent-chip';
        btn.textContent = chip.label;
        btn.disabled = Boolean(busy);
        btn.addEventListener('click', () => onChip(chip));
        chipsEl.appendChild(btn);
      }
      chipsEl.hidden = !(chips && chips.length);

      if (open) {
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
    },
    focusInput() {
      input.focus();
    },
  };
}
