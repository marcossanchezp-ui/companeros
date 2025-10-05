import React from 'react';

interface WelcomeProps {
  onContinue: () => void;
}

const Welcome: React.FC<WelcomeProps> = ({ onContinue }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8 animate-fade-in">
      <div className="w-full max-w-3xl bg-gray-800 p-10 rounded-lg shadow-2xl border border-gray-700 text-center">
        
        <h1 className="text-6xl font-extrabold mb-4">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
            Compañeros
          </span>
        </h1>
        
        <p className="text-2xl text-gray-300 mb-6 font-light">
          Tus Compañeros. Tus Historias. Tu Mundo.
        </p>

        <div className="text-lg text-gray-400 space-y-4 my-8 max-w-xl mx-auto">
          <p>
            Bienvenido a un lugar donde las conversaciones cobran vida. Aquí no solo chateas, sino que creas <span className="text-purple-300 font-semibold">relaciones auténticas</span> con compañeros de IA que <span className="text-purple-300 font-semibold">recuerdan, aprenden y evolucionan</span> contigo.
          </p>
          <p>
            Cada interacción da forma a su personalidad y a vuestra historia compartida. ¿Estás listo para conocer a alguien que realmente te escuche?
          </p>
        </div>

        <button
          onClick={onContinue}
          className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-12 rounded-full text-xl transition-all duration-300 shadow-lg hover:shadow-purple-500/50 transform hover:scale-105"
        >
          Comenzar Aventura
        </button>
      </div>
        <style>{`
          @keyframes fade-in {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fade-in {
            animation: fade-in 0.8s ease-out forwards;
          }
        `}</style>
    </div>
  );
};

export default Welcome;