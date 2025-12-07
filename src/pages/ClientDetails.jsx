import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  ArrowLeft, User, Calendar, DollarSign, ShoppingBag, 
  Heart, AlertTriangle, CheckCircle2, FileText, Mail, Phone,
  MapPin, CreditCard, Clock
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function ClientDetails() {
  const [clientEmail, setClientEmail] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const email = params.get('email');
    if (email) setClientEmail(email);
  }, []);

  const { data: campers = [] } = useQuery({
    queryKey: ['client-campers', clientEmail],
    queryFn: () => base44.entities.Camper.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['client-registrations', clientEmail],
    queryFn: () => base44.entities.Registration.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['client-orders', clientEmail],
    queryFn: () => base44.entities.Order.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['client-payments', clientEmail],
    queryFn: () => base44.entities.Payment.filter({ parent_email: clientEmail }),
    enabled: !!clientEmail
  });

  const { data: healthRecords = [] } = useQuery({
    queryKey: ['client-health', clientEmail],
    queryFn: async () => {
      const camperIds = campers.map(c => c.id);
      const records = await Promise.all(
        camperIds.map(id => base44.entities.HealthRecord.filter({ camper_id: id }))
      );
      return records.flat();
    },
    enabled: campers.length > 0
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: programs = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const totalSpent = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const balance = orders.reduce((sum, o) => {
    if (o.payment_status !== 'paid') {
      return sum + (o.total || 0);
    }
    return sum;
  }, 0);

  if (!clientEmail) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <Link to={createPageUrl('Admin')}>
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Clients
            </Button>
          </Link>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{clientEmail}</h1>
              <p className="text-gray-500 mt-1">
                Client since {campers[0]?.created_date ? format(parseISO(campers[0].created_date), 'MMM d, yyyy') : 'N/A'}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">
                <Mail className="w-4 h-4 mr-2" />
                Send Email
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Spent</p>
                  <p className="text-2xl font-bold text-gray-900">${totalSpent.toFixed(2)}</p>
                </div>
                <DollarSign className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Balance</p>
                  <p className={`text-2xl font-bold ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    ${balance.toFixed(2)}
                  </p>
                </div>
                <CreditCard className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Campers</p>
                  <p className="text-2xl font-bold text-gray-900">{campers.length}</p>
                </div>
                <User className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Registrations</p>
                  <p className="text-2xl font-bold text-gray-900">{registrations.length}</p>
                </div>
                <Calendar className="w-8 h-8 text-gray-300" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Campers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Campers ({campers.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {campers.map(camper => {
                const health = healthRecords.find(h => h.camper_id === camper.id);
                return (
                  <div key={camper.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={camper.photo_url} />
                        <AvatarFallback>
                          {camper.first_name?.[0]}{camper.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                        <p className="text-sm text-gray-500">
                          Grade: {camper.grade || 'N/A'} • DOB: {camper.date_of_birth ? format(parseISO(camper.date_of_birth), 'MMM d, yyyy') : 'N/A'}
                        </p>
                        {camper.allergies && (
                          <p className="text-xs text-red-600 mt-1">⚠️ {camper.allergies}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {camper.medical_form_complete ? (
                        <Badge className="bg-green-100 text-green-700">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Medical Complete
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Medical Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
              {campers.length === 0 && (
                <p className="text-center text-gray-500 py-4">No campers registered</p>
              )}
            </CardContent>
          </Card>

          {/* Registrations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Registrations ({registrations.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {registrations.map(reg => {
                const camper = campers.find(c => c.id === reg.camper_id);
                const session = sessions.find(s => s.id === reg.session_id);
                const program = programs.find(p => p.id === session?.program_id);
                const location = locations.find(l => l.id === program?.location_id);
                
                return (
                  <div key={reg.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium">{camper?.first_name} {camper?.last_name}</p>
                        <p className="text-sm text-gray-600">{session?.name}</p>
                        <p className="text-xs text-gray-500">{location?.name}</p>
                      </div>
                      <Badge
                        className={
                          reg.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                          reg.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                          'bg-gray-100 text-gray-700'
                        }
                      >
                        {reg.status}
                      </Badge>
                    </div>
                    {session && (
                      <p className="text-xs text-gray-500">
                        {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d, yyyy')}
                      </p>
                    )}
                    {reg.pickup_pin && (
                      <p className="text-xs text-gray-500 mt-1">PIN: <span className="font-mono font-bold">{reg.pickup_pin}</span></p>
                    )}
                  </div>
                );
              })}
              {registrations.length === 0 && (
                <p className="text-center text-gray-500 py-4">No registrations</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Orders & Payments */}
        <div className="grid grid-cols-2 gap-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                Orders ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.map(order => (
                <div key={order.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium">Order #{order.id.slice(-6)}</p>
                      <p className="text-sm text-gray-600">{order.items?.length || 0} items</p>
                    </div>
                    <Badge
                      className={
                        order.payment_status === 'paid' ? 'bg-green-100 text-green-700' :
                        order.payment_status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }
                    >
                      {order.payment_status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {order.created_date && format(parseISO(order.created_date), 'MMM d, yyyy')}
                    </span>
                    <span className="font-bold text-gray-900">${order.total?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <p className="text-center text-gray-500 py-4">No orders</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Payments ({payments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.map(payment => (
                <div key={payment.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium">Payment #{payment.id.slice(-6)}</p>
                      <p className="text-sm text-gray-600">{payment.payment_method || 'Card'}</p>
                    </div>
                    <Badge
                      className={
                        payment.status === 'completed' ? 'bg-green-100 text-green-700' :
                        payment.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        payment.status === 'pending_approval' ? 'bg-blue-100 text-blue-700' :
                        'bg-red-100 text-red-700'
                      }
                    >
                      {payment.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      {payment.created_date && format(parseISO(payment.created_date), 'MMM d, yyyy')}
                    </span>
                    <span className="font-bold text-gray-900">${payment.amount?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              ))}
              {payments.length === 0 && (
                <p className="text-center text-gray-500 py-4">No payments</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}