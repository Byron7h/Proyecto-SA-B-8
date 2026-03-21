import '@testing-library/jest-dom';

// Limpiar localStorage después de cada prueba
afterEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
