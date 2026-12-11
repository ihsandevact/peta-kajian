/* global jest */
// Reanimated's JS implementation (picked by jest.resolver.js) reads
// prefers-reduced-motion through matchMedia, which the test environment lacks.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

// Swap Reanimated for its official mock: animations resolve immediately and
// the hooks keep their API.
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
