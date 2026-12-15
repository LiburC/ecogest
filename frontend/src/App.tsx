import type { ReactElement } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getUsuario } from './api';
import Layout from './Layout';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Olvide from './pages/Olvide';
import Restablecer from './pages/Restablecer';
import Inicio from './pages/Inicio';
import Dashboard from './pages/Dashboard';
import Simulador from './pages/Simulador';
import Estadisticas from './pages/Estadisticas';
import Contacto from './pages/Contacto';
import Materiales from './pages/Materiales';
import MiTienda from './pages/MiTienda';
import Ventas from './pages/Ventas';
import Reportes from './pages/Reportes';
import Accesos from './pages/Accesos';

function Protegida({ children, admin = false }: { children: ReactElement; admin?: boolean }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  if (admin && getUsuario()?.rol !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function Portada() {
  return getUsuario()?.rol === 'admin' ? <Navigate to="/materiales" replace /> : <Inicio />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/olvide" element={<Olvide />} />
        <Route path="/restablecer" element={<Restablecer />} />
        <Route path="/" element={<Protegida><Layout /></Protegida>}>
          <Route index element={<Portada />} />
          <Route path="precios" element={<Dashboard />} />
          <Route path="simulador" element={<Simulador />} />
          <Route path="estadisticas" element={<Protegida admin><Estadisticas /></Protegida>} />
          <Route path="cotizados" element={<Navigate to="/" replace />} />
          <Route path="contacto" element={<Contacto />} />
          <Route path="materiales" element={<Protegida admin><Materiales /></Protegida>} />
          <Route path="ventas" element={<Protegida admin><Ventas /></Protegida>} />
          <Route path="reportes" element={<Protegida admin><Reportes /></Protegida>} />
          <Route path="tienda" element={<Protegida admin><MiTienda /></Protegida>} />
          <Route path="accesos" element={<Protegida admin><Accesos /></Protegida>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
