import { test as base, expect, type BrowserContext, type Route } from '@playwright/test';

const PARTNER_API_PATTERN = 'https://paleobiodb.org/data1.2/**';
const MOCK_API_ORIGIN = 'http://127.0.0.1:4010';

async function proxyPartnerApiToMock(route: Route): Promise<void> {
  const requestUrl = new URL(route.request().url());
  const mockUrl = `${MOCK_API_ORIGIN}${requestUrl.pathname}${requestUrl.search}`;
  const response = await route.fetch({ url: mockUrl });
  await route.fulfill({ response });
}

export async function attachMockPartnerApi(context: BrowserContext): Promise<void> {
  await context.route(PARTNER_API_PATTERN, proxyPartnerApiToMock);
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await attachMockPartnerApi(context);
    await use(context);
  },
});

export { expect };
