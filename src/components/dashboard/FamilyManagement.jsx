import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Users, Plus, Trash2, Shield, Phone, Mail, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import TwoFactorVerification from './TwoFactorVerification';

export default function FamilyManagement() {
  const [showAddParent, setShowAddParent] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [parentForm, setParentForm] = useState({
    secondary_parent_email: '',
    secondary_parent_name: '',
    secondary_parent_phone: '',
    secondary_parent_relationship: 'parent'
  });
  const [contactForm, setContactForm] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    is_authorized_pickup: false,
    is_primary: false
  });

  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me()
  });

  const { data: families = [] } = useQuery({
    queryKey: ['family', user?.email],
    queryFn: () => base44.entities.Family.filter({ primary_parent_email: user?.email }),
    enabled: !!user
  });

  const family = families[0];

  const createFamilyMutation = useMutation({
    mutationFn: (data) => base44.entities.Family.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['family']);
      toast.success('Family profile created');
    }
  });

  const updateFamilyMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Family.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['family']);
      toast.success('Family profile updated');
      setShowAddParent(false);
      setShowAddContact(false);
    }
  });

  React.useEffect(() => {
    if (user && families.length === 0) {
      createFamilyMutation.mutate({
        primary_parent_email: user.email,
        emergency_contacts: []
      });
    }
  }, [user, families]);

  const handleAddSecondParent = () => {
    if (family) {
      updateFamilyMutation.mutate({
        id: family.id,
        data: parentForm
      });
    }
  };

  const handleAddEmergencyContact = () => {
    setPendingUpdate({
      family_id: family.id,
      emergency_contacts: [...(family.emergency_contacts || []), contactForm]
    });
    setShow2FA(true);
    setShowAddContact(false);
  };

  const handleRemoveContact = (index) => {
    if (confirm('Remove this emergency contact?')) {
      const updatedContacts = family.emergency_contacts.filter((_, i) => i !== index);
      setPendingUpdate({
        family_id: family.id,
        emergency_contacts: updatedContacts
      });
      setShow2FA(true);
    }
  };

  const onVerified = () => {
    if (pendingUpdate && pendingUpdate.family_id) {
      queryClient.invalidateQueries(['family']);
      toast.success('Emergency contacts updated');
      setContactForm({
        name: '',
        relationship: '',
        phone: '',
        email: '',
        is_authorized_pickup: false,
        is_primary: false
      });
    }
  };

  if (!family) {
    return <div>Loading family information...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Parents & Guardians
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <p className="text-sm font-medium text-green-900">Primary Parent</p>
            <p className="text-sm text-green-700 mt-1">{user?.full_name}</p>
            <p className="text-sm text-green-700">{user?.email}</p>
          </div>

          {family.secondary_parent_email ? (
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm font-medium text-blue-900">Secondary Parent/Guardian</p>
              <p className="text-sm text-blue-700 mt-1">{family.secondary_parent_name}</p>
              <p className="text-sm text-blue-700">{family.secondary_parent_email}</p>
              <p className="text-sm text-blue-700">{family.secondary_parent_phone}</p>
              <p className="text-xs text-blue-600 mt-2 capitalize">
                {family.secondary_parent_relationship}
              </p>
            </div>
          ) : (
            <Button
              onClick={() => setShowAddParent(true)}
              variant="outline"
              className="w-full border-dashed"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Add Secondary Parent/Guardian
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5" />
              Emergency Contacts
              <Shield className="w-4 h-4 text-amber-600" />
            </CardTitle>
            <Button
              onClick={() => setShowAddContact(true)}
              size="sm"
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Contact
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {family.emergency_contacts?.length > 0 ? (
            <div className="space-y-3">
              {family.emergency_contacts.map((contact, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{contact.name}</p>
                      {contact.is_primary && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">
                          Primary
                        </span>
                      )}
                      {contact.is_authorized_pickup && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                          Authorized Pickup
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{contact.relationship}</p>
                    <p className="text-sm text-gray-600">{contact.phone}</p>
                    {contact.email && (
                      <p className="text-sm text-gray-600">{contact.email}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveContact(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No emergency contacts added yet</p>
          )}
        </CardContent>
      </Card>

      {/* Add Secondary Parent Dialog */}
      <Dialog open={showAddParent} onOpenChange={setShowAddParent}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Secondary Parent/Guardian</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input
                value={parentForm.secondary_parent_name}
                onChange={(e) => setParentForm({ ...parentForm, secondary_parent_name: e.target.value })}
                placeholder="John Doe"
              />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={parentForm.secondary_parent_email}
                onChange={(e) => setParentForm({ ...parentForm, secondary_parent_email: e.target.value })}
                placeholder="john@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input
                type="tel"
                value={parentForm.secondary_parent_phone}
                onChange={(e) => setParentForm({ ...parentForm, secondary_parent_phone: e.target.value })}
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="space-y-2">
              <Label>Relationship *</Label>
              <Select
                value={parentForm.secondary_parent_relationship}
                onValueChange={(value) => setParentForm({ ...parentForm, secondary_parent_relationship: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="guardian">Legal Guardian</SelectItem>
                  <SelectItem value="grandparent">Grandparent</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddParent(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddSecondParent}
              disabled={!parentForm.secondary_parent_name || !parentForm.secondary_parent_email}
              className="bg-green-600 hover:bg-green-700"
            >
              Add Parent/Guardian
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Emergency Contact Dialog */}
      <Dialog open={showAddContact} onOpenChange={setShowAddContact}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-600" />
              Add Emergency Contact
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="Jane Smith"
              />
            </div>
            <div className="space-y-2">
              <Label>Relationship *</Label>
              <Input
                value={contactForm.relationship}
                onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
                placeholder="Aunt, Uncle, Friend, etc."
              />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input
                type="tel"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="space-y-2">
              <Label>Email (Optional)</Label>
              <Input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="jane@example.com"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_primary"
                checked={contactForm.is_primary}
                onChange={(e) => setContactForm({ ...contactForm, is_primary: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="is_primary" className="cursor-pointer">
                Set as primary emergency contact
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="authorized_pickup"
                checked={contactForm.is_authorized_pickup}
                onChange={(e) => setContactForm({ ...contactForm, is_authorized_pickup: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="authorized_pickup" className="cursor-pointer">
                Authorized to pick up camper
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddContact(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddEmergencyContact}
              disabled={!contactForm.name || !contactForm.relationship || !contactForm.phone}
              className="bg-green-600 hover:bg-green-700"
            >
              <Shield className="w-4 h-4 mr-2" />
              Add Contact (2FA Required)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Two-Factor Verification */}
      <TwoFactorVerification
        open={show2FA}
        onClose={() => setShow2FA(false)}
        actionType="emergency_contact_change"
        pendingData={pendingUpdate}
        onVerified={onVerified}
      />
    </div>
  );
}