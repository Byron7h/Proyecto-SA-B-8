import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { planningApi } from '../../api/planning';
import Button from '../../components/ui/Button';
import '../../styles/pages.css';

export default function InternalDashboard() {
  const [stats, setStats] = useState({
    creadas: 0,
    caducadas: 0,
    enProduccion: 0,
  });

  useEffect(() => {
    async function load() {
      try {
        const [creadas, caducadas, produccion] = await Promise.all([
          planningApi.obtenerCreadas(),
          planningApi.obtenerCaducadas(),
          planningApi.obtenerEnProduccion(),
        ]);

        setStats({
          creadas: creadas.data?.length || 0,
          caducadas: caducadas.data?.length || 0,
          enProduccion: produccion.data?.length || 0,
        });
      } catch {
        // Si el backend no responde se mantienen los valores por defecto
      }
    }

    load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Panel de control</h1>
          <p>Resumen del estado actual del sistema</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-accent">
          <div className="stat-card-label">Ordenes creadas</div>
          <div className="stat-card-value">{stats.creadas}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">En produccion</div>
          <div className="stat-card-value">{stats.enProduccion}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Ordenes caducadas</div>
          <div className="stat-card-value">{stats.caducadas}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Calidad</div>
          <div className="stat-card-value" style={{ color: 'var(--color-text-muted)' }}>--</div>
        </div>
      </div>

      <div className="stats-grid">
        <Link to="/planificacion">
          <Button variant="primary">Ver ordenes de planificacion</Button>
        </Link>
        <Link to="/planificacion/nueva">
          <Button variant="secondary">Crear nueva orden</Button>
        </Link>
      </div>
    </div>
  );
}
