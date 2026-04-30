import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import Login from '../pages/users/Login';
import Register from '../pages/users/Register';
import VerifyEmail from '../pages/users/VerifyEmail';
import SetInitialPassword from '../pages/users/SetInitialPassword';
import ResetPassword from '../pages/users/ResetPassword';
import ForgotPassword from '../pages/users/ForgotPassword';
import ResendVerification from '../pages/users/ResendVerification';
import ResendPasswordSetup from '../pages/users/ResendPasswordSetup';
import ClientProfile from '../pages/users/ClientProfile';
import Dashboard from '../pages/dashboard/DashboardRouter';
import PublicStartPage from '../pages/public/PublicStartPage';
import EcommerceCatalog from '../pages/ecommerce/EcommerceCatalog';
import EcommerceCart from '../pages/ecommerce/EcommerceCart';
import PaymentCheckout from '../pages/ecommerce/PaymentCheckout';
import PaymentSuccess from '../pages/ecommerce/PaymentSuccess';
import PaymentCancel from '../pages/ecommerce/PaymentCancel';
import PlanningList from '../pages/planning/PlanningList';
import PlanningCreate from '../pages/planning/planningCreate';
import PlanningEdit from '../pages/planning/PlanningEdit';
import PlanningExpired from '../pages/planning/PlanningExpired';
import PlanningProduction from '../pages/planning/PlanningProduction';
import PlanningLogs from '../pages/planning/PlanningLogs';
import StockLotes from '../pages/inventario/StockLotes';
import StockList from '../pages/inventario/StockList';
import StockBajo from '../pages/inventario/stockBajo';
import PedidosList from '../pages/inventario/PedidosList';
import PedidoCreate from '../pages/inventario/PedidoCreate';
import PedidoDetalle from '../pages/inventario/PedidoDetalle';
import InventarioLogs from '../pages/inventario/inventarioLogs';
import ProductionFormulas from '../pages/production/ProductionFormulas';
import ProductionLotes from '../pages/production/ProductionLotes';
import ProductionOrdenes from '../pages/production/ProductionOrdenes';
import ProductionLogs from '../pages/production/ProductionLogs';
import QualitySampling from '../pages/quality/QualitySampling';
import QualityLogs from '../pages/quality/QualityLogs';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminLogs from '../pages/admin/AdminLogs';
import TicketsCreatePage from '../pages/tickets/TicketsCreatePage';
import TicketsManagePage from '../pages/tickets/TicketsManagePage';
import PublicRoute from './PublicRoute';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../context/useAuth';
import {
  ADMIN_ROLES,
  INVENTORY_ROLES,
  SUPERVISOR_INVENTORY_ROLES,
  OPERATOR_INVENTORY_ROLES,
  PLANNING_ROLES,
  CHIEF_PLANNING_ROLES,
  ASSISTANT_PLANNING_ROLES,
  PRODUCTION_ROLES,
  SUPERVISOR_PRODUCTION_ROLES,
  QUALITY_OPERATOR_ROLES,
  QUALITY_ROLES,
  QUALITY_SUPERVISOR_ROLES,
  ROLE_NAME,
  TICKET_CREATE_ROLES,
  CLIENT_ROLES,
} from '../constants/roles';

function QualityLanding() {
  const { user } = useAuth();
  const currentRole =
    typeof user?.rol === 'string' ? user.rol : user?.rol?.name;

  if (currentRole === ROLE_NAME.OPERATOR_QC) {
    return <Navigate to="/calidad/analisis" replace />;
  }

  if (
    currentRole === ROLE_NAME.ADMIN ||
    currentRole === ROLE_NAME.SUPERVISOR_QC
  ) {
    return <Navigate to="/calidad/supervision" replace />;
  }

  return <Navigate to="/dashboard" replace />;
}

export default function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={<PublicStartPage />}
      />

      <Route
        path="/login"
        element={(
          <PublicRoute>
            <Login />
          </PublicRoute>
        )}
      />

      <Route
        path="/registro"
        element={(
          <PublicRoute>
            <Register />
          </PublicRoute>
        )}
      />

      <Route
        path="/catalogo"
        element={isAuthenticated ? <Navigate to="/ecommerce/catalogo" replace /> : <EcommerceCatalog />}
      />

      <Route
        path="/auth/forgot-password"
        element={(
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        )}
      />

      <Route
        path="/auth/verify-email"
        element={(
          <PublicRoute>
            <VerifyEmail />
          </PublicRoute>
        )}
      />

      <Route
        path="/auth/resend-verification"
        element={(
          <PublicRoute>
            <ResendVerification />
          </PublicRoute>
        )}
      />

      <Route
        path="/auth/resend-password-setup"
        element={(
          <PublicRoute>
            <ResendPasswordSetup />
          </PublicRoute>
        )}
      />

      <Route
        path="/auth/set-initial-password"
        element={(
          <PublicRoute>
            <SetInitialPassword />
          </PublicRoute>
        )}
      />

      <Route
        path="/auth/reset-password"
        element={(
          <PublicRoute>
            <ResetPassword />
          </PublicRoute>
        )}
      />

      <Route
        element={(
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        )}
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/perfil" element={<ClientProfile />} />
        <Route path="/tickets" element={<Navigate to="/tickets/gestionar" replace />} />
        <Route
          path="/tickets/crear"
          element={(
            <ProtectedRoute allowedRoles={TICKET_CREATE_ROLES}>
              <TicketsCreatePage />
            </ProtectedRoute>
          )}
        />
        <Route path="/tickets/gestionar" element={<TicketsManagePage />} />
        <Route
          path="/admin/usuarios"
          element={(
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <AdminUsers />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin/logs"
          element={(
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <AdminLogs />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/planificacion"
          element={(
            <ProtectedRoute allowedRoles={CHIEF_PLANNING_ROLES}>
              <PlanningList />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/planificacion/nueva"
          element={(
            <ProtectedRoute allowedRoles={CHIEF_PLANNING_ROLES}>
              <PlanningCreate />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/planificacion/en-produccion"
          element={(
            <ProtectedRoute allowedRoles={PLANNING_ROLES}>
              <PlanningProduction />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/planificacion/caducadas"
          element={(
            <ProtectedRoute allowedRoles={ASSISTANT_PLANNING_ROLES}>
              <PlanningExpired />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/planificacion/logs"
          element={(
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <PlanningLogs />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/planificacion/:id/editar"
          element={(
            <ProtectedRoute allowedRoles={CHIEF_PLANNING_ROLES}>
              <PlanningEdit />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/ecommerce/catalogo"
          element={<EcommerceCatalog />}
        />
        <Route
          path="/ecommerce/carrito"
          element={(
            <ProtectedRoute allowedRoles={CLIENT_ROLES}>
              <EcommerceCart />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/payment"
          element={(
            <ProtectedRoute allowedRoles={CLIENT_ROLES}>
              <PaymentCheckout />
            </ProtectedRoute>
          )}
        />

        <Route
          path="/inventario/lotes"
          element={(
            <ProtectedRoute allowedRoles={SUPERVISOR_INVENTORY_ROLES}>
              <StockLotes />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/inventario/stock"
          element={(
            <ProtectedRoute allowedRoles={INVENTORY_ROLES}>
              <StockList />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/inventario/bajo-stock"
          element={(
            <ProtectedRoute allowedRoles={INVENTORY_ROLES}>
              <StockBajo />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/inventario/pedidos"
          element={(
            <ProtectedRoute allowedRoles={OPERATOR_INVENTORY_ROLES}>
              <PedidosList />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/inventario/pedidos/nuevo"
          element={(
            <ProtectedRoute allowedRoles={OPERATOR_INVENTORY_ROLES}>
              <PedidoCreate />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/inventario/pedidos/:id"
          element={(
            <ProtectedRoute allowedRoles={OPERATOR_INVENTORY_ROLES}>
              <PedidoDetalle />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/inventario/logs"
          element={(
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <InventarioLogs />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/produccion/formulas"
          element={(
            <ProtectedRoute allowedRoles={SUPERVISOR_PRODUCTION_ROLES}>
              <ProductionFormulas />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/produccion/lotes"
          element={(
            <ProtectedRoute allowedRoles={PRODUCTION_ROLES}>
              <ProductionLotes />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/produccion/ordenes"
          element={(
            <ProtectedRoute allowedRoles={SUPERVISOR_PRODUCTION_ROLES}>
              <ProductionOrdenes />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/produccion/logs"
          element={(
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <ProductionLogs />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/calidad"
          element={(
            <ProtectedRoute allowedRoles={QUALITY_ROLES}>
              <QualityLanding />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/calidad/muestreo"
          element={(
            <ProtectedRoute allowedRoles={QUALITY_ROLES}>
              <QualityLanding />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/calidad/supervision"
          element={(
            <ProtectedRoute allowedRoles={QUALITY_SUPERVISOR_ROLES}>
              <QualitySampling viewMode="supervisor" />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/calidad/analisis"
          element={(
            <ProtectedRoute allowedRoles={QUALITY_OPERATOR_ROLES}>
              <QualitySampling viewMode="operator" />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/calidad/logs"
          element={(
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <QualityLogs />
            </ProtectedRoute>
          )}
        />
      </Route>

      <Route
        path="/payment/success"
        element={<PaymentSuccess />}
      />
      <Route
        path="/payment/cancel"
        element={<PaymentCancel />}
      />
    </Routes>
  );
}
