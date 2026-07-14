import React from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from './redux/store';
import { resetInteraction } from './redux/interactionSlice';
import FormView from './components/FormView';
import ChatView from './components/ChatView';
import './App.css';

export default function App() {
  const dispatch = useDispatch<AppDispatch>();

  const handleClear = () => {
    dispatch(resetInteraction());
  };

  return (
    <div className="app-container">
      {/* Enterprise Header Navbar */}
      <header className="navbar">
        <div className="navbar-brand">
          <div className="logo-icon">CRM</div>
          <div>
            <h1 className="logo-text">Log HCP Interaction</h1>
            <p className="logo-subtitle">Log and manage Healthcare Professional interactions.</p>
          </div>
        </div>
        <div className="navbar-actions">
          <button 
            onClick={handleClear}
            className="btn-clear"
          >
            Clear
          </button>
        </div>
      </header>

      {/* Main Responsive Two-Column Workspace Layout */}
      <main className="dashboard-container">
        {/* Left Column: Conversational interface */}
        <section className="column-section">
          <ChatView />
        </section>

        {/* Right Column: Profile Editor */}
        <section className="column-section">
          <FormView />
        </section>
      </main>
    </div>
  );
}
