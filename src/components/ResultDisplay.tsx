  // src/components/ResultDisplay.tsx

  import React from "react";
  import type { PredictionResponse, RetrainResponse } from "../types/api";

  interface ResultDisplayProps {
    data: PredictionResponse | RetrainResponse;
    isRetrain?: boolean;
  }

  const ResultDisplay: React.FC<ResultDisplayProps> = ({
    data,
    isRetrain = false,
  }) => {
    // Si trae error, lo mostramos directo
    if ((data as any).error) {
      return (
        <div className="result-box error">
          Error: {(data as any).error}
        </div>
      );
    }

    if (isRetrain) {
      const retrainData = data as RetrainResponse;
      return (
        <div className="result-box success">
          <h3>Re-entrenamiento</h3>
          <p>
            <strong>Estado:</strong> {retrainData.status}
          </p>
          <p>
            <strong>Mensaje:</strong> {retrainData.message}
          </p>
        </div>
      );
    }

    // Predicción / recomendación
    const prediction = data as PredictionResponse;
    const alertClass = prediction.is_alert ? "alert" : "success";

    return (
      <div className={`result-box ${alertClass}`}>
        <h3>Recomendación de Pedido</h3>
        <p>
          Producto: <strong>{prediction.product_id}</strong> —{" "}
          {prediction.product_name}
        </p>
        <p>
          Fecha de referencia: <strong>{prediction.date}</strong>
        </p>
        <p>
          Stock actual: <strong>{prediction.current_stock}</strong>
        </p>
        <p>
          Stock objetivo: <strong>{prediction.target_stock}</strong>
        </p>
        <p>
          Cantidad recomendada a pedir:{" "}
          <strong>{prediction.recommended_order}</strong>
        </p>

        <p className="alert-message">{prediction.alert_message}</p>
      </div>
    );
  };

  export default ResultDisplay;
