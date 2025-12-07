import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useRegistration } from './RegistrationContext';
import { ArrowRight, ArrowLeft, Copy, AlertCircle, Heart } from 'lucide-react';

export default function Step3SafetyMedical() {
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
      emergencyContactName: first.emergencyContactName,
      emergencyContactPhone: first.emergencyContactPhone,
      allergies: first.allergies,
      medications: first.medications,
      medicalConditions: first.medicalConditions,
      dietaryRestrictions: first.dietaryRestrictions
    };
    setCampers(updated);
  };

  const handleContinue = () => {
    updateData({ campers });
    nextStep();
  };

  const isValid = campers.every(c => 
    c.emergencyContactName && c.emergencyContactPhone
  );

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Safety & Medical Information</h1>
        <p className="text-gray-500">Emergency contacts and health details for camp safety</p>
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
            <CardContent className="p-6 space-y-6">
              {/* Emergency Contact */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <Label className="text-sm font-semibold text-gray-700">Emergency Contact</Label>
                </div>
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

              {/* Medical Information */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-green-600" />
                  <Label className="text-sm font-semibold text-gray-700">Medical Information (Optional)</Label>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Allergies</Label>
                    <Textarea
                      placeholder="List any allergies (food, environmental, medication)..."
                      value={camper.allergies || ''}
                      onChange={(e) => updateCamper(index, 'allergies', e.target.value)}
                      className="h-20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Current Medications</Label>
                    <Textarea
                      placeholder="List any medications and dosages..."
                      value={camper.medications || ''}
                      onChange={(e) => updateCamper(index, 'medications', e.target.value)}
                      className="h-20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Medical Conditions</Label>
                    <Textarea
                      placeholder="Any medical conditions staff should be aware of..."
                      value={camper.medicalConditions || ''}
                      onChange={(e) => updateCamper(index, 'medicalConditions', e.target.value)}
                      className="h-20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Dietary Restrictions</Label>
                    <Input
                      placeholder="e.g., Vegetarian, Gluten-free, Nut-free"
                      value={camper.dietaryRestrictions || ''}
                      onChange={(e) => updateCamper(index, 'dietaryRestrictions', e.target.value)}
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
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-1">Privacy & Security</p>
              <p>This information is kept confidential and used only for camper safety and care. You can complete medical details later if needed.</p>
            </div>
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