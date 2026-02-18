import React from 'react';
import { Toolbar } from './components/Toolbar';
import { Canvas } from './components/Canvas';
import './App.css';

function App() {
  return (
    <div className="h-screen flex flex-col bg-gray-50 text-gray-900 font-sans">
      <Toolbar />
      <div className="flex-1 flex overflow-hidden">
        <Canvas />
        {/* Properties Panel will go here */}
      </div>
    </div>
  );
}

export default App;
