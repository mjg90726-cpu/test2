import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-xs text-slate-600 uppercase tracking-widest">
            Authenticating...
          </span>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== 'coordinator' && user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="panel max-w-sm text-center">
          <p className="font-mono text-red-400 text-sm uppercase tracking-wider">Access Denied</p>
          <p className="font-mono text-xs text-slate-600 mt-2">
            Your account does not have coordinator or admin access.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
