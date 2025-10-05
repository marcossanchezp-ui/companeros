import React, { useState } from 'react';
import { Companion } from '../types';

interface CompanionCardProps {
  companion: Companion;
  onSelect: () => void;
  onManage: () => void;
  onRestore: () => void;
  onPermanentDelete: () => void;
}

const CompanionCard: React.FC<CompanionCardProps> = ({ companion, onSelect, onManage, onRestore, onPermanentDelete }) => {
  const isDeleted = !!companion.deletedAt;

  return (
    <div className={`bg-gray-800 rounded-lg p-6 flex flex-col items-center shadow-lg border border-gray-700 transition-all duration-300 ${isDeleted ? 'opacity-60' : 'hover:border-purple-500'}`}>
      <img src={companion.avatarUrl} alt={companion.name} className="w-32 h-32 rounded-full mb-4 border-4 border-gray-600" />
      <h2 className="text-2xl font-semibold mb-1">{companion.name}</h2>
      <p className="text-sm text-purple-400 mb-4">{companion.relationshipStatus}</p>
      
      {isDeleted ? (
        <div className="w-full text-center">
            <p className="text-xs text-gray-400 mb-4">Eliminado el: {new Date(companion.deletedAt!).toLocaleDateString()}</p>
            <div className="flex flex-col space-y-2">
                <button onClick={onRestore} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition-colors">Restaurar</button>
                <button onClick={onPermanentDelete} className="bg-red-800 hover:bg-red-900 text-white font-bold py-2 px-4 rounded-md transition-colors">Eliminar Permanentemente</button>
            </div>
        </div>
      ) : (
        <div className="flex w-full space-x-2">
          <button onClick={onSelect} className="flex-grow bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-md transition-colors">Chatear</button>
          <button onClick={onManage} aria-label={`Gestionar ${companion.name}`} className="bg-gray-600 hover:bg-gray-500 text-white p-2 rounded-md transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </button>
        </div>
      )}
    </div>
  );
};


interface CompanionSelectionProps {
  companions: Companion[];
  currentUser: string | null;
  onSelectCompanion: (companion: Companion) => void;
  onNewCompanion: () => void;
  onDeleteCompanion: (id: string) => void;
  onResetCompanion: (id: string) => void;
  onRestoreCompanion: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onLogout: () => void;
}

const CompanionSelection: React.FC<CompanionSelectionProps> = (props) => {
  const { 
    companions, currentUser, onSelectCompanion, onNewCompanion, onDeleteCompanion, 
    onResetCompanion, onRestoreCompanion, onPermanentDelete, onLogout
  } = props;
  
  const [showDeleted, setShowDeleted] = useState(false);
  const [manageModalOpen, setManageModalOpen] = useState<Companion | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ action: 'delete' | 'reset' | 'permanentDelete', companion: Companion } | null>(null);

  const activeCompanions = companions.filter(c => !c.deletedAt);
  const deletedCompanions = companions.filter(c => c.deletedAt);

  const handleActionConfirm = () => {
    if (!confirmModal) return;
    const { action, companion } = confirmModal;
    if (action === 'delete') onDeleteCompanion(companion.id);
    if (action === 'reset') onResetCompanion(companion.id);
    if (action === 'permanentDelete') onPermanentDelete(companion.id);
    setConfirmModal(null);
    setManageModalOpen(null);
  };

  const renderConfirmModal = () => {
    if (!confirmModal) return null;
    const { action, companion } = confirmModal;
    
    const messages = {
      delete: {
        title: `¿Eliminar a ${companion.name}?`,
        body: 'Se moverá a eliminados recientemente durante 30 días, tras los cuales se borrará permanentemente.',
        confirmText: 'Sí, eliminar',
        confirmClass: 'bg-red-600 hover:bg-red-700'
      },
      reset: {
        title: `¿Resetear relación con ${companion.name}?`,
        body: 'Se borrará todo el historial de chat y su memoria a largo plazo. Esta acción no se puede deshacer.',
        confirmText: 'Sí, resetear',
        confirmClass: 'bg-yellow-600 hover:bg-yellow-700'
      },
      permanentDelete: {
        title: `¿Eliminar permanentemente a ${companion.name}?`,
        body: 'Se borrará toda la información de este compañero, incluyendo su memoria. Esta acción no se puede deshacer.',
        confirmText: 'Eliminar para siempre',
        confirmClass: 'bg-red-800 hover:bg-red-900'
      }
    };
    const currentMsg = messages[action];

    return (
       <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 p-8 rounded-lg shadow-2xl max-w-sm w-full text-white border border-gray-700">
            <h2 className="text-2xl font-bold mb-4">{currentMsg.title}</h2>
            <p className="text-gray-300 mb-6">{currentMsg.body}</p>
            <div className="flex justify-end space-x-4">
              <button onClick={() => setConfirmModal(null)} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md">Cancelar</button>
              <button onClick={handleActionConfirm} className={`${currentMsg.confirmClass} text-white font-bold py-2 px-4 rounded-md`}>{currentMsg.confirmText}</button>
            </div>
          </div>
       </div>
    );
  };

  const renderManageModal = () => {
    if (!manageModalOpen) return null;
    const companion = manageModalOpen;
    return (
       <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setManageModalOpen(null)}>
          <div className="bg-gray-800 p-6 rounded-lg shadow-2xl max-w-sm w-full text-white border border-gray-700" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold mb-6 text-center">Gestionar a {companion.name}</h2>
            <div className="flex flex-col space-y-4">
               <button onClick={() => setConfirmModal({ action: 'reset', companion })} className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 px-4 rounded-md">Resetear Relación</button>
               <button onClick={() => setConfirmModal({ action: 'delete', companion })} className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-md">Eliminar Compañero</button>
            </div>
          </div>
       </div>
    );
  };
  
  const companionsToShow = showDeleted ? deletedCompanions : activeCompanions;

  return (
    <div className="relative flex flex-col items-center justify-start min-h-full bg-gray-900 text-white p-8 overflow-y-auto">
      <div className="absolute top-4 right-4 text-right">
        <p className="text-gray-400">Hola, <span className="font-bold text-purple-400">{currentUser}</span></p>
        <button onClick={onLogout} className="text-sm text-gray-500 hover:text-gray-300">Cerrar Sesión</button>
      </div>

      <h1 className="text-5xl font-bold mb-4 text-purple-400">Elige tu Compañero</h1>
      <p className="text-lg text-gray-300 mb-8">Selecciona un compañero existente o crea uno nuevo.</p>
      
      {activeCompanions.length > 0 && !showDeleted && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl">
          {activeCompanions.map(companion => (
            <CompanionCard 
              key={companion.id}
              companion={companion}
              onSelect={() => onSelectCompanion(companion)}
              onManage={() => setManageModalOpen(companion)}
              onRestore={() => {}} // Not applicable here
              onPermanentDelete={() => {}} // Not applicable here
            />
          ))}
        </div>
      )}

      {deletedCompanions.length > 0 && showDeleted && (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl">
          {deletedCompanions.map(companion => (
            <CompanionCard 
              key={companion.id}
              companion={companion}
              onSelect={() => {}} // Not applicable here
              onManage={() => {}} // Not applicable here
              onRestore={() => onRestoreCompanion(companion.id)}
              onPermanentDelete={() => setConfirmModal({ action: 'permanentDelete', companion })}
            />
          ))}
        </div>
      )}

      {(showDeleted && deletedCompanions.length === 0) && (
        <p className="text-gray-400 my-8">No tienes compañeros eliminados recientemente.</p>
      )}

      {(!showDeleted && activeCompanions.length === 0) && (
        <p className="text-gray-400 my-8">Aún no has creado ningún compañero. ¡Crea uno para empezar!</p>
      )}

      <div className="mt-12 flex flex-col items-center space-y-4">
        <button
          onClick={onNewCompanion}
          className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-full text-lg transition-colors duration-300 shadow-md"
        >
          + Crear Nuevo Compañero
        </button>
        {deletedCompanions.length > 0 && (
          <button onClick={() => setShowDeleted(!showDeleted)} className="text-purple-400 hover:text-purple-300">
              {showDeleted ? 'Ver compañeros activos' : 'Ver eliminados recientemente'}
          </button>
        )}
      </div>

      {renderManageModal()}
      {renderConfirmModal()}
    </div>
  );
};

export default CompanionSelection;