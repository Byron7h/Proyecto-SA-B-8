import './Badge.css';

const LABELS = {
  creada: 'Creada',
  modificando: 'Modificando',
  para_producir: 'Para producir',
  eliminada: 'Eliminada',
  caducada: 'Caducada',
  disponible: 'Disponible',
  agotado: 'Agotado',
  pendiente: 'Pendiente',
  'en tránsito': 'En Transito',
  finalizado: 'Finalizado',
};

export default function Badge({ estado }) {
  const key = estado?.toLowerCase() || 'creada';
  return (
    <span className={`badge badge-${key.replace(/\s+/g, '_')}`}>
      {LABELS[key] || estado}
    </span>
  );
}

