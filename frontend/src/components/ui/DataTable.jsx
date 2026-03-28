import './DataTable.css';

export default function DataTable({ columns, data = [], emptyMessage = 'No hay registros' }) {
  const rows = Array.isArray(data) ? data : [];
  const getRowClass = (row) => {
    // Naranja para abandonado/olvidado, rojo para eliminado, amarillo para otros logs de carrito
    if (typeof row.accion === 'string' && row.accion.startsWith('CARRITO_')) {
      if (row.accion === 'CARRITO_ABANDONADO' || row.accion === 'CARRITO_OLVIDADO') {
        return 'row-log-carrito-abandonado';
      }
      if (row.accion === 'CARRITO_ITEM_ELIMINADO') {
        return 'row-log-carrito-eliminado';
      }
      if (row.accion === 'CARRITO_ITEM_AGREGADO') {
        return 'row-log-carrito-agregado';
      }
      return 'row-log-carrito-amarillo';
    }
    if (row.accion === 'LOTE_VENCIDO') return 'row-log-lote-vencido';
    return '';
  };
  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={col.width ? { width: col.width } : {}}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="table-empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={row.id || i} className={getRowClass(row)}>
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
