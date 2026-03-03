import { Route, Routes } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import Login from '../pages/auth/Login';
import Dashboard from '../pages/dashboard/Dashboard';
import PlanningList from '../pages/planning/PlanningList';
import PlanningCreate from '../pages/planning/PlanningCreate';
import PlanningEdit from '../pages/planning/PlanningEdit';
import PlanningExpired from '../pages/planning/PlanningExpired';
import PlanningProduction from '../pages/planning/PlanningProduction';
import PlanningLogs from '../pages/planning/PlanningLogs';
import StockList from '../pages/inventario/StockList';
import StockBajo from '../pages/inventario/StockBajo';
import PedidosList from '../pages/inventario/PedidosList';
import PedidoCreate from '../pages/inventario/PedidoCreate';
import PedidoDetalle from '../pages/inventario/PedidoDetalle';
import InventarioLogs from '../pages/inventario/InventarioLogs';
import PublicRoute from './PublicRoute';

export default function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={(
          <PublicRoute>
            <Login />
          </PublicRoute>
        )}
      />

      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/planificacion" element={<PlanningList />} />
        <Route path="/planificacion/nueva" element={<PlanningCreate />} />
        <Route path="/planificacion/en-produccion" element={<PlanningProduction />} />
        <Route path="/planificacion/caducadas" element={<PlanningExpired />} />
        <Route path="/planificacion/logs" element={<PlanningLogs />} />
        <Route path="/planificacion/:id/editar" element={<PlanningEdit />} />
        <Route path="/inventario/stock" element={<StockList />} />
        <Route path="/inventario/bajo-stock" element={<StockBajo />} />
        <Route path="/inventario/pedidos" element={<PedidosList />} />
        <Route path="/inventario/pedidos/nuevo" element={<PedidoCreate />} />
        <Route path="/inventario/pedidos/:id" element={<PedidoDetalle />} />
        <Route path="/inventario/logs" element={<InventarioLogs />} />
      </Route>
    </Routes>
  );
}
