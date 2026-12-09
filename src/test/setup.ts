import '@testing-library/jest-dom/vitest';

vi.stubEnv('VITE_API_URL', 'https://api.danirukexchange.com/api/v1');

window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

afterEach(() => {
  localStorage.clear();
});
