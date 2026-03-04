import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import ClientDashboard from './ClientDashboard';
import InternalDashboard from './InternalDashboard';

export default function DashboardRouter() {
  const { user } = useAuth();

  if (user?.rol === ROLE_NAME.CLIENT) {
    return <ClientDashboard />;
  }

  return <InternalDashboard />;
}
