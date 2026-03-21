import { describe, it, expect, beforeEach } from 'vitest';
import api from '../api/axios';

const AUTH_STORAGE_KEY = import.meta.env.VITE_AUTH_STORAGE_KEY || 'pharm_usac_sa_access_token';

describe('Axios API Instance', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('debe agregar el token al header Authorization cuando existe en localStorage', () => {
    const testToken = 'test-token-12345';
    localStorage.setItem(AUTH_STORAGE_KEY, testToken);

    const config = { headers: {} };
    const interceptor = api.interceptors.request.handlers[0].fulfilled;
    const result = interceptor(config);

    expect(result.headers.Authorization).toBe(`Bearer ${testToken}`);
  });

  it('no debe agregar Authorization si no hay token en localStorage', () => {
    const config = { headers: {} };
    const interceptor = api.interceptors.request.handlers[0].fulfilled;
    const result = interceptor(config);

    expect(result.headers.Authorization).toBeUndefined();
  });

  it('debe mantener la baseURL y configuración de timeout', () => {
    expect(api.defaults.baseURL).toBe(import.meta.env.VITE_API_URL || '');
    expect(api.defaults.timeout).toBe(Number(import.meta.env.VITE_API_TIMEOUT || 15000));
  });
});
