import { Link } from 'react-router-dom';
import '../../styles/pages.css';

export default function ClientDashboard() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Bienvenido</h1>
          <p>Tu espacio personal</p>
        </div>
      </div>

      <div className="client-dashboard-grid">
        <Link to="/perfil" className="client-dashboard-card client-dashboard-card-active">
          <div className="client-dashboard-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21a8 8 0 00-16 0" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div>
            <h3>Mi perfil</h3>
            <p>Actualizar mis datos</p>
          </div>
        </Link>

        <article className="client-dashboard-card client-dashboard-card-muted" aria-disabled="true">
          <div className="client-dashboard-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5H2v7" />
              <path d="M15 19h7v-7" />
              <path d="M2 12a10 10 0 0117-7L22 8" />
              <path d="M22 12a10 10 0 01-17 7L2 16" />
            </svg>
          </div>
          <div>
            <h3>Pedidos</h3>
            <span className="client-dashboard-chip">Próximamente</span>
          </div>
        </article>

        <article className="client-dashboard-card client-dashboard-card-muted" aria-disabled="true">
          <div className="client-dashboard-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </div>
          <div>
            <h3>Historial de compras</h3>
            <span className="client-dashboard-chip">Próximamente</span>
          </div>
        </article>
      </div>
    </div>
  );
}
