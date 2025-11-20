import React, { useState } from "react";
import { getRecommendationsAll } from "../types/api";
import type { Recommendation } from "..//types/api"; // Ahora importamos Recommendation desde api.ts

interface AdminViewProps {
  setView: (view: "home" | "user") => void;

}

const AdminView: React.FC<AdminViewProps> = ({ setView }) => {
  const [date, setDate] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Recommendation[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRows([]);

    if (!date) {
      setError("Debe seleccionar una fecha.");
      setLoading(false);
      return;
    }

    try {
      const data = await getRecommendationsAll({
        date,            // la fecha del input, en formato YYYY-MM-DD
        lead_time_days: 5,   // opcional, puedes dejarlo o cambiarlo
        service_z: 1.28,     // opcional, mismo valor que en Swagger
      });
      setRows(data.items);  // Ahora accedemos correctamente a `items` y actualizamos el estado
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Error de conexión o en el servicio."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="view-content">
      <h2>Vista Administrador: Recomendaciones Globales</h2>
      <p>
        Consulte la cantidad recomendada a pedir para todos los productos en
        una fecha específica.
      </p>

      <form onSubmit={handleSubmit}>
        <label>
          Fecha:
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Consultando..." : "Obtener recomendaciones"}
        </button>
        <button type="button" onClick={() => setView("home")}>
          Volver
        </button>
      </form>

      {error && <div className="result-box error">Error: {error}</div>}

      {rows.length > 0 && (
        <div className="result-box">
          <h3>Recomendaciones para {date}</h3>
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th>Demanda 1 día</th>
                <th>Stock actual</th>
                <th>Stock objetivo</th>
                <th>Recomendado pedir</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.product_id}>
                  <td>{r.product_id}</td>
                  <td>{r.product_name}</td>
                  <td>{r.predicted_demand_1day.toFixed(2)}</td>
                  <td>{r.current_stock.toFixed(2)}</td>
                  <td>{r.target_stock.toFixed(2)}</td>
                  <td>{r.recommended_order.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminView;
