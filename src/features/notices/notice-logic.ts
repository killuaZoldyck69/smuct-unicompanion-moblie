export const NOTICE_CATEGORIES = [
  "ACADEMIC",
  "HOLIDAY",
  "TRANSPORT",
  "GENERAL",
] as const;

export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number];

export const NOTICE_FILTER_CATEGORIES = ["ALL", ...NOTICE_CATEGORIES] as const;

export type NoticeFilterCategory = (typeof NOTICE_FILTER_CATEGORIES)[number];

export const NOTICE_SEARCH_MAX_LENGTH = 100;
export const NOTICE_PAGE_SIZE = 20;
export const NOTICE_MAX_LIMIT = 50;
export const NOTICE_REQUEST_TIMEOUT_MS = 45_000;

export const NOTICE_TITLE_MAX_LENGTH = 200;
export const NOTICE_REF_MAX_LENGTH = 100;
export const NOTICE_ISSUER_NAME_MAX_LENGTH = 120;
export const NOTICE_ISSUER_DESIGNATION_MAX_LENGTH = 150;
export const NOTICE_COPY_TO_MAX_ITEMS = 20;
export const NOTICE_COPY_TO_ITEM_MAX_LENGTH = 150;
export const NOTICE_BODY_PLAIN_MAX_LENGTH = 10_000;
export const NOTICE_BODY_HTML_MAX_LENGTH = 25_000;

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CANONICAL_CATEGORY_SET = new Set<string>(NOTICE_CATEGORIES);

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  nbsp: " ",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: "–",
  mdash: "—",
  bull: "•",
  hellip: "…",
  copy: "©",
  reg: "®",
  trade: "™",
  deg: "°",
  plusmn: "±",
  times: "×",
  divide: "÷",
  euro: "€",
  pound: "£",
  yen: "¥",
  cent: "¢",
  eacute: "é",
  Eacute: "É",
  egrave: "è",
  Egrave: "È",
  ecirc: "ê",
  Ecirc: "Ê",
  euml: "ë",
  Euml: "Ë",
  aacute: "á",
  Aacute: "Á",
  agrave: "à",
  Agrave: "À",
  acirc: "â",
  Acirc: "Â",
  auml: "ä",
  Auml: "Ä",
  iacute: "í",
  Iacute: "Í",
  igrave: "ì",
  Igrave: "Ì",
  icirc: "î",
  Icirc: "Î",
  iuml: "ï",
  Iuml: "Ï",
  oacute: "ó",
  Oacute: "Ó",
  ograve: "ò",
  Ograve: "Ò",
  ocirc: "ô",
  Ocirc: "Ô",
  ouml: "ö",
  Ouml: "Ö",
  uacute: "ú",
  Uacute: "Ú",
  ugrave: "ù",
  Ugrave: "Ù",
  ucirc: "û",
  Ucirc: "Û",
  uuml: "ü",
  Uuml: "Ü",
  ntilde: "ñ",
  Ntilde: "Ñ",
  ccedil: "ç",
  Ccedil: "Ç",
};

const LOWERCASE_NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  nbsp: " ",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: "–",
  mdash: "—",
  bull: "•",
  hellip: "…",
};

export function isValidNoticeUuid(value?: string | null): boolean {
  return typeof value === "string" && UUID_PATTERN.test(value.trim());
}

/**
 * Normalizes a URL/filter category parameter strictly to SHARED_CONTRACT §28.
 * Legacy ADMIN maps to GENERAL; unknown categories (e.g. EXAM/EMERGENCY) map to ALL.
 */
export function normalizeNoticeCategoryParam(
  raw?: string | null,
): NoticeFilterCategory {
  if (typeof raw !== "string") return "ALL";
  const upper = raw.trim().toUpperCase();
  if (!upper || upper === "ALL") return "ALL";
  if (upper === "ADMIN") return "GENERAL";
  if (CANONICAL_CATEGORY_SET.has(upper)) {
    return upper as NoticeCategory;
  }
  return "ALL";
}

/**
 * Normalizes a notice item category strictly to canonical §28 categories.
 * Legacy ADMIN or unrecognized values fall back to GENERAL.
 */
export function normalizeNoticeCategory(raw?: string | null): NoticeCategory {
  if (typeof raw !== "string") return "GENERAL";
  const upper = raw.trim().toUpperCase();
  if (upper === "ADMIN" || upper === "GENERAL") return "GENERAL";
  if (CANONICAL_CATEGORY_SET.has(upper)) {
    return upper as NoticeCategory;
  }
  return "GENERAL";
}

function decodeNumericCodePoint(code: number, fallback: string): string {
  if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) {
    return fallback;
  }
  if (code >= 0xd800 && code <= 0xdfff) {
    return fallback;
  }
  if ((code < 0x20 && code !== 0x09 && code !== 0x0a) || code === 0x7f) {
    return "";
  }
  return String.fromCodePoint(code);
}

/**
 * Decodes HTML/XML decimal, hex (including astral Unicode), and named entities safely.
 */
export function decodeHtmlEntities(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/&#(\d+);/g, (match, dec) =>
      decodeNumericCodePoint(Number.parseInt(dec, 10), match),
    )
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex) =>
      decodeNumericCodePoint(Number.parseInt(hex, 16), match),
    )
    .replace(/&([a-zA-Z0-9]+);/g, (match, entity: string) => {
      return (
        NAMED_HTML_ENTITIES[entity] ??
        LOWERCASE_NAMED_ENTITIES[entity.toLowerCase()] ??
        match
      );
    });
}

/**
 * Converts HTML or plain notice text into clean, readable plain text with
 * preserved paragraph/list line breaks for clipboard copy and native sharing.
 */
export function extractPlainTextForCopyShare(raw?: string | null): string {
  if (!raw) return "";

  const normalized = raw
    .replace(/<!--[\s\S]*?-->\s*/g, "")
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<\/li>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6]|ul|ol)>/gi, "\n\n")
    .replace(/<\/?[a-zA-Z][^>]*>/g, "");

  const decoded = decodeHtmlEntities(normalized);

  return decoded
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function isNoticeNew(
  dateStr?: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (!dateStr) return false;
  const noticeMs = new Date(dateStr).getTime();
  if (Number.isNaN(noticeMs)) return false;
  const diffDays = (nowMs - noticeMs) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 3;
}

export function isNoticeImportant(
  title?: string | null,
  body?: string | null,
): boolean {
  const plainBody = extractPlainTextForCopyShare(body);
  const text = `${title || ""} ${plainBody}`.toLowerCase();
  return (
    text.includes("urgent") ||
    text.includes("important") ||
    text.includes("জরুরী") ||
    text.includes("জরুরি") ||
    text.includes("গুরুত্বপূর্ণ")
  );
}

export interface BuildNoticesQueryInput {
  page?: number;
  limit?: number;
  category?: NoticeFilterCategory | string;
  search?: string;
}

export function buildNoticesQueryParams(input: BuildNoticesQueryInput): {
  page: number;
  limit: number;
  category?: NoticeCategory;
  search?: string;
} {
  const rawPage = Number(input.page);
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;

  const rawLimit = Number(input.limit);
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(NOTICE_MAX_LIMIT, Math.trunc(rawLimit))
      : NOTICE_PAGE_SIZE;

  const normalizedCategory = normalizeNoticeCategoryParam(input.category);
  const trimmedSearch =
    typeof input.search === "string"
      ? input.search.trim().slice(0, NOTICE_SEARCH_MAX_LENGTH)
      : "";

  return {
    page,
    limit,
    ...(normalizedCategory !== "ALL" ? { category: normalizedCategory } : {}),
    ...(trimmedSearch ? { search: trimmedSearch } : {}),
  };
}

let noticeIdempotencyCounter = 0;

const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9:_-]{8,128}$/;

export function isValidNoticeIdempotencyKey(value?: string | null): boolean {
  return (
    typeof value === "string" && IDEMPOTENCY_KEY_PATTERN.test(value.trim())
  );
}

/**
 * Generates an idempotency key compliant with SHARED_CONTRACT §28.2 (`^[A-Za-z0-9:_-]{8,128}$`).
 */
export function generateNoticeIdempotencyKey(): string {
  noticeIdempotencyCounter = (noticeIdempotencyCounter + 1) % 1_000_000;
  const ts = Date.now().toString(36);
  const seq = noticeIdempotencyCounter.toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `notice_${ts}_${seq}_${rand}`.slice(0, 128);
}

/**
 * Prepares raw body content (legacy Markdown, [justify] tags, or HTML) for the WYSIWYG editor.
 */
export function convertNoticeBodyToEditorHtml(raw?: string | null): string {
  if (!raw) return "";

  let formatted = raw
    .replace(/<!--category:[^>]*-->\s*/gi, "")
    .replace(/\\r\\n|\\n|\\r/g, "\n");

  const hasHtml = /<\/?(?:p|div|b|i|u|strong|em|ul|ol|li|br)[^>]*>/i.test(
    formatted,
  );

  if (!hasHtml) {
    formatted = formatted
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+?)\*([^*]|$)/g, "$1<em>$2</em>$3")
      .replace(
        /\[justify\]([\s\S]*?)\[\/justify\]/gi,
        '<div style="text-align: justify;">$1</div>',
      )
      .split(/\n\s*\n/)
      .map((p) => {
        const trimmed = p.trim();
        return /^<div\b[\s\S]*<\/div>$/i.test(trimmed)
          ? trimmed
          : `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
    return formatted.trim();
  }

  return formatted
    .replace(
      /\[justify\]([\s\S]*?)\[\/justify\]/gi,
      '<div style="text-align: justify;">$1</div>',
    )
    .trim();
}

/**
 * Normalizes and case-insensitively deduplicates notice CC recipients, bounded to §28.2 limits.
 */
export function normalizeNoticeCopyToList(
  items?: readonly string[] | null,
): string[] {
  if (!Array.isArray(items)) return [];
  const seenLower = new Set<string>();
  const result: string[] = [];

  for (const rawItem of items) {
    if (typeof rawItem !== "string") continue;
    const trimmed = rawItem.trim().slice(0, NOTICE_COPY_TO_ITEM_MAX_LENGTH);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seenLower.has(key)) continue;
    seenLower.add(key);
    result.push(trimmed);
    if (result.length >= NOTICE_COPY_TO_MAX_ITEMS) break;
  }

  return result;
}

export interface NoticeDraftInput {
  title?: string | null;
  referenceNo?: string | null;
  category?: NoticeCategory | string | null;
  body?: string | null;
  issuerName?: string | null;
  issuerDesignation?: string | null;
  copyTo?: readonly string[] | null;
}

export interface SanitizedNoticeDraft {
  title: string;
  referenceNo: string;
  category: NoticeCategory;
  body: string;
  issuerName: string;
  issuerDesignation: string;
  copyTo: string[];
}

export type NoticeDraftValidationResult =
  | { valid: true; sanitized: SanitizedNoticeDraft }
  | { valid: false; errorTitle: string; errorMessage: string };

/**
 * Validates and normalizes notice authoring payloads strictly against SHARED_CONTRACT §28.2.
 */
export function validateNoticeDraft(
  input: NoticeDraftInput,
): NoticeDraftValidationResult {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    return {
      valid: false,
      errorTitle: "Title Required",
      errorMessage: "Please enter a subject or title for the official notice.",
    };
  }
  if (title.length > NOTICE_TITLE_MAX_LENGTH) {
    return {
      valid: false,
      errorTitle: "Title Too Long",
      errorMessage: `Notice title must be ${NOTICE_TITLE_MAX_LENGTH} characters or fewer.`,
    };
  }

  const rawCategory =
    typeof input.category === "string"
      ? input.category.trim().toUpperCase()
      : "";
  if (!CANONICAL_CATEGORY_SET.has(rawCategory)) {
    return {
      valid: false,
      errorTitle: "Category Required",
      errorMessage:
        "Please select a category (Academic, Holiday, Transport, or General) for this notice.",
    };
  }
  const category = rawCategory as NoticeCategory;

  const referenceNo =
    typeof input.referenceNo === "string" ? input.referenceNo.trim() : "";
  if (!referenceNo) {
    return {
      valid: false,
      errorTitle: "Reference Number Required",
      errorMessage:
        "Please enter the reference / memo number (e.g. SMUCT/REG/GEN/2026/042).",
    };
  }
  if (referenceNo.length > NOTICE_REF_MAX_LENGTH) {
    return {
      valid: false,
      errorTitle: "Reference Number Too Long",
      errorMessage: `Reference number must be ${NOTICE_REF_MAX_LENGTH} characters or fewer.`,
    };
  }

  const cleanedBody =
    typeof input.body === "string"
      ? input.body.replace(/<!--category:[^>]*-->\s*/gi, "").trim()
      : "";
  const plainBody = extractPlainTextForCopyShare(cleanedBody);
  if (!cleanedBody || !plainBody) {
    return {
      valid: false,
      errorTitle: "Body Text Required",
      errorMessage: "Please enter the main official announcement body text.",
    };
  }
  if (plainBody.length > NOTICE_BODY_PLAIN_MAX_LENGTH) {
    return {
      valid: false,
      errorTitle: "Body Text Too Long",
      errorMessage: `Notice body text must be ${NOTICE_BODY_PLAIN_MAX_LENGTH.toLocaleString()} characters or fewer.`,
    };
  }
  if (cleanedBody.length > NOTICE_BODY_HTML_MAX_LENGTH) {
    return {
      valid: false,
      errorTitle: "Formatting Too Large",
      errorMessage: `Formatted notice HTML exceeds the ${NOTICE_BODY_HTML_MAX_LENGTH.toLocaleString()}-character limit.`,
    };
  }

  const issuerName =
    typeof input.issuerName === "string" ? input.issuerName.trim() : "";
  if (!issuerName) {
    return {
      valid: false,
      errorTitle: "Issuer Name Required",
      errorMessage: "Please enter the signatory authority issuer name.",
    };
  }
  if (issuerName.length > NOTICE_ISSUER_NAME_MAX_LENGTH) {
    return {
      valid: false,
      errorTitle: "Issuer Name Too Long",
      errorMessage: `Issuer name must be ${NOTICE_ISSUER_NAME_MAX_LENGTH} characters or fewer.`,
    };
  }

  const issuerDesignation =
    typeof input.issuerDesignation === "string"
      ? input.issuerDesignation.trim()
      : "";
  if (!issuerDesignation) {
    return {
      valid: false,
      errorTitle: "Designation Required",
      errorMessage: "Please enter the signatory designation (e.g. Registrar).",
    };
  }
  if (issuerDesignation.length > NOTICE_ISSUER_DESIGNATION_MAX_LENGTH) {
    return {
      valid: false,
      errorTitle: "Designation Too Long",
      errorMessage: `Designation must be ${NOTICE_ISSUER_DESIGNATION_MAX_LENGTH} characters or fewer.`,
    };
  }

  const rawCopyTo = Array.isArray(input.copyTo) ? input.copyTo : [];
  const seenLower = new Set<string>();
  const copyTo: string[] = [];
  for (const item of rawCopyTo) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (trimmed.length > NOTICE_COPY_TO_ITEM_MAX_LENGTH) {
      return {
        valid: false,
        errorTitle: "Recipient Too Long",
        errorMessage: `Each CC recipient must be ${NOTICE_COPY_TO_ITEM_MAX_LENGTH} characters or fewer.`,
      };
    }
    const lower = trimmed.toLowerCase();
    if (!seenLower.has(lower)) {
      seenLower.add(lower);
      copyTo.push(trimmed);
    }
  }
  if (copyTo.length > NOTICE_COPY_TO_MAX_ITEMS) {
    return {
      valid: false,
      errorTitle: "Too Many Recipients",
      errorMessage: `You can add at most ${NOTICE_COPY_TO_MAX_ITEMS} CC recipients.`,
    };
  }

  return {
    valid: true,
    sanitized: {
      title,
      referenceNo,
      category,
      body: cleanedBody,
      issuerName,
      issuerDesignation,
      copyTo,
    },
  };
}
