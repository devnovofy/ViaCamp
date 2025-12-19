import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { 
  Plus, Edit2, UserCog, Shield, Eye, 
  FileText, CheckCircle2, AlertCircle, MapPin
} from 'lucide-react';
import { toArray } from '@/lib/utils';

export default function StaffManager() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    role: 'counselor',
    location_ids: [],
    phone: ''
  });
  const queryClient = useQueryClient();

  const { data: staffRaw } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => base44.entities.Staff.list()
  });

  const { data: locationsRaw } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });
  const staff = toArray(staffRaw);
  const locations = toArray(locationsRaw);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Staff.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-staff']);
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Staff.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-staff']);
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      email: '',
      first_name: '',
      last_name: '',
      role: 'counselor',
      location_ids: [],
      phone: ''
    });
    setEditingStaff(null);
  };

  const openEdit = (member) => {
    setEditingStaff(member);
    setFormData({
      email: member.email,
      first_name: member.first_name,
      last_name: member.last_name,
      role: member.role,
      location_ids: member.location_ids || [],
      phone: member.phone || ''
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editingStaff) {
      updateMutation.mutate({ id: editingStaff.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return <Shield className="w-4 h-4" />;
      case 'director': return <UserCog className="w-4 h-4" />;
      case 'location_manager': return <MapPin className="w-4 h-4" />;
      default: return <Eye className="w-4 h-4" />;
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-purple-100 text-purple-700 flex items-center gap-1">{getRoleIcon(role)} Admin</Badge>;
      case 'director':
        return <Badge className="bg-blue-100 text-blue-700 flex items-center gap-1">{getRoleIcon(role)} Director</Badge>;
      case 'location_manager':
        return <Badge className="bg-emerald-100 text-emerald-700 flex items-center gap-1">{getRoleIcon(role)} Location Manager</Badge>;
      default:
        return <Badge variant="secondary" className="flex items-center gap-1">{getRoleIcon(role)} Counselor</Badge>;
    }
  };

  const getLocationNames = (locationIds) => {
    if (!locationIds || locationIds.length === 0) return 'All Locations';
    return locationIds.map(id => locations.find(l => l.id === id)?.name).filter(Boolean).join(', ');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
        <Button 
          className="bg-orange-500 hover:bg-orange-600"
          onClick={() => {
            resetForm();
            setIsDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Staff Member
        </Button>
      </div>

      {/* Role Permissions Legend */}
      <Card className="border-0 shadow-sm bg-slate-50">
        <CardContent className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Role Permissions</h3>
          <div className="grid grid-cols-4 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <Badge className="bg-purple-100 text-purple-700">Admin</Badge>
              <span className="text-slate-600">Full access to everything</span>
            </div>
            <div className="flex items-start gap-2">
              <Badge className="bg-blue-100 text-blue-700">Director</Badge>
              <span className="text-slate-600">Edit clients, view reports</span>
            </div>
            <div className="flex items-start gap-2">
              <Badge className="bg-emerald-100 text-emerald-700">Location Manager</Badge>
              <span className="text-slate-600">Manage assigned locations</span>
            </div>
            <div className="flex items-start gap-2">
              <Badge variant="secondary">Counselor</Badge>
              <span className="text-slate-600">View only, check-in/out</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Location Access</TableHead>
                <TableHead>Contract</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map(member => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    {member.first_name} {member.last_name}
                  </TableCell>
                  <TableCell className="text-gray-500">{member.email}</TableCell>
                  <TableCell>{getRoleBadge(member.role)}</TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {getLocationNames(member.location_ids)}
                  </TableCell>
                  <TableCell>
                    {member.contract_signed ? (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Signed
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-700">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Pending
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={member.is_active ? 'default' : 'secondary'}>
                      {member.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => openEdit(member)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {staff.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <UserCog className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No staff members added yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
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
              <Select
                value={formData.role}
                onValueChange={(v) => setFormData({ ...formData, role: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="counselor">Counselor (View Only)</SelectItem>
                  <SelectItem value="location_manager">Location Manager (Manage Locations)</SelectItem>
                  <SelectItem value="director">Director (Edit/View)</SelectItem>
                  <SelectItem value="admin">Admin (Full Access)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Location Access</Label>
              <div className="border rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
                <div className="flex items-center gap-2 mb-2">
                  <Checkbox
                    checked={formData.location_ids.length === 0}
                    onCheckedChange={(checked) => {
                      if (checked) setFormData({ ...formData, location_ids: [] });
                    }}
                  />
                  <Label className="font-normal">All Locations (Full Access)</Label>
                </div>
                {locations.map(loc => (
                  <div key={loc.id} className="flex items-center gap-2">
                    <Checkbox
                      checked={formData.location_ids.includes(loc.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setFormData({ ...formData, location_ids: [...formData.location_ids, loc.id] });
                        } else {
                          setFormData({ ...formData, location_ids: formData.location_ids.filter(id => id !== loc.id) });
                        }
                      }}
                    />
                    <Label className="font-normal">{loc.name}</Label>
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-500">
                Leave "All Locations" checked for full access, or select specific locations to restrict access
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingStaff ? 'Update' : 'Add'} Staff Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}