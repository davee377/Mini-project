import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  Award, 
  FileText, 
  Settings, 
  LogOut,
  PlusCircle,
  QrCode,
  BarChart3,
  Database
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';

export default function Sidebar() {
  const { user, signOut } = useAuth();

  const studentLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/events', icon: Calendar, label: 'Events' },
    { to: '/duty-leave', icon: FileText, label: 'Duty Leave' },
    { to: '/certificates', icon: Award, label: 'Certificates' },
  ];

  const organizerLinks = [
    { to: '/organizer/create-event', icon: PlusCircle, label: 'Create Event' },
    { to: '/organizer/manage-events', icon: Settings, label: 'Manage Events' },
    { to: '/organizer/scanner', icon: QrCode, label: 'QR Scanner' },
  ];

  const teacherLinks = [
    { to: '/teacher/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/teacher/approvals', icon: FileText, label: 'Event Approvals' },
    { to: '/teacher/duty-leave', icon: Users, label: 'Duty Leave' },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Admin Dashboard' },
    { to: '/admin/explorer', icon: Database, label: 'Data Explorer' },
    { to: '/admin/users', icon: Users, label: 'Manage Users' },
    { to: '/admin/clubs', icon: Settings, label: 'Manage Clubs' },
    { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  ];

  const links = user?.role === 'admin' ? adminLinks :
                user?.role === 'teacher' ? teacherLinks :
                user?.role === 'organizer' ? [...studentLinks, ...organizerLinks] :
                user?.role === 'student' ? [...studentLinks, ...organizerLinks] : // Keep for backward compatibility if needed
                studentLinks;

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-indigo-600">Club Connect</h1>
        <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-semibold">University Portal</p>
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => cn(
              "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors",
              isActive 
                ? "bg-indigo-50 text-indigo-700" 
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            )}
          >
            <link.icon className="w-5 h-5 mr-3" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center p-2 mb-4">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold mr-3">
            {user?.name?.[0]}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 truncate capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="flex items-center w-full px-4 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
