// src/api.ts

// Asegúrate de definir VITE_API_BASE_URL en tu archivo .env
const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

// Define una interfaz para la respuesta de predicción (para tipado fuerte)
export interface PredictionResponse {
    date: string;
    predicted_stock: number;
    min_stock: number;
    is_alert: boolean;
    alert_message: string;
    error?: string;
}

// Define una interfaz para la respuesta de re-entrenamiento
export interface RetrainResponse {
    status: string;
    message: string;
    error?: string;
}

export const predictStock = async (data: { date: string, product_code: string | null }): Promise<PredictionResponse> => {
    const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error en el servicio (${response.status}): ${errorText}`);
    }
    return response.json() as Promise<PredictionResponse>;
};

export const retrainModel = async (data: { new_data: any[] }): Promise<RetrainResponse> => {
    // La estructura 'data' debe coincidir con lo que espera tu Backend Flask/FastAPI
    const response = await fetch(`${API_BASE_URL}/retrain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error en el servicio (${response.status}): ${errorText}`);
    }
    return response.json() as Promise<RetrainResponse>;
};