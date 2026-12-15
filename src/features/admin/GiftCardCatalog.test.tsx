import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { AdminGiftCardBrandRatesPage } from '@/features/admin';
import type { AdminGiftCardBrand } from '@/data/admin';
import type { User } from '@/data/types';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const admin: User = {
  id: 'usr_admin',
  fullName: 'Admin User',
  email: 'admin@example.com',
  avatarInitials: 'AU',
  referralCode: 'ADMIN',
  role: 'admin',
};

const apple: AdminGiftCardBrand = {
  id: 'apple',
  name: 'Apple Gift Card',
  category: 'Tech',
  categoryId: 'tech',
  imageUrl: 'https://images.example.com/apple.png',
  imageFallback: 'AG',
  baseRatePerDollar: 917,
  markupPercentage: '0.00',
  ratePerDollar: 917,
  buyingRatePerDollar: 917,
  sellingRatePerDollar: 1100,
  minUsd: 25,
  maxUsd: 500,
  countries: [{ id: '2', name: 'United States', imageUrl: null }],
  currencies: ['USD'],
  isActive: true,
  isTradingEnabled: true,
  isTradingEligible: true,
  isFeatured: false,
  featuredSortOrder: 0,
  providerBrandCode: 'APPLE_US',
  providerCurrency: 'USD',
  variablePrice: true,
  providerMinPriceInCents: 2500,
  providerMaxPriceInCents: 50000,
  allowedPricesInCents: [],
  lastSyncedAt: '2026-12-15T10:00:00.000Z',
};

const categories = [
  { id: 'tech', name: 'Tech', isActive: true, sortOrder: 10, brandCount: 1 },
  { id: 'gaming', name: 'Gaming', isActive: true, sortOrder: 20, brandCount: 0 },
];
const regions = [
  { id: '2', name: 'United States', imageUrl: null, isActive: true, brandCount: 1 },
  { id: '3', name: 'Canada', imageUrl: null, isActive: true, brandCount: 0 },
];

function apiResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function catalogPage(brands: AdminGiftCardBrand[]) {
  return { data: brands, meta: { current_page: 1, last_page: 1, per_page: 100, total: brands.length } };
}

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/app/admin/gift-card-rates']}>
        <Routes><Route path="/app/admin/gift-card-rates" element={<AdminGiftCardBrandRatesPage />} /></Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

function mockBaseApi(brands: () => AdminGiftCardBrand[], handler?: (url: string, init?: RequestInit) => Response | undefined) {
  fetchMock.mockImplementation(async (input, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/auth/me')) return apiResponse({ user: admin });
    if (url.endsWith('/admin/gift-card-categories')) return apiResponse(categories);
    if (url.endsWith('/admin/gift-card-regions')) return apiResponse(regions);
    if (url.includes('/admin/gift-card-catalog?') && (!init?.method || init.method === 'GET')) return apiResponse(catalogPage(brands()));
    const response = handler?.(url, init);
    if (response) return response;
    throw new Error(`Unexpected request: ${url}`);
  });
}

function requests(method?: string) {
  return fetchMock.mock.calls.filter(([, init]) => !method || (init as RequestInit | undefined)?.method === method) as Array<[string, RequestInit]>;
}

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.setItem('daniruk.session', 'test-token');
});

describe('admin gift-card catalog management', () => {
  it('edits buying and selling prices, logos, availability, countries, currencies, and homepage placement', async () => {
    const browser = userEvent.setup({ delay: null });
    let brands = [apple];
    mockBaseApi(() => brands, (url, init) => {
      if (url.endsWith('/admin/gift-card-brands/apple/rate') && init?.method === 'PUT') {
        const input = JSON.parse(String(init.body)) as Partial<AdminGiftCardBrand>;
        brands = [{ ...brands[0], ...input, ratePerDollar: 945, buyingRatePerDollar: 945 }];
        return apiResponse(brands[0]);
      }
      if (url.endsWith('/admin/gift-card-brands/apple') && init?.method === 'PATCH') {
        const input = JSON.parse(String(init.body)) as Partial<AdminGiftCardBrand>;
        brands = [{ ...brands[0], ...input }];
        return apiResponse(brands[0]);
      }
      if (url.includes('/admin/gift-card-catalog?')) return apiResponse(catalogPage(brands));
    });
    renderPage();

    const card = await screen.findByRole('article', { name: 'Apple Gift Card' });
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/admin/gift-card-catalog?page=1&perPage=100'))).toBe(true);
    expect(card.querySelector('.admin-rate-card__customer')).toHaveTextContent('₦917/$');
    await browser.click(within(card).getByRole('button', { name: 'Edit Apple Gift Card' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Apple Gift Card' });
    await browser.clear(within(dialog).getByLabelText('Base buying rate (NGN per USD)'));
    await browser.type(within(dialog).getByLabelText('Base buying rate (NGN per USD)'), '900');
    await browser.clear(within(dialog).getByLabelText('Markup percentage'));
    await browser.type(within(dialog).getByLabelText('Markup percentage'), '5.00');
    await browser.clear(within(dialog).getByLabelText('Selling rate (NGN per USD, optional)'));
    await browser.type(within(dialog).getByLabelText('Selling rate (NGN per USD, optional)'), '1200');
    expect(within(dialog).getByRole('region', { name: 'New customer rate' })).toHaveTextContent('₦945/$');
    await browser.clear(within(dialog).getByLabelText('Logo URL (optional)'));
    await browser.type(within(dialog).getByLabelText('Logo URL (optional)'), 'https://cdn.example.com/apple-new.png');
    await browser.click(within(dialog).getByRole('checkbox', { name: 'Canada' }));
    await browser.type(within(dialog).getByLabelText('Add currency code'), 'cad');
    await browser.click(within(dialog).getByRole('button', { name: 'Add currency' }));
    await browser.click(within(dialog).getByRole('checkbox', { name: /Feature on the customer dashboard/ }));
    await browser.clear(within(dialog).getByLabelText('Featured sort order'));
    await browser.type(within(dialog).getByLabelText('Featured sort order'), '2');
    await browser.type(within(dialog).getByLabelText('Reason (optional)'), ' Weekly catalog review ');
    await browser.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Apple Gift Card updated.');
    const rateUpdate = requests('PUT').find(([url]) => url.endsWith('/admin/gift-card-brands/apple/rate'));
    const settingsUpdate = requests('PATCH').find(([url]) => url.endsWith('/admin/gift-card-brands/apple'));
    expect(rateUpdate).toBeDefined();
    expect(settingsUpdate).toBeDefined();
    expect(JSON.parse(String(rateUpdate![1].body))).toEqual({
      baseRatePerDollar: 900,
      markupPercentage: '5.00',
      reason: 'Weekly catalog review',
    });
    expect(JSON.parse(String(settingsUpdate![1].body))).toEqual({
      sellingRatePerDollar: 1200,
      imageUrl: 'https://cdn.example.com/apple-new.png',
      isFeatured: true,
      featuredSortOrder: 2,
      countryIds: ['2', '3'],
      currencies: ['USD', 'CAD'],
      reason: 'Weekly catalog review',
    });
    expect(await screen.findByRole('article', { name: 'Apple Gift Card' })).toHaveTextContent('₦1,200/$');
  }, 10000);

  it('validates and creates a complete brand, then refreshes the server catalog', async () => {
    const browser = userEvent.setup({ delay: null });
    const created: AdminGiftCardBrand = {
      ...apple,
      id: 'razer-gold',
      name: 'Razer Gold',
      category: 'Gaming',
      categoryId: 'gaming',
      imageUrl: null,
      imageFallback: 'RG',
      baseRatePerDollar: 800,
      markupPercentage: '12.50',
      ratePerDollar: 900,
      buyingRatePerDollar: 900,
      minUsd: 10,
      maxUsd: 1000,
    };
    let brands: AdminGiftCardBrand[] = [];
    mockBaseApi(() => brands, (url, init) => {
      if (url.endsWith('/admin/gift-card-brands') && init?.method === 'POST') {
        brands = [created];
        return apiResponse(created, 201);
      }
      if (url.includes('/admin/gift-card-catalog?')) return apiResponse(catalogPage(brands));
    });
    renderPage();

    await browser.click(await screen.findByRole('button', { name: 'Add gift-card brand' }));
    const dialog = screen.getByRole('dialog', { name: 'Add gift-card brand' });
    await browser.type(within(dialog).getByLabelText('Brand name'), ' Razer Gold ');
    await browser.type(within(dialog).getByRole('textbox', { name: /^Category$/ }), ' Gaming ');
    await browser.type(within(dialog).getByLabelText('Base buying rate (NGN per USD)'), '800');
    await browser.clear(within(dialog).getByLabelText('Markup percentage'));
    await browser.type(within(dialog).getByLabelText('Markup percentage'), '12.50');
    await browser.type(within(dialog).getByLabelText('Minimum card value (USD)'), '100');
    await browser.type(within(dialog).getByLabelText('Maximum card value (USD)'), '10');
    await browser.click(within(dialog).getByRole('button', { name: 'Create brand' }));
    expect(within(dialog).getByText('Maximum card value must be at least the minimum.')).toBeInTheDocument();
    expect(requests('POST')).toHaveLength(0);

    await browser.clear(within(dialog).getByLabelText('Minimum card value (USD)'));
    await browser.type(within(dialog).getByLabelText('Minimum card value (USD)'), '10');
    await browser.clear(within(dialog).getByLabelText('Maximum card value (USD)'));
    await browser.type(within(dialog).getByLabelText('Maximum card value (USD)'), '1000');
    await browser.click(within(dialog).getByRole('checkbox', { name: 'United States' }));
    await browser.type(within(dialog).getByLabelText('Reason (optional)'), ' New supplier ');
    await browser.click(within(dialog).getByRole('button', { name: 'Create brand' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Razer Gold added.');
    expect(await screen.findByRole('article', { name: 'Razer Gold' })).toHaveTextContent('₦900/$');
    const post = requests('POST')[0];
    expect(JSON.parse(String(post[1].body))).toEqual({
      name: 'Razer Gold',
      category: 'Gaming',
      baseRatePerDollar: 800,
      markupPercentage: '12.50',
      sellingRatePerDollar: null,
      minUsd: 10,
      maxUsd: 1000,
      imageUrl: null,
      isActive: true,
      isTradingEnabled: true,
      isFeatured: false,
      featuredSortOrder: 0,
      countryIds: ['2'],
      currencies: ['USD'],
      reason: 'New supplier',
    });
  });

  it('uses quick switches and confirms category and country activation changes', async () => {
    const browser = userEvent.setup({ delay: null });
    let brands = [apple];
    let currentCategories = categories;
    let currentRegions = regions;
    fetchMock.mockImplementation(async (input, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return apiResponse({ user: admin });
      if (url.endsWith('/admin/gift-card-categories') && (!init?.method || init.method === 'GET')) return apiResponse(currentCategories);
      if (url.endsWith('/admin/gift-card-regions') && (!init?.method || init.method === 'GET')) return apiResponse(currentRegions);
      if (url.includes('/admin/gift-card-catalog?')) return apiResponse(catalogPage(brands));
      if (url.endsWith('/admin/gift-card-brands/apple') && init?.method === 'PATCH') {
        brands = [{ ...apple, isActive: false }];
        return apiResponse(brands[0]);
      }
      if (url.endsWith('/admin/gift-card-categories/tech') && init?.method === 'PATCH') {
        currentCategories = [{ ...categories[0], isActive: false }, categories[1]];
        return apiResponse(currentCategories[0]);
      }
      if (url.endsWith('/admin/gift-card-regions/2') && init?.method === 'PATCH') {
        currentRegions = [{ ...regions[0], isActive: false }, regions[1]];
        return apiResponse(currentRegions[0]);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderPage();

    const activeSwitch = await screen.findByRole('checkbox', { name: 'Active: Apple Gift Card' });
    await browser.click(activeSwitch);
    expect(await screen.findByRole('status')).toHaveTextContent('Apple Gift Card deactivated.');
    expect(requests('PATCH').some(([, init]) => JSON.parse(String(init.body)).isActive === false)).toBe(true);

    await browser.click(screen.getByRole('tab', { name: 'Categories' }));
    await browser.click(await screen.findByRole('button', { name: 'Deactivate category: Tech' }));
    const categoryDialog = screen.getByRole('dialog', { name: 'Deactivate Tech?' });
    await browser.type(within(categoryDialog).getByLabelText('Reason for category change (optional)'), 'Supplier outage');
    await browser.click(within(categoryDialog).getByRole('button', { name: 'Deactivate category' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Tech deactivated.');

    await browser.click(screen.getByRole('tab', { name: 'Countries & currencies' }));
    await browser.click(await screen.findByRole('button', { name: 'Deactivate country: United States' }));
    const regionDialog = screen.getByRole('dialog', { name: 'Deactivate United States?' });
    await browser.click(within(regionDialog).getByRole('button', { name: 'Deactivate country' }));
    expect(await screen.findByRole('status')).toHaveTextContent('United States deactivated.');
    expect(requests('PATCH').some(([url]) => url.endsWith('/admin/gift-card-regions/2'))).toBe(true);
  });

  it('labels placeholder-rate brands as Needs setup and blocks their activation', async () => {
    const browser = userEvent.setup({ delay: null });
    const unconfigured = { ...apple, baseRatePerDollar: 1, ratePerDollar: 1, buyingRatePerDollar: 1, isActive: false, isTradingEnabled: false, isTradingEligible: false };
    mockBaseApi(() => [unconfigured]);
    renderPage();

    const card = await screen.findByRole('article', { name: 'Apple Gift Card' });
    expect(within(card).getByText('Needs setup')).toBeInTheDocument();
    expect(within(card).getByRole('checkbox', { name: 'Active: Apple Gift Card' })).toBeDisabled();
    await browser.click(within(card).getByRole('button', { name: 'Edit Apple Gift Card' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Apple Gift Card' });
    await browser.click(within(dialog).getByRole('checkbox', { name: /Active in customer catalog/ }));
    await browser.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(within(dialog).getByText('Replace the placeholder rate before activating this brand.')).toBeInTheDocument();
    expect(requests('PUT')).toHaveLength(0);
    expect(requests('PATCH')).toHaveLength(0);
  });

  it('imports the predefined catalog, polls to completion, and refreshes all management data', async () => {
    const browser = userEvent.setup({ delay: null });
    let brands: AdminGiftCardBrand[] = [];
    const pending = { id: 'imp_1', status: 'pending', totalBrands: null, createdBrands: null, updatedBrands: null, skippedBrands: null, categoriesCount: null, regionsCount: null };
    mockBaseApi(() => brands, (url, init) => {
      if (url.endsWith('/admin/gift-card-catalog/import') && init?.method === 'POST') return apiResponse(pending, 202);
      if (url.endsWith('/admin/gift-card-catalog/imports/imp_1')) {
        brands = [apple];
        return apiResponse({ ...pending, status: 'completed', totalBrands: 64, createdBrands: 64, updatedBrands: 0, categoriesCount: 8, regionsCount: 15 });
      }
      if (url.includes('/admin/gift-card-catalog?')) return apiResponse(catalogPage(brands));
    });
    renderPage();

    await browser.click(await screen.findByRole('button', { name: 'Import gift cards' }));
    expect(await screen.findByText('Importing provider catalog…')).toBeInTheDocument();
    expect(screen.getByText(/— brands found · — added · — updated · — skipped/)).toBeInTheDocument();
    expect(await screen.findByText('Import completed', undefined, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByText(/64 brands found · 64 added · 0 updated/)).toBeInTheDocument();
    expect(await screen.findByRole('article', { name: 'Apple Gift Card' })).toBeInTheDocument();
    expect(requests('POST')[0][0]).toBe('https://api.danirukexchange.com/api/v1/admin/gift-card-catalog/import');
  });

  it('keeps deletion behind confirmation and refreshes after a 204 response', async () => {
    const browser = userEvent.setup({ delay: null });
    let brands = [apple];
    mockBaseApi(() => brands, (url, init) => {
      if (url.endsWith('/admin/gift-card-brands/apple') && init?.method === 'DELETE') {
        brands = [];
        return apiResponse(null, 204);
      }
      if (url.includes('/admin/gift-card-catalog?')) return apiResponse(catalogPage(brands));
    });
    renderPage();

    await browser.click(await screen.findByRole('button', { name: 'Delete brand: Apple Gift Card' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Apple Gift Card?' });
    await browser.type(within(dialog).getByLabelText('Reason (optional)'), ' Supplier removed ');
    await browser.click(within(dialog).getByRole('button', { name: 'Delete brand' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Apple Gift Card deleted.');
    expect(screen.queryByRole('article', { name: 'Apple Gift Card' })).not.toBeInTheDocument();
    expect(JSON.parse(String(requests('DELETE')[0][1].body))).toEqual({ reason: 'Supplier removed' });
  });
});
