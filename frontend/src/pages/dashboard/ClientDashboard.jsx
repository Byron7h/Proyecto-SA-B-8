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

        <Link to="/catalogo" className="client-dashboard-card client-dashboard-card-active">
          <div className="client-dashboard-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5H2v7" />
              <path d="M15 19h7v-7" />
              <path d="M2 12a10 10 0 0117-7L22 8" />
              <path d="M22 12a10 10 0 01-17 7L2 16" />
            </svg>
          </div>
          <div>
            <h3>Catálogo</h3>
            <p>Explorar productos disponibles</p>
          </div>
        </Link>

        <Link to="/ecommerce/carrito" className="client-dashboard-card client-dashboard-card-active">
          <div className="client-dashboard-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </div>
          <div>
            <h3>Carrito de compras</h3>
            <p>Revisar descuentos y finalizar compra</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
