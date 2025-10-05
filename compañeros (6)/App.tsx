import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Companion, ChatHistory, Message, Sender, RelationshipStatus, Gender, Attachment, UserAgeRange, AppData, UserData } from './types';
import { generateCompanionAvatar, createChatSession, sendMessageToCompanion, updateCompanionMemory, getInitialCompanionAge, generateImage } from './services/geminiService';
import CompanionSelection from './components/CompanionSelection';
import PersonalitySetup from './components/PersonalitySetup';
import MessageInput from './components/MessageInput';
import ChatBubble from './components/ChatBubble';
import ImageModal from './components/ImageModal';
import SessionModal from './components/SessionModal';
import AgeGate from './components/AgeGate';
import Login from './components/Login';
import Welcome from './components/Welcome';
import { Chat } from '@google/genai';

const APP_DATA_KEY = 'appData';
const WELCOME_KEY = 'hasSeenWelcome';

const App: React.FC = () => {
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [selectedCompanion, setSelectedCompanion] = useState<Companion | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatHistory>([]);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [view, setView] = useState<'selection' | 'setup' | 'chat'>('selection');
  const [isLoading, setIsLoading] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [userAgeRange, setUserAgeRange] = useState<UserAgeRange | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [existingUsers, setExistingUsers] = useState<string[]>([]);
  const [showWelcome, setShowWelcome] = useState(false);
  
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const hasSeenWelcome = localStorage.getItem(WELCOME_KEY);
      if (!hasSeenWelcome) {
        setShowWelcome(true);
      }

      const allData: AppData = JSON.parse(localStorage.getItem(APP_DATA_KEY) || '{}');
      setExistingUsers(Object.keys(allData));
      
      const loggedInUser = localStorage.getItem('currentUser');
      if (loggedInUser) {
        const userData = allData[loggedInUser];
        if (userData) {
          userData.companions.forEach((comp: Companion) => {
            comp.chatHistory.forEach(msg => {
              if (msg.attachments) {
                msg.attachments.forEach(att => {
                  (att as any).url = undefined;
                });
              }
            });
          });
          
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

          const validCompanions = userData.companions.filter(comp => {
            if (comp.deletedAt) {
              return new Date(comp.deletedAt) > thirtyDaysAgo;
            }
            return true;
          });

          setCompanions(validCompanions);
          setUserAgeRange(userData.ageRange);
          setCurrentUser(loggedInUser);
        } else {
            localStorage.removeItem('currentUser');
        }
      }
    } catch (e) {
      console.error("Failed to load data from localStorage", e);
      localStorage.clear(); // Clear storage on parsing error
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    try {
      const allData: AppData = JSON.parse(localStorage.getItem(APP_DATA_KEY) || '{}');
      const companionsToSave = companions.map(companion => ({
        ...companion,
        chatHistory: companion.chatHistory.map(message => {
          if (!message.attachments) {
            return message;
          }
          const attachmentsWithoutData = message.attachments.map(att => ({
            name: att.name,
            mimeType: att.mimeType,
            type: att.type,
          }));
          return {
            ...message,
            attachments: attachmentsWithoutData,
          };
        })
      }));

      // Make sure user data exists before trying to assign to it
      if (!allData[currentUser]) {
        // This case might happen if localStorage was tampered with.
        // For now, we'll log an error and not save. A more robust solution might re-register the user.
        console.error(`Attempted to save data for a non-existent user: ${currentUser}`);
        return;
      }

      allData[currentUser] = {
        ...allData[currentUser], // Preserve password and other user data
        ageRange: userAgeRange,
        companions: companionsToSave,
      };

      localStorage.setItem(APP_DATA_KEY, JSON.stringify(allData));

    } catch (error) {
      console.error('Failed to save data to localStorage:', error);
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        alert('Error: No se pudo guardar la información porque el almacenamiento está lleno.');
      }
    }
  }, [companions, userAgeRange, currentUser]);

  useLayoutEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const updateChatHistory = (newHistory: ChatHistory | ((prevHistory: ChatHistory) => ChatHistory)) => {
    setChatHistory(prevHistory => {
        const updatedHistory = typeof newHistory === 'function' ? newHistory(prevHistory) : newHistory;
        
        if (selectedCompanion) {
            setCompanions(prevCompanions => {
                const companionIndex = prevCompanions.findIndex(c => c.id === selectedCompanion.id);
                if (companionIndex !== -1) {
                    const newCompanions = [...prevCompanions];
                    newCompanions[companionIndex] = {
                        ...newCompanions[companionIndex],
                        chatHistory: updatedHistory,
                    };
                    return newCompanions;
                }
                return prevCompanions;
            });
        }
        return updatedHistory;
    });
  };

  const handleCreateCompanion = async (name: string, personality: string, relationshipStatus: RelationshipStatus, gender: Gender) => {
    setIsLoading(true);
    try {
      if (!userAgeRange) {
        alert("Error: El rango de edad del usuario no está definido.");
        setIsLoading(false);
        return;
      }
      const { avatarUrl, visualDescription } = await generateCompanionAvatar(name, personality, gender);
      const initialAge = getInitialCompanionAge(userAgeRange, personality);

      const newCompanion: Companion = {
        id: crypto.randomUUID(),
        name,
        personality,
        gender,
        relationshipStatus,
        avatarUrl,
        visualDescription,
        memory: '',
        createdAt: new Date().toISOString(),
        initialAge: initialAge,
        chatHistory: [],
      };
      setCompanions(prev => [...prev, newCompanion]);
      setView('selection');
    } catch (error) {
      console.error("Failed to create companion:", error);
      alert("Error al crear el compañero. Por favor, inténtalo de nuevo.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectCompanion = (companion: Companion) => {
    if (!userAgeRange) return;
    setSelectedCompanion(companion);
    setChatHistory(companion.chatHistory || []);
    const session = createChatSession(companion, userAgeRange);
    setChatSession(session);
    setView('chat');
  };

  const handleDeleteCompanion = (id: string) => {
    setCompanions(prev => prev.map(c => c.id === id ? { ...c, deletedAt: new Date().toISOString() } : c));
  };
  
  const handleRestoreCompanion = (id: string) => {
    setCompanions(prev => prev.map(c => {
      if (c.id === id) {
        const { deletedAt, ...rest } = c;
        return rest;
      }
      return c;
    }));
  };

  const handlePermanentDelete = (id: string) => {
    setCompanions(prev => prev.filter(c => c.id !== id));
  };
  
  const handleResetCompanion = (id: string) => {
    setCompanions(prev => prev.map(c => c.id === id ? { ...c, memory: '', chatHistory: [] } : c));
  };
  
  const handleSendMessage = async (text: string, attachments?: { mimeType: string, data: string, name: string, type?: 'sticker' }[]) => {
    if (!chatSession || !selectedCompanion) return;
    
    const userMessage: Message = {
      id: crypto.randomUUID(),
      sender: Sender.User,
      text: text,
      attachments: attachments ? attachments.map(att => ({
        url: `data:${att.mimeType};base64,${att.data}`,
        mimeType: att.mimeType,
        name: att.name,
        type: att.type,
      })) : undefined,
      timestamp: new Date().toISOString(),
    };
    updateChatHistory(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const apiAttachments = attachments?.map(({ mimeType, data }) => ({ mimeType, data }));
      const response = await sendMessageToCompanion(chatSession, text, apiAttachments);
      
      const responseText = response.text || '';
      const photoRegex = /\[generate_photo_of: (.*?)\]/g;
      
      const parts = responseText.split(photoRegex);

      const addTextParts = (textParts: string) => {
        if (!textParts) return;
        const textMessages = textParts.split('\n\n').filter(Boolean).map(msg => ({
          id: crypto.randomUUID(),
          sender: Sender.Companion,
          text: msg.trim(),
          timestamp: new Date().toISOString(),
        }));
        if (textMessages.length > 0) {
          updateChatHistory(prev => [...prev, ...textMessages]);
        }
      };
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i].trim();
        if (i % 2 === 0) { // Text part
          addTextParts(part);
        } else { // Matched photo prompt part
          const imagePrompt = part;
          
          try {
            const creationDate = new Date(selectedCompanion.createdAt);
            const now = new Date();
            const yearsPassed = (now.getTime() - creationDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
            const currentAge = Math.floor(selectedCompanion.initialAge + yearsPassed);

            const imageUrl = await generateImage(imagePrompt, selectedCompanion.avatarUrl, currentAge);
            
            if (imageUrl) {
                const mimeType = imageUrl.match(/data:([^;]+);/)?.[1] || 'image/jpeg';
                const imageMessage: Message = {
                  id: crypto.randomUUID(),
                  sender: Sender.Companion,
                  attachments: [{
                    url: imageUrl,
                    mimeType: mimeType,
                    name: `${imagePrompt.substring(0, 30)}.jpg`,
                  }],
                  timestamp: new Date().toISOString(),
                };
                updateChatHistory(prev => [...prev, imageMessage]);
            } else {
                console.error("Failed to generate in-chat image after retries.");
            }
          } catch (error) {
            console.error("An unexpected error occurred while generating in-chat image:", error);
          }
        }
      }

    } catch (error) {
      console.error("Failed to send message:", error);
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        sender: Sender.System,
        text: 'Error: No se pudo obtener una respuesta.',
        timestamp: new Date().toISOString(),
      };
      updateChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToSelection = async () => {
    if (!selectedCompanion) return;

    const hasNewMessages = chatHistory.length > (selectedCompanion.chatHistory?.length || 0);

    if (hasNewMessages) {
        try {
            const updatedMemory = await updateCompanionMemory(selectedCompanion, chatHistory);
            setCompanions(prevCompanions => {
                return prevCompanions.map(c => 
                    c.id === selectedCompanion.id ? { ...c, memory: updatedMemory } : c
                );
            });
        } catch (error) {
            console.error("Failed to update memory:", error);
            alert("Hubo un error al guardar los recuerdos. La conversación se ha guardado, pero la memoria a largo plazo no se actualizó.");
        }
    }

    setView('selection');
    setSelectedCompanion(null);
    setChatHistory([]);
    setChatSession(null);
  };

  const handleAgeSelect = (ageRange: UserAgeRange) => {
    setUserAgeRange(ageRange);
  };

  const handleLogin = async (username: string, password: string): Promise<boolean> => {
    const allData: AppData = JSON.parse(localStorage.getItem(APP_DATA_KEY) || '{}');
    const userData = allData[username];

    if (userData && userData.password_do_not_use_in_production === password) {
        setCompanions(userData.companions || []);
        setUserAgeRange(userData.ageRange);
        setCurrentUser(username);
        localStorage.setItem('currentUser', username);
        return true;
    }
    return false;
  };

  const handleRegister = async (username: string, password: string): Promise<boolean> => {
    const allData: AppData = JSON.parse(localStorage.getItem(APP_DATA_KEY) || '{}');

    if (allData[username]) {
        return false; // User already exists
    }

    const newUser: UserData = {
        password_do_not_use_in_production: password,
        ageRange: null,
        companions: [],
    };
    allData[username] = newUser;
    localStorage.setItem(APP_DATA_KEY, JSON.stringify(allData));
    setExistingUsers(Object.keys(allData));

    // Automatically log in after registration
    return await handleLogin(username, password);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserAgeRange(null);
    setCompanions([]);
    setSelectedCompanion(null);
    setChatHistory([]);
    setView('selection');
    localStorage.removeItem('currentUser');
  };

  const handleWelcomeContinue = () => {
    localStorage.setItem(WELCOME_KEY, 'true');
    setShowWelcome(false);
  };

  if (showWelcome) {
    return (
      <div className="h-screen w-screen bg-gray-900 font-sans">
        <Welcome onContinue={handleWelcomeContinue} />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="h-screen w-screen bg-gray-900 font-sans">
        <Login
          users={existingUsers}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      </div>
    );
  }

  if (!userAgeRange) {
    return (
      <div className="h-screen w-screen bg-gray-900 font-sans">
        <AgeGate onAgeSelect={handleAgeSelect} />
      </div>
    );
  }

  const renderView = () => {
    switch (view) {
      case 'setup':
        return <PersonalitySetup onCreateCompanion={handleCreateCompanion} onBack={() => setView('selection')} isLoading={isLoading} userAgeRange={userAgeRange} />;
      case 'chat':
        return (
          <div className="flex flex-col h-full bg-gray-900 text-white">
            <header className="flex items-center p-4 bg-gray-800 border-b border-gray-700 shadow-md">
              <button onClick={handleBackToSelection} className="mr-4 text-white hover:text-gray-300 disabled:opacity-50">&larr; Volver</button>
              {selectedCompanion && (
                <>
                  <img src={selectedCompanion.avatarUrl} alt={selectedCompanion.name} className="w-12 h-12 rounded-full mr-4 border-2 border-purple-500" />
                  <div>
                    <h2 className="text-xl font-bold">{selectedCompanion.name}</h2>
                    <p className="text-sm text-gray-400">{selectedCompanion.relationshipStatus}</p>
                  </div>
                </>
              )}
            </header>
            <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatHistory.map(msg => <ChatBubble key={msg.id} message={msg} onImageClick={setModalImageUrl} />)}
              {isLoading && <ChatBubble message={{ id: 'loading', sender: Sender.System, text: 'Escribiendo...', timestamp: ''}} onImageClick={() => {}} />}
            </main>
            <footer className="p-4 bg-gray-800 border-t border-gray-700">
              <MessageInput onSendMessage={handleSendMessage} disabled={isLoading} />
            </footer>
          </div>
        );
      case 'selection':
      default:
        return <CompanionSelection 
                  companions={companions} 
                  currentUser={currentUser}
                  onSelectCompanion={handleSelectCompanion} 
                  onNewCompanion={() => setView('setup')}
                  onDeleteCompanion={handleDeleteCompanion}
                  onResetCompanion={handleResetCompanion}
                  onRestoreCompanion={handleRestoreCompanion}
                  onPermanentDelete={handlePermanentDelete}
                  onLogout={handleLogout}
                />;
    }
  };

  return (
    <div className="h-screen w-screen bg-gray-900 font-sans">
      {renderView()}
      {modalImageUrl && <ImageModal imageUrl={modalImageUrl} onClose={() => setModalImageUrl(null)} />}
    </div>
  );
};

export default App;