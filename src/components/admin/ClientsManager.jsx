import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import { 
  Search, User, AlertTriangle, DollarSign, 
  CheckCircle2, Clock, ChevronRight, UserPlus, FileEdit
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import CreateClientDialog from './CreateClientDialog';
import AdminRegistrationDialog from './AdminRegistrationDialog';

export default function ClientsManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [createClientDialogOpen, setCreateClientDialogOpen] = useState(false);
  const [registrationDialogOpen, setRegistrationDialogOpen] = useState(false);
  const [registrationClient, setRegistrationClient] = useState(null);

  const { data: campers = [] } = useQuery({
    queryKey: ['admin-campers'],
    queryFn: () => base44.entities.Camper.list('-created_date')
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  // Group campers by parent email
  const familyData = campers.reduce((acc, camper) => {
    const email = camper.parent_email;
    if (!acc[email]) {
      acc[email] = {
        email,
        campers: [],
        orders: orders.filter(o => o.parent_email === email),
        medicalComplete: true,
        balance: 0
      };
    }
    acc[email].campers.push(camper);
    if (!camper.medical_form_complete) {
      acc[email].medicalComplete = false;
    }
    return acc;
  }, {});

  // Calculate balances
  Object.values(familyData).forEach(family => {
    family.balance = family.orders.reduce((sum, o) => {
      if (o.payment_status !== 'paid') {
        return sum + (o.total || 0);
      }
      return sum;
    }, 0);
  });

  const families = Object.values(familyData).filter(f => 
    !searchTerm || 
    f.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.campers.some(c => 
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
        <div className="flex items-center gap-3">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search by name or email..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button
            onClick={() => setCreateClientDialogOpen(true)}
            className="bg-orange-500 hover:bg-orange-600"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Create Client
          </Button>
        </div>
      </div>

      <Card className="border-0 shadow-md">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Family</TableHead>
                <TableHead>Campers</TableHead>
                <TableHead>Registration Status</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Medical</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {families.map(family => (
                <TableRow key={family.email} className="cursor-pointer hover:bg-gray-50"
                  onClick={() => setSelectedClient(family)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-slate-500" />
                      </div>
                      <div>
                        <p className="font-medium">{family.email}</p>
                        <p className="text-sm text-gray-500">
                          {family.orders.length} order(s)
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex -space-x-2">
                      {family.campers.slice(0, 3).map(camper => (
                        <div key={camper.id} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-gray-100">
                          {camper.photo_url ? (
                            <img src={camper.photo_url} alt={camper.first_name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                              {camper.first_name?.charAt(0)}
                            </div>
                          )}
                        </div>
                      ))}
                      {family.campers.length > 3 && (
                        <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-xs text-gray-600">
                          +{family.campers.length - 3}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {family.orders.length > 0 ? (
                      family.orders.some(o => o.payment_status === 'pending') ? (
                        <Badge className="bg-amber-100 text-amber-700">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Complete
                        </Badge>
                      )
                    ) : (
                      <Badge variant="secondary">No Orders</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {family.balance > 0 ? (
                      <span className="font-medium text-red-600">
                        ${family.balance.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-emerald-600">$0.00</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {family.medicalComplete ? (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Complete
                      </Badge>
                    ) : (
                      <Badge className="bg-red-100 text-red-700">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Incomplete
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {families.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No clients found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Client Detail Dialog */}
      <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Client Details</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold mb-3">Contact</h3>
                <p className="text-gray-600">{selectedClient.email}</p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-3">Campers</h3>
                <div className="space-y-3">
                  {selectedClient.campers.map(camper => (
                    <div key={camper.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-200">
                          {camper.photo_url ? (
                            <img src={camper.photo_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <User className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{camper.first_name} {camper.last_name}</p>
                          <p className="text-sm text-gray-500">{camper.grade}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {camper.allergies && (
                          <Badge className="bg-rose-100 text-rose-700">Allergies</Badge>
                        )}
                        {!camper.medical_form_complete && (
                          <Badge className="bg-amber-100 text-amber-700">Medical Pending</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedClient.balance > 0 && (
                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-red-700">
                      <DollarSign className="w-5 h-5" />
                      <span className="font-semibold">Outstanding Balance</span>
                    </div>
                    <span className="text-xl font-bold text-red-700">
                      ${selectedClient.balance.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t">
                <Button
                  onClick={() => {
                    setRegistrationClient(selectedClient);
                    setRegistrationDialogOpen(true);
                    setSelectedClient(null);
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  <FileEdit className="w-4 h-4 mr-2" />
                  Create Registration for Client
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Client Dialog */}
      <CreateClientDialog
        open={createClientDialogOpen}
        onClose={() => setCreateClientDialogOpen(false)}
        onProceedToRegistration={(client) => {
          setRegistrationClient(client);
          setRegistrationDialogOpen(true);
        }}
      />

      {/* Admin Registration Dialog */}
      <AdminRegistrationDialog
        client={registrationClient}
        open={registrationDialogOpen}
        onClose={() => {
          setRegistrationDialogOpen(false);
          setRegistrationClient(null);
        }}
      />
    </div>
  );
}