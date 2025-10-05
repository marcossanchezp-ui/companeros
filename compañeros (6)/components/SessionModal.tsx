import React from 'react';

interface SessionModalProps {
  message: string;
}

const SessionModal: React.FC<SessionModalProps> = ({ message }) => {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-gray-800 p-8 rounded-lg shadow-2xl flex flex-col items-center text-white border border-gray-700">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mb-4"></div>
        <p className="text-lg">{message}</p>
      </div>
    </div>
  );
};

export default SessionModal;
