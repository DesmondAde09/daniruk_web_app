import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
}

test('a visitor must sign up before accessing a service', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore airtime' }).click();
  await expect(page).toHaveURL(/\/signup\?next=/);
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Sign up' })).toHaveAttribute(
    'data-destination',
    '/app/services/airtime',
  );
});

test('signup, OTP verification, and the intended airtime route work as one journey', async ({ page }) => {
  const user = { id: 'usr_new', fullName: 'Adebayo Okafor', email: 'adebayo@example.com', avatarInitials: 'AO', referralCode: 'ADEBAYO', role: 'user' };
  const requests: string[] = [];
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    requests.push(`${request.method()} ${path}`);
    const responses: Record<string, unknown> = {
      'POST /api/v1/auth/signup': { user },
      'POST /api/v1/auth/verify-otp': { user, token: 'verified-e2e-token' },
      'GET /api/v1/services': [{ id: 'airtime', name: 'Airtime' }],
      'GET /api/v1/services/networks': [{ id: 'mtn', name: 'MTN' }],
      'GET /api/v1/wallet': { ngn: { balanceKobo: 100000 }, crypto: [] },
      'GET /api/v1/notifications/unread-count': { count: 0 },
    };
    const body = responses[`${request.method()} ${path}`];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Missing fixture' } }) });
  });

  await page.goto('/');
  await page.getByRole('link', { name: 'Explore airtime' }).click();
  await page.getByLabel('Full name').fill('Adebayo Okafor');
  await page.getByLabel('Email address').fill('adebayo@example.com');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('6-digit code').fill('123456');

  await expect(page).toHaveURL('http://127.0.0.1:4173/app/services/airtime');
  await expect(page.getByRole('heading', { name: 'Buy airtime' })).toBeVisible();
  await expect(page.getByLabel('Network')).toHaveValue('mtn');
  expect(requests).toEqual(expect.arrayContaining([
    'POST /api/v1/auth/signup',
    'POST /api/v1/auth/verify-otp',
    'GET /api/v1/services/networks',
    'GET /api/v1/wallet',
  ]));
});

test('legal and support information is publicly accessible', async ({ page }) => {
  await page.goto('/terms');
  await expect(page.getByRole('heading', { name: 'Terms of Use', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('eligible');
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: /Privacy/ }).first()).toBeVisible();
  await expect(page.getByRole('main')).toContainText('BVN');
  await page.goto('/support');
  await expect(page.getByRole('link', { name: /support@danirukexchange\.com/ }).first()).toHaveAttribute('href', /mailto:/);
});

test('direct product URLs require authentication without losing their destination', async ({ page }) => {
  await page.goto('/app/kyc');
  await expect(page.getByRole('heading', { name: 'Good to see you again' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Log in' })).toHaveAttribute('data-destination', '/app/kyc');
});

test('public pages fit mobile and desktop viewports', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /turn gift cards into naira/i })).toBeVisible();
  await expect(page.locator('.home-services .public-icon--bronze')).toHaveCSS('background-color', 'rgb(43, 36, 19)');
  await expectNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expectNoHorizontalOverflow(page);
  await page.goto('/services');
  await expect(page.getByRole('heading', { name: 'Everyday money, one calm place.' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
});

test('a restored session renders live API resources on the dashboard', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'e2e-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/v1/auth/me') {
      expect(route.request().headers().authorization).toBe('Bearer e2e-token');
    }
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: { id: 'usr_e2e', fullName: 'Adebayo Okafor', email: 'adebayo@example.com', avatarInitials: 'AO', referralCode: 'ADEBAYO', role: 'user' } },
      '/api/v1/wallet': { ngn: { balanceKobo: 34820000 }, crypto: [] },
      '/api/v1/transactions': [{ id: 'txn_e2e', type: 'trade', title: 'Apple Gift Card', amountKobo: 7125000, currency: 'NGN', status: 'successful', reference: 'DNR-284910', createdAt: new Date().toISOString() }],
      '/api/v1/notifications': [],
      '/api/v1/notifications/unread-count': { count: 0 },
      '/api/v1/trade/catalog/featured': [],
      '/api/v1/services': [{ id: 'airtime', name: 'Airtime' }, { id: 'data', name: 'Data' }],
    };
    const body = resources[path];
    await route.fulfill({
      status: body === undefined ? 404 : 200,
      contentType: 'application/json',
      body: JSON.stringify(body ?? { error: { message: `No E2E fixture for ${path}` } }),
    });
  });
  await page.goto('/app');
  await expect(page.getByText('₦348,200.00').first()).toBeVisible();
  await expect(page.getByText('DNR-284910').first()).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 600 });
  const sidebar = page.locator('.app-sidebar');
  await sidebar.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  expect(await sidebar.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});


test('wallet spacing and dark-theme selection states remain clear', async ({ page }) => {
  const transaction = { id: 'txn_theme', type: 'trade', title: 'Apple Gift Card', amountKobo: 7125000, currency: 'NGN', status: 'successful', reference: 'DNR-THEME', createdAt: new Date().toISOString() };
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'theme-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: { id: 'usr_theme', fullName: 'Adebayo Okafor', email: 'adebayo@example.com', avatarInitials: 'AO', referralCode: 'ADEBAYO', role: 'user' } },
      '/api/v1/wallet': { ngn: { balanceKobo: 34820000 }, crypto: [] },
      '/api/v1/transactions': [transaction],
      '/api/v1/transactions/txn_theme': transaction,
      '/api/v1/notifications/unread-count': { count: 0 },
      '/api/v1/trade/catalog': { data: [{ id: 'apple', name: 'Apple Gift Card', category: 'Shopping', categoryId: 'shopping', imageUrl: null, imageFallback: 'AG', ratePerDollar: 1425, buyingRatePerDollar: 1425, sellingRatePerDollar: null, minUsd: 10, maxUsd: 500, countries: [{ id: '2', name: 'United States', imageUrl: null }], currencies: ['USD'], isActive: true, isTradingEnabled: true, isTradingEligible: true, isFeatured: false, featuredSortOrder: 0 }], meta: { current_page: 1, last_page: 1, per_page: 12, total: 1 } },
      '/api/v1/trade/categories': [{ id: 'shopping', name: 'Shopping', isActive: true, sortOrder: 1, brandCount: 1 }],
      '/api/v1/trade/regions': [{ id: '2', name: 'United States', imageUrl: null, isActive: true, brandCount: 1 }],
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });

  await page.goto('/app/wallet/add-money');
  const balanceCard = page.locator('.add-money-page .card');
  const fundingOptions = page.locator('.add-money-page .choice-grid');
  await expect(fundingOptions.getByRole('link', { name: 'Bank transfer' })).toBeVisible();
  const [balanceBounds, optionsBounds] = await Promise.all([
    balanceCard.boundingBox(),
    fundingOptions.boundingBox(),
  ]);
  expect(balanceBounds).not.toBeNull();
  expect(optionsBounds).not.toBeNull();
  expect(optionsBounds!.y - (balanceBounds!.y + balanceBounds!.height)).toBeGreaterThanOrEqual(16);

  await page.goto('/app/transactions');
  await page.getByText('DNR-THEME').click();
  await expect(page.getByRole('heading', { name: 'Apple Gift Card' })).toBeVisible();
  await expect(page.locator('.transaction-detail-hero')).not.toHaveCSS('background-image', /white|255,\s*255,\s*255/);
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await page.goto('/app/trade');
  const allCategories = page.getByRole('button', { name: 'All categories' });
  await expect(allCategories).toHaveAttribute('aria-pressed', 'true');
  await expect(allCategories).toHaveCSS('background-color', 'rgb(240, 198, 79)');
  await expect(allCategories).toHaveCSS('color', 'rgb(17, 16, 6)');
});

test('profile controls stay on the dark theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'profile-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: { id: 'usr_profile', fullName: 'Adebayo Okafor', email: 'adebayo@example.com', avatarInitials: 'AO', referralCode: 'ADEBAYO', role: 'user' } },
      '/api/v1/notifications/unread-count': { count: 0 },
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });

  await page.goto('/app/profile');
  await expect(page.getByRole('heading', { name: 'Adebayo Okafor' })).toBeVisible();
  await expect(page.locator('.profile-avatar')).toHaveCSS('border-color', 'rgb(90, 70, 32)');
  await expect(page.locator('.profile-avatar')).toHaveCSS('color', 'rgb(17, 16, 6)');
  const whiteSurfaces = await page.locator('main *').evaluateAll((elements) => elements.flatMap((element) => {
    const style = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    const visible = style.display !== 'none' && style.visibility !== 'hidden' && bounds.width > 0 && bounds.height > 0;
    const whiteColor = /^rgba?\(255,\s*255,\s*255(?:,\s*1)?\)$/.test(style.backgroundColor);
    const whiteGradient = style.backgroundImage.includes('255, 255, 255') || /(^|\s)white(\s|$|,)/.test(style.backgroundImage);
    return visible && (whiteColor || whiteGradient)
      ? [{ element: element.tagName, className: element.className, backgroundColor: style.backgroundColor, backgroundImage: style.backgroundImage }]
      : [];
  }));
  expect(whiteSurfaces).toEqual([]);
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
});


test('unread notifications stay on the dark theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'notifications-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: { id: 'usr_notifications', fullName: 'Adebayo Okafor', email: 'adebayo@example.com', avatarInitials: 'AO', referralCode: 'ADEBAYO', role: 'user' } },
      '/api/v1/notifications': [
        { id: 'notification_unread', title: 'Trade update', body: 'Your trade is being reviewed.', read: false, createdAt: new Date().toISOString() },
        { id: 'notification_read', title: 'Welcome', body: 'Your account is ready.', read: true, createdAt: new Date().toISOString() },
      ],
      '/api/v1/notifications/unread-count': { count: 1 },
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });

  await page.goto('/app/notifications');
  await expect(page.getByRole('article', { name: 'Trade update' })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Welcome' })).toBeVisible();
  const whiteSurfaces = await page.locator('main *').evaluateAll((elements) => elements.flatMap((element) => {
    const style = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    const visible = style.display !== 'none' && style.visibility !== 'hidden' && bounds.width > 0 && bounds.height > 0;
    const whiteColor = /^rgba?\(255,\s*255,\s*255(?:,\s*1)?\)$/.test(style.backgroundColor);
    const whiteGradient = style.backgroundImage.includes('255, 255, 255') || /(^|\s)white(\s|$|,)/.test(style.backgroundImage);
    return visible && (whiteColor || whiteGradient)
      ? [{ element: element.tagName, className: element.className, backgroundColor: style.backgroundColor, backgroundImage: style.backgroundImage }]
      : [];
  }));
  expect(whiteSurfaces).toEqual([]);
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
});


test('how-it-works navigation opens the standalone page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'How it works' }).click();

  await expect(page).toHaveURL('http://127.0.0.1:4173/how-it-works');
  await expect(page.getByRole('heading', { level: 1, name: 'From gift card to Naira, one clear step at a time.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Three clear steps' })).toBeVisible();
  await expect(page).toHaveTitle('How Gift-Card Trading Works | Daniruk');
});


test('trade review presents the server quote on a readable dark panel', async ({ page }) => {
  const brand = { id: 'apple', name: 'Apple Gift Card', category: 'Shopping', categoryId: 'shopping', imageUrl: null, imageFallback: 'AG', ratePerDollar: 1425, buyingRatePerDollar: 1425, sellingRatePerDollar: null, minUsd: 10, maxUsd: 500, countries: [{ id: '2', name: 'United States', imageUrl: null }], currencies: ['USD'], isActive: true, isTradingEnabled: true, isTradingEligible: true, isFeatured: false, featuredSortOrder: 0 };
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'review-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: { id: 'usr_review', fullName: 'Adebayo Okafor', email: 'adebayo@example.com', avatarInitials: 'AO', referralCode: 'ADEBAYO', role: 'user' } },
      '/api/v1/notifications/unread-count': { count: 0 },
      '/api/v1/trade/catalog': { data: [brand], meta: { current_page: 1, last_page: 1, per_page: 50, total: 1 } },
      '/api/v1/trade/categories': [{ id: 'shopping', name: 'Shopping', isActive: true, sortOrder: 1, brandCount: 1 }],
      '/api/v1/trade/regions': [{ id: '2', name: 'United States', imageUrl: null, isActive: true, brandCount: 1 }],
      '/api/v1/trade/quote': { brandId: 'apple', amountUsd: 100, ratePerDollar: 1425, payoutKobo: 14250000 },
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });

  await page.goto('/app/trade');
  await page.getByRole('link', { name: /Apple Gift Card/ }).click();
  await page.getByRole('spinbutton', { name: 'Card value (USD)' }).fill('100');
  await page.getByLabel('Front card image').setInputFiles({ name: 'front.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('front-card') });
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByRole('heading', { name: 'Review trade' })).toBeVisible();
  const payout = page.getByRole('region', { name: 'Server quote' });
  await expect(payout.getByText('₦142,500.00')).toBeVisible();
  await expect(payout).toHaveCSS('background-image', 'linear-gradient(135deg, rgb(36, 31, 19), rgb(21, 22, 16))');
  await expect(payout.locator('strong')).toHaveCSS('color', 'rgb(240, 198, 79)');
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});


test('admin card and identity images load with the admin bearer token', async ({ page }) => {
  const admin = { id: 'usr_admin', fullName: 'Admin User', email: 'admin@example.com', avatarInitials: 'AU', referralCode: 'ADMIN', role: 'admin' };
  const imageRequests: Array<{ path: string; authorization: string | undefined }> = [];
  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'admin-image-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: admin },
      '/api/v1/notifications/unread-count': { count: 0 },
      '/api/v1/admin/trade-submissions/sub_protected': {
        id: 'sub_protected', userId: 'usr_customer', userName: 'Customer User', brandId: 'apple', brandName: 'Apple Gift Card',
        amountUsd: 100, payoutKobo: 14250000, region: 'US', frontImageUri: 'https://signed.example/front',
        backImageUri: 'https://signed.example/back', transactionId: 'txn_protected', status: 'pending', createdAt: new Date().toISOString(),
      },
      '/api/v1/admin/kyc-submissions/kyc_protected': {
        id: 'kyc_protected', userId: 'usr_customer', fullName: 'Customer User', dateOfBirth: '1992-04-18', address: 'Lagos',
        idNumberType: 'bvn', idNumber: '••••••••901', idType: 'nin-slip', idFrontImageUri: 'https://signed.example/id-front',
        selfieImageUri: 'https://signed.example/selfie', status: 'pending', createdAt: new Date().toISOString(),
      },
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });
  await page.route('https://signed.example/**', async (route) => {
    const request = route.request();
    imageRequests.push({ path: new URL(request.url()).pathname, authorization: request.headers().authorization });
    const authorized = request.headers().authorization === 'Bearer admin-image-token';
    await route.fulfill({
      status: authorized ? 200 : 401,
      contentType: authorized ? 'image/png' : 'application/json',
      body: authorized ? pixel : JSON.stringify({ error: { message: 'Authentication required' } }),
    });
  });

  await page.goto('/app/admin/trade/sub_protected');
  await expect(page.getByRole('heading', { name: 'Trade submission' })).toBeVisible();
  for (const alt of ['Card front', 'Card back']) {
    const image = page.getByRole('img', { name: alt });
    await expect(image).toHaveAttribute('src', /^blob:/);
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }

  await page.goto('/app/admin/kyc/kyc_protected');
  await expect(page.getByRole('heading', { name: 'KYC submission' })).toBeVisible();
  for (const alt of ['ID front', 'Selfie']) {
    const image = page.getByRole('img', { name: alt });
    await expect(image).toHaveAttribute('src', /^blob:/);
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
  expect(imageRequests).toHaveLength(4);
  for (const request of imageRequests) expect(request.authorization).toBe('Bearer admin-image-token');
});


test('admins can import, create, fully edit, and delete gift-card brands with refreshed server data', async ({ page }) => {
  const admin = { id: 'usr_admin', fullName: 'Admin User', email: 'admin@example.com', avatarInitials: 'AU', referralCode: 'ADMIN', role: 'admin' };
  const apple = { id: 'apple', name: 'Apple Gift Card', category: 'Tech', categoryId: 'tech', imageUrl: null, imageFallback: 'AG', baseRatePerDollar: 917, markupPercentage: '0.00', ratePerDollar: 917, buyingRatePerDollar: 917, sellingRatePerDollar: 1100, minUsd: 25, maxUsd: 500, countries: [{ id: '2', name: 'United States', imageUrl: null }], currencies: ['USD'], isActive: true, isTradingEnabled: true, isTradingEligible: true, isFeatured: false, featuredSortOrder: 0, providerBrandCode: 'APPLE_US', providerCurrency: 'USD', variablePrice: true, providerMinPriceInCents: 2500, providerMaxPriceInCents: 50000, allowedPricesInCents: [] };
  const razer = { ...apple, id: 'razer-gold', name: 'Razer Gold', category: 'Gaming', categoryId: 'gaming', imageFallback: 'RG', baseRatePerDollar: 800, markupPercentage: '12.50', ratePerDollar: 900, buyingRatePerDollar: 900, minUsd: 10, maxUsd: 1000 };
  let brands = [apple];
  let listRequests = 0;
  let createBody: unknown;
  let rateBody: unknown;
  let settingsBody: unknown;
  let deleteBody: unknown;
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'admin-rate-token'));
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === '/api/v1/admin/gift-card-brands' && request.method() === 'POST') {
      createBody = request.postDataJSON();
      brands = [...brands, razer];
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(razer) });
      return;
    }
    if (path === '/api/v1/admin/gift-card-brands/apple/rate' && request.method() === 'PUT') {
      rateBody = request.postDataJSON();
      brands = brands.map((brand) => brand.id === 'apple' ? { ...brand, baseRatePerDollar: 900, markupPercentage: '5.00', ratePerDollar: 945, buyingRatePerDollar: 945 } : brand);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(brands.find((brand) => brand.id === 'apple')) });
      return;
    }
    if (path === '/api/v1/admin/gift-card-brands/apple' && request.method() === 'PATCH') {
      settingsBody = request.postDataJSON();
      brands = brands.map((brand) => brand.id === 'apple' ? { ...brand, sellingRatePerDollar: 1200, isFeatured: true } : brand);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(brands.find((brand) => brand.id === 'apple')) });
      return;
    }
    if (path === '/api/v1/admin/gift-card-brands/razer-gold' && request.method() === 'DELETE') {
      deleteBody = request.postDataJSON();
      brands = brands.filter((brand) => brand.id !== 'razer-gold');
      await route.fulfill({ status: 204, body: '' });
      return;
    }
    if (path === '/api/v1/admin/gift-card-catalog/import' && request.method() === 'POST') {
      await route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ id: 'imp_1', status: 'pending', totalBrands: null, createdBrands: null, updatedBrands: null, skippedBrands: null, categoriesCount: null, regionsCount: null }) });
      return;
    }
    if (path === '/api/v1/admin/gift-card-catalog/imports/imp_1') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'imp_1', status: 'completed', totalBrands: 64, createdBrands: 64, updatedBrands: 0, skippedBrands: 0, categoriesCount: 8, regionsCount: 15 }) });
      return;
    }
    if (path === '/api/v1/admin/gift-card-catalog' && request.method() === 'GET') {
      listRequests += 1;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: brands, meta: { current_page: 1, last_page: 1, per_page: 100, total: brands.length } }) });
      return;
    }
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: admin },
      '/api/v1/notifications/unread-count': { count: 0 },
      '/api/v1/admin/gift-card-categories': [{ id: 'tech', name: 'Tech', isActive: true, sortOrder: 1, brandCount: 1 }, { id: 'gaming', name: 'Gaming', isActive: true, sortOrder: 2, brandCount: 0 }],
      '/api/v1/admin/gift-card-regions': [{ id: '2', name: 'United States', imageUrl: null, isActive: true, brandCount: 1 }],
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });

  await page.goto('/app/admin/gift-card-rates');
  const appleCard = page.getByRole('article', { name: 'Apple Gift Card' });
  await expect(appleCard).toBeVisible();
  await page.getByRole('button', { name: 'Add gift-card brand' }).click();
  const createDialog = page.getByRole('dialog', { name: 'Add gift-card brand' });
  await createDialog.getByLabel('Brand name').fill('Razer Gold');
  await createDialog.getByLabel('Category', { exact: true }).fill('Gaming');
  await createDialog.getByLabel('Base buying rate (NGN per USD)').fill('800');
  await createDialog.getByLabel('Markup percentage').fill('12.50');
  await createDialog.getByLabel('Minimum card value (USD)').fill('10');
  await createDialog.getByLabel('Maximum card value (USD)').fill('1000');
  await createDialog.getByRole('checkbox', { name: 'United States' }).check();
  await expect(createDialog.getByRole('region', { name: 'New customer rate' })).toContainText('₦900/$');
  await createDialog.getByLabel('Reason (optional)').fill('New supplier');
  await createDialog.getByRole('button', { name: 'Create brand' }).click();
  const razerCard = page.getByRole('article', { name: 'Razer Gold' });
  await expect(razerCard).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Razer Gold added.');
  expect(createBody).toEqual({ name: 'Razer Gold', category: 'Gaming', baseRatePerDollar: 800, markupPercentage: '12.50', sellingRatePerDollar: null, minUsd: 10, maxUsd: 1000, imageUrl: null, isActive: true, isTradingEnabled: true, isFeatured: false, featuredSortOrder: 0, countryIds: ['2'], currencies: ['USD'], reason: 'New supplier' });

  await appleCard.getByRole('button', { name: 'Edit Apple Gift Card' }).click();
  const editDialog = page.getByRole('dialog', { name: 'Edit Apple Gift Card' });
  await editDialog.getByLabel('Base buying rate (NGN per USD)').fill('900');
  await editDialog.getByLabel('Markup percentage').fill('5.00');
  await editDialog.getByLabel('Selling rate (NGN per USD, optional)').fill('1200');
  await editDialog.getByRole('checkbox', { name: /Feature on the customer dashboard/ }).check();
  await expect(editDialog.getByRole('region', { name: 'New customer rate' })).toContainText('₦945/$');
  await editDialog.getByLabel('Reason (optional)').fill('Weekly catalog review');
  await editDialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Apple Gift Card updated.');
  await expect(appleCard.locator('.admin-rate-card__customer')).toHaveText('₦945/$');
  expect(rateBody).toEqual({ baseRatePerDollar: 900, markupPercentage: '5.00', reason: 'Weekly catalog review' });
  expect(settingsBody).toEqual({ sellingRatePerDollar: 1200, isFeatured: true, reason: 'Weekly catalog review' });

  await razerCard.getByRole('button', { name: 'Delete brand: Razer Gold' }).click();
  const deleteDialog = page.getByRole('dialog', { name: 'Delete Razer Gold?' });
  await deleteDialog.getByLabel('Reason (optional)').fill('Supplier removed');
  await deleteDialog.getByRole('button', { name: 'Delete brand' }).click();
  await expect(page.getByRole('status')).toContainText('Razer Gold deleted.');
  await expect(razerCard).toHaveCount(0);
  expect(deleteBody).toEqual({ reason: 'Supplier removed' });

  await page.getByRole('button', { name: 'Import gift cards' }).click();
  await expect(page.getByText('Import completed')).toBeVisible();
  await expect(page.getByText(/64 brands found · 64 added · 0 updated/)).toBeVisible();
  expect(listRequests).toBeGreaterThanOrEqual(5);

  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
});

test('gift-card catalog cards stay stable while loading and contain long provider terms', async ({ page }) => {
  const providerTerms = '<p><strong>Provider terms.</strong> Reward availability, denominations, branding, and redemption rules may vary by region.</p>'.repeat(30);
  const brands = [
    { id: 'dicks', name: "DICK'S Sporting Goods", category: 'Other', buyingRatePerDollar: 306, minUsd: 1, maxUsd: 500, currencies: ['USD'], disclaimer: providerTerms },
    { id: 'mastercard', name: 'Virtual Prepaid Mastercard Canada', category: 'Prepaid', buyingRatePerDollar: 206, minUsd: 1, maxUsd: 500, currencies: ['CAD'], disclaimer: providerTerms },
    { id: 'walgreens', name: 'Walgreens', category: 'Other', buyingRatePerDollar: 102, minUsd: 5, maxUsd: 500, currencies: ['USD'], disclaimer: providerTerms },
  ].map((brand) => ({
    categoryId: 'other', imageUrl: null, imageFallback: 'GC', ratePerDollar: brand.buyingRatePerDollar,
    sellingRatePerDollar: null, countries: [], isActive: true, isTradingEnabled: true,
    isTradingEligible: true, isFeatured: false, featuredSortOrder: 0, ...brand,
  }));
  let pauseCatalog = false;
  let releaseCatalog!: () => void;
  const catalogGate = new Promise<void>((resolve) => { releaseCatalog = resolve; });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => localStorage.setItem('daniruk.session', 'catalog-layout-token'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/v1/trade/catalog' && pauseCatalog) await catalogGate;
    const resources: Record<string, unknown> = {
      '/api/v1/auth/me': { user: { id: 'usr_catalog', fullName: 'Catalog User', email: 'catalog@example.com', avatarInitials: 'CU', referralCode: 'CATALOG', role: 'user' } },
      '/api/v1/notifications/unread-count': { count: 0 },
      '/api/v1/trade/catalog': { data: brands, meta: { current_page: 1, last_page: 1, per_page: 12, total: brands.length } },
      '/api/v1/trade/categories': [{ id: 'other', name: 'Other', isActive: true, sortOrder: 1, brandCount: 3 }],
      '/api/v1/trade/regions': [],
    };
    const body = resources[path];
    await route.fulfill({ status: body === undefined ? 404 : 200, contentType: 'application/json', body: JSON.stringify(body ?? { error: { message: 'Unavailable' } }) });
  });

  await page.goto('/app/trade');
  const grid = page.getByRole('region', { name: 'Gift-card brands' });
  await expect(grid.locator('.trade-brand-card')).toHaveCount(3);
  const loadedHeight = (await grid.locator('.trade-brand-card').first().boundingBox())!.height;
  for (const card of await grid.locator('.trade-brand-card').all()) {
    const bounds = (await card.boundingBox())!;
    expect(bounds.height).toBeLessThanOrEqual(300);
    expect(await card.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  }
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  const terms = grid.locator('.trade-brand-card').first().getByRole('group', { name: 'Card terms' });
  await expect(terms).not.toHaveAttribute('open', '');
  await terms.getByText('View card terms').click();
  await expect(terms).toHaveAttribute('open', '');
  await expect(terms.locator('.gift-card-disclaimer__content')).toBeVisible();
  expect(await terms.locator('.gift-card-disclaimer__content').evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  expect((await grid.boundingBox())!.height).toBeLessThanOrEqual(440);
  await terms.getByText('View card terms').click();
  await expectNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  pauseCatalog = true;
  await page.getByRole('searchbox', { name: 'Search brands or categories' }).fill('DICK');
  await page.getByRole('button', { name: 'Search gift-card brands' }).click();
  const loadingGrid = page.locator('.trade-brand-grid--loading');
  await expect(loadingGrid).toBeVisible();
  await expect(loadingGrid).toHaveAttribute('role', 'status');
  await expect(loadingGrid).toHaveAttribute('aria-label', 'Loading gift-card brands');
  await expect(loadingGrid.locator('.trade-brand-card--loading')).toHaveCount(6);
  expect((await loadingGrid.locator('.trade-brand-card--loading').first().boundingBox())!.height).toBe(loadedHeight);
  releaseCatalog();
  await expect(grid.locator('.trade-brand-card')).toHaveCount(3);
});
