/**
 * NUZAZE — user-imported Bible text helpers.
 *
 * Licensed Amharic Bible text is never bundled. These helpers read only text
 * the user imported locally, in the documented JSON or "20፥1 …" formats.
 */

interface ParsedChapter {
  number?: number;
  verses?: Array<string | { text?: string }>;
  text?: string;
}

interface ParsedBible {
  books?: Array<{ name?: string; chapters?: ParsedChapter[] }>;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function chapterFromContent(content: string | undefined, book: string, chapter: number): string | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content) as ParsedBible;
    if (Array.isArray(parsed.books)) {
      const target = parsed.books.find(
        (candidate) => candidate.name && (candidate.name === book || candidate.name.includes(book) || book.includes(candidate.name)),
      );
      const found = target?.chapters?.find((item) => item.number === chapter);
      if (found) {
        if (typeof found.text === 'string' && found.text.trim()) return found.text.trim();
        const verses = (found.verses ?? [])
          .map((verse) => (typeof verse === 'string' ? verse : verse?.text ?? ''))
          .filter(Boolean);
        if (verses.length > 0) return verses.map((verse, index) => `${index + 1}. ${verse}`).join('\n');
      }
    }
  } catch {
    /* not JSON — fall through to plain text below */
  }
  const pattern = new RegExp(`^(?:${escapeRegExp(book)}\\s*)?${chapter}\\s*[:፥]`);
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && pattern.test(line));
  return lines.length > 0 ? lines.join('\n') : null;
}
