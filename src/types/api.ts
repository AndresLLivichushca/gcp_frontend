// src/types/api.ts
// Base de la API (puedes sobreescribirla en .env con VITE_API_BASE_URL) 
//export const API_BASE_URL = "http://34.27.226.163:8000"; 
// export const API_BASE_URL = "http://127.0.0.1:8000";
// Base de la API
export const API_BASE_URL = "http://34.27.226.163:8000";

// =========================
// Tipos de respuesta BACKEND
// =========================

// Recomendación de UN producto
export interface BackendRecommendation {
  product_id: string;
  product_name: string;
  ref_date: string;
  predicted_demand_1day: number;
  lead_time_days: number;
  demand_during_lead: number;
  safety_stock: number;
  target_stock: number;
  current_stock: number;
  recommended_order: number;
}

// Alias para usar en el front (AdminView / listas)
export type Recommendation = BackendRecommendation;

// Respuesta cuando pides TODOS los productos
export interface RecommendationsResponse {
  items: BackendRecommendation[]; // listado de productos
  ref_date: string;
  lead_time_days: number;
  service_z: number;
}

// Resumen inteligente generado por el agente
export interface SummaryProduct {
  product_id: string;
  product_name: string;
  current_stock: number;
  target_stock: number;
  recommended_order: number;
  predicted_demand_1day: number;
}

export interface SummaryReport {
  ref_date: string;
  lead_time_days: number;
  service_z: number;
  products: SummaryProduct[];
  summary: string;
}

// =========================
// Tipos de la UI
// =========================

export interface PredictionResponse {
  product_id: string;
  product_name: string;
  date: string;
  recommended_order: number;
  current_stock: number;
  target_stock: number;
  is_alert: boolean;
  alert_message: string;
  error?: string;
}

export interface RetrainResponse {
  status: string;
  message: string;
  error?: string;
}

// ==== Tipos para el chat ====
export interface ChatMessageRequest {
  message: string;
}

export interface ChatResponse {
  reply: string;
}

// =========================
// LLAMADAS A LA API
// =========================

/**
 * Predicción / recomendación para UN producto.
 * GET /recomendacion/{product_id}?fecha=YYYY-MM-DD&...
 */
export const predictStock = async (data: {
  date: string;
  product_code: string;
  lead_time_days?: number;
  service_z?: number;
}): Promise<PredictionResponse> => {
  const {
    date,
    product_code,
    lead_time_days = 5,
    service_z = 1.28,
  } = data;

  const params = new URLSearchParams({
    fecha: date,
    lead_time_days: String(lead_time_days),
    service_z: String(service_z),
  });

  const url = `${API_BASE_URL}/recomendacion/${encodeURIComponent(
    product_code
  )}?${params.toString()}`;

  const response = await fetch(url, {
    method: "GET",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Error en el servicio (${response.status}): ${
        errorText || "Sin detalle"
      }`
    );
  }

  const raw: BackendRecommendation = await response.json();

  const is_alert = raw.recommended_order > 0;
  const alert_message = is_alert
    ? `Se recomienda pedir ${raw.recommended_order} unidades (${raw.product_name}). Stock actual: ${raw.current_stock}, objetivo: ${raw.target_stock}.`
    : `No se requiere pedido para ${raw.product_name}. Stock actual (${raw.current_stock}) ≥ objetivo (${raw.target_stock}).`;

  return {
    product_id: raw.product_id,
    product_name: raw.product_name,
    date: raw.ref_date,
    recommended_order: raw.recommended_order,
    current_stock: raw.current_stock,
    target_stock: raw.target_stock,
    is_alert,
    alert_message,
  };
};

/**
 * Recomendaciones para TODOS los productos en una fecha.
 * GET /recomendaciones?fecha=YYYY-MM-DD&lead_time_days=5&service_z=1.28
 */
export const getRecommendationsAll = async (params: {
  date: string;
  lead_time_days?: number;
  service_z?: number;
}): Promise<RecommendationsResponse> => {
  const {
    date,
    lead_time_days = 5,
    service_z = 1.28,
  } = params;

  const query = new URLSearchParams({
    fecha: date,
    lead_time_days: String(lead_time_days),
    service_z: String(service_z),
  });

  const url = `${API_BASE_URL}/recomendaciones?${query.toString()}`;

  const response = await fetch(url, {
    method: "GET",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Error en el servicio (${response.status}): ${
        errorText || "Sin detalle"
      }`
    );
  }

  const data: RecommendationsResponse = await response.json();
  return data;
};

/**
 * Subir CSV con nuevos registros para reentrenar el modelo.
 * POST /upload-csv/
 */
export const uploadNewCsv = async (file: File): Promise<RetrainResponse> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/upload-csv/`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Error en el servicio (${response.status}): ${
        errorText || "Sin detalle"
      }`
    );
  }

  const data: RetrainResponse = await response.json();
  return data;
};

/**
 * Descargar el CSV de resumen generado por el agente (OpenAI).
 * GET /reporte-resumen-csv?fecha=YYYY-MM-DD&lead_time_days=&service_z=&max_items=
 */
export const downloadSummaryCsv = async (params: {
  date: string;
  lead_time_days?: number;
  service_z?: number;
  max_items?: number;
}): Promise<Blob> => {
  const {
    date,
    lead_time_days = 5,
    service_z = 1.28,
    max_items = 50,
  } = params;

  const query = new URLSearchParams({
    fecha: date,
    lead_time_days: String(lead_time_days),
    service_z: String(service_z),
    max_items: String(max_items),
  });

  const url = `${API_BASE_URL}/reporte-resumen-csv?${query.toString()}`;

  const response = await fetch(url, {
    method: "GET",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Error al descargar el resumen CSV (${response.status}): ${
        errorText || "Sin detalle"
      }`
    );
  }

  const blob = await response.blob();
  return blob;
};

/**
 * Obtener resumen inteligente (JSON) generado por el agente.
 * GET /reporte-resumen-json
 */
export const getSummaryReport = async (params: {
  date: string;
  lead_time_days?: number;
  service_z?: number;
  max_items?: number;
}): Promise<SummaryReport> => {
  const {
    date,
    lead_time_days = 5,
    service_z = 1.28,
    max_items = 50,
  } = params;

  const query = new URLSearchParams({
    fecha: date,
    lead_time_days: String(lead_time_days),
    service_z: String(service_z),
    max_items: String(max_items),
  });

  const url = `${API_BASE_URL}/reporte-resumen-json?${query.toString()}`;

  const response = await fetch(url, { method: "GET" });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Error en el servicio (${response.status}): ${
        errorText || "Sin detalle"
      }`
    );
  }

  const data: SummaryReport = await response.json();
  return data;
};

/**
 * Enviar mensaje al asistente de CIMA Market (chat).
 * POST /chat
 */
export async function sendChatMessage(message: string, file?: File | null) {
  const formData = new FormData();
  formData.append("message", message);
  if (file) {
    formData.append("file", file);
  }

  const resp = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    body: formData,
  });

  if (!resp.ok) {
    let detail = `Error HTTP ${resp.status}`;
    try {
      const data = await resp.json();
      if (data.detail) detail = data.detail;
    } catch {
      // sin cuerpo JSON
    }
    throw new Error(detail);
  }

  const data = (await resp.json()) as { reply: string };
  return data;
}
