// src/components/UserView.tsx

import React, { useState } from "react";
import {
  predictStock,
  getRecommendationsAll,
  uploadNewCsv,
  getSummaryReport,
  sendChatMessage,
} from "../types/api";
import type {
  PredictionResponse,
  Recommendation,
  SummaryReport,
} from "../types/api";
import ResultDisplay from "./ResultDisplay";

interface UserViewProps {
  setView: React.Dispatch<React.SetStateAction<"home" | "user">>;
}

type ChatMessage = {
  from: "user" | "bot";
  text: string;
};

const UserView: React.FC<UserViewProps> = ({ setView }) => {
  const [date, setDate] = useState<string>("");
  const [productCode, setProductCode] = useState<string>("");

  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [globalResult, setGlobalResult] = useState<Recommendation[] | null>(
    null
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // CSV para reentrenar (sección 3)
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  // Resumen inteligente (sección 4)
  const [summaryReport, setSummaryReport] = useState<SummaryReport | null>(
    null
  );
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false);

  // Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      from: "bot",
      text: "¡Hola! Soy el asistente virtual de CIMA Market. ¿En qué puedo ayudarte hoy?",
    },
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);

  // Archivo CSV adjunto en el chat
  const [chatFile, setChatFile] = useState<File | null>(null);

  // Abrir/cerrar el widget de chat
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

  // --------------------------
  // Predicción por producto
  // --------------------------
  const handleProductPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);

    if (!date || !productCode) {
      setError("Debe ingresar la fecha y el código de producto.");
      setLoading(false);
      return;
    }

    try {
      const data = await predictStock({
        date,
        product_code: productCode,
      });
      setResult(data);
    } catch (error) {
      console.error(error);
      setResult({
        product_id: productCode,
        product_name: "",
        date,
        recommended_order: 0,
        current_stock: 0,
        target_stock: 0,
        is_alert: true,
        alert_message: "Error de conexión o en el servicio.",
        error: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  };

  // --------------------------
  // Predicción global
  // --------------------------
  const handleGlobalPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!date) {
      setError("Debe ingresar una fecha.");
      setLoading(false);
      return;
    }

    try {
      const data = await getRecommendationsAll({ date });

      if (data && Array.isArray(data.items)) {
        setGlobalResult(data.items);
      } else {
        setError(
          "La respuesta del backend no contiene los elementos esperados."
        );
        setGlobalResult([]);
      }
    } catch (error) {
      console.error(error);
      setError("Error al obtener las recomendaciones globales.");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------
  // Manejo del archivo CSV (sección 3)
  // --------------------------
  const handleCsvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadStatus(null);
    setError(null);
    const file = e.target.files?.[0] || null;
    setCsvFile(file);
  };

  const handleUploadCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploadStatus(null);

    if (!csvFile) {
      setError("Seleccione un archivo CSV antes de subir.");
      return;
    }

    try {
      setIsUploading(true);
      const resp = await uploadNewCsv(csvFile);
      setUploadStatus(
        resp.message ||
          `Archivo ${csvFile.name} subido correctamente. Estado: ${resp.status}`
      );
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Error al subir el CSV o reentrenar el modelo."
      );
    } finally {
      setIsUploading(false);
    }
  };

  // --------------------------
  // Generar resumen inteligente (agente)
  // --------------------------
  const handleGenerateSummary = async () => {
    setError(null);
    setSummaryReport(null);

    if (!date) {
      setError("Debe ingresar una fecha para generar el resumen.");
      return;
    }

    try {
      setIsLoadingSummary(true);

      const data = await getSummaryReport({
        date,
        lead_time_days: 5,
        service_z: 1.28,
        max_items: 50,
      });

      setSummaryReport(data);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Error al generar el resumen inteligente."
      );
    } finally {
      setIsLoadingSummary(false);
    }
  };

  // --------------------------
  // Separar el resumen en 2 bloques: Top 3 / Sugerencias
  // --------------------------
  let top3Section = "";
  let suggestionsSection = "";

  if (summaryReport && summaryReport.summary) {
    const marker = "Sugerencias generales:";
    const idx = summaryReport.summary.indexOf(marker);

    if (idx !== -1) {
      top3Section = summaryReport.summary.slice(0, idx).trim();
      suggestionsSection = summaryReport.summary
        .slice(idx + marker.length)
        .trim();
    } else {
      top3Section = summaryReport.summary;
    }
  }

  // --------------------------
  // Chat: cambio de archivo
  // --------------------------
  const handleChatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setChatFile(file);
  };

  // --------------------------
  // Chat handler
  // --------------------------
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = chatInput.trim();

    // Si no hay texto ni archivo, no enviamos nada
    if (!trimmed && !chatFile) return;

    // 1) mensaje del usuario
    if (trimmed) {
      setChatMessages((prev) => [...prev, { from: "user", text: trimmed }]);
    } else if (chatFile) {
      setChatMessages((prev) => [
        ...prev,
        { from: "user", text: `He enviado el archivo: ${chatFile.name}` },
      ]);
    }

    setChatInput("");

    try {
      setIsSendingChat(true);

      const resp = await sendChatMessage(trimmed, chatFile);

      // limpiamos el archivo tras enviarlo
      setChatFile(null);

      // 2) respuesta del bot
      setChatMessages((prev) => [
        ...prev,
        { from: "bot", text: resp.reply },
      ]);
    } catch (err) {
      console.error(err);
      setChatMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text:
            "Ocurrió un error al contactar con el asistente. Intenta nuevamente en unos minutos.",
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  return (
    <>
      <div className="view-content">
        {/* Mensaje de error global */}
        {error && <div className="result-box error">Error: {error}</div>}

        {/* ---------- SECCIÓN 1: PREDICCIÓN INDIVIDUAL ---------- */}
        <section className="section-card">
          <h2>Predicción de Pedido para un Producto</h2>
          <form onSubmit={handleProductPrediction} className="form-inline">
            <div className="form-row">
              <label>
                Fecha a predecir:
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label>
                Código de Producto:
                <input
                  type="text"
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="Ej: ACE001"
                  required
                />
              </label>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Obteniendo recomendación..." : "Obtener recomendación"}
            </button>
          </form>

          {result && (
            <div className="section-result">
              <ResultDisplay data={result} />
            </div>
          )}
        </section>

        {/* ---------- SECCIÓN 2: PREDICCIÓN GLOBAL ---------- */}
        <section className="section-card">
          <h3>Predicción Global para Todos los Productos</h3>
          <form onSubmit={handleGlobalPrediction} className="form-inline">
            <div className="form-row">
              <label>
                Fecha a predecir:
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Consultando..." : "Obtener recomendación global"}
            </button>
          </form>

          {globalResult && (
            <div className="section-result">
              <h4>Recomendaciones Globales para {date}</h4>
              {globalResult.length > 0 ? (
                <table className="summary-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Producto</th>
                      <th>Stock actual</th>
                      <th>Stock objetivo</th>
                      <th>Unidades recomendadas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {globalResult.map((r) => (
                      <tr key={r.product_id}>
                        <td>{r.product_id}</td>
                        <td>{r.product_name}</td>
                        <td>{r.current_stock}</td>
                        <td>{r.target_stock}</td>
                        <td>{r.recommended_order}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No se encontraron recomendaciones.</p>
              )}
            </div>
          )}
        </section>

        {/* ---------- SECCIÓN 3: CARGA CSV ---------- */}
        <section className="section-card">
          <h3>Cargar nuevos registros (CSV) para reentrenamiento</h3>
          <form onSubmit={handleUploadCsv} className="form-inline">
            <div className="form-row">
              <input type="file" accept=".csv" onChange={handleCsvChange} />
            </div>
            <button type="submit" disabled={isUploading || !csvFile}>
              {isUploading ? "Subiendo y reentrenando..." : "Subir CSV y reentrenar"}
            </button>
          </form>

          {uploadStatus && (
            <div className="result-box success">{uploadStatus}</div>
          )}
        </section>

        {/* ---------- SECCIÓN 4: RESUMEN INTELIGENTE ---------- */}
        <section className="section-card">
          <h3>Resumen inteligente generado por el agente</h3>
          <p className="section-hint">
            Usa la misma fecha seleccionada arriba para que el agente explique por
            qué conviene pedir ciertas unidades de cada producto urgente.
          </p>
          <button
            type="button"
            onClick={handleGenerateSummary}
            disabled={isLoadingSummary || !date}
          >
            {isLoadingSummary ? "Generando resumen..." : "Generar resumen en la página"}
          </button>

          {summaryReport && (
            <div className="section-result">
              <h4>Productos urgentes para {summaryReport.ref_date}</h4>

              {summaryReport.products.length > 0 ? (
                <>
                  <table className="summary-table">
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Producto</th>
                        <th>Stock actual</th>
                        <th>Stock objetivo</th>
                        <th>Unidades recomendadas</th>
                        <th>Demanda diaria estimada</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summaryReport.products.map((p) => (
                        <tr key={p.product_id}>
                          <td>{p.product_id}</td>
                          <td>{p.product_name}</td>
                          <td>{p.current_stock}</td>
                          <td>{p.target_stock}</td>
                          <td>{p.recommended_order}</td>
                          <td>{p.predicted_demand_1day}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <h4>Top 3 productos en riesgo</h4>
                  <p
                    className="justified-text"
                    style={{ whiteSpace: "pre-line" }}
                  >
                    {top3Section}
                  </p>

                  {suggestionsSection && (
                    <>
                      <h4>Sugerencias generales</h4>
                      <p
                        className="justified-text"
                        style={{ whiteSpace: "pre-line" }}
                      >
                        {suggestionsSection}
                      </p>
                    </>
                  )}
                </>
              ) : (
                <p>No hay productos urgentes para esta fecha.</p>
              )}
            </div>
          )}
        </section>

        <div className="section-footer">
          <button type="button" onClick={() => setView("home")}>
            Volver
          </button>
        </div>
      </div>

      {/* --------------------------------------------------
          WIDGET DE CHAT FLOTANTE (tipo Facebook)
         -------------------------------------------------- */}
      <button
        type="button"
        className="chat-widget-toggle"
        onClick={() => setIsChatOpen((prev) => !prev)}
      >
        💬
      </button>

      {isChatOpen && (
        <div className="chat-widget">
          <div className="chat-widget-header">
            <span>Asistente virtual de CIMA Market</span>
            <button
              type="button"
              className="chat-close-btn"
              onClick={() => setIsChatOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="chat-widget-body">
            <div className="chat-messages">
              {chatMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`chat-bubble ${
                    m.from === "user" ? "chat-user" : "chat-bot"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="chat-form">
              <input
                type="text"
                placeholder="Escribe tu mensaje..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isSendingChat}
              />

              {/* Input para adjuntar CSV desde el chat */}
              <input
                type="file"
                accept=".csv"
                onChange={handleChatFileChange}
                disabled={isSendingChat}
                style={{ maxWidth: "140px", fontSize: "0.7rem" }}
              />

              <button
                type="submit"
                disabled={isSendingChat || (!chatInput.trim() && !chatFile)}
              >
                {isSendingChat ? "..." : "Enviar"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default UserView;
