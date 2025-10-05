export enum Sender {
  User = 'usuario',
  Companion = 'compañero',
  System = 'sistema',
}

export interface Attachment {
  // FIX: Made url optional to allow attachments to be stored without a base64 data URL,
  // which is necessary for saving chat history to localStorage.
  url?: string;
  mimeType: string;
  name: string;
  type?: 'sticker';
}

export interface Message {
  id: string;
  sender: Sender;
  text?: string;
  attachments?: Attachment[];
  timestamp: string;
}

export type ChatHistory = Message[];

export type RelationshipStatus = string;
export type Gender = 'Hombre' | 'Mujer';

export type UserAgeRange = '0-7' | '7-11' | '12-15' | '15-18' | '18-21' | '21-40' | '40-60' | '60-80' | '80+';

export const ageRanges: UserAgeRange[] = ['0-7', '7-11', '12-15', '15-18', '18-21', '21-40', '40-60', '60-80', '80+'];


export interface Companion {
  id: string;
  name: string;
  personality: string;
  gender: Gender;
  relationshipStatus: RelationshipStatus;
  avatarUrl: string;
  visualDescription: string;
  memory: string;
  createdAt: string; // Fecha de creación en formato ISO
  initialAge: number; // La edad que tenía el compañero al ser creado
  chatHistory: ChatHistory;
  deletedAt?: string; // Fecha en formato ISO cuando el compañero fue eliminado
}

// Nuevos tipos para el sistema de login
export interface UserData {
  password_do_not_use_in_production: string;
  ageRange: UserAgeRange | null;
  companions: Companion[];
}

export interface AppData {
  [username: string]: UserData;
}