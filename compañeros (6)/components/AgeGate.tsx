import React, { useState } from 'react';
import { UserAgeRange, ageRanges } from '../types';

interface AgeGateProps {
  onAgeSelect: (ageRange: UserAgeRange) => void;
}

const AgeGate: React.FC<AgeGateProps> = ({ onAgeSelect }) => {
  const [selectedRange, setSelectedRange] = useState<UserAgeRange | null>(null);

  const handleSubmit = () => {
    if (selectedRange) {
      onAgeSelect(selectedRange);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8">
      <div className="w-full max-w-2xl bg-gray-800 p-8 rounded-lg shadow-2xl border border-gray-700 text-center">
        <h1 className="text-4xl font-bold mb-2 text-purple-400">¡Bienvenido/a!</h1>
        <p className="text-lg text-gray-300 mb-8">Para personalizar tu experiencia, por favor selecciona tu rango de edad.</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          {ageRanges.map((range) => (
            <button
              key={range}
              onClick={() => setSelectedRange(range)}
              className={`p-4 rounded-lg border-2 transition-all duration-200
                ${selectedRange === range 
                  ? 'bg-purple-600 border-purple-400 scale-105' 
                  : 'bg-gray-700 border-gray-600 hover:border-purple-500'}`}
            >
              <span className="text-lg font-semibold">{range === '80+' ? '+80' : range}</span>
              <span className="text-xs block text-gray-400">años</span>
            </button>
          ))}
        </div>

        <button
          onClick={handleSubmit}
          disabled={!selectedRange}
          className="w-full max-w-xs mx-auto bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-md transition-colors duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          Continuar
        </button>
      </div>
    </div>
  );
};

export default AgeGate;
