import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/dashboard/Dashboard';
import PlanningList from './pages/planning/PlanningList';
import PlanningCreate from './pages/planning/PlanningCreate';
import PlanningEdit from './pages/planning/PlanningEdit';
import PlanningExpired from './pages/planning/PlanningExpired';
import PlanningProduction from './pages/planning/PlanningProduction';
import PlanningLogs from './pages/planning/PlanningLogs';
import StockList from './pages/inventario/StockList';
import StockLotes from './pages/inventario/StockLotes';
import StockBajo from './pages/inventario/StockBajo';
import PedidosList from './pages/inventario/PedidosList';
import PedidoCreate from './pages/inventario/PedidoCreate';
import PedidoDetalle from './pages/inventario/PedidoDetalle';
import InventarioLogs from './pages/inventario/InventarioLogs';
import ProductionFormulas from './pages/production/ProductionFormulas';
import ProductionLotes from './pages/production/ProductionLotes';
import ProductionOrdenes from './pages/production/ProductionOrdenes';
import ProductionLogs from './pages/production/ProductionLogs';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/planificacion" element={<PlanningList />} />
        <Route path="/planificacion/nueva" element={<PlanningCreate />} />
        <Route path="/planificacion/en-produccion" element={<PlanningProduction />} />
        <Route path="/planificacion/caducadas" element={<PlanningExpired />} />
        <Route path="/planificacion/logs" element={<PlanningLogs />} />
        <Route path="/planificacion/:id/editar" element={<PlanningEdit />} />
        <Route path="/inventario/stock" element={<StockList />} />
        <Route path="/inventario/lotes" element={<StockLotes />} />
        <Route path="/inventario/bajo-stock" element={<StockBajo />} />
        <Route path="/inventario/pedidos" element={<PedidosList />} />
        <Route path="/inventario/pedidos/nuevo" element={<PedidoCreate />} />
        <Route path="/inventario/pedidos/:id" element={<PedidoDetalle />} />
        <Route path="/inventario/logs" element={<InventarioLogs />} />
        <Route path="/produccion/formulas" element={<ProductionFormulas />} />
        <Route path="/produccion/lotes" element={<ProductionLotes />} />
        <Route path="/produccion/ordenes" element={<ProductionOrdenes />} />
        <Route path="/produccion/logs" element={<ProductionLogs />} />
      </Route>
    </Routes>
  );
}

export default App;
