import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Shield, Eye, CheckCircle2, XCircle, UserCog } from 'lucide-react';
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
import { toArray } from '@/lib/utils';

export default function StaffManagement() {
  const queryClient = useQueryClient();

  const { data: staffRaw } = useQuery({
    queryKey: ['staff'],
    queryFn: () => base44.entities.Staff.list()
  });

  const { data: locationsRaw } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });
  const staff = toArray(staffRaw);
  const locations = toArray(locationsRaw);

  const rolePermissions = {
    counselor: {
      label: 'Counselor',
      color: 'bg-blue-100 text-blue-700',
      permissions: ['View camper info', 'Check-in/Check-out']
    },
    director: {
      label: 'Director',
      color: 'bg-purple-100 text-purple-700',
      permissions: ['All Counselor permissions', 'Edit registrations', 'Issue refunds', 'View financials']
    },
    admin: {
      label: 'Admin',
      color: 'bg-slate-800 text-white',
      permissions: ['Full system access', 'Manage staff', 'Edit settings']
    }
  };

  return (
    <div className="space-y-6">
      {/* Permissions Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.entries(rolePermissions).map(([role, data]) => (
          <Card key={role} className="border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <Badge className={data.color}>{data.label}</Badge>
                <Shield className="w-5 h-5 text-gray-400" />
              </div>
              <ul className="space-y-1">
                {data.permissions.map((perm, i) => (
                  <li key={i} className="text-xs text-gray-600 flex items-start gap-2">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500 mt-0.5 flex-shrink-0" />
                    {perm}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Staff List */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Staff Directory</CardTitle>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-slate-800 hover:bg-slate-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Staff Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Staff Member</DialogTitle>
                </DialogHeader>
                <StaffForm locations={locations} />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Contract</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map(member => {
                  const location = locations.find(l => l.id === member.location_id);
                  const roleData = rolePermissions[member.role];

                  return (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.first_name} {member.last_name}
                      </TableCell>
                      <TableCell className="text-gray-600">{member.email}</TableCell>
                      <TableCell>
                        <Badge className={roleData.color}>
                          {roleData.label}
                        </Badge>
                      </TableCell>
                      <TableCell>{location?.name || 'All Locations'}</TableCell>
                      <TableCell>
                        {member.contract_signed ? (
                          <Badge className="bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Signed
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700">
                            <XCircle className="w-3 h-3 mr-1" />
                            Pending
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.is_active ? (
                          <Badge variant="outline" className="text-emerald-600 border-emerald-200">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-400 border-gray-200">
                            Inactive
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {staff.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <UserCog className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No staff members added yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StaffForm({ locations }) {
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    role: 'counselor',
    location_id: '',
    phone: ''
  });

  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: () => base44.entities.Staff.create(formData),
    onSuccess: () => {
      queryClient.invalidateQueries(['staff']);
    }
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>First Name</Label>
          <Input 
            value={formData.first_name}
            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Last Name</Label>
          <Input 
            value={formData.last_name}
            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label>Email</Label>
        <Input 
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label>Phone</Label>
        <Input 
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label>Role</Label>
        <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="counselor">Counselor</SelectItem>
            <SelectItem value="director">Director</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Location</Label>
        <Select value={formData.location_id} onValueChange={(v) => setFormData({ ...formData, location_id: v })}>
          <SelectTrigger>
            <SelectValue placeholder="Select location" />
          </SelectTrigger>
          <SelectContent>
            {locations.map(loc => (
              <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button 
        className="w-full bg-slate-800 hover:bg-slate-700"
        onClick={() => createMutation.mutate()}
      >
        Add Staff Member
      </Button>
    </div>
  );
}