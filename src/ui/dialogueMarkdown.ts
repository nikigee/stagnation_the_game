export interface MarkdownStyleFlags {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
}

export interface MarkdownSegment extends MarkdownStyleFlags {
  text: string;
}

const WORD_CHAR_RE = /[A-Za-z0-9]/;

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sameStyles(a: MarkdownStyleFlags, b: MarkdownStyleFlags): boolean {
  return (
    Boolean(a.bold) === Boolean(b.bold) &&
    Boolean(a.italic) === Boolean(b.italic) &&
    Boolean(a.underline) === Boolean(b.underline) &&
    Boolean(a.strike) === Boolean(b.strike) &&
    Boolean(a.code) === Boolean(b.code)
  );
}

function pushSegment(
  out: MarkdownSegment[],
  text: string,
  styles: MarkdownStyleFlags,
): void {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && sameStyles(last, styles)) {
    last.text += text;
    return;
  }
  const seg: MarkdownSegment = { text };
  if (styles.bold) seg.bold = true;
  if (styles.italic) seg.italic = true;
  if (styles.underline) seg.underline = true;
  if (styles.strike) seg.strike = true;
  if (styles.code) seg.code = true;
  out.push(seg);
}

function findClosingDelimiter(
  str: string,
  fromIdx: number,
  delim: string,
  requireNonWordAfter = false,
): number {
  let i = fromIdx;
  while (i <= str.length - delim.length) {
    if (str[i] === '\\' && i + 1 < str.length) {
      i += 2;
      continue;
    }
    if (str.startsWith(delim, i)) {
      const prevChar = i > 0 ? str[i - 1] : '';
      const nextChar = i + delim.length < str.length ? str[i + delim.length] : '';
      const validClose =
        i > fromIdx &&
        !/\s/.test(prevChar) &&
        (!requireNonWordAfter || !nextChar || !WORD_CHAR_RE.test(nextChar));
      if (validClose) {
        return i;
      }
    }
    i++;
  }
  return -1;
}

function parseInline(
  str: string,
  styles: MarkdownStyleFlags,
  out: MarkdownSegment[],
): void {
  let i = 0;
  let plainStart = 0;

  const flushPlain = (endIdx: number) => {
    if (endIdx > plainStart) {
      pushSegment(out, str.slice(plainStart, endIdx), styles);
    }
  };

  while (i < str.length) {
    const ch = str[i];

    // Backslash escape for markdown punctuation
    if (ch === '\\' && i + 1 < str.length && /[*_~`\\]/.test(str[i + 1])) {
      flushPlain(i);
      pushSegment(out, str[i + 1], styles);
      i += 2;
      plainStart = i;
      continue;
    }

    // Inline code: `code`
    if (ch === '`') {
      const close = str.indexOf('`', i + 1);
      if (close > i + 1) {
        flushPlain(i);
        pushSegment(out, str.slice(i + 1, close), { ...styles, code: true });
        i = close + 1;
        plainStart = i;
        continue;
      }
    }

    // Bold + Italic: ***text***
    if (str.startsWith('***', i) && i + 3 < str.length && !/\s/.test(str[i + 3])) {
      const close = findClosingDelimiter(str, i + 3, '***');
      if (close !== -1) {
        flushPlain(i);
        parseInline(
          str.slice(i + 3, close),
          { ...styles, bold: true, italic: true },
          out,
        );
        i = close + 3;
        plainStart = i;
        continue;
      }
    }

    // Bold: **text**
    if (str.startsWith('**', i) && i + 2 < str.length && !/\s/.test(str[i + 2])) {
      const close = findClosingDelimiter(str, i + 2, '**');
      if (close !== -1) {
        flushPlain(i);
        parseInline(str.slice(i + 2, close), { ...styles, bold: true }, out);
        i = close + 2;
        plainStart = i;
        continue;
      }
    }

    // Underline: __text__
    if (str.startsWith('__', i) && i + 2 < str.length && !/\s/.test(str[i + 2])) {
      const prevChar = i > 0 ? str[i - 1] : '';
      if (!prevChar || !WORD_CHAR_RE.test(prevChar)) {
        const close = findClosingDelimiter(str, i + 2, '__', true);
        if (close !== -1) {
          flushPlain(i);
          parseInline(str.slice(i + 2, close), { ...styles, underline: true }, out);
          i = close + 2;
          plainStart = i;
          continue;
        }
      }
    }

    // Strikethrough: ~~text~~
    if (str.startsWith('~~', i) && i + 2 < str.length && !/\s/.test(str[i + 2])) {
      const close = findClosingDelimiter(str, i + 2, '~~');
      if (close !== -1) {
        flushPlain(i);
        parseInline(str.slice(i + 2, close), { ...styles, strike: true }, out);
        i = close + 2;
        plainStart = i;
        continue;
      }
    }

    // Italic: *text*
    if (ch === '*' && i + 1 < str.length && !/\s/.test(str[i + 1]) && str[i + 1] !== '*') {
      const close = findClosingDelimiter(str, i + 1, '*');
      if (close !== -1) {
        flushPlain(i);
        parseInline(str.slice(i + 1, close), { ...styles, italic: true }, out);
        i = close + 1;
        plainStart = i;
        continue;
      }
    }

    // Italic: _text_ (word-boundary guarded so snake_case identifiers stay untouched)
    if (ch === '_' && i + 1 < str.length && !/\s/.test(str[i + 1]) && str[i + 1] !== '_') {
      const prevChar = i > 0 ? str[i - 1] : '';
      if (!prevChar || !WORD_CHAR_RE.test(prevChar)) {
        const close = findClosingDelimiter(str, i + 1, '_', true);
        if (close !== -1) {
          flushPlain(i);
          parseInline(str.slice(i + 1, close), { ...styles, italic: true }, out);
          i = close + 1;
          plainStart = i;
          continue;
        }
      }
    }

    i++;
  }

  flushPlain(str.length);
}

/**
 * Parses lightweight inline markdown (*italic*, _italic_, **bold**, ***bold italic***,
 * __underline__, ~~strike~~, `code`, and backslash escapes) into flat styled segments
 * for flicker-free typewriter rendering.
 */
export function parseDialogueMarkdown(input: string): MarkdownSegment[] {
  const out: MarkdownSegment[] = [];
  parseInline(input, {}, out);
  return out;
}

export function getMarkdownPlainLength(segments: MarkdownSegment[]): number {
  let len = 0;
  for (const seg of segments) {
    len += seg.text.length;
  }
  return len;
}

function wrapSegmentHtml(escapedText: string, seg: MarkdownSegment): string {
  let html = escapedText;
  if (seg.code) html = `<code class="dlg-code">${html}</code>`;
  if (seg.strike) html = `<s>${html}</s>`;
  if (seg.underline) html = `<u>${html}</u>`;
  if (seg.italic) html = `<em>${html}</em>`;
  if (seg.bold) html = `<strong>${html}</strong>`;
  return html;
}

/**
 * Renders pre-parsed markdown segments to safe escaped HTML, optionally truncated to
 * `maxChars` visible characters so the dialogue typewriter never flashes raw `*` tokens.
 */
export function renderDialogueSegmentsToHtml(
  segments: MarkdownSegment[],
  maxChars = Number.POSITIVE_INFINITY,
): string {
  if (maxChars <= 0) return '';
  let remaining = maxChars;
  let html = '';

  for (const seg of segments) {
    if (remaining <= 0) break;
    const slice =
      remaining >= seg.text.length ? seg.text : seg.text.slice(0, remaining);
    remaining -= slice.length;
    html += wrapSegmentHtml(escapeHtml(slice), seg);
  }

  return html;
}

export function renderDialogueMarkdown(input: string): string {
  return renderDialogueSegmentsToHtml(parseDialogueMarkdown(input));
}
