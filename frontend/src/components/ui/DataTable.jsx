import './DataTable.css';

export default function DataTable({ columns, data = [], emptyMessage = 'No hay registros' }) {
  const rows = Array.isArray(data) ? data : [];
  const getRowClass = (row) => {
    if (row.accion === 'CARRITO_ABANDONADO') return 'row-log-carrito-abandonado';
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
