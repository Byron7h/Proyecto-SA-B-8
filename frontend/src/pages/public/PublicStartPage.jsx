import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import '../../styles/public-start.css';

export default function PublicStartPage() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <div className="public-start-loading">Cargando plataforma...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <main className="public-start-page">
      <section className="public-start-hero">
        <p className="public-start-eyebrow">PHARM - USAC.SA</p>
        <h1>Plataforma de Gestion Farmaceutica</h1>
        <p>
          Ingresa a tu panel o explora el catalogo publico para iniciar compras de forma
          rapida y segura.
        </p>

        <div className="public-start-actions">
          <Link className="public-start-btn public-start-btn-primary" to="/login">
            Iniciar sesion
          </Link>
          <Link className="public-start-btn public-start-btn-secondary" to="/catalogo">
            Ver catalogo
          </Link>
        </div>
      </section>
    </main>
  );
}
