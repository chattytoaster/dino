import { describe, it, expect } from 'vitest';
import { http, HttpResponse, delay } from 'msw';
import { server } from './mocks/server.ts';
import { TEST_API_BASE } from './mocks/handlers.ts';
import {
  fetchDinoById,
  fetchDinos,
  PartnerApiError,
  shouldFlipDinoRight,
} from '../src/api/partnerDino.ts';

describe('partnerDino API client (Zod validation and error handling)', () => {
  it('загружает и преобразует список динозавров по категории', async () => {
    const dinos = await fetchDinos({ category: 'Tyrannosauridae', search: '' });

    expect(dinos.length).toBeGreaterThan(0);
    expect(dinos[0]).toMatchObject({
      id: 'txn:38613',
      name: 'Tyrannosaurus',
      epoch: 'Maastrichtian',
      diet: 'Хищник',
      imageUrl: `${TEST_API_BASE}/taxa/thumb.png?id=11819`,
    });
  });

  it('выполняет поиск по названию с параметром match_name', async () => {
    const dinos = await fetchDinos({ category: 'Tyrannosauridae', search: 'Veloc' });
    expect(dinos).toHaveLength(1);
    expect(dinos[0].name).toBe('Velociraptor');
  });

  it('выбрасывает PartnerApiError с кодом invalid_format при ответе неожиданного формата', async () => {
    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, () => {
        return HttpResponse.json({ unexpected: 'payload', count: 123 });
      }),
    );

    await expect(
      fetchDinos({ category: 'Tyrannosauridae', search: '' }),
    ).rejects.toMatchObject({
      name: 'PartnerApiError',
      code: 'invalid_format',
    });
  });

  it('выбрасывает PartnerApiError с кодом http при ответе 500 от сервера партнёра', async () => {
    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, () => {
        return HttpResponse.json({ error: 'Internal Server Error' }, { status: 500 });
      }),
    );

    await expect(fetchDinos({ category: 'Tyrannosauridae', search: '' })).rejects.toBeInstanceOf(
      PartnerApiError,
    );
    await expect(
      fetchDinos({ category: 'Tyrannosauridae', search: '' }),
    ).rejects.toMatchObject({
      code: 'http',
      status: 500,
    });
  });

  it('выбрасывает PartnerApiError с кодом network при сетевом сбое', async () => {
    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, () => {
        return HttpResponse.error();
      }),
    );

    await expect(
      fetchDinos({ category: 'Tyrannosauridae', search: '' }),
    ).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('корректно отменяет запрос через AbortSignal', async () => {
    server.use(
      http.get(`${TEST_API_BASE}/taxa/list.json`, async () => {
        await delay(200);
        return HttpResponse.json({ records: [] });
      }),
    );

    const controller = new AbortController();
    const promise = fetchDinos(
      { category: 'Tyrannosauridae', search: '' },
      { signal: controller.signal },
    );
    controller.abort();

    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('fetchDinoById возвращает null при 404 (партнёр удалил данные) и ошибку при 500', async () => {
    const missing = await fetchDinoById('txn:does-not-exist');
    expect(missing).toBeNull();

    server.use(
      http.get(`${TEST_API_BASE}/taxa/single.json`, () => {
        return HttpResponse.json({ error: 'Unavailable' }, { status: 503 });
      }),
    );

    await expect(fetchDinoById('txn:38613')).rejects.toMatchObject({
      code: 'http',
      status: 503,
    });
  });

  it('shouldFlipDinoRight разворачивает левосторонние силуэты вправо, не трогая правосторонние', () => {
    expect(
      shouldFlipDinoRight({
        name: 'Tyrannosaurus',
        imageUrl: `${TEST_API_BASE}/taxa/thumb.png?id=11819`,
      }),
    ).toBe(true);
    expect(
      shouldFlipDinoRight({
        name: 'Yezosaurus',
        imageUrl: `${TEST_API_BASE}/taxa/thumb.png?id=11822`,
      }),
    ).toBe(false);
    expect(
      shouldFlipDinoRight({
        name: 'Bagaraatan',
        imageUrl: `${TEST_API_BASE}/taxa/thumb.png?id=11822`,
      }),
    ).toBe(false);
  });
});
