import { LogOut, Shield, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="border-b border-slate-800 bg-navy-900/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 border border-amber-500 flex items-center justify-center">
            <Shield size={14} className="text-amber-500" />
          </div>
          <div>
            <span className="font-display text-xl text-amber-400 tracking-widest">LAKSHYA</span>
            <span className="text-slate-600 font-mono text-xs ml-2 uppercase tracking-widest hidden sm:inline">
              QR Scanner
            </span>
          </div>
        </div>

        {/* Live indicator + User */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2">
            <Radio size={12} className="text-emerald-400 animate-pulse" />
            <span className="font-mono text-xs text-emerald-400 uppercase tracking-widest">Live</span>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">{user.name}</p>
                <p className="text-xs font-mono text-amber-500/70 uppercase tracking-widest">{user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-slate-500 hover:text-amber-400 transition-colors duration-200"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
