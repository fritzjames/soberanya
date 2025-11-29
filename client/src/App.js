import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [telegramId, setTelegramId] = useState('');
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  const fetchUserStats = async () => {
    try {
      const response = await axios.get(`http://localhost:3000/api/stats/${telegramId}`);
      setUser(response.data);
      setError(null);
    } catch (err) {
      setError('User not found');
      setUser(null);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Empire of the Ancient Philippines</h1>
        <div className="stats-container">
          <input
            type="text"
            value={telegramId}
            onChange={(e) => setTelegramId(e.target.value)}
            placeholder="Enter Telegram ID"
          />
          <button onClick={fetchUserStats}>Get Stats</button>
          {error && <p className="error">{error}</p>}
          {user && (
            <div className="user-stats">
              <h2>{user.kingdom.name}</h2>
              <p>Population: {user.population.toFixed(0)}</p>
              <p>Happiness: {user.happiness}%</p>
              <p>Economy Value: {user.economy}</p>
              <p>Gold: {user.gold.toFixed(2)}</p>
              <p>Food: {user.food.toFixed(2)}</p>
              <p>Iron: {user.iron.toFixed(2)}</p>
              <p>Timber: {user.timber.toFixed(2)}</p>
            </div>
          )}
        </div>
      </header>
    </div>
  );
}

export default App;