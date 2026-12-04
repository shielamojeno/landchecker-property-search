import '@testing-library/jest-dom';

// jsdom has no IntersectionObserver; this mock lets tests trigger it manually.
class MockIntersectionObserver {
  static instances = [];

  constructor(callback) {
    this.callback = callback;
    this.elements = [];
    MockIntersectionObserver.instances.push(this);
  }

  observe(el) {
    this.elements.push(el);
  }

  unobserve() {}

  disconnect() {
    this.elements = [];
  }

  trigger(isIntersecting = true) {
    this.callback(this.elements.map((target) => ({ isIntersecting, target })), this);
  }
}

global.IntersectionObserver = MockIntersectionObserver;
global.MockIntersectionObserver = MockIntersectionObserver;

beforeEach(() => {
  MockIntersectionObserver.instances = [];
  window.localStorage.clear();
});
