/**
 * Next.js Route & Content ID Utility
 * Implements route structure: [level] / content / [id]
 * - Levels: 'hard' | 'average' | 'easy'
 * - Content: Ordered by git change history
 * - Id: Unique kebab-case string combining normalized title + DB-generated ID
 */

export type DifficultyLevel = 'easy' | 'average' | 'hard';

export interface ContentBlock {
  dbId: string;
  level: DifficultyLevel;
  title: string;
  text: string;
  questions: string[];
  grader: string;
  gitLastModified: string; // ISO-8601 timestamp from git log history
  gitCommitHash: string;
}

export interface RoutableContentBlock extends ContentBlock {
  slugId: string;
  routePath: string;
}

/**
 * Normalizes any string into a clean, URL-safe kebab-case slug.
 */
export function toKebabCase(input: string): string {
  return input
    .normalize('NFKD') // Decompose accented characters
    .replace(/[\u0300-\u036f]/g, '') // Strip diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '') // Remove non-alphanumeric characters
    .replace(/[\s_]+/g, '-') // Replace spaces and underscores with hyphens
    .replace(/-+/g, '-') // Collapse consecutive hyphens
    .replace(/^-+|-+$/g, ''); // Trim leading/trailing hyphens
}

/**
 * Generates a guaranteed-unique kebab-case ID combining the content title
 * and the database-generated ID value.
 *
 * Example:
 *   title: "Setting Up Your First Digital Storefront"
 *   dbId:  "clx982a001"
 *   output: "setting-up-your-first-digital-storefront-clx982a001"
 */
export function generateUniqueContentId(title: string, dbId: string): string {
  const cleanTitle = toKebabCase(title);
  const cleanDbId = toKebabCase(dbId);

  if (!cleanDbId) {
    throw new Error('A valid database-generated ID is required to guarantee route uniqueness.');
  }

  return cleanTitle ? `${cleanTitle}-${cleanDbId}` : cleanDbId;
}

/**
 * Extracts the trailing DB ID from a combined kebab-case route param `[id]`.
 */
export function extractDbIdFromSlug(slugId: string): string {
  const segments = slugId.split('-');
  return segments[segments.length - 1] || '';
}

/**
 * Builds the canonical Next.js App Router path: `/${level}/content/${id}`
 */
export function buildContentRoutePath(
  level: DifficultyLevel,
  title: string,
  dbId: string
): string {
  const uniqueId = generateUniqueContentId(title, dbId);
  return `/${level}/content/${uniqueId}`;
}

/**
 * Filters content by difficulty level, orders items by git change history
 * (most recently modified first), and attaches unique kebab-case route IDs.
 */
export function getOrderedLevelContent(
  items: ContentBlock[],
  level: DifficultyLevel
): RoutableContentBlock[] {
  return items
    .filter((item) => item.level === level)
    .sort(
      (a, b) =>
        new Date(b.gitLastModified).getTime() -
        new Date(a.gitLastModified).getTime()
    )
    .map((item) => {
      const slugId = generateUniqueContentId(item.title, item.dbId);
      return {
        ...item,
        slugId,
        routePath: `/${level}/content/${slugId}`,
      };
    });
}