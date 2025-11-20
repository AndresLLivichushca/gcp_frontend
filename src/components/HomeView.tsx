// src/components/HomeView.tsx

import React from "react";

interface HomeViewProps {
  setView: (view: "home" | "user") => void;
}

const HomeView: React.FC<HomeViewProps> = ({ setView }) => {
  return (
    <div className="home-container">

      {/* Imagen tipo Hero */}
      <img
        src="https://cdn-icons-png.flaticon.com/512/263/263142.png"
        alt="Cart icon"
        className="home-hero-img"
      />

      <h1 className="home-title">Stock Predictor Inteligente</h1>

      <h2 className="home-subtitle">Optimiza tus pedidos del minimercado</h2>

      <button className="home-button" onClick={() => setView("user")}>
        Iniciar Predicción
      </button>

    </div>
  );
};

export default HomeView;
