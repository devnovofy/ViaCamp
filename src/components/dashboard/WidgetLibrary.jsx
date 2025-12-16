import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Users, DollarSign, Calendar, AlertTriangle, TrendingUp, FileText } from 'lucide-react';

const AVAILABLE_WIDGETS = [
  {
    id: 'total-campers',
    title: 'Total Campers',
    icon: Users,
    category: 'Overview',
    size: 'small',
    description: 'Current total number of registered campers'
  },
  {
    id: 'revenue-month',
    title: 'Revenue This Month',
    icon: DollarSign,
    category: 'Financial',
    size: 'small',
    description: 'Total revenue for the current month'
  },
  {
    id: 'pending-medical',
    title: 'Pending Medical Forms',
    icon: AlertTriangle,
    category: 'Health',
    size: 'small',
    description: 'Number of incomplete medical forms'
  },
  {
    id: 'upcoming-sessions',
    title: 'Upcoming Sessions',
    icon: Calendar,
    category: 'Activities',
    size: 'medium',
    description: 'List of sessions starting soon'
  },
  {
    id: 'recent-registrations',
    title: 'Recent Registrations',
    icon: FileText,
    category: 'Overview',
    size: 'medium',
    description: 'Latest registration activity'
  },
  {
    id: 'enrollment-trend',
    title: 'Enrollment Trend',
    icon: TrendingUp,
    category: 'Analytics',
    size: 'large',
    description: 'Weekly enrollment chart'
  },
  {
    id: 'outstanding-balance',
    title: 'Outstanding Balances',
    icon: DollarSign,
    category: 'Financial',
    size: 'medium',
    description: 'Clients with pending payments'
  },
  {
    id: 'capacity-overview',
    title: 'Session Capacity',
    icon: TrendingUp,
    category: 'Activities',
    size: 'large',
    description: 'Capacity utilization across sessions'
  }
];

export default function WidgetLibrary({ open, onClose, onAddWidget }) {
  const categories = [...new Set(AVAILABLE_WIDGETS.map(w => w.category))];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Widget to Dashboard</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {categories.map(category => (
            <div key={category}>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">{category}</h3>
              <div className="grid grid-cols-3 gap-3">
                {AVAILABLE_WIDGETS.filter(w => w.category === category).map(widget => {
                  const Icon = widget.icon;
                  return (
                    <Card 
                      key={widget.id}
                      className="hover:border-green-500 cursor-pointer transition-all"
                      onClick={() => onAddWidget(widget)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <Icon className="w-5 h-5 text-green-600" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-sm mb-1">{widget.title}</h4>
                            <p className="text-xs text-gray-500">{widget.description}</p>
                            <div className="mt-2">
                              <span className="text-xs px-2 py-0.5 bg-gray-100 rounded">
                                {widget.size}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { AVAILABLE_WIDGETS };