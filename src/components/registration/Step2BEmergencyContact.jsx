import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRegistration } from './RegistrationContext';
import { ArrowRight, ArrowLeft, Copy, AlertCircle } from 'lucide-react';

export default function Step2BEmergencyContact() {
  const { registrationData, updateData, nextStep, prevStep } = useRegistration();
  const [campers, setCampers] = useState(registrationData.campers || []);

  const updateCamper = (index, field, value) => {
    const updated = [...campers];
    updated[index] = { ...updated[index], [field]: value };
    setCampers(updated);
  };

  const copyFromFirst = (index) => {
    const first = campers[0];
    const updated = [...campers];
    updated[index] = {
      ...updated[index],
      address: first.address,
      city: first.city,
      postalCode: first.postalCode,
      emergencyContactName: first.emergencyContactName,
      emergencyContactPhone: first.emergencyContactPhone
    };
    setCampers(updated);
  };

  const handleContinue = () => {
    updateData({ campers });
    nextStep();
  };

  const isValid = campers.every(c => 
    c.address && c.city && c.postalCode && c.emergencyContactName && c.emergencyContactPhone
  );

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Emergency Contacts</h1>
        <p className="text-gray-500">Safety information for each camper</p>
      </div>

      <div className="space-y-6">
        {campers.map((camper, index) => (
          <Card key={camper.id} className="border-0 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-slate-100 py-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">
                  {camper.firstName} {camper.lastName}
                </CardTitle>
                {index > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-green-600 hover:text-green-700"
                    onClick={() => copyFromFirst(index)}
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copy from {campers[0].firstName}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Address */}
              <div className="space-y-4">
                <Label className="text-sm font-semibold text-gray-700">Home Address</Label>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-3 sm:col-span-2 space-y-2">
                    <Label className="text-xs text-gray-500">Street Address *</Label>
                    <Input
                      placeholder="123 Main Street"
                      value={camper.address || ''}
                      onChange={(e) => updateCamper(index, 'address', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">City *</Label>
                    <Input
                      placeholder="City"
                      value={camper.city || ''}
                      onChange={(e) => updateCamper(index, 'city', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Postal Code *</Label>
                    <Input
                      placeholder="A1A 1A1"
                      value={camper.postalCode || ''}
                      onChange={(e) => updateCamper(index, 'postalCode', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="space-y-4 border-t pt-4">
                <Label className="text-sm font-semibold text-gray-700">Emergency Contact</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Contact Name *</Label>
                    <Input
                      placeholder="Full name"
                      value={camper.emergencyContactName || ''}
                      onChange={(e) => updateCamper(index, 'emergencyContactName', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Contact Phone *</Label>
                    <Input
                      placeholder="(555) 123-4567"
                      value={camper.emergencyContactPhone || ''}
                      onChange={(e) => updateCamper(index, 'emergencyContactPhone', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex gap-2">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-700">
              This information is used for safety purposes and will only be contacted in case of emergency.
            </p>
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <Button
            variant="outline"
            className="flex-1 h-12"
            onClick={prevStep}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <Button
            className="flex-1 h-12 bg-green-600 hover:bg-green-700 text-white"
            onClick={handleContinue}
            disabled={!isValid}
          >
            Next: Select Programs
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}