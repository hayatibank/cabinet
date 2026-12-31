/* GENERATED FILE — do not edit here.
   Canonical source: hayatibank.ru/components/agent/agentStrings.js
   Synced by hayatibank.ru/scripts/sync-agent-widget.mjs */
// Widget UI strings (RU/EN by key). Lives inside the widget folder so the
// widget is site-independent; synced by sync-agent-widget.

// Bumped by sync-agent-widget (cache-busting token for /css/agent.css when the
// site has no explicit <link> to it).
export const AGENT_WIDGET_VERSION = 'w1a520ed0';

export const AGENT_STRINGS = {
  ru: {
    panelLabel: 'Ассистент',
    close: 'Закрыть',
    send: 'Отправить',
    placeholder: 'Задайте вопрос...',
    typing: 'Агент печатает...',
    rateLimited: 'Слишком много вопросов, попробуйте позже.',
    unavailable: 'Ассистент временно недоступен.',
  },
  en: {
    panelLabel: 'Assistant',
    close: 'Close',
    send: 'Send',
    placeholder: 'Ask a question...',
    typing: 'Agent is typing...',
    rateLimited: 'Too many questions, try again later.',
    unavailable: 'Assistant is temporarily unavailable.',
  },
};

export function agentT(locale, key) {
  const dict = AGENT_STRINGS[locale] || AGENT_STRINGS.ru;
  return dict[key] || AGENT_STRINGS.ru[key] || key;
}
