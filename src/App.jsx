import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ScannerPage from './pages/ScannerPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/scanner" element={<ScannerPage />} />
          <Route path="*" element={<Navigate to="/scanner" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
