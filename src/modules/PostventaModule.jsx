import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Trash2, Check, Clock, AlertCircle, Camera, Search, X, 
  Upload, FileText, Mail, Package, Calendar, 
  Phone, CheckCircle, ChevronRight, Edit3, ArrowLeft,
  HeartHandshake, Wrench, Droplets, Zap, PaintBucket, Hammer,
  Wind, DoorOpen, Layers, Pencil, Save, User,
  Image, CheckCircle2, Bell, CalendarPlus, Send, AlertTriangle,
  ClipboardList, ScanLine, Loader, Eye, Home, RefreshCw,
  ExternalLink, Link, Copy, Share2, Building, MapPin, FolderOpen
} from 'lucide-react';

// Firebase compartido
import { db } from '../firebase';
import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp 
} from 'firebase/firestore';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ==================== CONSTANTES ====================
const ESTADOS_INCIDENCIA = [
  { id: 'pendiente_completar', nombre: 'Pendiente completar', color: '#9B59B6', icon: ClipboardList, descripcion: 'Transcrita, pendiente de revisar' },
  { id: 'pendiente_asignar', nombre: 'Pendiente asignar', color: '#E74C3C', icon: AlertCircle, descripcion: 'Sin responsable asignado' },
  { id: 'pendiente_ejecutar', nombre: 'Pendiente ejecutar', color: '#F39C12', icon: Clock, descripcion: 'Asignada, pendiente de realizar' },
  { id: 'en_proceso', nombre: 'En proceso', color: '#3498DB', icon: Wrench, descripcion: 'Trabajo en curso' },
  { id: 'esperando_material', nombre: 'Esperando material', color: '#E67E22', icon: Package, descripcion: 'Falta material' },
  { id: 'pendiente_validacion', nombre: 'Pendiente validación', color: '#9B59B6', icon: Eye, descripcion: 'Proveedor completó, pendiente revisar' },
  { id: 'completada', nombre: 'Completada', color: '#27AE60', icon: Check, descripcion: 'Finalizada con fotos' },
];

const CATEGORIAS = [
  { id: 'pintura', nombre: 'Pintura', icon: PaintBucket, color: '#E74C3C' },
  { id: 'albanileria', nombre: 'Albañilería', icon: Hammer, color: '#95A5A6' },
  { id: 'fontaneria', nombre: 'Fontanería', icon: Droplets, color: '#3498DB' },
  { id: 'electricidad', nombre: 'Electricidad', icon: Zap, color: '#F1C40F' },
  { id: 'climatizacion', nombre: 'Climatización', icon: Wind, color: '#1ABC9C' },
  { id: 'carpinteria', nombre: 'Carpintería', icon: DoorOpen, color: '#8B4513' },
  { id: 'otros', nombre: 'Otros', icon: Layers, color: '#7F8C8D' },
];

const HABITACIONES_PREDEFINIDAS = [
  'Salón', 'Cocina', 'Baño principal', 'Baño secundario', 'Dormitorio principal',
  'Dormitorio 1', 'Dormitorio 2', 'Pasillo', 'Terraza', 'Entrada', 'Trastero'
];

// URL base para el portal de proveedores
const PORTAL_BASE_URL = window.location.origin + '/portal';

// ==================== UTILIDADES ====================
const generarToken = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};

const generarEnlaceCalendario = (incidencia, proyecto, cliente) => {
  const fecha = incidencia.fechaProgramada;
  if (!fecha) return null;
  
  const inicio = fecha.replace(/-/g, '') + 'T090000';
  const fin = fecha.replace(/-/g, '') + 'T180000';
  const titulo = encodeURIComponent(`Repaso ${incidencia.numero} - ${proyecto.expediente}`);
  const descripcion = encodeURIComponent(`${incidencia.descripcion}\n\nHabitación: ${incidencia.habitacion}\nCliente: ${cliente?.nombre || 'N/A'}\nDirección: ${proyecto.direccionObra}`);
  const ubicacion = encodeURIComponent(proyecto.direccionObra || '');
  
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titulo}&dates=${inicio}/${fin}&details=${descripcion}&location=${ubicacion}`;
};

const generarEmailProveedorConPortal = (proveedor, proyecto, cliente, incidencias, portalUrl) => {
  const asunto = `Trabajos asignados - ${proyecto.expediente} - ${proyecto.nombreProyecto} (${incidencias.length} tareas)`;
  
  const listaIncidencias = incidencias.map(inc => 
    `• ${inc.numero}: ${inc.descripcion} (${inc.habitacion || 'Sin ubicación'})`
  ).join('\n');
    
  const cuerpo = `Hola ${proveedor.contacto || proveedor.nombre},

Tienes ${incidencias.length} trabajo(s) asignado(s) en:

📁 Expediente: ${proyecto.expediente}
📍 Proyecto: ${proyecto.nombreProyecto}
🏠 Dirección: ${proyecto.direccionObra}
👤 Cliente: ${cliente?.nombre || 'N/A'}

TRABAJOS PENDIENTES:
${listaIncidencias}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔗 ACCEDE A TU PORTAL DE TRABAJOS:
${portalUrl}

Desde el portal podrás:
✓ Ver el detalle de cada trabajo
✓ Subir fotos del trabajo terminado
✓ Marcar trabajos como completados

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Por favor, confirma tu asistencia respondiendo a este email.

Saludos,
Kaleidoscope Design`;

  return `mailto:${proveedor.email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
};

const generarEmailProveedor = (proveedor, incidencia, proyecto, cliente, tipo = 'asignacion') => {
  const asunto = tipo === 'asignacion' 
    ? `Trabajo asignado - ${incidencia.numero} - ${proyecto.expediente}`
    : `Pedido de material - ${proyecto.expediente}`;
    
  const cuerpo = tipo === 'asignacion'
    ? `Hola ${proveedor.contacto || proveedor.nombre},

Te informamos que tienes un trabajo asignado:

📋 Incidencia: ${incidencia.numero}
📁 Expediente: ${proyecto.expediente}
📍 Proyecto: ${proyecto.nombreProyecto}
🏠 Dirección: ${proyecto.direccionObra}
👤 Cliente: ${cliente?.nombre || 'N/A'}
📅 Fecha programada: ${incidencia.fechaProgramada || 'Por definir'}
🚪 Habitación: ${incidencia.habitacion || 'Por definir'}

Descripción:
${incidencia.descripcion}

Por favor, confirma tu asistencia respondiendo a este email.

Saludos,
Kaleidoscope Design`
    : `Hola ${proveedor.contacto || proveedor.nombre},

Necesitamos el siguiente material:

📁 Expediente: ${proyecto.expediente}
📍 Proyecto: ${proyecto.nombreProyecto}
🏠 Dirección entrega: ${proyecto.direccionObra}

Material solicitado:
${incidencia.material?.descripcion || 'Ver adjunto'}

Por favor, confirma disponibilidad y fecha de entrega.

Saludos,
Kaleidoscope Design`;

  return `mailto:${proveedor.email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
};

const diasHastaFecha = (fecha) => {
  if (!fecha) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const target = new Date(fecha);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target - hoy) / (1000 * 60 * 60 * 24));
};

const generarNumeroIncidencia = async (db) => {
  const snapshot = await getDocs(collection(db, 'postventa_incidencias'));
  const numero = snapshot.size + 1;
  return `PV-${String(numero).padStart(4, '0')}`;
};

// ==================== COMPONENTE PRINCIPAL ====================
export default function PostventaModule() {
  // Detectar si estamos en vista de portal
  const urlParams = new URLSearchParams(window.location.search);
  const tokenPortal = urlParams.get('token');
  
  if (tokenPortal) {
    return <PortalProveedor token={tokenPortal} />;
  }
  
  return <PostventaAdmin />;
}

// ==================== PORTAL PROVEEDOR (VISTA PÚBLICA) ====================
function PortalProveedor({ token }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tokenData, setTokenData] = useState(null);
  const [proyecto, setProyecto] = useState(null);
  const [cliente, setCliente] = useState(null);
  const [proveedor, setProveedor] = useState(null);
  const [incidencias, setIncidencias] = useState([]);
  const [incidenciaActiva, setIncidenciaActiva] = useState(null);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setLoading(true);
        
        // Buscar token
        const tokensSnapshot = await getDocs(
          query(collection(db, 'postventa_tokens'), where('token', '==', token))
        );
        
        if (tokensSnapshot.empty) {
          setError('Enlace no válido o expirado');
          setLoading(false);
          return;
        }
        
        const tokenDoc = tokensSnapshot.docs[0];
        const tokenInfo = { id: tokenDoc.id, ...tokenDoc.data() };
        
        // Verificar expiración
        if (tokenInfo.expiraEn && new Date(tokenInfo.expiraEn) < new Date()) {
          setError('Este enlace ha expirado. Contacta con Kaleidoscope Design.');
          setLoading(false);
          return;
        }
        
        setTokenData(tokenInfo);
        
        // Cargar proyecto (de BBDD central)
        const proyectoDoc = await getDoc(doc(db, 'proyectos', tokenInfo.proyectoId));
        if (!proyectoDoc.exists()) {
          setError('Proyecto no encontrado');
          setLoading(false);
          return;
        }
        const proyectoData = { id: proyectoDoc.id, ...proyectoDoc.data() };
        setProyecto(proyectoData);
        
        // Cargar cliente (de BBDD central)
        if (proyectoData.clienteId) {
          const clienteDoc = await getDoc(doc(db, 'clientes', proyectoData.clienteId));
          if (clienteDoc.exists()) {
            setCliente({ id: clienteDoc.id, ...clienteDoc.data() });
          }
        }
        
        // Cargar proveedor (de BBDD central)
        const provDoc = await getDoc(doc(db, 'proveedores', tokenInfo.proveedorId));
        if (provDoc.exists()) {
          setProveedor({ id: provDoc.id, ...provDoc.data() });
        }
        
        // Cargar incidencias del proveedor en este proyecto
        const incidenciasSnapshot = await getDocs(
          query(
            collection(db, 'postventa_incidencias'),
            where('proyectoId', '==', tokenInfo.proyectoId),
            where('proveedorId', '==', tokenInfo.proveedorId)
          )
        );
        
        const incidenciasData = incidenciasSnapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(inc => !['completada'].includes(inc.estado));
        
        setIncidencias(incidenciasData);
        setLoading(false);
        
      } catch (err) {
        console.error('Error cargando portal:', err);
        setError('Error al cargar los datos');
        setLoading(false);
      }
    };
    
    cargarDatos();
  }, [token]);

  const marcarCompletado = async (incidenciaId, fotoDespues, notaProveedor) => {
    try {
      await updateDoc(doc(db, 'postventa_incidencias', incidenciaId), {
        fotoDespues,
        notaProveedor,
        estado: 'pendiente_validacion',
        fechaCompletadaProveedor: new Date().toISOString().split('T')[0],
        updatedAt: serverTimestamp()
      });
      
      setIncidencias(prev => prev.map(inc => 
        inc.id === incidenciaId 
          ? { ...inc, fotoDespues, notaProveedor, estado: 'pendiente_validacion' }
          : inc
      ));
      
      setIncidenciaActiva(null);
      
    } catch (err) {
      console.error('Error actualizando incidencia:', err);
      alert('Error al guardar. Inténtalo de nuevo.');
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', -apple-system, sans-serif" }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <Loader size={48} style={{ animation: 'spin 1s linear infinite', marginBottom: '16px' }} />
          <p style={{ fontSize: '18px' }}>Cargando trabajos...</p>
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', background: '#f5f7fa', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', -apple-system, sans-serif", padding: '20px' }}>
        <div style={{ textAlign: 'center', maxWidth: '400px' }}>
          <div style={{ width: '80px', height: '80px', background: '#FFEBEE', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <AlertCircle size={40} color="#E74C3C" />
          </div>
          <h1 style={{ fontSize: '24px', color: '#1a1a2e', margin: '0 0 12px 0' }}>Enlace no válido</h1>
          <p style={{ fontSize: '16px', color: '#666', margin: 0 }}>{error}</p>
        </div>
      </div>
    );
  }

  const incidenciasPendientes = incidencias.filter(i => !['pendiente_validacion', 'completada'].includes(i.estado));
  const incidenciasEnviadas = incidencias.filter(i => i.estado === 'pendiente_validacion');

  return (
    <div style={{ minHeight: '100vh', background: '#f5f7fa', fontFamily: "'Inter', -apple-system, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');`}</style>
      
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)', padding: '24px', color: '#fff' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '48px', height: '48px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wrench size={24} />
            </div>
            <div>
              <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '700', margin: 0 }}>Portal de Trabajos</h1>
              <p style={{ fontSize: '14px', opacity: 0.8, margin: 0 }}>Kaleidoscope Design</p>
            </div>
          </div>
          
          <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Building size={18} />
              <span style={{ fontWeight: '600' }}>{proveedor?.nombre}</span>
            </div>
            <div style={{ fontSize: '14px', opacity: 0.9 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <FolderOpen size={16} />
                <span>{proyecto?.expediente} - {proyecto?.nombreProyecto}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={16} />
                <span>{proyecto?.direccionObra}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '24px' }}>
        
        {/* Trabajos pendientes */}
        {incidenciasPendientes.length > 0 && (
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a2e', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={20} color="#F39C12" />
              Trabajos pendientes ({incidenciasPendientes.length})
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {incidenciasPendientes.map(inc => {
                const categoria = CATEGORIAS.find(c => c.id === inc.categoria);
                const IconCat = categoria?.icon || Layers;
                
                return (
                  <div
                    key={inc.id}
                    onClick={() => setIncidenciaActiva(inc)}
                    style={{
                      background: '#fff',
                      borderRadius: '16px',
                      padding: '20px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                      cursor: 'pointer',
                      border: '2px solid transparent',
                      transition: 'border-color 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                      <div style={{ width: '48px', height: '48px', background: `${categoria?.color || '#888'}15`, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IconCat size={24} color={categoria?.color || '#888'} />
                      </div>
                      
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '600', color: '#999' }}>{inc.numero}</span>
                          {inc.fechaProgramada && (
                            <span style={{ fontSize: '11px', padding: '2px 8px', background: '#FFF3E0', color: '#F57C00', borderRadius: '10px' }}>
                              📅 {inc.fechaProgramada}
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '15px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 6px 0' }}>{inc.descripcion}</p>
                        {inc.habitacion && (
                          <p style={{ fontSize: '13px', color: '#888', margin: 0 }}>📍 {inc.habitacion}</p>
                        )}
                      </div>
                      
                      <ChevronRight size={20} color="#ccc" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Trabajos enviados */}
        {incidenciasEnviadas.length > 0 && (
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a2e', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={20} color="#27AE60" />
              Enviados para revisión ({incidenciasEnviadas.length})
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {incidenciasEnviadas.map(inc => (
                <div
                  key={inc.id}
                  style={{
                    background: '#E8F5E9',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '2px solid #A5D6A7'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                    <div style={{ width: '48px', height: '48px', background: '#fff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <CheckCircle2 size={24} color="#27AE60" />
                    </div>
                    
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#27AE60' }}>{inc.numero}</span>
                        <span style={{ fontSize: '11px', padding: '2px 8px', background: '#27AE60', color: '#fff', borderRadius: '10px' }}>
                          ✓ Enviado
                        </span>
                      </div>
                      <p style={{ fontSize: '15px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 6px 0' }}>{inc.descripcion}</p>
                      <p style={{ fontSize: '13px', color: '#666', margin: 0 }}>Pendiente de validación por Kaleidoscope</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sin trabajos */}
        {incidencias.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <CheckCircle2 size={64} color="#27AE60" style={{ marginBottom: '16px' }} />
            <h2 style={{ fontSize: '20px', color: '#1a1a2e', margin: '0 0 8px 0' }}>¡Todo al día!</h2>
            <p style={{ fontSize: '14px', color: '#888' }}>No tienes trabajos pendientes en este proyecto.</p>
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: '40px', padding: '20px', background: '#fff', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ fontSize: '13px', color: '#888', margin: 0 }}>
            ¿Problemas con el portal? Contacta con nosotros<br />
            📧 info@kaleidoscope.es • 📞 961 234 567
          </p>
        </div>
      </div>

      {/* Modal completar trabajo */}
      {incidenciaActiva && (
        <ModalCompletarTrabajo
          incidencia={incidenciaActiva}
          proyecto={proyecto}
          onClose={() => setIncidenciaActiva(null)}
          onCompletar={marcarCompletado}
        />
      )}
    </div>
  );
}

// ==================== MODAL COMPLETAR TRABAJO (PORTAL) ====================
function ModalCompletarTrabajo({ incidencia, proyecto, onClose, onCompletar }) {
  const [fotoDespues, setFotoDespues] = useState(null);
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const fotoRef = useRef(null);

  const handleFoto = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setFotoDespues(ev.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleEnviar = async () => {
    if (!fotoDespues) {
      alert('Debes subir una foto del trabajo terminado');
      return;
    }
    
    setEnviando(true);
    await onCompletar(incidencia.id, fotoDespues, nota);
    setEnviando(false);
  };

  const categoria = CATEGORIAS.find(c => c.id === incidencia.categoria);
  const IconCat = categoria?.icon || Layers;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      zIndex: 100,
    }}>
      <div style={{
        background: '#fff',
        borderRadius: '24px 24px 0 0',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>Completar trabajo</h2>
          <button onClick={onClose} style={{ background: '#f5f5f5', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}>
            <X size={20} color="#666" />
          </button>
        </div>

        {/* Contenido */}
        <div style={{ padding: '24px' }}>
          {/* Info incidencia */}
          <div style={{ background: '#f8f9fa', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', background: `${categoria?.color || '#888'}15`, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <IconCat size={20} color={categoria?.color || '#888'} />
              </div>
              <div>
                <p style={{ fontSize: '11px', color: '#999', margin: '0 0 4px 0' }}>{incidencia.numero}</p>
                <p style={{ fontSize: '15px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 8px 0' }}>{incidencia.descripcion}</p>
                <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: '#666' }}>
                  {incidencia.habitacion && <span>📍 {incidencia.habitacion}</span>}
                  {incidencia.fechaProgramada && <span>📅 {incidencia.fechaProgramada}</span>}
                </div>
              </div>
            </div>
          </div>

          {/* Foto antes (si existe) */}
          {incidencia.fotoAntes && (
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#E74C3C', marginBottom: '8px' }}>📷 FOTO ANTES (referencia)</label>
              <img src={incidencia.fotoAntes} alt="Antes" style={{ width: '100%', maxHeight: '150px', objectFit: 'cover', borderRadius: '12px', border: '2px solid #E74C3C' }} />
            </div>
          )}

          {/* Subir foto después */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#27AE60', marginBottom: '8px' }}>✅ FOTO TRABAJO TERMINADO *</label>
            <input ref={fotoRef} type="file" accept="image/*" capture="environment" onChange={handleFoto} style={{ display: 'none' }} />
            
            {fotoDespues ? (
              <div style={{ position: 'relative' }}>
                <img src={fotoDespues} alt="Después" style={{ width: '100%', height: '200px', objectFit: 'cover', borderRadius: '12px', border: '3px solid #27AE60' }} />
                <button 
                  onClick={() => setFotoDespues(null)} 
                  style={{ position: 'absolute', top: '-10px', right: '-10px', width: '32px', height: '32px', background: '#E74C3C', border: 'none', borderRadius: '50%', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={18} />
                </button>
                <div style={{ marginTop: '8px', padding: '8px', background: '#E8F5E9', borderRadius: '8px', textAlign: 'center' }}>
                  <CheckCircle2 size={16} color="#27AE60" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  <span style={{ fontSize: '13px', color: '#27AE60', fontWeight: '500' }}>Foto cargada correctamente</span>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => fotoRef.current?.click()} 
                style={{ 
                  width: '100%', 
                  height: '150px', 
                  background: '#f8f9fa', 
                  border: '3px dashed #27AE60', 
                  borderRadius: '12px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  cursor: 'pointer',
                  gap: '12px'
                }}
              >
                <Camera size={40} color="#27AE60" />
                <span style={{ fontSize: '14px', color: '#27AE60', fontWeight: '500' }}>Toca para hacer foto</span>
              </button>
            )}
          </div>

          {/* Nota opcional */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px' }}>NOTA (opcional)</label>
            <textarea
              value={nota}
              onChange={e => setNota(e.target.value)}
              placeholder="Añade cualquier comentario sobre el trabajo realizado..."
              rows={3}
              style={{ width: '100%', padding: '14px', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '14px', outline: 'none', resize: 'none' }}
            />
          </div>

          {/* Botones */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={onClose} 
              style={{ flex: 1, padding: '16px', background: '#f5f5f5', border: 'none', borderRadius: '12px', color: '#666', fontSize: '15px', fontWeight: '500', cursor: 'pointer' }}
            >
              Cancelar
            </button>
            <button 
              onClick={handleEnviar}
              disabled={!fotoDespues || enviando}
              style={{ 
                flex: 2, 
                padding: '16px', 
                background: fotoDespues && !enviando ? 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)' : '#e0e0e0', 
                border: 'none', 
                borderRadius: '12px', 
                color: fotoDespues && !enviando ? '#fff' : '#999', 
                fontSize: '15px', 
                fontWeight: '600', 
                cursor: fotoDespues && !enviando ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {enviando ? (
                <>
                  <Loader size={20} style={{ animation: 'spin 1s linear infinite' }} />
                  Enviando...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Enviar como completado
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ==================== ADMIN: COMPONENTE PRINCIPAL ====================
function PostventaAdmin() {
  // ==================== DATOS CENTRALES (SOLO LECTURA) ====================
  const [proyectos, setProyectos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  
  // ==================== DATOS PROPIOS DEL MÓDULO ====================
  const [incidencias, setIncidencias] = useState([]);
  
  // ==================== UI ====================
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [proyectoSeleccionado, setProyectoSeleccionado] = useState(null);
  const [incidenciaActiva, setIncidenciaActiva] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mostrarHojaRepasos, setMostrarHojaRepasos] = useState(false);
  const [mostrarAlertas, setMostrarAlertas] = useState(false);
  const [mostrarGestorEstancias, setMostrarGestorEstancias] = useState(false);
  const [mostrarEnviarPortal, setMostrarEnviarPortal] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  // ==================== CARGA INICIAL ====================
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setLoading(true);
        
        // Cargar BBDD centrales (SOLO LECTURA)
        const proyectosSnapshot = await getDocs(collection(db, 'proyectos'));
        setProyectos(proyectosSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        const clientesSnapshot = await getDocs(collection(db, 'clientes'));
        setClientes(clientesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        const proveedoresSnapshot = await getDocs(collection(db, 'proveedores'));
        setProveedores(proveedoresSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        // Cargar datos propios del módulo
        const incidenciasSnapshot = await getDocs(collection(db, 'postventa_incidencias'));
        setIncidencias(incidenciasSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        setLoading(false);
      } catch (err) {
        console.error('Error cargando datos:', err);
        setError('Error al cargar los datos');
        setLoading(false);
      }
    };
    
    cargarDatos();
  }, []);

  // Listener tiempo real para incidencias
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'postventa_incidencias'),
      (snapshot) => {
        setIncidencias(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    );
    return () => unsubscribe();
  }, []);

  // ==================== HELPERS ====================
  const getCliente = (clienteId) => clientes.find(c => c.id === clienteId);
  const getProveedor = (proveedorId) => proveedores.find(p => p.id === proveedorId);
  
  const getProyectoConCliente = (proyecto) => {
    const cliente = getCliente(proyecto.clienteId);
    return { ...proyecto, cliente };
  };

  // ==================== CRUD INCIDENCIAS ====================
  const guardarIncidencia = async (data) => {
    if (data.id) {
      const { id, ...updateData } = data;
      await updateDoc(doc(db, 'postventa_incidencias', id), { ...updateData, updatedAt: serverTimestamp() });
      setIncidencias(prev => prev.map(i => i.id === id ? data : i));
    } else {
      const numero = await generarNumeroIncidencia(db);
      const nueva = {
        ...data,
        numero,
        proyectoId: proyectoSeleccionado.id,
        fechaCreacion: new Date().toISOString().split('T')[0],
        creadoPorCliente: false,
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, 'postventa_incidencias'), nueva);
      setIncidencias(prev => [...prev, { id: docRef.id, ...nueva }]);
    }
    setMostrarFormulario(false);
    setIncidenciaActiva(null);
  };

  const eliminarIncidencia = async (id) => {
    if (!confirm('¿Eliminar esta incidencia?')) return;
    await deleteDoc(doc(db, 'postventa_incidencias', id));
    setIncidencias(prev => prev.filter(i => i.id !== id));
    setMostrarFormulario(false);
    setIncidenciaActiva(null);
  };

  const agregarIncidenciasTranscritas = async (nuevas) => {
    for (const inc of nuevas) {
      const numero = await generarNumeroIncidencia(db);
      await addDoc(collection(db, 'postventa_incidencias'), {
        ...inc,
        numero,
        proyectoId: proyectoSeleccionado.id,
        fechaCreacion: new Date().toISOString().split('T')[0],
        estado: 'pendiente_completar',
        transcritaIA: true,
        creadoPorCliente: false,
        createdAt: serverTimestamp()
      });
    }
    setMostrarHojaRepasos(false);
  };

  // ==================== TOKENS PORTAL ====================
  const crearTokenProveedor = async (proveedorId, proyectoId) => {
    const token = generarToken();
    const expiraEn = new Date();
    expiraEn.setDate(expiraEn.getDate() + 30);
    
    const existente = await getDocs(
      query(
        collection(db, 'postventa_tokens'),
        where('proveedorId', '==', proveedorId),
        where('proyectoId', '==', proyectoId)
      )
    );
    
    if (!existente.empty) {
      const docId = existente.docs[0].id;
      await updateDoc(doc(db, 'postventa_tokens', docId), {
        token,
        expiraEn: expiraEn.toISOString(),
        updatedAt: serverTimestamp()
      });
      return token;
    }
    
    await addDoc(collection(db, 'postventa_tokens'), {
      token,
      proveedorId,
      proyectoId,
      expiraEn: expiraEn.toISOString(),
      createdAt: serverTimestamp()
    });
    
    return token;
  };

  // ==================== HABITACIONES PERSONALIZADAS ====================
  // Nota: Las habitaciones personalizadas se guardan en la incidencia directamente
  // ya que no modificamos la colección central de proyectos
  
  // ==================== CÁLCULOS ====================
  const alertas = incidencias.filter(inc => {
    const dias = diasHastaFecha(inc.fechaProgramada);
    return dias !== null && dias >= 0 && dias <= 3 && inc.estado === 'pendiente_ejecutar' && !inc.confirmadoProveedor;
  });

  const pendientesValidacion = incidencias.filter(i => i.estado === 'pendiente_validacion');

  // Proyectos que tienen incidencias o son tipo OBRA
  const proyectosPostVenta = proyectos.filter(p => 
    p.tipo === 'OBRA' || incidencias.some(i => i.proyectoId === p.id)
  );

  const incidenciasProyecto = proyectoSeleccionado 
    ? incidencias.filter(i => i.proyectoId === proyectoSeleccionado.id)
    : [];

  const incidenciasFiltradas = incidenciasProyecto.filter(inc => {
    const matchEstado = filtroEstado === 'todos' || inc.estado === filtroEstado;
    const matchBusqueda = !busqueda || 
      inc.descripcion?.toLowerCase().includes(busqueda.toLowerCase()) ||
      inc.numero?.toLowerCase().includes(busqueda.toLowerCase());
    return matchEstado && matchBusqueda;
  });

  const incidenciasClientePendientes = incidencias.filter(i => i.creadoPorCliente && !['completada'].includes(i.estado)).length;

  // ==================== LOADING / ERROR ====================
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <Loader size={48} style={{ animation: 'spin 1s linear infinite', marginBottom: '16px' }} />
          <p style={{ fontSize: '18px' }}>Cargando Post-venta...</p>
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', background: '#FFEBEE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#C62828' }}>
          <AlertCircle size={48} style={{ marginBottom: '16px' }} />
          <p style={{ fontSize: '18px' }}>{error}</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: '16px', padding: '12px 24px', background: '#C62828', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            <RefreshCw size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Reintentar
          </button>
        </div>
      </div>
    );
  }

  // ==================== LISTA DE PROYECTOS ====================
  if (!proyectoSeleccionado) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: "'Inter', -apple-system, sans-serif" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');`}</style>
        
        {/* Header */}
        <div style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap' }}>
            <div style={{ width: '48px', height: '48px', background: 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <HeartHandshake size={24} color="#fff" />
            </div>
            <div>
              <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '24px', fontWeight: '700', color: '#fff', margin: 0 }}>Post-venta</h1>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.7)', margin: 0 }}>Gestión de incidencias y repasos</p>
            </div>
            
            {/* Indicadores */}
            <div style={{ display: 'flex', gap: '12px', marginLeft: 'auto', flexWrap: 'wrap' }}>
              {pendientesValidacion.length > 0 && (
                <div style={{ padding: '8px 16px', background: '#9B59B6', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Eye size={16} color="#fff" />
                  <span style={{ color: '#fff', fontSize: '13px', fontWeight: '600' }}>{pendientesValidacion.length} por validar</span>
                </div>
              )}
              
              {incidenciasClientePendientes > 0 && (
                <div style={{ padding: '8px 16px', background: '#E74C3C', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <User size={16} color="#fff" />
                  <span style={{ color: '#fff', fontSize: '13px', fontWeight: '600' }}>{incidenciasClientePendientes} de clientes</span>
                </div>
              )}
              
              {alertas.length > 0 && (
                <button onClick={() => setMostrarAlertas(true)} style={{ padding: '8px 16px', background: '#F39C12', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '8px', border: 'none', cursor: 'pointer' }}>
                  <Bell size={16} color="#fff" />
                  <span style={{ color: '#fff', fontSize: '13px', fontWeight: '600' }}>{alertas.length} alertas</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Lista de proyectos */}
        <div style={{ maxWidth: '900px', margin: '40px auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '600', color: '#fff', margin: 0 }}>
              Proyectos ({proyectosPostVenta.length})
            </h2>
          </div>
          
          {proyectosPostVenta.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255,255,255,0.1)', borderRadius: '16px' }}>
              <FolderOpen size={48} style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '16px' }} />
              <h3 style={{ fontSize: '18px', color: '#fff', margin: '0 0 8px 0' }}>Sin proyectos</h3>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.7)' }}>Los proyectos se crean desde Ajustes → Proyectos</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {proyectosPostVenta.map(proyecto => {
                const cliente = getCliente(proyecto.clienteId);
                const stats = {
                  total: incidencias.filter(i => i.proyectoId === proyecto.id).length,
                  porValidar: incidencias.filter(i => i.proyectoId === proyecto.id && i.estado === 'pendiente_validacion').length,
                  porCompletar: incidencias.filter(i => i.proyectoId === proyecto.id && i.estado === 'pendiente_completar').length,
                  porAsignar: incidencias.filter(i => i.proyectoId === proyecto.id && i.estado === 'pendiente_asignar').length,
                  porEjecutar: incidencias.filter(i => i.proyectoId === proyecto.id && i.estado === 'pendiente_ejecutar').length,
                  alertas: incidencias.filter(i => i.proyectoId === proyecto.id && diasHastaFecha(i.fechaProgramada) <= 3 && diasHastaFecha(i.fechaProgramada) >= 0 && !i.confirmadoProveedor).length,
                };
                
                return (
                  <div
                    key={proyecto.id}
                    onClick={() => setProyectoSeleccionado(proyecto)}
                    style={{
                      background: 'rgba(255,255,255,0.95)',
                      borderRadius: '16px',
                      padding: '24px',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      border: stats.porValidar > 0 ? '2px solid #9B59B6' : stats.alertas > 0 ? '2px solid #F39C12' : 'none',
                    }}
                    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                    onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px', flexWrap: 'wrap' }}>
                          <span style={{ padding: '4px 12px', background: '#F5F5F5', color: '#666', borderRadius: '8px', fontSize: '13px', fontWeight: '600', fontFamily: 'monospace' }}>
                            {proyecto.expediente}
                          </span>
                          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1a1a2e', margin: 0 }}>{proyecto.nombreProyecto}</h3>
                          {stats.porValidar > 0 && (
                            <span style={{ padding: '4px 10px', background: '#F3E5F5', color: '#9B59B6', borderRadius: '20px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Eye size={12} /> {stats.porValidar} por validar
                            </span>
                          )}
                          {stats.alertas > 0 && (
                            <span style={{ padding: '4px 10px', background: '#FFF3E0', color: '#F39C12', borderRadius: '20px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Bell size={12} /> {stats.alertas} alertas
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '14px', color: '#666', margin: '0 0 4px 0' }}>
                          <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                          {proyecto.direccionObra}
                        </p>
                        <p style={{ fontSize: '13px', color: '#888', margin: '0 0 12px 0' }}>
                          <User size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                          {cliente?.nombre || 'Sin cliente'} 
                          {cliente?.telefono && ` • ${cliente.telefono}`}
                        </p>
                        
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {stats.porCompletar > 0 && (
                            <span style={{ padding: '4px 10px', background: '#F3E5F5', color: '#9B59B6', borderRadius: '12px', fontSize: '11px', fontWeight: '500' }}>
                              {stats.porCompletar} por completar
                            </span>
                          )}
                          {stats.porAsignar > 0 && (
                            <span style={{ padding: '4px 10px', background: '#FFEBEE', color: '#E74C3C', borderRadius: '12px', fontSize: '11px', fontWeight: '500' }}>
                              {stats.porAsignar} por asignar
                            </span>
                          )}
                          {stats.porEjecutar > 0 && (
                            <span style={{ padding: '4px 10px', background: '#FFF8E1', color: '#F39C12', borderRadius: '12px', fontSize: '11px', fontWeight: '500' }}>
                              {stats.porEjecutar} por ejecutar
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '32px', fontWeight: '700', color: '#1a1a2e' }}>{stats.total}</div>
                        <div style={{ fontSize: '12px', color: '#888' }}>incidencias</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {mostrarAlertas && (
          <ModalAlertas
            alertas={alertas}
            proyectos={proyectos}
            clientes={clientes}
            proveedores={proveedores}
            onClose={() => setMostrarAlertas(false)}
            onConfirmar={async (id) => { await updateDoc(doc(db, 'postventa_incidencias', id), { confirmadoProveedor: true }); }}
          />
        )}
      </div>
    );
  }

  // ==================== VISTA PROYECTO ====================
  const clienteProyecto = getCliente(proyectoSeleccionado.clienteId);

  return (
    <div style={{ minHeight: '100vh', background: '#f5f7fa', fontFamily: "'Inter', -apple-system, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');`}</style>
      
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)', padding: '20px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <button onClick={() => setProyectoSeleccionado(null)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', padding: '8px 16px', color: '#fff', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <ArrowLeft size={18} /> Volver
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <span style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.2)', borderRadius: '8px', fontSize: '14px', fontWeight: '600', fontFamily: 'monospace', color: '#fff' }}>
                  {proyectoSeleccionado.expediente}
                </span>
                <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '24px', fontWeight: '700', color: '#fff', margin: 0 }}>
                  {proyectoSeleccionado.nombreProyecto}
                </h1>
              </div>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', margin: 0 }}>
                {clienteProyecto?.nombre} • {proyectoSeleccionado.direccionObra}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button onClick={() => setMostrarEnviarPortal(true)} style={{ padding: '12px 20px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '10px', color: '#fff', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Share2 size={18} /> Portal proveedores
              </button>
              <button onClick={() => setMostrarHojaRepasos(true)} style={{ padding: '12px 20px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '10px', color: '#fff', fontSize: '14px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ScanLine size={18} /> Hoja repasos
              </button>
              <button onClick={() => { setIncidenciaActiva(null); setMostrarFormulario(true); }} style={{ padding: '12px 20px', background: '#fff', border: 'none', borderRadius: '10px', color: '#27AE60', fontSize: '14px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Plus size={18} /> Nueva incidencia
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e0e0e0', padding: '16px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '300px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
            <input type="text" placeholder="Buscar..." value={busqueda} onChange={e => setBusqueda(e.target.value)} style={{ width: '100%', padding: '10px 10px 10px 40px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px', outline: 'none' }} />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => setFiltroEstado('todos')} style={{ padding: '8px 16px', background: filtroEstado === 'todos' ? '#27AE60' : '#f5f5f5', border: 'none', borderRadius: '20px', color: filtroEstado === 'todos' ? '#fff' : '#666', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
              Todos ({incidenciasProyecto.length})
            </button>
            {ESTADOS_INCIDENCIA.map(est => {
              const count = incidenciasProyecto.filter(i => i.estado === est.id).length;
              if (count === 0) return null;
              return (
                <button key={est.id} onClick={() => setFiltroEstado(est.id)} style={{ padding: '8px 16px', background: filtroEstado === est.id ? est.color : '#f5f5f5', border: 'none', borderRadius: '20px', color: filtroEstado === est.id ? '#fff' : '#666', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                  {est.nombre} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lista incidencias */}
      <div style={{ maxWidth: '1200px', margin: '24px auto', padding: '0 24px' }}>
        {incidenciasFiltradas.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: '16px' }}>
            <AlertCircle size={48} style={{ color: '#ccc', marginBottom: '16px' }} />
            <h3 style={{ fontSize: '18px', color: '#666', margin: '0 0 8px 0' }}>No hay incidencias</h3>
            <p style={{ fontSize: '14px', color: '#999' }}>Crea una nueva o sube una hoja de repasos</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {incidenciasFiltradas.map(inc => {
              const estado = ESTADOS_INCIDENCIA.find(e => e.id === inc.estado);
              const categoria = CATEGORIAS.find(c => c.id === inc.categoria);
              const proveedor = getProveedor(inc.proveedorId);
              const IconCat = categoria?.icon || Layers;
              const IconEst = estado?.icon || Clock;
              const diasRestantes = diasHastaFecha(inc.fechaProgramada);
              const esAlerta = diasRestantes !== null && diasRestantes <= 3 && diasRestantes >= 0 && inc.estado === 'pendiente_ejecutar';
              const esPorValidar = inc.estado === 'pendiente_validacion';
              
              return (
                <div
                  key={inc.id}
                  onClick={() => { setIncidenciaActiva(inc); setMostrarFormulario(true); }}
                  style={{
                    background: '#fff',
                    borderRadius: '12px',
                    padding: '20px',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                    border: esPorValidar ? '2px solid #9B59B6' : esAlerta ? '2px solid #F39C12' : '1px solid #e8e8e8',
                    transition: 'box-shadow 0.2s',
                  }}
                  onMouseOver={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)'}
                  onMouseOut={e => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)'}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                    <div style={{ width: '48px', height: '48px', background: `${categoria?.color || '#888'}15`, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <IconCat size={24} color={categoria?.color || '#888'} />
                    </div>
                    
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#999' }}>{inc.numero}</span>
                        
                        {esPorValidar && (
                          <span style={{ padding: '4px 10px', background: '#F3E5F5', color: '#9B59B6', borderRadius: '20px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Eye size={12} /> Por validar
                          </span>
                        )}
                        {esAlerta && (
                          <span style={{ padding: '4px 10px', background: '#FFF3E0', color: '#F39C12', borderRadius: '20px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Bell size={12} /> {diasRestantes === 0 ? 'HOY' : diasRestantes === 1 ? 'Mañana' : `${diasRestantes} días`}
                          </span>
                        )}
                        {inc.confirmadoProveedor && (
                          <span style={{ padding: '4px 10px', background: '#E8F5E9', color: '#27AE60', borderRadius: '20px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <CheckCircle2 size={12} /> Confirmado
                          </span>
                        )}
                        
                        <span style={{ padding: '4px 12px', background: `${estado?.color}15`, color: estado?.color, borderRadius: '20px', fontSize: '12px', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <IconEst size={14} /> {estado?.nombre}
                        </span>
                      </div>
                      
                      <p style={{ fontSize: '15px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 8px 0', lineHeight: '1.4' }}>{inc.descripcion}</p>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', color: '#888', flexWrap: 'wrap' }}>
                        {inc.habitacion && <span>📍 {inc.habitacion}</span>}
                        {proveedor && <span>👷 {proveedor.nombre}</span>}
                        {inc.fechaProgramada && <span>📅 {inc.fechaProgramada}</span>}
                        {inc.necesitaMaterial && <span style={{ color: '#E67E22' }}>📦 Material</span>}
                      </div>
                      
                      {inc.notaProveedor && (
                        <div style={{ marginTop: '12px', padding: '10px', background: '#F3E5F5', borderRadius: '8px' }}>
                          <p style={{ fontSize: '12px', color: '#9B59B6', margin: 0 }}>
                            💬 <strong>Nota proveedor:</strong> {inc.notaProveedor}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <ChevronRight size={20} color="#ccc" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modales */}
      {mostrarFormulario && (
        <ModalIncidencia
          incidencia={incidenciaActiva}
          proyecto={proyectoSeleccionado}
          cliente={clienteProyecto}
          proveedores={proveedores}
          onClose={() => { setMostrarFormulario(false); setIncidenciaActiva(null); }}
          onSave={guardarIncidencia}
          onDelete={eliminarIncidencia}
        />
      )}

      {mostrarHojaRepasos && (
        <ModalHojaRepasos
          onClose={() => setMostrarHojaRepasos(false)}
          onAgregar={agregarIncidenciasTranscritas}
        />
      )}

      {mostrarEnviarPortal && (
        <ModalEnviarPortal
          proyecto={proyectoSeleccionado}
          cliente={clienteProyecto}
          proveedores={proveedores}
          incidencias={incidenciasProyecto}
          onClose={() => setMostrarEnviarPortal(false)}
          onGenerarToken={crearTokenProveedor}
        />
      )}
    </div>
  );
}

// ==================== MODAL INCIDENCIA ====================
function ModalIncidencia({ incidencia, proyecto, cliente, proveedores, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(incidencia || {
    descripcion: '', categoria: 'otros', habitacion: '', responsable: '', proveedorId: null,
    fechaProgramada: '', fechaCompletada: null, estado: 'pendiente_asignar', necesitaMaterial: false,
    material: { descripcion: '', proveedorId: null, foto: null },
    notas: '', fotos: [], fotoAntes: null, fotoDespues: null, dibujo: null, confirmadoProveedor: false,
  });
  const [guardando, setGuardando] = useState(false);
  const [errorCierre, setErrorCierre] = useState('');
  const fotoAntesRef = useRef(null);
  const fotoDespuesRef = useRef(null);

  const puedeCompletar = form.fotoAntes && form.fotoDespues;

  const handleEstadoChange = (nuevoEstado) => {
    if (nuevoEstado === 'completada' && !puedeCompletar) {
      setErrorCierre('Necesitas foto ANTES y DESPUÉS para completar');
      return;
    }
    setForm(prev => ({ ...prev, estado: nuevoEstado, ...(nuevoEstado === 'completada' ? { fechaCompletada: new Date().toISOString().split('T')[0] } : {}) }));
    setErrorCierre('');
  };

  const handleFotoAntesDespues = (tipo) => (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => { setForm(prev => ({ ...prev, [tipo]: ev.target.result })); setErrorCierre(''); };
      reader.readAsDataURL(file);
    }
  };

  const calcularEstado = (f) => {
    if (f.estado === 'completada' || f.estado === 'pendiente_validacion') return f.estado;
    if (f.estado === 'pendiente_completar' || f.estado === 'en_proceso' || f.estado === 'esperando_material') return f.estado;
    if (!f.responsable && !f.proveedorId) return 'pendiente_asignar';
    return 'pendiente_ejecutar';
  };

  const handleGuardar = async () => {
    if (!form.descripcion.trim()) return;
    setGuardando(true);
    try { await onSave({ ...form, estado: calcularEstado(form) }); } catch { alert('Error'); }
    setGuardando(false);
  };

  const proveedorSeleccionado = proveedores.find(p => p.id === form.proveedorId);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '20px', zIndex: 100, overflowY: 'auto' }}>
      <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '750px', margin: '40px 0', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ background: 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '700', color: '#fff', margin: 0 }}>
              {incidencia ? `Editar ${incidencia.numero}` : 'Nueva incidencia'}
            </h2>
            {form.estado === 'pendiente_validacion' && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: '8px', padding: '4px 12px', background: 'rgba(255,255,255,0.2)', borderRadius: '20px', fontSize: '12px', color: '#fff' }}>
                <Eye size={14} /> Proveedor completó - validar
              </span>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}><X size={20} color="#fff" /></button>
        </div>

        {/* Contenido */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
          
          {/* Estado */}
          {incidencia && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>Estado</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {ESTADOS_INCIDENCIA.filter(e => e.id !== 'pendiente_completar' || form.estado === 'pendiente_completar').map(est => {
                  const disabled = est.id === 'completada' && !puedeCompletar;
                  return (
                    <button key={est.id} onClick={() => !disabled && handleEstadoChange(est.id)} disabled={disabled} style={{ padding: '10px 14px', background: form.estado === est.id ? est.color : disabled ? '#f0f0f0' : '#f5f5f5', border: 'none', borderRadius: '8px', color: form.estado === est.id ? '#fff' : disabled ? '#bbb' : '#666', fontSize: '12px', fontWeight: '500', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1 }}>
                      {est.nombre}
                    </button>
                  );
                })}
              </div>
              {errorCierre && <p style={{ fontSize: '13px', color: '#E74C3C', margin: '8px 0 0 0' }}><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />{errorCierre}</p>}
            </div>
          )}

          {/* Descripción */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>Descripción *</label>
            <textarea value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} placeholder="Describe el problema..." rows={3} style={{ width: '100%', padding: '14px', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '14px', resize: 'vertical' }} />
          </div>

          {/* Categoría y Habitación */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>Categoría</label>
              <select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} style={{ width: '100%', padding: '14px', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '14px' }}>
                {CATEGORIAS.map(cat => <option key={cat.id} value={cat.id}>{cat.nombre}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>Habitación</label>
              <select value={form.habitacion} onChange={e => setForm({ ...form, habitacion: e.target.value })} style={{ width: '100%', padding: '14px', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '14px' }}>
                <option value="">Seleccionar...</option>
                {HABITACIONES_PREDEFINIDAS.map(hab => <option key={hab} value={hab}>{hab}</option>)}
              </select>
            </div>
          </div>

          {/* Asignación */}
          <div style={{ background: '#E3F2FD', borderRadius: '12px', padding: '16px', border: '1px solid #90CAF9' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#1976D2', margin: '0 0 16px 0' }}><Wrench size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />Asignación</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#666', marginBottom: '6px' }}>Proveedor</label>
                <select value={form.proveedorId || ''} onChange={e => { const prov = proveedores.find(p => p.id === e.target.value); setForm({ ...form, proveedorId: e.target.value || null, responsable: prov?.nombre || '' }); }} style={{ width: '100%', padding: '12px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }}>
                  <option value="">Seleccionar...</option>
                  {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre} ({p.categoria || 'General'})</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#666', marginBottom: '6px' }}>Fecha programada</label>
                <input type="date" value={form.fechaProgramada || ''} onChange={e => setForm({ ...form, fechaProgramada: e.target.value })} style={{ width: '100%', padding: '12px', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '14px' }} />
              </div>
            </div>
            {proveedorSeleccionado && (
              <div style={{ marginTop: '12px', padding: '12px', background: '#fff', borderRadius: '8px', fontSize: '13px', color: '#666' }}>
                📧 {proveedorSeleccionado.email} • 📞 {proveedorSeleccionado.telefono}
              </div>
            )}
          </div>

          {/* Fotos antes/después */}
          <div style={{ background: form.estado === 'pendiente_validacion' ? '#F3E5F5' : '#FFEBEE', borderRadius: '12px', padding: '16px', border: `1px solid ${form.estado === 'pendiente_validacion' ? '#CE93D8' : '#EF9A9A'}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Camera size={20} color={form.estado === 'pendiente_validacion' ? '#9B59B6' : '#C62828'} />
              <span style={{ fontSize: '14px', fontWeight: '600', color: form.estado === 'pendiente_validacion' ? '#9B59B6' : '#C62828' }}>Fotos de cierre</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#E74C3C', marginBottom: '8px' }}>📷 ANTES</label>
                <input ref={fotoAntesRef} type="file" accept="image/*" capture="environment" onChange={handleFotoAntesDespues('fotoAntes')} style={{ display: 'none' }} />
                {form.fotoAntes ? (
                  <div style={{ position: 'relative' }}>
                    <img src={form.fotoAntes} alt="Antes" style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '10px', border: '2px solid #E74C3C' }} />
                    <button onClick={() => setForm(prev => ({ ...prev, fotoAntes: null }))} style={{ position: 'absolute', top: '-8px', right: '-8px', width: '28px', height: '28px', background: '#E74C3C', border: 'none', borderRadius: '50%', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
                  </div>
                ) : (
                  <button onClick={() => fotoAntesRef.current?.click()} style={{ width: '100%', height: '100px', background: '#fff', border: '2px dashed #E74C3C', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#E74C3C', gap: '6px' }}>
                    <Camera size={24} /><span style={{ fontSize: '12px' }}>Subir</span>
                  </button>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#27AE60', marginBottom: '8px' }}>✅ DESPUÉS</label>
                <input ref={fotoDespuesRef} type="file" accept="image/*" capture="environment" onChange={handleFotoAntesDespues('fotoDespues')} style={{ display: 'none' }} />
                {form.fotoDespues ? (
                  <div style={{ position: 'relative' }}>
                    <img src={form.fotoDespues} alt="Después" style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '10px', border: '2px solid #27AE60' }} />
                    <button onClick={() => setForm(prev => ({ ...prev, fotoDespues: null }))} style={{ position: 'absolute', top: '-8px', right: '-8px', width: '28px', height: '28px', background: '#E74C3C', border: 'none', borderRadius: '50%', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
                  </div>
                ) : (
                  <button onClick={() => fotoDespuesRef.current?.click()} style={{ width: '100%', height: '100px', background: '#fff', border: '2px dashed #27AE60', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#27AE60', gap: '6px' }}>
                    <Camera size={24} /><span style={{ fontSize: '12px' }}>Subir</span>
                  </button>
                )}
              </div>
            </div>
            
            {puedeCompletar && <div style={{ marginTop: '12px', padding: '10px', background: '#E8F5E9', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', color: '#27AE60', fontSize: '13px' }}><CheckCircle2 size={18} /> Fotos completas</div>}
          </div>

          {/* Nota proveedor */}
          {form.notaProveedor && (
            <div style={{ background: '#F3E5F5', borderRadius: '12px', padding: '16px', border: '1px solid #CE93D8' }}>
              <p style={{ fontSize: '14px', color: '#9B59B6', margin: 0 }}>💬 <strong>Nota del proveedor:</strong> {form.notaProveedor}</p>
            </div>
          )}

          {/* Notas */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>Notas internas</label>
            <textarea value={form.notas} onChange={e => setForm({ ...form, notas: e.target.value })} placeholder="Notas..." rows={2} style={{ width: '100%', padding: '14px', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '14px', resize: 'vertical' }} />
          </div>

          {/* Botones */}
          <div style={{ display: 'flex', gap: '12px', paddingTop: '8px' }}>
            {incidencia && <button onClick={() => onDelete(incidencia.id)} style={{ padding: '14px 20px', background: '#FFEBEE', border: 'none', borderRadius: '10px', color: '#E74C3C', cursor: 'pointer' }}><Trash2 size={18} /></button>}
            <button onClick={onClose} style={{ flex: 1, padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '10px', color: '#666', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
            <button onClick={handleGuardar} disabled={!form.descripcion.trim() || guardando} style={{ flex: 1, padding: '14px', background: form.descripcion.trim() && !guardando ? 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)' : '#e0e0e0', border: 'none', borderRadius: '10px', color: form.descripcion.trim() && !guardando ? '#fff' : '#999', fontSize: '14px', fontWeight: '600', cursor: form.descripcion.trim() && !guardando ? 'pointer' : 'not-allowed' }}>
              {guardando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== MODAL ENVIAR PORTAL ====================
function ModalEnviarPortal({ proyecto, cliente, proveedores, incidencias, onClose, onGenerarToken }) {
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState(null);
  const [generando, setGenerando] = useState(false);
  const [enlaceGenerado, setEnlaceGenerado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const proveedoresConIncidencias = proveedores.filter(prov => 
    incidencias.some(inc => inc.proveedorId === prov.id && !['completada'].includes(inc.estado))
  );

  const incidenciasProveedor = proveedorSeleccionado
    ? incidencias.filter(inc => inc.proveedorId === proveedorSeleccionado.id && !['completada'].includes(inc.estado))
    : [];

  const handleGenerarEnlace = async () => {
    if (!proveedorSeleccionado) return;
    setGenerando(true);
    try {
      const token = await onGenerarToken(proveedorSeleccionado.id, proyecto.id);
      setEnlaceGenerado(`${PORTAL_BASE_URL}?token=${token}`);
    } catch { alert('Error'); }
    setGenerando(false);
  };

  const handleCopiar = () => {
    navigator.clipboard.writeText(enlaceGenerado);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleEnviarEmail = () => {
    window.open(generarEmailProveedorConPortal(proveedorSeleccionado, proyecto, cliente, incidenciasProveedor, enlaceGenerado), '_blank');
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 100 }}>
      <div style={{ background: '#fff', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '550px', maxHeight: '80vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '700', margin: 0 }}><Share2 size={24} color="#27AE60" style={{ marginRight: '12px', verticalAlign: 'middle' }} />Portal Proveedores</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666" /></button>
        </div>

        {proveedoresConIncidencias.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: '#f8f9fa', borderRadius: '12px' }}>
            <Package size={48} style={{ color: '#ccc', marginBottom: '16px' }} />
            <p style={{ color: '#888', margin: 0 }}>No hay proveedores con trabajos pendientes.</p>
          </div>
        ) : !enlaceGenerado ? (
          <>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>Selecciona proveedor</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
              {proveedoresConIncidencias.map(prov => {
                const count = incidencias.filter(inc => inc.proveedorId === prov.id && !['completada'].includes(inc.estado)).length;
                const isSelected = proveedorSeleccionado?.id === prov.id;
                return (
                  <div key={prov.id} onClick={() => setProveedorSeleccionado(prov)} style={{ padding: '16px', background: isSelected ? '#E8F5E9' : '#f8f9fa', border: isSelected ? '2px solid #27AE60' : '2px solid transparent', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ fontSize: '15px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 4px 0' }}>{prov.nombre}</p>
                      <p style={{ fontSize: '13px', color: '#888', margin: 0 }}>{prov.email}</p>
                    </div>
                    <span style={{ padding: '4px 12px', background: isSelected ? '#27AE60' : '#ddd', color: isSelected ? '#fff' : '#666', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>{count} trabajos</span>
                  </div>
                );
              })}
            </div>
            <button onClick={handleGenerarEnlace} disabled={!proveedorSeleccionado || generando} style={{ width: '100%', padding: '16px', background: proveedorSeleccionado && !generando ? 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)' : '#e0e0e0', border: 'none', borderRadius: '12px', color: proveedorSeleccionado && !generando ? '#fff' : '#999', fontSize: '15px', fontWeight: '600', cursor: proveedorSeleccionado && !generando ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              {generando ? <Loader size={20} style={{ animation: 'spin 1s linear infinite' }} /> : <Link size={20} />}
              {generando ? 'Generando...' : 'Generar enlace'}
            </button>
          </>
        ) : (
          <>
            <div style={{ background: '#E8F5E9', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
              <p style={{ fontSize: '14px', color: '#27AE60', margin: '0 0 12px 0', fontWeight: '600' }}>✓ Enlace generado para {proveedorSeleccionado.nombre}</p>
              <div style={{ background: '#fff', borderRadius: '8px', padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="text" value={enlaceGenerado} readOnly style={{ flex: 1, border: 'none', fontSize: '12px', color: '#666', outline: 'none' }} />
                <button onClick={handleCopiar} style={{ padding: '8px 16px', background: copiado ? '#27AE60' : '#f5f5f5', border: 'none', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', color: copiado ? '#fff' : '#666', fontSize: '13px' }}>
                  {copiado ? <Check size={16} /> : <Copy size={16} />} {copiado ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p style={{ fontSize: '12px', color: '#888', margin: '12px 0 0 0' }}>Expira en 30 días</p>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => { setEnlaceGenerado(null); setProveedorSeleccionado(null); }} style={{ flex: 1, padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '10px', color: '#666', fontSize: '14px', cursor: 'pointer' }}>Generar otro</button>
              <button onClick={handleEnviarEmail} style={{ flex: 2, padding: '14px', background: '#3498DB', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '14px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><Mail size={18} /> Enviar email</button>
            </div>
          </>
        )}
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

// ==================== MODAL HOJA REPASOS ====================
function ModalHojaRepasos({ onClose, onAgregar }) {
  const [imagen, setImagen] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const fileRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setImagen(ev.target.result);
      reader.readAsDataURL(file);
    }
  };

  const procesarConIA = () => {
    setProcesando(true);
    setTimeout(() => {
      setResultado([
        { descripcion: 'Grieta en esquina superior izquierda del salón', categoria: 'pintura', habitacion: 'Salón' },
        { descripcion: 'Mancha de humedad en techo del baño', categoria: 'fontaneria', habitacion: 'Baño principal' },
        { descripcion: 'Puerta del armario no cierra bien', categoria: 'carpinteria', habitacion: 'Dormitorio principal' },
      ]);
      setProcesando(false);
    }, 2000);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 100 }}>
      <div style={{ background: '#fff', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '700', margin: 0 }}><ScanLine size={24} color="#9B59B6" style={{ marginRight: '12px', verticalAlign: 'middle' }} />Hoja de repasos</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666" /></button>
        </div>
        
        {!resultado ? (
          <>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handleFile} style={{ display: 'none' }} />
            <button onClick={() => fileRef.current?.click()} style={{ width: '100%', padding: imagen ? '20px' : '60px 20px', background: imagen ? '#F3E5F5' : '#f8f9fa', border: `2px dashed ${imagen ? '#9B59B6' : '#ddd'}`, borderRadius: '16px', cursor: 'pointer', marginBottom: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              {imagen ? <><img src={imagen} alt="" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px' }} /><span style={{ fontSize: '13px', color: '#9B59B6' }}>Cambiar imagen</span></> : <><Camera size={48} color="#888" /><span style={{ fontSize: '14px', color: '#666' }}>Fotografiar hoja</span></>}
            </button>
            <button onClick={procesarConIA} disabled={!imagen || procesando} style={{ width: '100%', padding: '16px', background: imagen && !procesando ? 'linear-gradient(135deg, #9B59B6 0%, #8E44AD 100%)' : '#e0e0e0', border: 'none', borderRadius: '10px', color: imagen && !procesando ? '#fff' : '#999', fontSize: '16px', fontWeight: '600', cursor: imagen && !procesando ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              {procesando ? <><Loader size={20} style={{ animation: 'spin 1s linear infinite' }} />Procesando...</> : <><ScanLine size={20} />Transcribir con IA</>}
            </button>
          </>
        ) : (
          <>
            <div style={{ background: '#E8F5E9', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}><p style={{ fontSize: '14px', color: '#27AE60', margin: 0 }}><CheckCircle2 size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />{resultado.length} incidencias detectadas</p></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
              {resultado.map((inc, idx) => {
                const cat = CATEGORIAS.find(c => c.id === inc.categoria);
                const IconCat = cat?.icon || Layers;
                return (
                  <div key={idx} style={{ background: '#f8f9fa', borderRadius: '12px', padding: '16px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', background: `${cat?.color || '#888'}15`, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><IconCat size={20} color={cat?.color || '#888'} /></div>
                    <div><p style={{ fontSize: '14px', fontWeight: '500', color: '#1a1a2e', margin: '0 0 4px 0' }}>{inc.descripcion}</p><p style={{ fontSize: '12px', color: '#888', margin: 0 }}>📍 {inc.habitacion} • {cat?.nombre}</p></div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => { setResultado(null); setImagen(null); }} style={{ flex: 1, padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '10px', color: '#666', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => onAgregar(resultado)} style={{ flex: 1, padding: '14px', background: 'linear-gradient(135deg, #27AE60 0%, #1E8449 100%)', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}><Plus size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} />Agregar</button>
            </div>
          </>
        )}
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

// ==================== MODAL ALERTAS ====================
function ModalAlertas({ alertas, proyectos, clientes, proveedores, onClose, onConfirmar }) {
  const getProyecto = (id) => proyectos.find(p => p.id === id);
  const getCliente = (id) => clientes.find(c => c.id === id);
  const getProveedor = (id) => proveedores.find(p => p.id === id);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 100 }}>
      <div style={{ background: '#fff', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: '700', margin: 0 }}><Bell size={24} color="#F39C12" style={{ marginRight: '12px', verticalAlign: 'middle' }} />Alertas ({alertas.length})</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#666" /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {alertas.map(inc => {
            const proyecto = getProyecto(inc.proyectoId);
            const prov = getProveedor(inc.proveedorId);
            const dias = diasHastaFecha(inc.fechaProgramada);
            return (
              <div key={inc.id} style={{ background: '#FFF8E1', borderRadius: '12px', padding: '16px', border: '1px solid #FFE082' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <span style={{ padding: '4px 10px', background: dias === 0 ? '#E74C3C' : '#F39C12', color: '#fff', borderRadius: '20px', fontSize: '11px', fontWeight: '600' }}>{dias === 0 ? '¡HOY!' : dias === 1 ? 'Mañana' : `${dias} días`}</span>
                    <p style={{ fontSize: '14px', fontWeight: '500', color: '#1a1a2e', margin: '8px 0 4px 0' }}>{inc.descripcion}</p>
                    <p style={{ fontSize: '12px', color: '#666', margin: 0 }}>📁 {proyecto?.expediente} • 👷 {prov?.nombre}</p>
                  </div>
                  <button onClick={() => onConfirmar(inc.id)} style={{ padding: '8px 12px', background: '#27AE60', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}><CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />Confirmar</button>
                </div>
              </div>
            );
          })}
        </div>
        <button onClick={onClose} style={{ width: '100%', marginTop: '24px', padding: '14px', background: '#f5f5f5', border: 'none', borderRadius: '10px', color: '#666', fontSize: '14px', cursor: 'pointer' }}>Cerrar</button>
      </div>
    </div>
  );
}
