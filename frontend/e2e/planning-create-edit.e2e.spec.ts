import { test, expect, request } from '@playwright/test';

const API_BASE_URL = (process.env.PW_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const AUTH_STORAGE_KEY = process.env.PW_AUTH_STORAGE_KEY || 'pharm-users-dev-secret';

function resolveApiData(payload: any) {
  return payload?.data ?? payload;
}

function formatDate(offsetDays: number) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().split('T')[0];
}

async function loginAndGetToken() {
  const username = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;

  if (!username || !password) {
    throw new Error('Define E2E_USERNAME y E2E_PASSWORD para ejecutar la e2e de planning.');
  }

  const api = await request.newContext({ baseURL: API_BASE_URL });
  const response = await api.post('/api/auth/login', {
    data: { username, password },
  });

  if (!response.ok()) {
    throw new Error(`Login API fallo con status ${response.status()}.`);
  }

  const rawBody = await response.json();
  const body = resolveApiData(rawBody);
  const token = body?.accessToken || body?.token;

  await api.dispose();

  if (!token) {
    throw new Error(`No se encontro token en login: ${JSON.stringify(rawBody)}`);
  }

  return token;
}

test('flujo planning: crear, modificar, enviar a produccion y validar estado', async ({ page }) => {
  const unique = Date.now();
  const productoInicial = `Playwright Jarabe ${unique}`;
  const productoEditado = `Playwright Jarabe Editado ${unique}`;

  // Se autentica por API para evitar fragilidad del flujo visual de login.
  const token = await loginAndGetToken();

  await page.goto('/login');
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [AUTH_STORAGE_KEY, token],
  );

  // 1) Crear orden en planning.
  await page.goto('/planificacion/nueva');
  await expect(
    page.getByRole('heading', { name: /Nueva orden de planificacion/i }),
  ).toBeVisible();

  await page.getByLabel('Producto').fill(productoInicial);
  await page.getByLabel('Descripcion').fill('Orden creada desde e2e Playwright');
  await page.getByLabel('Cantidad').fill('25');
  await page.getByLabel('Fecha de vencimiento').fill(formatDate(10));
  await page.getByRole('button', { name: 'Crear orden' }).click();

  await page.waitForURL('**/planificacion');
  await expect(
    page.getByRole('heading', { name: /Ordenes de planificacion/i }),
  ).toBeVisible();

  // 2) Verificar presencia inicial de la orden creada.
  const filaCreada = page.locator('tbody tr', { hasText: productoInicial });
  await expect(filaCreada).toBeVisible();

  // 3) Modificar la orden y guardar.
  await filaCreada.getByRole('button', { name: 'Modificar' }).click();
  await page.waitForURL(/\/planificacion\/\d+\/editar$/);

  await expect(
    page.getByRole('heading', { name: /Editar orden #/i }),
  ).toBeVisible();

  await page.getByLabel('Producto').fill(productoEditado);
  await page.getByLabel('Descripcion').fill('Orden modificada desde e2e Playwright');
  await page.getByLabel('Cantidad').fill('30');
  await page.getByLabel('Fecha de vencimiento').fill(formatDate(20));
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  await page.waitForURL('**/planificacion');
  const filaEditada = page.locator('tbody tr', { hasText: productoEditado });
  await expect(filaEditada).toBeVisible();

  // 4) Enviar a produccion y confirmar el modal.
  await filaEditada.getByRole('button', { name: 'Produccion' }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();

  // 5) Validar cambio de estado visual en la tabla.
  const filaEnviada = page.locator('tbody tr', { hasText: productoEditado });
  await expect(filaEnviada).toContainText('Para producir');

  // Cuando ya esta en para_producir, no deberia mostrar acciones de modificacion.
  await expect(filaEnviada.getByRole('button', { name: 'Modificar' })).toHaveCount(0);
  await expect(filaEnviada.getByRole('button', { name: 'Produccion' })).toHaveCount(0);
});
