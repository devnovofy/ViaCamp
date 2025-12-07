import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { AlertTriangle, CheckCircle2, Plus, Trash2, Edit2, UserCheck } from 'lucide-react';

export default function MedicalFormsManager({ campers }) {
  const [editingCamper, setEditingCamper] = useState(null);
  const [formData, setFormData] = useState({
    allergies: '',
    medical_notes: '',
    authorized_pickups: [{ name: '', phone: '', relation: '' }]
  });
  const queryClient = useQueryClient();

  const updateCamperMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Camper.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['campers']);
      setEditingCamper(null);
    }
  });

  const openEdit = (camper) => {
    setEditingCamper(camper);
    setFormData({
      allergies: camper.allergies || '',
      medical_notes: camper.medical_notes || '',
      authorized_pickups: camper.authorized_pickups?.length > 0 
        ? camper.authorized_pickups 
        : [{ name: '', phone: '', relation: '' }]
    });
  };

  const addPickup = () => {
    setFormData({
      ...formData,
      authorized_pickups: [...formData.authorized_pickups, { name: '', phone: '', relation: '' }]
    });
  };

  const removePickup = (index) => {
    if (formData.authorized_pickups.length > 1) {
      setFormData({
        ...formData,
        authorized_pickups: formData.authorized_pickups.filter((_, i) => i !== index)
      });
    }
  };

  const updatePickup = (index, field, value) => {
    const updated = [...formData.authorized_pickups];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, authorized_pickups: updated });
  };

  const handleSave = () => {
    updateCamperMutation.mutate({
      id: editingCamper.id,
      data: {
        ...formData,
        medical_form_complete: true
      }
    });
  };

  return (
    <div className="space-y-4">
      {campers.map(camper => (
        <Card key={camper.id} className="border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                {camper.photo_url && (
                  <img 
                    src={camper.photo_url} 
                    alt={camper.first_name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {camper.first_name} {camper.last_name}
                    </h3>
                    {camper.medical_form_complete ? (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Complete
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-700">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Incomplete
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs text-gray-500">Allergies</Label>
                      <p className="text-sm text-gray-900">
                        {camper.allergies || <span className="text-gray-400">None listed</span>}
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Medical Notes</Label>
                      <p className="text-sm text-gray-900">
                        {camper.medical_notes || <span className="text-gray-400">None listed</span>}
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Authorized Pickups</Label>
                      {camper.authorized_pickups?.length > 0 ? (
                        <div className="mt-2 space-y-1">
                          {camper.authorized_pickups.map((pickup, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                              <UserCheck className="w-3 h-3 text-emerald-600" />
                              {pickup.name} ({pickup.relation}) - {pickup.phone}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400">None added</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openEdit(camper)}
              >
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Edit Dialog */}
      <Dialog open={!!editingCamper} onOpenChange={() => setEditingCamper(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Medical Information - {editingCamper?.first_name} {editingCamper?.last_name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Allergies</Label>
              <Textarea
                placeholder="List any food, environmental, or medication allergies..."
                value={formData.allergies}
                onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                className="h-24"
              />
            </div>
            <div className="space-y-2">
              <Label>Medical Notes / Requirements</Label>
              <Textarea
                placeholder="Any medications, conditions, or special requirements..."
                value={formData.medical_notes}
                onChange={(e) => setFormData({ ...formData, medical_notes: e.target.value })}
                className="h-24"
              />
            </div>
            
            <div className="space-y-3">
              <Label>Authorized Pickup List</Label>
              {formData.authorized_pickups.map((pickup, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs text-gray-500">Name</Label>
                      <Input
                        placeholder="Full name"
                        value={pickup.name}
                        onChange={(e) => updatePickup(index, 'name', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Phone</Label>
                      <Input
                        placeholder="(555) 123-4567"
                        value={pickup.phone}
                        onChange={(e) => updatePickup(index, 'phone', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Relation</Label>
                      <Input
                        placeholder="e.g., Grandmother"
                        value={pickup.relation}
                        onChange={(e) => updatePickup(index, 'relation', e.target.value)}
                      />
                    </div>
                  </div>
                  {formData.authorized_pickups.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 mt-5"
                      onClick={() => removePickup(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={addPickup}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Person
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCamper(null)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              className="bg-orange-500 hover:bg-orange-600"
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}