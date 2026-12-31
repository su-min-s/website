import { safe } from './data';

/** One-line text with *emphasis*, **bold** and [links](address), for short fields. */
export const marked = (text: string) =>
  safe(text)
    .replace(/\\([*_`[\]])/g, (_, c) => `&#${c.charCodeAt(0)};`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => `<a href="${url.replace(/"/g, '%22')}">${label}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
