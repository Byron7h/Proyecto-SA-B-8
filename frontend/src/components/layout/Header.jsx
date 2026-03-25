import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import './header.css';

const PAGE_TITLES = {
  '/dashboard': 'Inicio',
  '/perfil': 'Mi perfil',
  '/planificacion': 'Ordenes de planificacion',
  '/planificacion/nueva': 'Nueva orden',
  '/planificacion/en-produccion': 'Ordenes en produccion',
  '/planificacion/caducadas': 'Ordenes caducadas',
  '/planificacion/logs': 'Historial de actividad',
  '/catalogo': 'Catalogo de productos',
  '/ecommerce/carrito': 'Shopping cart',
  '/inventario/lotes': 'Stock por lote',
  '/inventario/stock': 'Inventario general',
  '/inventario/bajo-stock': 'Productos con bajo stock',
  '/inventario/pedidos': 'Pedidos de distribucion',
  '/inventario/pedidos/nuevo': 'Nuevo pedido',
  '/inventario/logs': 'Historial de inventario',
  '/calidad': 'Control de calidad',
  '/calidad/muestreo': 'Control de calidad',
  '/calidad/supervision': 'Muestreo - Supervisión',
  '/calidad/analisis': 'Muestreo - Análisis',
  '/calidad/logs': 'Historial de quality',
};

function getTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];

  if (pathname.startsWith('/planificacion/') && pathname.includes('/editar')) {
    return 'Editar orden';
  }

  if (pathname.startsWith('/inventario/pedidos/') && pathname !== '/inventario/pedidos/nuevo') {
    return 'Detalle del pedido';
  }

  return 'PHARM – USAC.SA';
}

export default function Header() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const title = getTitle(pathname);
  const username = user?.username || 'Usuario';
  const role = typeof user?.rol === 'string'
    ? user.rol
    : user?.rol?.name || 'SIN ROL';
  const initial = username.charAt(0).toUpperCase();

  return (
    <header className="header">
      <h2 className="header-title">{title}</h2>
      <div className="header-right">
        <div className="header-user">
          <div className="header-avatar">{initial}</div>
          <div className="header-user-info">
            <span className="header-username">{username}</span>
            <span className="header-role">{role}</span>
          </div>
        </div>
        <button className="header-logout" type="button" onClick={logout}>Salir</button>
      </div>
    </header>
  );
}
