import React from 'react';
import { Message, Sender } from '../types';

interface ChatBubbleProps {
  message: Message;
  onImageClick: (imageUrl: string) => void;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, onImageClick }) => {
  const isUser = message.sender === Sender.User;
  const isSystem = message.sender === Sender.System;

  const isStickerOnly = message.attachments?.length === 1 && message.attachments[0].type === 'sticker' && !message.text;

  const bubbleClasses = [
    'max-w-md', 'lg:max-w-2xl', 'rounded-2xl', 'shadow-md',
    isStickerOnly ? '!bg-transparent !p-0 !shadow-none' : 'p-3',
    isUser
      ? 'bg-purple-600 text-white self-end'
      : 'bg-gray-700 text-white self-start'
  ].join(' ');
  
  const containerClasses = isUser ? 'justify-end' : 'justify-start';

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <p className="text-sm text-gray-400 italic px-4 py-1 bg-gray-800 rounded-full">{message.text}</p>
      </div>
    );
  }

  return (
    <div className={`flex w-full ${containerClasses} my-1`}>
      <div className={bubbleClasses}>
        {message.text && <p className="text-base whitespace-pre-wrap">{message.text}</p>}
        {message.attachments && message.attachments.length > 0 && (
          <div className={`${message.text ? 'mt-2' : ''} flex flex-col gap-2`}>
            {message.attachments.map((attachment, index) => {
              const isSticker = attachment.type === 'sticker';

              if (attachment.url && (attachment.mimeType.startsWith('image/') || isSticker)) {
                return (
                   <img 
                      key={index}
                      src={attachment.url} 
                      alt={attachment.name}
                      className={isSticker ? 'w-32 h-32 object-contain' : 'rounded-lg max-w-xs cursor-pointer'} 
                      onClick={() => !isSticker && onImageClick(attachment.url!)}
                  />
                )
              }
              
              if (attachment.url && attachment.mimeType.startsWith('video/')) {
                return (
                  <video
                    key={index}
                    controls
                    src={attachment.url}
                    className="w-full max-w-xs rounded-lg"
                  >
                    Tu navegador no soporta el elemento de video.
                  </video>
                )
              }

              if (attachment.url && attachment.mimeType.startsWith('audio/')) {
                return (
                  <audio
                    key={index}
                    controls
                    src={attachment.url}
                    className="w-full max-w-xs rounded-lg"
                  >
                    Tu navegador no soporta el elemento de audio.
                  </audio>
                )
              }
              
              return (
                 <a 
                      key={index}
                      href={attachment.url} 
                      download={attachment.name}
                      className={`flex items-center bg-gray-800/50 p-3 rounded-lg ${attachment.url ? 'hover:bg-gray-800/80 transition-colors' : 'opacity-70 cursor-default'}`}
                      onClick={(e) => { if (!attachment.url) e.preventDefault(); }}
                      aria-disabled={!attachment.url}
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      <div className="ml-3 overflow-hidden">
                          <p className="text-sm font-medium text-white truncate">{attachment.name}</p>
                          <p className="text-xs text-gray-400">{attachment.url ? 'Descargar archivo' : 'Archivo no disponible'}</p>
                      </div>
                  </a>
              )
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatBubble;