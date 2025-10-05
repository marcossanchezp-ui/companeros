import React, { useState } from 'react';
import { emojis, stickers } from './assets';

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  onStickerSelect: (sticker: { url: string, name: string }) => void;
}

const EmojiPicker: React.FC<EmojiPickerProps> = ({ onEmojiSelect, onStickerSelect }) => {
  const [activeTab, setActiveTab] = useState<'emojis' | 'stickers'>('emojis');

  return (
    <div className="w-80 h-96 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl flex flex-col text-white">
      <div className="flex border-b border-gray-700">
        <button
          onClick={() => setActiveTab('emojis')}
          className={`flex-1 p-3 text-sm font-medium transition-colors ${activeTab === 'emojis' ? 'bg-gray-900 text-purple-400' : 'text-gray-400 hover:bg-gray-700'}`}
        >
          Emoticonos
        </button>
        <button
          onClick={() => setActiveTab('stickers')}
          className={`flex-1 p-3 text-sm font-medium transition-colors ${activeTab === 'stickers' ? 'bg-gray-900 text-purple-400' : 'text-gray-400 hover:bg-gray-700'}`}
        >
          Stickers
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'emojis' && (
          <div className="grid grid-cols-8 gap-2">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onEmojiSelect(emoji)}
                className="text-2xl rounded-md hover:bg-gray-700 transition-colors p-1"
                aria-label={emoji}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
        {activeTab === 'stickers' && (
          <div className="grid grid-cols-3 gap-4">
            {stickers.map((sticker) => (
              <button
                key={sticker.name}
                onClick={() => onStickerSelect(sticker)}
                className="rounded-md hover:bg-gray-700 transition-colors p-2"
                aria-label={sticker.name}
              >
                <img src={sticker.url} alt={sticker.name} className="w-full h-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmojiPicker;
