import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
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
  QUALITY_SUPERVISOR_ROLES,
  CLIENT_ROLES,
  TICKET_CREATE_ROLES,
} from '../../constants/roles';
import './Sidebar.css';

const navigation = [
  {
    section: 'General',
    items: [
      { to: '/dashboard', label: 'Inicio', icon: 'home' },
      { to: '/perfil', label: 'Mi perfil', icon: 'user' },
    ],
  },
  {
    section: 'Tickets',
    items: [
      { to: '/tickets/crear', label: 'Crear ticket', icon: 'plus', allowedRoles: TICKET_CREATE_ROLES },
      { to: '/tickets/gestionar', label: 'Gestionar tickets', icon: 'alertTriangle' },
    ],
  },
  {
    section: 'Administración',
    items: [
      { to: '/admin/usuarios', label: 'Usuarios', icon: 'user', allowedRoles: ADMIN_ROLES },
      { to: '/admin/logs', label: 'Logs usuarios', icon: 'list', allowedRoles: ADMIN_ROLES },
    ],
  },
  {
    section: 'Planificacion',
    items: [
      { to: '/planificacion', label: 'Ordenes activas', icon: 'clipboard', allowedRoles: CHIEF_PLANNING_ROLES },
      { to: '/planificacion/nueva', label: 'Nueva orden', icon: 'plus', allowedRoles: CHIEF_PLANNING_ROLES },
      { to: '/planificacion/en-produccion', label: 'En produccion', icon: 'factory', allowedRoles: PLANNING_ROLES },
      { to: '/planificacion/caducadas', label: 'Caducadas', icon: 'clock', allowedRoles: ASSISTANT_PLANNING_ROLES },
      { to: '/planificacion/logs', label: 'Historial', icon: 'list', allowedRoles: ADMIN_ROLES },
    ],
  },
  {
    section: 'Inventario',
    items: [
      { to: '/inventario/lotes', label: 'Stock por lote', icon: 'box', allowedRoles: SUPERVISOR_INVENTORY_ROLES },
      { to: '/inventario/stock', label: 'Inventario general', icon: 'box', allowedRoles: INVENTORY_ROLES },
      { to: '/inventario/pedidos', label: 'Pedidos', icon: 'truck', allowedRoles: OPERATOR_INVENTORY_ROLES },
      { to: '/inventario/pedidos/nuevo', label: 'Nuevo pedido', icon: 'plus', allowedRoles: OPERATOR_INVENTORY_ROLES },
      { to: '/inventario/logs', label: 'Historial', icon: 'list', allowedRoles: ADMIN_ROLES },
    ],
  },
  {
    section: 'Produccion',
    items: [
      { to: '/produccion/formulas', label: 'Formulas', icon: 'clipboard', allowedRoles: SUPERVISOR_PRODUCTION_ROLES },
      { to: '/produccion/lotes', label: 'Lotes', icon: 'box', allowedRoles: PRODUCTION_ROLES },
      { to: '/produccion/ordenes', label: 'Ordenes', icon: 'factory', allowedRoles: SUPERVISOR_PRODUCTION_ROLES },
      { to: '/produccion/logs', label: 'Historial', icon: 'list', allowedRoles: ADMIN_ROLES },
    ],
  },
  {
    section: 'E-commerce',
    items: [
      { to: '/ecommerce/catalogo', label: 'Catalogo', icon: 'box', allowedRoles: CLIENT_ROLES },
      { to: '/ecommerce/carrito', label: 'Shopping cart', icon: 'cart', allowedRoles: CLIENT_ROLES },
    ],
  },
  {
    section: 'Calidad',
    items: [
      {
        to: '/calidad/supervision',
        label: 'Muestreo (Supervisión)',
        icon: 'shield',
        allowedRoles: QUALITY_SUPERVISOR_ROLES,
      },
      {
        to: '/calidad/analisis',
        label: 'Muestreo (Análisis)',
        icon: 'shield',
        allowedRoles: QUALITY_OPERATOR_ROLES,
      },
      { to: '/calidad/logs', label: 'Historial', icon: 'list', allowedRoles: ADMIN_ROLES },
    ],
  },
];

const icons = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21a8 8 0 00-16 0" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  clipboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  factory: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20V8l5 4V8l5 4V4l10 8v8H2z" />
    </svg>
  ),
  box: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  ),
  alertTriangle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  truck: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="15" height="13" />
      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  ),
  cart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="20" r="1" />
      <circle cx="20" cy="20" r="1" />
      <path d="M1 1h4l2.68 11.39a2 2 0 001.95 1.61h8.72a2 2 0 001.95-1.61L23 6H6" />
    </svg>
  ),
};

export default function Sidebar() {
  const { user } = useAuth();
  const currentRole = user?.rol;

  const hasAccess = (item) => {
    if (!Array.isArray(item.allowedRoles) || item.allowedRoles.length === 0) {
      return true;
    }

    return Boolean(currentRole) && item.allowedRoles.includes(currentRole);
  };

  const visibleNavigation = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasAccess(item)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>PHARM – USAC.SA</h1>
        <span>Sistema de Gestion</span>
      </div>

      <nav className="sidebar-nav">
        {visibleNavigation.map((group) => (
          <div key={group.section} className="sidebar-section">
            <div className="sidebar-section-title">{group.section}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.disabled ? '#' : item.to}
                end={item.to === '/dashboard'}
                className={({ isActive }) =>
                  `sidebar-link${isActive && !item.disabled ? ' active' : ''}${item.disabled ? ' disabled' : ''}`
                }
                onClick={(e) => item.disabled && e.preventDefault()}
                style={item.disabled ? { opacity: 0.35, cursor: 'not-allowed' } : {}}
              >
                {icons[item.icon]}
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
