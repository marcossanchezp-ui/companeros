import React, { useState, useRef, useEffect } from 'react';
import EmojiPicker from './EmojiPicker';

interface MessageInputProps {
  onSendMessage: (text: string, attachments?: { mimeType: string; data: string; name: string, type?: 'sticker' }[]) => void;
  disabled: boolean;
}

const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, disabled }) => {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<{ file: File; previewUrl?: string }[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [text]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
            const target = event.target as HTMLElement;
            // Don't close if clicking the toggle button itself
            if (!target.closest('.emoji-picker-toggle')) {
                setPickerVisible(false);
            }
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [pickerRef]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && attachments.length === 0) || disabled) return;

    if (attachments.length > 0) {
      const filePromises = attachments.map(attachment => {
        return new Promise<{ mimeType: string; data: string; name: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64String = (event.target?.result as string).split(',')[1];
            resolve({ mimeType: attachment.file.type || 'application/octet-stream', data: base64String, name: attachment.file.name });
          };
          reader.onerror = reject;
          reader.readAsDataURL(attachment.file);
        });
      });

      try {
        const processedAttachments = await Promise.all(filePromises);
        onSendMessage(text, processedAttachments);
        setText('');
        setAttachments([]);
      } catch (error) {
        console.error("Error reading files:", error);
        alert("Hubo un error al procesar los archivos adjuntos.");
      }
    } else {
      onSendMessage(text);
      setText('');
    }
    if (textareaRef.current) {
        textareaRef.current.focus();
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newAttachments = [...files].map(file => {
        if (file.type.startsWith('image/')) {
          return { file, previewUrl: URL.createObjectURL(file) };
        }
        return { file, previewUrl: undefined };
      });
      setAttachments(prev => [...prev, ...newAttachments]);
    }
    if(e.target) e.target.value = '';
  };
  
  const handleRemoveAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleAttachClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  
  const handleStartRecording = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (event) => {
            audioChunksRef.current.push(event.data);
        };

        recorder.onstop = () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.onload = () => {
                const base64String = (reader.result as string).split(',')[1];
                onSendMessage('', [{
                    mimeType: 'audio/webm',
                    data: base64String,
                    name: `grabacion-${new Date().toISOString()}.webm`
                }]);
            };
            reader.readAsDataURL(audioBlob);
            stream.getTracks().forEach(track => track.stop());
        };

        recorder.start();
        setIsRecording(true);
    } catch (err) {
        console.error("Error accessing microphone:", err);
        alert("No se pudo acceder al micrófono. Asegúrate de haber dado permiso en tu navegador.");
    }
  };

  const handleStopRecording = () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
      }
  };

  const handleEmojiSelect = (emoji: string) => {
    if (!textareaRef.current) return;
    const { selectionStart, selectionEnd } = textareaRef.current;
    const newText = text.substring(0, selectionStart) + emoji + text.substring(selectionEnd);
    setText(newText);
    setTimeout(() => {
        if(textareaRef.current) {
            textareaRef.current.selectionStart = textareaRef.current.selectionEnd = selectionStart + emoji.length;
            textareaRef.current.focus();
        }
    }, 0);
  };

  const handleStickerSelect = (sticker: { url: string; name: string }) => {
    const base64Data = sticker.url.split(',')[1];
    onSendMessage('', [{
        mimeType: 'image/png',
        data: base64Data,
        name: sticker.name,
        type: 'sticker'
    }]);
    setPickerVisible(false);
  };

  const showSendButton = text.trim() || attachments.length > 0;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col relative">
       <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden"
        multiple
      />
      <input
        type="file"
        ref={cameraInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
        capture
      />
      {pickerVisible && (
        <div ref={pickerRef} className="absolute bottom-full right-0 mb-2">
            <EmojiPicker onEmojiSelect={handleEmojiSelect} onStickerSelect={handleStickerSelect} />
        </div>
      )}

      {attachments.length > 0 && (
        <div className="mb-2 p-2 rounded-lg bg-gray-900/50 flex items-center gap-3 overflow-x-auto">
          {attachments.map((attachment, index) => (
            <div key={index} className="relative flex-shrink-0">
              {attachment.previewUrl ? (
                <img src={attachment.previewUrl} alt="preview" className="h-16 w-16 object-cover rounded-md" />
              ) : (
                <div className="h-16 w-auto flex items-center bg-gray-600 rounded-md p-2" title={attachment.file.name}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <span className="text-white text-sm ml-2 truncate max-w-[120px]">{attachment.file.name}</span>
                </div>
              )}
              <button 
                type="button"
                onClick={() => handleRemoveAttachment(index)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold"
                aria-label="Quitar adjunto"
              >&times;</button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end space-x-3">
        <button 
          type="button" 
          onClick={handleAttachClick} 
          disabled={disabled}
          className="flex-shrink-0 bg-gray-700 hover:bg-gray-600 rounded-full h-12 w-12 flex items-center justify-center text-gray-300 disabled:opacity-50"
          aria-label="Adjuntar archivo"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
          </svg>
        </button>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escribe un mensaje..."
          disabled={disabled}
          rows={1}
          className="flex-1 bg-gray-700 border border-gray-600 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none resize-none overflow-y-auto max-h-40"
        />
        <button 
          type="button" 
          onClick={handleCameraClick} 
          disabled={disabled}
          className="flex-shrink-0 bg-gray-700 hover:bg-gray-600 rounded-full h-12 w-12 flex items-center justify-center text-gray-300 disabled:opacity-50"
          aria-label="Tomar foto o video"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
        </button>
         <button 
          type="button" 
          onClick={() => setPickerVisible(!pickerVisible)} 
          disabled={disabled}
          className="emoji-picker-toggle flex-shrink-0 bg-gray-700 hover:bg-gray-600 rounded-full h-12 w-12 flex items-center justify-center text-gray-300 disabled:opacity-50"
          aria-label="Abrir selector de emoticonos"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </button>

        { showSendButton ? (
          <button
            type="submit"
            disabled={disabled}
            className="flex-shrink-0 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-full h-12 w-12 flex items-center justify-center disabled:bg-gray-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={isRecording ? handleStopRecording : handleStartRecording}
            disabled={disabled}
            className={`flex-shrink-0 text-white font-bold rounded-full h-12 w-12 flex items-center justify-center transition-colors ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-purple-600 hover:bg-purple-700'} disabled:bg-gray-500`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>
        )}
      </div>
    </form>
  );
};

export default MessageInput;