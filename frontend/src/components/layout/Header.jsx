import { useLocation } from 'react-router-dom';
import './Header.css';

const PAGE_TITLES = {
  '/': 'Inicio',
  '/planificacion': 'Ordenes de planificacion',
  '/planificacion/nueva': 'Nueva orden',
  '/planificacion/en-produccion': 'Ordenes en produccion',
  '/planificacion/caducadas': 'Ordenes caducadas',
  '/planificacion/logs': 'Historial de actividad',
};

function getTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];

  if (pathname.startsWith('/planificacion/') && pathname.includes('/editar')) {
    return 'Editar orden';
  }

  return 'PharmFlow';
}

export default function Header() {
  const { pathname } = useLocation();
  const title = getTitle(pathname);

  return (
    <header className="header">
      <h2 className="header-title">{title}</h2>
      <div className="header-right">
        <div className="header-user">
          <div className="header-avatar">U</div>
          <span>Usuario</span>
        </div>
      </div>
    </header>
  );
}
