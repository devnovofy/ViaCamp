import React, { useState } from 'react';
import { toArray, safeString } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Search, Eye, AlertTriangle, CheckCircle2, DollarSign, FileText } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function ClientsManagement() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['all-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['all-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const campers = toArray(campersRaw);
  const orders = toArray(ordersRaw);

  // Group campers by parent
  const clientsMap = campers.reduce((acc, camper) => {
    const email = safeString(camper.parent_email);
    if (!email) return acc;
    if (!acc[email]) {
      acc[email] = {
        email,
        campers: [],
        orders: []
      };
    }
    acc[email].campers.push(camper);
    return acc;
  }, {});

  // Add order data
  orders.forEach(order => {
    const email = safeString(order.parent_email);
    if (email && clientsMap[email]) {
      clientsMap[email].orders.push(order);
    }
  });

  const clients = Object.values(clientsMap);

  const filteredClients = clients.filter(client =>
    safeString(client.email).toLowerCase().includes(safeString(searchTerm).toLowerCase()) ||
    client.campers.some(c => 
      `${safeString(c.first_name)} ${safeString(c.last_name)}`
        .toLowerCase()
        .includes(safeString(searchTerm).toLowerCase())
    )
  );

  const getClientBalance = (client) => {
    return client.orders.reduce((sum, order) => {
      if (order.payment_status === 'pending' || order.payment_status === 'partial') {
        return sum + (order.total || 0);
      }
      return sum;
    }, 0);
  };

  const getRegistrationStatus = (client) => {
    const incompleteMedical = client.campers.some(c => !c.medical_form_complete);
    const hasBalance = getClientBalance(client) > 0;
    
    if (incompleteMedical && hasBalance) return 'incomplete';
    if (incompleteMedical) return 'medical_pending';
    if (hasBalance) return 'payment_pending';
    return 'complete';
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Client Database</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Parent Email</TableHead>
                  <TableHead>Campers</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Medical Flags</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map(client => {
                  const status = getRegistrationStatus(client);
                  const balance = getClientBalance(client);
                  const medicalFlags = client.campers.filter(c => c.allergies || c.medical_notes);

                  return (
                    <TableRow key={client.email}>
                      <TableCell className="font-medium">{client.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {client.campers.map(camper => (
                            <span key={camper.id} className="text-sm">
                              {camper.first_name} {camper.last_name}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {status === 'complete' && (
                          <Badge className="bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Complete
                          </Badge>
                        )}
                        {status === 'medical_pending' && (
                          <Badge className="bg-amber-100 text-amber-700">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Medical Pending
                          </Badge>
                        )}
                        {status === 'payment_pending' && (
                          <Badge className="bg-blue-100 text-blue-700">
                            <DollarSign className="w-3 h-3 mr-1" />
                            Payment Pending
                          </Badge>
                        )}
                        {status === 'incomplete' && (
                          <Badge className="bg-red-100 text-red-700">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Incomplete
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {balance > 0 ? (
                          <span className="font-medium text-amber-600">${balance.toFixed(2)}</span>
                        ) : (
                          <span className="text-gray-400">$0.00</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {medicalFlags.length > 0 ? (
                          <Badge variant="outline" className="text-rose-600 border-rose-200">
                            {medicalFlags.length} alert(s)
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">None</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4 mr-2" />
                              View Details
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Client Details: {client.email}</DialogTitle>
                            </DialogHeader>
                            <ClientDetails client={client} />
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {filteredClients.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No clients found matching your search</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ClientDetails({ client }) {
  return (
    <div className="space-y-6">
      {/* Campers */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Registered Campers</h3>
        <div className="space-y-3">
          {client.campers.map(camper => (
            <Card key={camper.id} className="p-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100">
                  {camper.photo_url ? (
                    <img src={camper.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <FileText className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold">{camper.first_name} {camper.last_name}</h4>
                  <p className="text-sm text-gray-500">{camper.grade}</p>
                  {camper.allergies && (
                    <div className="mt-2 p-2 bg-rose-50 rounded text-sm text-rose-700">
                      <strong>Allergies:</strong> {camper.allergies}
                    </div>
                  )}
                  {!camper.medical_form_complete && (
                    <Badge className="mt-2 bg-amber-100 text-amber-700">Medical Form Incomplete</Badge>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Orders */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Order History</h3>
        {client.orders.length === 0 ? (
          <p className="text-gray-500 text-sm">No orders</p>
        ) : (
          <div className="space-y-2">
            {client.orders.map(order => (
              <div key={order.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">${order.total?.toFixed(2)}</p>
                  <p className="text-sm text-gray-500">{order.items?.length || 0} item(s)</p>
                </div>
                <Badge variant={order.payment_status === 'paid' ? 'default' : 'secondary'}>
                  {order.payment_status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}