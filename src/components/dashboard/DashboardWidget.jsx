import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, DollarSign, AlertTriangle, Calendar, TrendingUp,
  Settings, X 
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';

export default function DashboardWidget({ widget, onRemove, onConfigure }) {
  const config = widget.configuration || {};

  const { data: campers = [] } = useQuery({
    queryKey: ['widget-campers'],
    queryFn: () => base44.entities.Camper.list(),
    enabled: ['total-campers', 'pending-medical', 'camper-age-breakdown'].includes(widget.type)
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['widget-orders'],
    queryFn: () => base44.entities.Order.list(),
    enabled: ['revenue-month', 'revenue-breakdown'].includes(widget.type)
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['widget-registrations'],
    queryFn: () => base44.entities.Registration.list(),
    enabled: ['recent-registrations', 'registration-status'].includes(widget.type)
  });

  const getFilteredOrders = () => {
    if (config.dateRange) {
      return orders.filter(order => {
        if (!order.created_date) return false;
        const orderDate = parseISO(order.created_date);
        return isWithinInterval(orderDate, {
          start: new Date(config.dateRange.start),
          end: new Date(config.dateRange.end)
        });
      });
    }
    // Default to current month
    return orders.filter(order => {
      if (!order.created_date) return false;
      const orderDate = parseISO(order.created_date);
      return isWithinInterval(orderDate, {
        start: startOfMonth(new Date()),
        end: endOfMonth(new Date())
      });
    });
  };

  const getFilteredCampers = () => {
    if (config.medicalFilter === 'allergies') {
      return campers.filter(c => !c.medical_form_complete && c.allergies);
    }
    if (config.medicalFilter === 'medications') {
      return campers.filter(c => !c.medical_form_complete && c.medications);
    }
    return campers.filter(c => !c.medical_form_complete);
  };

  const renderWidget = () => {
    switch (widget.type) {
      case 'total-campers':
        return (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Campers</p>
              <p className="text-3xl font-bold text-gray-900">{campers.length}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-xl">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        );

      case 'revenue-month':
        const filteredOrders = getFilteredOrders();
        const revenue = filteredOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        return (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">
                {config.dateRange ? 'Revenue (Custom)' : 'Revenue This Month'}
              </p>
              <p className="text-3xl font-bold text-gray-900">${revenue.toLocaleString()}</p>
              {config.dateRange && (
                <p className="text-xs text-gray-400 mt-1">
                  {format(new Date(config.dateRange.start), 'MMM d')} - {format(new Date(config.dateRange.end), 'MMM d, yyyy')}
                </p>
              )}
            </div>
            <div className="p-3 bg-green-100 rounded-xl">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        );

      case 'pending-medical':
        const filteredPending = getFilteredCampers();
        return (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">
                {config.medicalFilter === 'allergies' ? 'Pending Medical (Allergies)' :
                 config.medicalFilter === 'medications' ? 'Pending Medical (Medications)' :
                 'Pending Medical Forms'}
              </p>
              <p className="text-3xl font-bold text-gray-900">{filteredPending.length}</p>
            </div>
            <div className="p-3 bg-amber-100 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        );

      case 'recent-registrations':
        const displayCount = config.displayCount || 5;
        return (
          <div>
            <p className="font-medium mb-3">Recent Registrations</p>
            <div className="space-y-2">
              {registrations.slice(0, displayCount).map(reg => (
                <div key={reg.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">Registration #{reg.id.slice(-6)}</p>
                    <p className="text-xs text-gray-500">{reg.parent_email}</p>
                  </div>
                  <Badge className={
                    reg.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                    reg.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-gray-100 text-gray-700'
                  }>
                    {reg.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        );

      case 'registration-status':
        const confirmed = registrations.filter(r => r.status === 'confirmed').length;
        const pending = registrations.filter(r => r.status === 'pending').length;
        return (
          <div>
            <p className="font-medium mb-3">Registration Status</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Confirmed</span>
                <span className="font-bold text-green-600">{confirmed}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Pending</span>
                <span className="font-bold text-amber-600">{pending}</span>
              </div>
            </div>
          </div>
        );

      case 'revenue-breakdown':
        const sessionRevenue = orders.reduce((sum, order) => {
          const sessionItems = order.items?.filter(item => item.type === 'session') || [];
          return sum + sessionItems.reduce((s, i) => s + (i.price * i.quantity), 0);
        }, 0);
        const merchRevenue = orders.reduce((sum, order) => {
          const merchItems = order.items?.filter(item => item.type === 'merchandise') || [];
          return sum + merchItems.reduce((s, i) => s + (i.price * i.quantity), 0);
        }, 0);
        return (
          <div>
            <p className="font-medium mb-3">Revenue Breakdown</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Sessions</span>
                <span className="font-bold text-green-600">${sessionRevenue.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Merchandise</span>
                <span className="font-bold text-blue-600">${merchRevenue.toLocaleString()}</span>
              </div>
            </div>
          </div>
        );

      default:
        return <p className="text-gray-500">Widget type not found</p>;
    }
  };

  const sizeClasses = {
    small: 'col-span-1',
    medium: 'col-span-2',
    large: 'col-span-3'
  };

  return (
    <Card className={`border-0 shadow-md ${sizeClasses[widget.size] || 'col-span-1'}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <h3 className="font-semibold text-gray-900">{widget.title}</h3>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onConfigure?.(widget)}
            >
              <Settings className="w-4 h-4 text-gray-400" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onRemove?.(widget.id)}
            >
              <X className="w-4 h-4 text-gray-400" />
            </Button>
          </div>
        </div>
        {renderWidget()}
      </CardContent>
    </Card>
  );
}