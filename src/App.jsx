import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { auth } from './firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { 
  Settings, ShoppingCart, FileText, HardHat, Receipt, HeartHandshake,
  LogOut, User, Eye, EyeOff
} from 'lucide-react';

// Importar módulos
import PostventaModule from './modules/PostventaModule';
import AjustesModule from './modules/AjustesModule';

// ==================== LOGIN ====================
function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      onLogin();
    } catch (err) {
      setError('Credenciales incorrectas');
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ width: '80px', height: '80px', margin: '0 auto 16px', position: 'relative' }}>
            <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
              <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="none" stroke="#E67E22" strokeWidth="2" opacity="0.8"/>
              <polygon points="50,15 85,32.5 85,67.5 50,85 15,67.5 15,32.5" fill="none" stroke="#3498DB" strokeWidth="2" opacity="0.8"/>
              <polygon points="50,25 75,37.5 75,62.5 50,75 25,62.5 25,37.5" fill="none" stroke="#9B59B6" strokeWidth="2" opacity="0.8"/>
              <polygon points="50,35 65,42.5 65,57.5 50,65 35,57.5 35,42.5" fill="none" stroke="#1ABC9C" strokeWidth="2" opacity="0.8"/>
            </svg>
          </div>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '32px', fontWeight: '700', color: '#fff', margin: 0 }}>Kaleidoscope</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px', marginTop: '8px' }}>Panel de gestión</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', borderRadius: '16px', padding: '32px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '13px', marginBottom: '8px' }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="tu@email.com"
              style={{ width: '100%', padding: '14px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', fontSize: '14px', outline: 'none' }}
            />
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '13px', marginBottom: '8px' }}>Contraseña</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{ width: '100%', padding: '14px', paddingRight: '48px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', fontSize: '14px', outline: 'none' }}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && <p style={{ color: '#E74C3C', fontSize: '13px', marginBottom: '16px', textAlign: 'center' }}>{error}</p>}

          <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #E67E22 0%, #D35400 100%)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '15px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '24px' }}>
          Kaleidoscope Design SL © 2025
        </p>
      </div>
    </div>
  );
}

// ==================== DASHBOARD ====================
function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const modulos = [
    { id: 'ajustes', nombre: 'Ajustes', descripcion: 'BBDD Central', icono: Settings, color: '#6B7280', ruta: '/ajustes', soloAdmin: true },
    { id: 'ventas', nombre: 'Ventas', descripcion: 'BBDD.1 Departamento comercial', icono: ShoppingCart, color: '#3498DB', ruta: null },
    { id: 'dibujo-proyecto', nombre: 'Dibujo Proyecto', descripcion: 'BBDD.2 Diseño y planos', icono: FileText, color: '#E67E22', ruta: null },
    { id: 'dibujo-obra', nombre: 'Dibujo Obra', descripcion: 'BBDD.3 Ejecución de obra', icono: HardHat, color: '#F39C12', ruta: null },
    { id: 'administrativa', nombre: 'Administrativa', descripcion: 'BBDD.4 Facturación y contabilidad', icono: Receipt, color: '#1ABC9C', ruta: null },
    { id: 'postventa', nombre: 'Post-venta', descripcion: 'BBDD.5 Incidencias y repasos', icono: HeartHandshake, color: '#E74C3C', ruta: '/postventa' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '40px', height: '40px' }}>
            <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
              <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="none" stroke="#E67E22" strokeWidth="2" opacity="0.8"/>
              <polygon points="50,15 85,32.5 85,67.5 50,85 15,67.5 15,32.5" fill="none" stroke="#3498DB" strokeWidth="2" opacity="0.8"/>
              <polygon points="50,25 75,37.5 75,62.5 50,75 25,62.5 25,37.5" fill="none" stroke="#9B59B6" strokeWidth="2" opacity="0.8"/>
              <polygon points="50,35 65,42.5 65,57.5 50,65 35,57.5 35,42.5" fill="none" stroke="#1ABC9C" strokeWidth="2" opacity="0.8"/>
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '700', color: '#fff', margin: 0 }}>Kaleidoscope</h1>
            <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', margin: 0 }}>Panel de gestión</p>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 16px', background: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}>
            <User size={18} color="#E67E22" />
            <span style={{ color: '#fff', fontSize: '14px' }}>{user?.email?.split('@')[0] || 'Usuario'}</span>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '4px' }}>Administrador</span>
          </div>
          <button onClick={handleLogout} style={{ padding: '10px', background: 'rgba(231,76,60,0.2)', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <LogOut size={18} color="#E74C3C" />
          </button>
        </div>
      </div>

      {/* Módulos */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 24px' }}>
        <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '18px', fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginBottom: '24px' }}>Módulos disponibles</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {modulos.map(mod => {
            const Icon = mod.icono;
            const activo = mod.ruta !== null;
            
            return (
              <div
                key={mod.id}
                onClick={() => activo && navigate(mod.ruta)}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '16px',
                  padding: '24px',
                  cursor: activo ? 'pointer' : 'default',
                  opacity: activo ? 1 : 0.6,
                  transition: 'all 0.2s',
                }}
                onMouseOver={e => activo && (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                onMouseOut={e => activo && (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '48px', height: '48px', background: `${mod.color}20`, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={24} color={mod.color} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#fff', margin: '0 0 4px 0' }}>{mod.nombre}</h3>
                    <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', margin: 0 }}>{mod.descripcion}</p>
                    {mod.soloAdmin && (
                      <span style={{ display: 'inline-block', marginTop: '8px', padding: '2px 8px', background: '#F39C12', borderRadius: '4px', fontSize: '10px', fontWeight: '600', color: '#fff' }}>Solo admin</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ==================== APP PRINCIPAL ====================
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#1a1a2e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#fff', fontSize: '18px' }}>Cargando...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta pública - Portal proveedores */}
        <Route path="/portal" element={<PostventaModule />} />
        
        {/* Login */}
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={() => {}} />} />
        
        {/* Rutas protegidas */}
        <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/ajustes/*" element={user ? <AjustesModule /> : <Navigate to="/login" />} />
        <Route path="/postventa" element={user ? <PostventaModule /> : <Navigate to="/login" />} />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
