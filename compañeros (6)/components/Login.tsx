import React, { useState, useEffect } from 'react';

interface LoginProps {
  users: string[];
  onLogin: (username: string, password: string) => Promise<boolean>;
  onRegister: (username: string, password: string) => Promise<boolean>;
}

type View = 'userSelection' | 'login' | 'register';

const Login: React.FC<LoginProps> = ({ users, onLogin, onRegister }) => {
  const [view, setView] = useState<View>('userSelection');
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (users.length === 0) {
      setView('register');
    } else {
      setView('userSelection');
    }
  }, [users]);
  
  const handleUserSelect = (user: string) => {
    setSelectedUser(user);
    setView('login');
    setError(null);
    setPassword('');
  };
  
  const handleShowRegister = () => {
    setView('register');
    setError(null);
    setUsername('');
    setPassword('');
  };

  const handleBackToSelection = () => {
    setView('userSelection');
    setSelectedUser(null);
    setError(null);
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !password.trim()) return;
    
    setIsLoading(true);
    const success = await onLogin(selectedUser, password.trim());
    if (!success) {
      setError('Contraseña incorrecta. Por favor, inténtalo de nuevo.');
    }
    setIsLoading(false);
  };
  
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    setIsLoading(true);
    const success = await onRegister(username.trim(), password.trim());
    if (!success) {
      setError(`El nombre de usuario "${username.trim()}" ya existe.`);
    }
    setIsLoading(false);
  };

  const renderUserSelection = () => (
    <div className="w-full max-w-md bg-gray-800 p-8 rounded-lg shadow-2xl border border-gray-700 text-center">
      <h1 className="text-4xl font-bold mb-2 text-purple-400">¿Quién eres?</h1>
      <p className="text-lg text-gray-300 mb-8">Selecciona tu perfil para continuar.</p>
      <div className="space-y-4 mb-8">
        {users.map(user => (
          <button
            key={user}
            onClick={() => handleUserSelect(user)}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-md transition-colors duration-200"
          >
            {user}
          </button>
        ))}
      </div>
      <button
        onClick={handleShowRegister}
        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-md transition-colors duration-300"
      >
        Crear Nuevo Perfil
      </button>
    </div>
  );

  const renderLogin = () => (
     <div className="w-full max-w-md bg-gray-800 p-8 rounded-lg shadow-2xl border border-gray-700">
      <button onClick={handleBackToSelection} disabled={isLoading} className="mb-6 text-purple-400 hover:text-purple-300">&larr; Cambiar de perfil</button>
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2 text-purple-400">Hola, {selectedUser}</h1>
        <p className="text-lg text-gray-300 mb-8">Ingresa tu contraseña para entrar.</p>
      </div>
      <form onSubmit={handleLoginSubmit} className="space-y-6">
        <div>
          <label htmlFor="password-login" className="sr-only">Contraseña</label>
          <input
            id="password-login"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            className="w-full bg-gray-700 border border-gray-600 rounded-md py-3 px-4 text-white text-center focus:ring-2 focus:ring-purple-500 focus:outline-none"
            required
            autoFocus
          />
        </div>
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <button
          type="submit"
          disabled={!password.trim() || isLoading}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-md transition-colors duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  );

  const renderRegister = () => (
    <div className="w-full max-w-md bg-gray-800 p-8 rounded-lg shadow-2xl border border-gray-700">
      {users.length > 0 && <button onClick={handleBackToSelection} disabled={isLoading} className="mb-6 text-purple-400 hover:text-purple-300">&larr; Volver</button>}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2 text-purple-400">Crear Perfil</h1>
        <p className="text-lg text-gray-300 mb-8">Elige un nombre de usuario y una contraseña.</p>
      </div>
      <form onSubmit={handleRegisterSubmit} className="space-y-6">
        <div>
          <label htmlFor="username-register" className="sr-only">Nombre de usuario</label>
          <input
            id="username-register"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nombre de usuario"
            className="w-full bg-gray-700 border border-gray-600 rounded-md py-3 px-4 text-white text-center focus:ring-2 focus:ring-purple-500 focus:outline-none"
            required
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="password-register" className="sr-only">Contraseña</label>
          <input
            id="password-register"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            className="w-full bg-gray-700 border border-gray-600 rounded-md py-3 px-4 text-white text-center focus:ring-2 focus:ring-purple-500 focus:outline-none"
            required
          />
        </div>
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <button
          type="submit"
          disabled={!username.trim() || !password.trim() || isLoading}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-md transition-colors duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Creando...' : 'Crear y Entrar'}
        </button>
      </form>
    </div>
  );

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8">
      {view === 'userSelection' && renderUserSelection()}
      {view === 'login' && renderLogin()}
      {view === 'register' && renderRegister()}
    </div>
  );
};

export default Login;