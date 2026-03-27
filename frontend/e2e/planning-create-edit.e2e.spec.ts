import { test, expect, request } from '@playwright/test';

const API_BASE_URL = (process.env.PW_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const AUTH_STORAGE_KEY = process.env.PW_AUTH_STORAGE_KEY || 'pharm-users-dev-secret';

const CHIEF_USERNAME = process.env.E2E_USERNAME || '';
const CHIEF_PASSWORD = process.env.E2E_PASSWORD || '';
const ASSISTANT_USERNAME = process.env.E2E_ASSISTANT_USERNAME || '';
const ASSISTANT_PASSWORD = process.env.E2E_ASSISTANT_PASSWORD || '';

function resolveApiData(payload: any) {
  return payload?.data ?? payload;
}

function formatDate(offsetDays: number) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().split('T')[0];
}

async function loginAndGetToken() {
  const username = CHIEF_USERNAME;
  const password = CHIEF_PASSWORD;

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

async function loginByApi(username: string, password: string) {
  const api = await request.newContext({ baseURL: API_BASE_URL });
  const response = await api.post('/api/auth/login', {
    data: { username, password },
  });

  if (!response.ok()) {
    throw new Error(`Login API fallo con status ${response.status()} para ${username}.`);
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

async function authenticateByStorage(page: import('@playwright/test').Page, token: string) {
  await page.goto('/login');
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [AUTH_STORAGE_KEY, token],
  );
}

test.describe('Planning E2E', () => {
  test('jefe/admin: crear, modificar, enviar a produccion y validar en lista de produccion', async ({ page }) => {
    const unique = Date.now();
    const productoInicial = `Playwright Jarabe ${unique}`;
    const productoEditado = `Playwright Jarabe Editado ${unique}`;

    // Se autentica por API para evitar fragilidad del flujo visual de login.
    const token = await loginAndGetToken();

    await authenticateByStorage(page, token);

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
      page.locator('h2.header-title', { hasText: 'Ordenes de planificacion' }),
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
    // Esperar a que la tabla se actualice tras la edición
    // Esperar hasta 5 segundos a que aparezca la fila editada (retry, flexible)
    const filas = page.locator('tbody tr');
    let encontrada = false;
    for (let i = 0; i < 10; i++) {
      const count = await filas.count();
      for (let j = 0; j < count; j++) {
        const text = (await filas.nth(j).innerText()).replace(/\s+/g, ' ').toLowerCase();
        if (text.includes(productoEditado.toLowerCase())) {
          encontrada = true;
          break;
        }
      }
      if (encontrada) break;
      await page.waitForTimeout(500);
    }
    if (!encontrada) {
      // Log de todas las filas para depuración
      const count = await filas.count();
      let log = `No se encontró la fila editada. Filas actuales:\n`;
      for (let j = 0; j < count; j++) {
        log += `Fila ${j}: ` + (await filas.nth(j).innerText()) + '\n';
      }
      console.log(log);
      throw new Error('No se encontró la fila editada en la tabla principal tras editar.');
    }
    // Ahora sí, obtener el locator de la fila editada para los siguientes pasos
    const filaEditada = page.locator('tbody tr', { hasText: productoEditado });
    await expect(filaEditada).toBeVisible({ timeout: 1000 });

    // 4) Enviar a produccion y confirmar el modal.
    // Hacer el selector más robusto por si el nombre cambia o hay espacios
    const btnProduccion = await filaEditada.getByRole('button', { name: /Producci[oó]n/i });
    await expect(btnProduccion).toBeVisible();
    await btnProduccion.click();
    // Confirmar en el modal
    const btnConfirmar = page.getByRole('button', { name: /Confirmar/i });
    await expect(btnConfirmar).toBeVisible();
    await btnConfirmar.click();
    // Validar que la orden ya no aparece en la tabla principal
    await page.waitForTimeout(1000);
    await expect(page.locator('tbody tr', { hasText: productoEditado })).toHaveCount(0);

    // 5) Ir directamente a la ruta de órdenes en producción y validar el estado.
    await page.goto('/planificacion/en-produccion');
    await expect(
      page.locator('h2.header-title', { hasText: /Ordenes en produccion/i }),
    ).toBeVisible();
    const filaEnviada = page.locator('tbody tr', { hasText: productoEditado });
    await expect(filaEnviada).toBeVisible();
    await expect(filaEnviada).toContainText('Para producir');
    // Cuando ya está en para_producir, no debería mostrar acciones de modificación.
    await expect(filaEnviada.getByRole('button', { name: 'Modificar' })).toHaveCount(0);
    await expect(filaEnviada.getByRole('button', { name: 'Produccion' })).toHaveCount(0);
  });

  test('asistente: no puede entrar al flujo de jefe (crear/listar/editar)', async ({ page }) => {
    test.skip(
      !ASSISTANT_USERNAME || !ASSISTANT_PASSWORD,
      'Define E2E_ASSISTANT_USERNAME y E2E_ASSISTANT_PASSWORD para validar permisos del asistente.',
    );

    const assistantToken = await loginByApi(ASSISTANT_USERNAME, ASSISTANT_PASSWORD);
    await authenticateByStorage(page, assistantToken);

    // El asistente no tiene permiso para el listado principal de /planificacion.
    await page.goto('/planificacion');
    await page.waitForURL((url) => !url.pathname.startsWith('/planificacion'));
    await expect(page).not.toHaveURL(/\/planificacion$/);

    // Tampoco para crear y editar (rutas exclusivas de jefe/admin).
    await page.goto('/planificacion/nueva');
    await page.waitForURL((url) => !url.pathname.startsWith('/planificacion/nueva'));
    await expect(page).not.toHaveURL(/\/planificacion\/nueva$/);

    await page.goto('/planificacion/1/editar');
    await page.waitForURL((url) => !/\/planificacion\/\d+\/editar$/.test(url.pathname));
    await expect(page).not.toHaveURL(/\/planificacion\/\d+\/editar$/);
  });
});
