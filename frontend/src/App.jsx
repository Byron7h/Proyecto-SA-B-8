import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/dashboard/Dashboard';
import PlanningList from './pages/planning/PlanningList';
import PlanningCreate from './pages/planning/PlanningCreate';
import PlanningEdit from './pages/planning/PlanningEdit';
import PlanningExpired from './pages/planning/PlanningExpired';
import PlanningProduction from './pages/planning/PlanningProduction';
import PlanningLogs from './pages/planning/PlanningLogs';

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
      </Route>
    </Routes>
  );
}

export default App;
