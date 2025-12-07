import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, Calendar, ShoppingBag, Users, UserCog,
  Percent, MessageSquare, BarChart3, FileText, Settings,
  ClipboardCheck, LogOut, Heart, Mail, Calculator, Building2, Zap
} from 'lucide-react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'activities', label: 'Activities & Store', icon: Calendar },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'staff', label: 'Staff', icon: UserCog },
  { id: 'health', label: 'Health Records', icon: Heart },
  { id: 'email-templates', label: 'Email Templates', icon: Mail },
  { id: 'discounts', label: 'Discounts & Fees', icon: Percent },
  { id: 'communities', label: 'Communities', icon: MessageSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'checkin', label: 'Daily Check-In', icon: ClipboardCheck },
  { id: 'payments', label: 'Payments', icon: Calculator },
  { id: 'policies', label: 'Policies & Terms', icon: FileText },
  { id: 'transactions', label: 'Transaction Center', icon: Calculator },
  { id: 'business-profile', label: 'Business Profile', icon: Building2 },
  { id: 'apps', label: 'Apps & Integrations', icon: Zap },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminSidebar({ activeSection, onNavigate }) {
  return (
    <aside className="w-64 bg-slate-900 min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-lg">V</span>
          </div>
          <div>
            <span className="text-white font-bold text-lg">ViaCamp Admin</span>
            <p className="text-slate-400 text-xs">Operations Portal</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(item => (
          <Button
            key={item.id}
            variant="ghost"
            className={cn(
              "w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800",
              activeSection === item.id && "bg-slate-800 text-white"
            )}
            onClick={() => onNavigate(item.id)}
          >
            <item.icon className="w-5 h-5 mr-3" />
            {item.label}
          </Button>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-slate-700">
        <Button
          variant="ghost"
          className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800"
          onClick={() => {}}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Logout
        </Button>
      </div>
    </aside>
  );
}