import './Loading.css';

export default function Loading({ message = 'Cargando...' }) {
  return (
    <div className="loading-spinner">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
}
