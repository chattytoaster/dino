import { z } from 'zod';
import { getApiBaseUrl } from '../config/env.ts';

export const DINO_CATEGORIES = [
  { id: 'Tyrannosauridae', label: 'Тираннозавры' },
  { id: 'Dromaeosauridae', label: 'Рапторы' },
  { id: 'Ceratopsidae', label: 'Цератопсы' },
  { id: 'Stegosauria', label: 'Стегозавры' },
  { id: 'Ankylosauria', label: 'Анкилозавры' },
  { id: 'Diplodocidae', label: 'Диплодоки' },
] as const;

export type DinoCategory = (typeof DINO_CATEGORIES)[number]['id'];

export const DEFAULT_DINO_CATEGORY: DinoCategory = 'Tyrannosauridae';

const DINO_CATEGORY_IDS = new Set<string>(DINO_CATEGORIES.map((c) => c.id));

export function isDinoCategory(value: string | null | undefined): value is DinoCategory {
  return typeof value === 'string' && DINO_CATEGORY_IDS.has(value);
}

export function buildDinoDetailPath(dinoId: string): string {
  const safeDirectPattern = /^[A-Za-z0-9:_-]+$/;
  const segment = safeDirectPattern.test(dinoId) ? dinoId : encodeURIComponent(dinoId);
  return `/catalog/${segment}`;
}

const RIGHT_FACING_PHYLOPIC_IDS = new Set([
  '11822',
  '2034',
  '3934',
  '7056',
  '1931',
  '1916',
  '4982',
  '5168',
  '11024',
  '9950',
]);

export function shouldFlipDinoRight(dino: Pick<PartnerDino, 'name' | 'imageUrl'>): boolean {
  if (dino.name.trim().toLowerCase() === 'bagaraatan') {
    return false;
  }
  if (dino.imageUrl) {
    const match = /[?&]id=(\d+)/.exec(dino.imageUrl);
    if (match && RIGHT_FACING_PHYLOPIC_IDS.has(match[1])) {
      return false;
    }
  }
  return true;
}

export interface PartnerDino {
  id: string;
  name: string;
  author: string;
  epoch: string;
  ageRange: string;
  diet: string;
  imageUrl: string | null;
}

export type PartnerApiErrorCode = 'network' | 'http' | 'invalid_format';

export class PartnerApiError extends Error {
  public readonly code: PartnerApiErrorCode;
  public readonly status?: number;

  constructor(code: PartnerApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'PartnerApiError';
    this.code = code;
    this.status = status;
  }
}

const PbdbRecordSchema = z.object({
  oid: z.string().min(1).max(64),
  nam: z.string().min(1),
  att: z.string().nullish(),
  tei: z.string().nullish(),
  fea: z.number().finite().nullish(),
  lla: z.number().finite().nullish(),
  jdt: z.string().nullish(),
  img: z.string().nullish(),
});

const PbdbListResponseSchema = z.object({
  records: z.array(PbdbRecordSchema),
});

const DIET_LABELS: Record<string, string> = {
  carnivore: 'Хищник',
  herbivore: 'Травоядный',
  omnivore: 'Всеядный',
  piscivore: 'Рыбоядный',
  insectivore: 'Насекомоядный',
};

function formatDiet(rawDiet?: string | null): string {
  if (!rawDiet) return 'Неизвестно';
  const normalized = rawDiet.trim().toLowerCase();
  for (const [key, label] of Object.entries(DIET_LABELS)) {
    if (normalized.includes(key)) {
      return label;
    }
  }
  return rawDiet;
}

function formatAgeRange(fea?: number | null, lla?: number | null): string {
  if (typeof fea === 'number' && typeof lla === 'number') {
    const start = Math.max(fea, lla);
    const end = Math.min(fea, lla);
    return `${start.toFixed(1)}–${end.toFixed(1)} млн лет назад`;
  }
  if (typeof fea === 'number') {
    return `~${fea.toFixed(1)} млн лет назад`;
  }
  return 'Эпоха уточняется';
}

function buildThumbUrl(imgField: string | null | undefined, baseUrl: string): string | null {
  if (!imgField) return null;
  const match = /^php:(\d+)$/.exec(imgField.trim());
  if (!match) return null;
  return `${baseUrl}/taxa/thumb.png?id=${encodeURIComponent(match[1])}`;
}

function mapRecordToPartnerDino(
  record: z.infer<typeof PbdbRecordSchema>,
  baseUrl: string,
): PartnerDino {
  return {
    id: record.oid,
    name: record.nam,
    author: record.att ?? '',
    epoch: record.tei ?? 'Мезозой',
    ageRange: formatAgeRange(record.fea, record.lla),
    diet: formatDiet(record.jdt),
    imageUrl: buildThumbUrl(record.img, baseUrl),
  };
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<{ status: number; data: unknown }> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw error;
    }
    throw new PartnerApiError('network', 'Нет соединения с сервисом партнёра.');
  }

  if (response.status === 404) {
    return { status: 404, data: null };
  }

  if (!response.ok) {
    throw new PartnerApiError(
      'http',
      `Сервис партнёра вернул ошибку (HTTP ${response.status}).`,
      response.status,
    );
  }

  try {
    const data: unknown = await response.json();
    return { status: response.status, data };
  } catch {
    throw new PartnerApiError('invalid_format', 'Сервис партнёра вернул некорректный JSON.');
  }
}

export interface FetchDinosParams {
  category: DinoCategory;
  search: string;
}

export async function fetchDinos(
  params: FetchDinosParams,
  options: { signal?: AbortSignal } = {},
): Promise<PartnerDino[]> {
  const baseUrl = getApiBaseUrl();
  const sanitizedSearch = params.search.replace(/%/g, '').trim();

  const query = new URLSearchParams({
    rank: 'genus',
    show: 'attr,app,ecospace,img',
    limit: '12',
  });

  if (sanitizedSearch.length > 0) {
    query.set('match_name', `%${sanitizedSearch}%`);
  } else {
    query.set('base_name', params.category);
  }

  const url = `${baseUrl}/taxa/list.json?${query.toString()}`;
  const { status, data } = await fetchJson(url, options.signal);

  if (status === 404) {
    return [];
  }

  const parsed = PbdbListResponseSchema.safeParse(data);
  if (!parsed.success) {
    throw new PartnerApiError(
      'invalid_format',
      'Неожиданный формат ответа от сервиса партнёра.',
    );
  }

  return parsed.data.records.map((record) => mapRecordToPartnerDino(record, baseUrl));
}

export async function fetchDinoById(
  id: string,
  options: { signal?: AbortSignal } = {},
): Promise<PartnerDino | null> {
  const trimmedId = id.trim();
  if (!trimmedId) return null;

  const baseUrl = getApiBaseUrl();
  const query = new URLSearchParams({
    id: trimmedId,
    show: 'attr,app,ecospace,img',
  });

  const url = `${baseUrl}/taxa/single.json?${query.toString()}`;
  const { status, data } = await fetchJson(url, options.signal);

  if (status === 404) {
    return null;
  }

  const parsed = PbdbListResponseSchema.safeParse(data);
  if (!parsed.success) {
    throw new PartnerApiError(
      'invalid_format',
      'Неожиданный формат ответа от сервиса партнёра.',
    );
  }

  const first = parsed.data.records[0];
  return first ? mapRecordToPartnerDino(first, baseUrl) : null;
}
