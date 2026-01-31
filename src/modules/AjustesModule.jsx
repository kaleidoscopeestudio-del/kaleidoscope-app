import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft, Settings, Users, Building, FolderOpen, Plus, Edit3, Trash2, X, 
  Search, Save, Phone, Mail, MapPin, FileText, Loader, AlertCircle
} from 'lucide-react';

// ==================== AJUSTES MODULE ====================
export default function AjustesModule() {
  const navigate = useNavigate();
  const [seccion, setSeccion] = useState('proveedores');
  
  return (
    <div style={{ minHeight: '100vh', background: '#f5f7fa', fontFamily: "'Inter', -apple-system, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');`}</style>
      
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #4B5563 0%, #374151 100%)', padding: '20px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <button onClick={() => navigate('/')} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', padding: '8px 16px', color: '#fff', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <ArrowLeft size={18} /> Volver
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Settings size={24} color="#fff" />
            </div>
            <div>
              <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '24px', fontWeight: '700', color: '#fff', margin: 0 }}>Ajustes</h1>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.7)', margin: 0 }}>BBDD Central - Proveedores, Clientes, Proyectos</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e0e0e0' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '8px', padding: '16px 24px' }}>
          {[
            { id: 'proveedores', nombre: 'Proveedores', icon: Building },
            { id: 'clientes', nombre: 'Clientes', icon: Users },
            { id: 'proyectos', nombre: 'Proyectos', icon: FolderOpen },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSeccion(tab.id)}
                style={{
                  padding: '12px 24px',
                  background: seccion === tab.id ? '#4B5563' : '#f5f5f5',
                  border: 'none',
                  borderRadius: '8px',
                  color: seccion === tab.id ? '#fff' : '#666',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <Icon size={18} /> {tab.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenido */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {seccion === 'proveedores' && <SeccionProveedores />}
        {seccion === 'clientes' && <SeccionClientes />}
        {seccion === 'proyectos' && <SeccionProyectos />}
      </div>
    </div>
  );
}

// ==================== PROVEEDORES ====================
function SeccionProveedores() {
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    cargarProveedores();
  }, []);

  const cargarProveedores = async () => {
    setLoading(true);
    const snapshot = await getDocs(collection(db, 'proveedores'));
    setProveedores(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  const guardarProveedor = async (data) => {
    if (data.id) {
      await updateDoc(doc(db, 'proveedores', data.id), { ...data, updatedAt: serverTimestamp() });
    } else {
      await addDoc(collection(db, 'proveedores'), { ...data, createdAt: serverTimestamp() });
    }
    cargarProveedores();
    setMostrarFormulario(false);
    setEditando(null);
  };

  const eliminarProveedor = async (id) => {
    if (confirm('¿Eliminar este proveedor?')) {
      await deleteDoc(doc(db, 'proveedores', id));
      cargarProveedores();
    }
  };

  const filtrados = proveedores.filter(p => 
    p.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.categoria?.toLowerCase().includes(busqueda.toLowerCase())
  );

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}><Loader size={32} style={{ animation: 'spin 1s linear infinite' }} /></div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
          <input type="text" placeholder="Buscar proveedores..." value={busqueda} onChange={e => setBusqueda(e.target.value)} style={{ width: '100%', padding: '12px 12px 12px 40px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
        </div>
        <button onClick={() => { setEditando(null); setMostrarFormulario(true); }} style={{ padding: '12px 24px', background: '#4B5563', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} /> Nuevo proveedor
        </button>
      </div>

      {filtrados.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: '#fff', borderRadius: '12px' }}>
          <Building size={48} color="#ccc" />
          <p style={{ color: '#888', marginTop: '16px' }}>No hay proveedores</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {filtrados.map(prov => (
            <div key={prov.id} style={{ background: '#fff', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a2e', margin: '0 0 4px 0' }}>{prov.nombre}</h3>
                <p style={{ fontSize: '13px', color: '#888', margin: '0 0 8px 0' }}>{prov.categoria} • {prov.contacto}</p>
                <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#666' }}>
                  {prov.email && <span>📧 {prov.email}</span>}
                  {prov.telefono && <span>📞 {prov.telefono}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => { setEditando(prov); setMostrarFormulario(true); }} style={{ padding: '8px', background: '#f5f5f5', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><Edit3 size={16} color="#666" /></button>
                <button onClick={() => eliminarProveedor(prov.id)} style={{ padding: '8px', background: '#FFEBEE', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><Trash2 size={16} color="#E74C3C" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {mostrarFormulario && (
        <FormularioProveedor
          proveedor={editando}
          onClose={() => { setMostrarFormulario(false); setEditando(null); }}
          onSave={guardarProveedor}
        />
      )}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function FormularioProveedor({ proveedor, onClose, onSave }) {
  const [form, setForm] = useState(proveedor || {
    nombre: '', categoria: '', contacto: '', email: '', telefono: '', direccion: '', cif: '', cuentaBancaria: '', notas: ''
  });

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>{proveedor ? 'Editar' : 'Nuevo'} proveedor</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666" /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <input type="text" placeholder="Nombre empresa *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }}>
            <option value="">Categoría...</option>
            <option value="pintura">Pintura</option>
            <option value="fontaneria">Fontanería</option>
            <option value="electricidad">Electricidad</option>
            <option value="carpinteria">Carpintería</option>
            <option value="albanileria">Albañilería</option>
            <option value="climatizacion">Climatización</option>
            <option value="otros">Otros</option>
          </select>
          <input type="text" placeholder="Persona de contacto" value={form.contacto} onChange={e => setForm({ ...form, contacto: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="email" placeholder="Email *" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="tel" placeholder="Teléfono" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="Dirección" value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="CIF" value={form.cif} onChange={e => setForm({ ...form, cif: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="Cuenta bancaria (IBAN)" value={form.cuentaBancaria} onChange={e => setForm({ ...form, cuentaBancaria: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <textarea placeholder="Notas" value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} rows={3} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', resize: 'vertical' }} />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button onClick={onClose} style={{ flex: 1, padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '8px', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
          <button onClick={() => form.nombre && form.email && onSave(form)} disabled={!form.nombre || !form.email} style={{ flex: 1, padding: '14px', background: form.nombre && form.email ? '#4B5563' : '#e0e0e0', border: 'none', borderRadius: '8px', color: form.nombre && form.email ? '#fff' : '#999', fontSize: '14px', fontWeight: '500', cursor: form.nombre && form.email ? 'pointer' : 'not-allowed' }}>
            <Save size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== CLIENTES ====================
function SeccionClientes() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    cargarClientes();
  }, []);

  const cargarClientes = async () => {
    setLoading(true);
    const snapshot = await getDocs(collection(db, 'clientes'));
    setClientes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  const guardarCliente = async (data) => {
    if (data.id) {
      await updateDoc(doc(db, 'clientes', data.id), { ...data, updatedAt: serverTimestamp() });
    } else {
      await addDoc(collection(db, 'clientes'), { ...data, createdAt: serverTimestamp() });
    }
    cargarClientes();
    setMostrarFormulario(false);
    setEditando(null);
  };

  const eliminarCliente = async (id) => {
    if (confirm('¿Eliminar este cliente?')) {
      await deleteDoc(doc(db, 'clientes', id));
      cargarClientes();
    }
  };

  const filtrados = clientes.filter(c => 
    c.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.email?.toLowerCase().includes(busqueda.toLowerCase())
  );

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}><Loader size={32} style={{ animation: 'spin 1s linear infinite' }} /></div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
          <input type="text" placeholder="Buscar clientes..." value={busqueda} onChange={e => setBusqueda(e.target.value)} style={{ width: '100%', padding: '12px 12px 12px 40px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
        </div>
        <button onClick={() => { setEditando(null); setMostrarFormulario(true); }} style={{ padding: '12px 24px', background: '#4B5563', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} /> Nuevo cliente
        </button>
      </div>

      {filtrados.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: '#fff', borderRadius: '12px' }}>
          <Users size={48} color="#ccc" />
          <p style={{ color: '#888', marginTop: '16px' }}>No hay clientes</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {filtrados.map(cliente => (
            <div key={cliente.id} style={{ background: '#fff', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a2e', margin: 0 }}>{cliente.nombre}</h3>
                  <span style={{ padding: '2px 8px', background: cliente.tipoCliente === 'EMPRESA' ? '#E3F2FD' : '#FFF3E0', color: cliente.tipoCliente === 'EMPRESA' ? '#1976D2' : '#E65100', borderRadius: '4px', fontSize: '10px', fontWeight: '600' }}>{cliente.tipoCliente || 'PARTICULAR'}</span>
                </div>
                <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#666', marginTop: '8px' }}>
                  {cliente.email && <span>📧 {cliente.email}</span>}
                  {cliente.telefono && <span>📞 {cliente.telefono}</span>}
                  {cliente.nifCif && <span>🆔 {cliente.nifCif}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => { setEditando(cliente); setMostrarFormulario(true); }} style={{ padding: '8px', background: '#f5f5f5', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><Edit3 size={16} color="#666" /></button>
                <button onClick={() => eliminarCliente(cliente.id)} style={{ padding: '8px', background: '#FFEBEE', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><Trash2 size={16} color="#E74C3C" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {mostrarFormulario && (
        <FormularioCliente
          cliente={editando}
          onClose={() => { setMostrarFormulario(false); setEditando(null); }}
          onSave={guardarCliente}
        />
      )}
    </div>
  );
}

function FormularioCliente({ cliente, onClose, onSave }) {
  const [form, setForm] = useState(cliente || {
    nombre: '', tipoCliente: 'PARTICULAR', nifCif: '', email: '', telefono: '', direccionFiscal: '', cuentaBancaria: '', notas: ''
  });

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>{cliente ? 'Editar' : 'Nuevo'} cliente</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666" /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <input type="text" placeholder="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <select value={form.tipoCliente} onChange={e => setForm({ ...form, tipoCliente: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }}>
            <option value="PARTICULAR">Particular</option>
            <option value="EMPRESA">Empresa</option>
          </select>
          <input type="text" placeholder="NIF/CIF" value={form.nifCif} onChange={e => setForm({ ...form, nifCif: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="email" placeholder="Email *" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="tel" placeholder="Teléfono" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="Dirección fiscal" value={form.direccionFiscal} onChange={e => setForm({ ...form, direccionFiscal: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="Cuenta bancaria (IBAN)" value={form.cuentaBancaria} onChange={e => setForm({ ...form, cuentaBancaria: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <textarea placeholder="Notas" value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} rows={3} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', resize: 'vertical' }} />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button onClick={onClose} style={{ flex: 1, padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '8px', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
          <button onClick={() => form.nombre && form.email && onSave(form)} disabled={!form.nombre || !form.email} style={{ flex: 1, padding: '14px', background: form.nombre && form.email ? '#4B5563' : '#e0e0e0', border: 'none', borderRadius: '8px', color: form.nombre && form.email ? '#fff' : '#999', fontSize: '14px', fontWeight: '500', cursor: form.nombre && form.email ? 'pointer' : 'not-allowed' }}>
            <Save size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== PROYECTOS ====================
function SeccionProyectos() {
  const [proyectos, setProyectos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    const [proyectosSnap, clientesSnap] = await Promise.all([
      getDocs(collection(db, 'proyectos')),
      getDocs(collection(db, 'clientes'))
    ]);
    setProyectos(proyectosSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setClientes(clientesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  const guardarProyecto = async (data) => {
    if (data.id) {
      await updateDoc(doc(db, 'proyectos', data.id), { ...data, updatedAt: serverTimestamp() });
    } else {
      await addDoc(collection(db, 'proyectos'), { ...data, createdAt: serverTimestamp() });
    }
    cargarDatos();
    setMostrarFormulario(false);
    setEditando(null);
  };

  const eliminarProyecto = async (id) => {
    if (confirm('¿Eliminar este proyecto?')) {
      await deleteDoc(doc(db, 'proyectos', id));
      cargarDatos();
    }
  };

  const getCliente = (id) => clientes.find(c => c.id === id);

  const filtrados = proyectos.filter(p => 
    p.expediente?.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.nombreProyecto?.toLowerCase().includes(busqueda.toLowerCase())
  );

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}><Loader size={32} style={{ animation: 'spin 1s linear infinite' }} /></div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
          <input type="text" placeholder="Buscar proyectos..." value={busqueda} onChange={e => setBusqueda(e.target.value)} style={{ width: '100%', padding: '12px 12px 12px 40px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
        </div>
        <button onClick={() => { setEditando(null); setMostrarFormulario(true); }} style={{ padding: '12px 24px', background: '#4B5563', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} /> Nuevo proyecto
        </button>
      </div>

      {filtrados.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: '#fff', borderRadius: '12px' }}>
          <FolderOpen size={48} color="#ccc" />
          <p style={{ color: '#888', marginTop: '16px' }}>No hay proyectos</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {filtrados.map(proyecto => {
            const cliente = getCliente(proyecto.clienteId);
            return (
              <div key={proyecto.id} style={{ background: '#fff', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                    <span style={{ padding: '4px 10px', background: '#f5f5f5', borderRadius: '6px', fontFamily: 'monospace', fontSize: '13px', fontWeight: '600', color: '#666' }}>{proyecto.expediente}</span>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a2e', margin: 0 }}>{proyecto.nombreProyecto}</h3>
                    <span style={{ padding: '2px 8px', background: proyecto.tipo === 'OBRA' ? '#E8F5E9' : '#E3F2FD', color: proyecto.tipo === 'OBRA' ? '#2E7D32' : '#1976D2', borderRadius: '4px', fontSize: '10px', fontWeight: '600' }}>{proyecto.tipo}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#666', marginTop: '8px' }}>
                    {cliente && <span>👤 {cliente.nombre}</span>}
                    {proyecto.direccionObra && <span>📍 {proyecto.direccionObra}</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => { setEditando(proyecto); setMostrarFormulario(true); }} style={{ padding: '8px', background: '#f5f5f5', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><Edit3 size={16} color="#666" /></button>
                  <button onClick={() => eliminarProyecto(proyecto.id)} style={{ padding: '8px', background: '#FFEBEE', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><Trash2 size={16} color="#E74C3C" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mostrarFormulario && (
        <FormularioProyecto
          proyecto={editando}
          clientes={clientes}
          onClose={() => { setMostrarFormulario(false); setEditando(null); }}
          onSave={guardarProyecto}
        />
      )}
    </div>
  );
}

function FormularioProyecto({ proyecto, clientes, onClose, onSave }) {
  const [form, setForm] = useState(proyecto || {
    expediente: '', tipo: 'OBRA', clienteId: '', nombreProyecto: '', direccionObra: '', referenciaCatastral: '', notas: ''
  });

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
      <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>{proyecto ? 'Editar' : 'Nuevo'} proyecto</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666" /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <input type="text" placeholder="Expediente (ej: 01_2025) *" value={form.expediente} onChange={e => setForm({ ...form, expediente: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', fontFamily: 'monospace' }} />
          <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }}>
            <option value="OBRA">Obra</option>
            <option value="HONORARIOS">Honorarios</option>
          </select>
          <select value={form.clienteId} onChange={e => setForm({ ...form, clienteId: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }}>
            <option value="">Seleccionar cliente...</option>
            {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <input type="text" placeholder="Nombre del proyecto *" value={form.nombreProyecto} onChange={e => setForm({ ...form, nombreProyecto: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="Dirección de la obra" value={form.direccionObra} onChange={e => setForm({ ...form, direccionObra: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <input type="text" placeholder="Referencia catastral" value={form.referenciaCatastral} onChange={e => setForm({ ...form, referenciaCatastral: e.target.value })} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
          <textarea placeholder="Notas" value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} rows={3} style={{ padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', resize: 'vertical' }} />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button onClick={onClose} style={{ flex: 1, padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '8px', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
          <button onClick={() => form.expediente && form.nombreProyecto && onSave(form)} disabled={!form.expediente || !form.nombreProyecto} style={{ flex: 1, padding: '14px', background: form.expediente && form.nombreProyecto ? '#4B5563' : '#e0e0e0', border: 'none', borderRadius: '8px', color: form.expediente && form.nombreProyecto ? '#fff' : '#999', fontSize: '14px', fontWeight: '500', cursor: form.expediente && form.nombreProyecto ? 'pointer' : 'not-allowed' }}>
            <Save size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
