// src/App.tsx

import React, { useState } from 'react';
import HomeView from '../src/components/HomeView';
import UserView from '../src/components/UserView';
import './App.css'; // Asegúrate de que tu CSS esté importado

type ViewType = 'home' | 'user' ;

const App: React.FC = () => {
    const [currentView, setCurrentView] = useState<ViewType>('home');

    const renderContent = () => {
        switch (currentView) {
            case 'user':
                return <UserView setView={setCurrentView} />;
            
            default:
                return <HomeView setView={setCurrentView} />;
        }
    };

    return (
        <div className="app-container">
            <header>
                <h1>Stock Predictor Inteligente</h1>
            </header>
            <main>
                {renderContent()}
            </main>
        </div>
    );
};

export default App;