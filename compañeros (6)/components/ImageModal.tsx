
import React from 'react';

interface ImageModalProps {
  imageUrl: string;
  onClose: () => void;
}

const ImageModal: React.FC<ImageModalProps> = ({ imageUrl, onClose }) => {
  return (
    <div 
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div className="relative" onClick={e => e.stopPropagation()}>
        <img src={imageUrl} alt="Full view" className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl" />
        <button 
          onClick={onClose}
          className="absolute -top-4 -right-4 bg-white text-black rounded-full h-10 w-10 flex items-center justify-center text-2xl font-bold leading-none"
        >
          &times;
        </button>
      </div>
    </div>
  );
};

export default ImageModal;
