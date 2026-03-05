import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import { usersApi } from '../../api/users';
import '../../styles/pages.css';

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    pendingUsers: 0,
    totalRoles: 0,
    totalLogs: 0,
  });

  useEffect(() => {
    async function load() {
      try {
        const [usersResponse, rolesResponse, logsResponse] = await Promise.all([
          usersApi.listUsers({ page: 1, limit: 100 }),
          usersApi.listRoles(),
          usersApi.listLogs({ page: 1, limit: 1 }),
        ]);

        const usersData = resolveApiData(usersResponse);
        const rolesData = resolveApiData(rolesResponse);
        const logsData = resolveApiData(logsResponse);

        const users = usersData.users || [];
        const activeUsers = users.filter((user) => user.status === 'ACTIVE').length;
        const inactiveUsers = users.filter((user) => user.status === 'INACTIVE').length;
        const pendingUsers = users.filter((user) => user.status === 'PENDING').length;

        setStats({
          totalUsers: usersData.meta?.total ?? users.length,
          activeUsers,
          inactiveUsers,
          pendingUsers,
          totalRoles: (rolesData.roles || []).length,
          totalLogs: logsData.meta?.total ?? 0,
        });
      } catch {
        // Si falla la carga inicial se mantienen valores en 0
      }
    }

    load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard Administrador</h1>
          <p>Tienes acceso completo a gestión de usuarios, roles y auditoría del sistema.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-accent">
          <div className="stat-card-label">Usuarios totales</div>
          <div className="stat-card-value">{stats.totalUsers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Usuarios activos</div>
          <div className="stat-card-value">{stats.activeUsers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Usuarios inactivos</div>
          <div className="stat-card-value">{stats.inactiveUsers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Usuarios pendientes</div>
          <div className="stat-card-value">{stats.pendingUsers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Roles configurados</div>
          <div className="stat-card-value">{stats.totalRoles}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Eventos de auditoría</div>
          <div className="stat-card-value">{stats.totalLogs}</div>
        </div>
      </div>

      <div className="stats-grid">
        <Link to="/admin/usuarios">
          <Button variant="primary">Gestión de usuarios y roles</Button>
        </Link>
        <Link to="/admin/logs">
          <Button variant="secondary">Ver auditoría (logs)</Button>
        </Link>
        <Link to="/planificacion">
          <Button variant="secondary">Entrar a planificación</Button>
        </Link>
        <Link to="/inventario/stock">
          <Button variant="secondary">Entrar a inventario</Button>
        </Link>
      </div>
    </div>
  );
}
