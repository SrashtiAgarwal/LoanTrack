import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';

function AdminLayout() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState("Admin");
  const [userRole, setUserRole] = useState("Super Admin");

  useEffect(() => {
    const savedToken = localStorage.getItem("access_token");
    const savedRole = localStorage.getItem("role");

    // Route guard: Ensure user has valid token and is an Admin
    if (!savedToken) {
      navigate("/login", { replace: true });
      return;
    }

    if (savedRole && savedRole.toLowerCase() !== "admin") {
      alert("Access Denied: Admin privileges required!");
      if (savedRole.toLowerCase() === "officer") {
        navigate("/officer/dashboard", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
      return;
    }

    const savedName = localStorage.getItem("user_name");
    if (savedName) setUserName(savedName);
    if (savedRole) setUserRole(savedRole);
  }, [navigate]);

  const getInitials = (name) => {
    if (!name) return "AD";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_name");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <AdminSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shadow-xs sticky top-0 z-20">
          <div className="text-sm font-semibold text-slate-600 flex items-center gap-2">
            <span>Loan Utilization &amp; Verification Portal</span>
            <span className="text-slate-300">|</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse"></span>
              Super Admin Console
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button 
              className="p-2.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition relative"
              title="Notifications"
            >
              🔔
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-purple-600"></span>
            </button>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="w-9 h-9 rounded-xl bg-purple-600 text-white font-semibold flex items-center justify-center text-xs shadow-sm shadow-purple-600/30">
                {getInitials(userName)}
              </div>
              <div className="text-left">
                <span className="block text-sm font-semibold text-slate-900">{userName}</span>
                <span className="block text-[11px] text-purple-600 font-bold">{userRole}</span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="ml-2 bg-red-50 text-red-600 hover:bg-red-100 font-semibold text-xs py-2 px-3.5 rounded-xl transition flex items-center gap-1.5 border border-red-100 cursor-pointer"
              title="Logout"
            >
              <span>🚪</span>
              Logout
            </button>
          </div>
        </header>

        {/* Dynamic Page Area */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;

