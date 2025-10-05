import React, { useState } from 'react';
import { RelationshipStatus, Gender, UserAgeRange } from '../types';

interface PersonalitySetupProps {
  onCreateCompanion: (name: string, personality: string, relationshipStatus: RelationshipStatus, gender: Gender) => void;
  onBack: () => void;
  isLoading: boolean;
  userAgeRange: UserAgeRange;
}

const PersonalitySetup: React.FC<PersonalitySetupProps> = ({ onCreateCompanion, onBack, isLoading, userAgeRange }) => {
  const [name, setName] = useState('');
  const [personality, setPersonality] = useState('');
  const [relationshipStatus, setRelationshipStatus] = useState<RelationshipStatus>('');
  const [gender, setGender] = useState<Gender>('Mujer');

  const getPersonalityPlaceholder = (ageRange: UserAgeRange): string => {
    switch (ageRange) {
        case '0-7':
            return "Ej: Le encantan los dinosaurios, es tímido/a, siempre quiere jugar...";
        case '7-11':
            return "Ej: Fan de los videojuegos, curioso/a, le gusta dibujar, sueña con ser astronauta...";
        case '12-15':
            return "Ej: Melancólico/a, escucha música todo el día, leal con sus amigos, un poco rebelde...";
        case '15-18':
            return "Ej: Sarcástico/a y divertido/a, apasionado/a por el cine, piensa mucho en el futuro...";
        case '18-21':
        case '21-40':
        case '40-60':
        case '60-80':
        case '80+':
        default:
            return "Describe su personalidad. Ej: Amante del arte, sarcástico, soñador...";
    }
  };

  const getRelationshipPlaceholder = (ageRange: UserAgeRange): string => {
    switch (ageRange) {
        case '0-7':
            return "Ej: Mejor amigo/a, compañero/a de juegos, mascota mágica...";
        case '7-11':
            return "Ej: Amigo/a inseparable, compañero/a de aventuras, rival amistoso/a...";
        case '12-15':
            return "Ej: Confidente, primer amor, compañero/a de equipo, crush...";
        case '15-18':
            return "Ej: Novio/a, mejor amigo/a, ex-pareja, alma gemela, mentor/a...";
        case '18-21':
        case '21-40':
        case '40-60':
        case '60-80':
        case '80+':
        default:
            return "Ej: Amigo/a, pareja, familiar, colega, terapeuta...";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && personality.trim() && relationshipStatus.trim() && !isLoading) {
      onCreateCompanion(name.trim(), personality.trim(), relationshipStatus.trim(), gender);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8">
      <div className="w-full max-w-lg bg-gray-800 p-8 rounded-lg shadow-2xl border border-gray-700">
        <button onClick={onBack} disabled={isLoading} className="mb-6 text-purple-400 hover:text-purple-300">&larr; Volver a la selección</button>
        <h1 className="text-4xl font-bold mb-2 text-center">Crea tu Compañero</h1>
        <p className="text-md text-gray-400 mb-8 text-center">Define su personalidad para comenzar a chatear.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">Nombre</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Alex"
              className="w-full bg-gray-700 border border-gray-600 rounded-md py-2 px-4 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="personality" className="block text-sm font-medium text-gray-300 mb-2">Personalidad</label>
            <textarea
              id="personality"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              placeholder={getPersonalityPlaceholder(userAgeRange)}
              rows={4}
              className="w-full bg-gray-700 border border-gray-600 rounded-md py-2 px-4 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <div className="flex items-center space-x-4 bg-gray-700 border border-gray-600 rounded-md p-2">
                <label className="flex-1 flex items-center justify-center text-white cursor-pointer">
                    <input
                        type="radio"
                        name="gender"
                        value="Mujer"
                        checked={gender === 'Mujer'}
                        onChange={() => setGender('Mujer')}
                        className="sr-only"
                    />
                    <span className={`w-full text-center py-1 rounded-md transition-colors ${gender === 'Mujer' ? 'bg-purple-600' : 'hover:bg-gray-600'}`}>Mujer</span>
                </label>
                <label className="flex-1 flex items-center justify-center text-white cursor-pointer">
                    <input
                        type="radio"
                        name="gender"
                        value="Hombre"
                        checked={gender === 'Hombre'}
                        onChange={() => setGender('Hombre')}
                        className="sr-only"
                    />
                    <span className={`w-full text-center py-1 rounded-md transition-colors ${gender === 'Hombre' ? 'bg-purple-600' : 'hover:bg-gray-600'}`}>Hombre</span>
                </label>
            </div>
          </div>
          <div>
            <label htmlFor="relationship" className="block text-sm font-medium text-gray-300 mb-2">Tipo de Relación</label>
            <input
              id="relationship"
              type="text"
              value={relationshipStatus}
              onChange={(e) => setRelationshipStatus(e.target.value)}
              placeholder={getRelationshipPlaceholder(userAgeRange)}
              className="w-full bg-gray-700 border border-gray-600 rounded-md py-2 px-4 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !name.trim() || !personality.trim() || !relationshipStatus.trim()}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-md transition-colors duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Creando avatar...' : 'Crear Compañero'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PersonalitySetup;