export default function ConfusionMatrix({ matrix }) {
  if (!matrix || !Array.isArray(matrix) || matrix.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Confusion Matrix</h3>
        <p className="text-gray-600">Confusion matrix not available</p>
      </div>
    );
  }

  // Calculate totals for percentages
  const total = matrix.reduce((sum, row) => sum + row.reduce((s, v) => s + v, 0), 0);

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Confusion Matrix</h3>
      <div className="overflow-x-auto">
        <table className="mx-auto">
          <thead>
            <tr>
              <th className="px-4 py-2"></th>
              {matrix[0].map((_, idx) => (
                <th key={idx} className="px-4 py-2 text-center font-semibold">
                  Predicted {idx}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rowIdx) => (
              <tr key={rowIdx}>
                <td className="px-4 py-2 font-semibold text-right">
                  Actual {rowIdx}
                </td>
                {row.map((value, colIdx) => {
                  const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                  const intensity = total > 0 ? (value / Math.max(...row)) * 100 : 0;
                  return (
                    <td
                      key={colIdx}
                      className="px-4 py-2 text-center border border-gray-200"
                      style={{
                        backgroundColor: `rgba(99, 102, 241, ${intensity / 100})`,
                        color: intensity > 50 ? 'white' : 'black'
                      }}
                    >
                      <div className="font-semibold">{value}</div>
                      <div className="text-xs opacity-75">{percentage}%</div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

