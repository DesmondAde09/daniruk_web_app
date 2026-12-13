import '@testing-library/jest-dom/vitest';

vi.stubEnv('VITE_API_URL', 'https://api.danirukexchange.com/api/v1');
vi.stubEnv('VITE_ENABLE_BANKING', 'true');
vi.stubEnv('VITE_ENABLE_BILLS', 'true');

window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

afterEach(() => {
  localStorage.clear();
});
