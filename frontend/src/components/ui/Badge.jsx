import './Badge.css';

const LABELS = {
  creada: 'Creada',
  modificando: 'Modificando',
  para_producir: 'Para producir',
  eliminada: 'Eliminada',
  caducada: 'Caducada',
};

export default function Badge({ estado }) {
  const key = estado?.toLowerCase() || 'creada';
  return (
    <span className={`badge badge-${key}`}>
      {LABELS[key] || estado}
    </span>
  );
}
