import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRegistration } from './RegistrationContext';
import { Plus, Trash2, ArrowRight, ArrowLeft, AlertTriangle, Shield, Clock, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function Step5Medical() {
  const { registrationData, updateData, nextStep, prevStep } = useRegistration();
  const [camperData, setCamperData] = useState(() => {
    const initial = {};
    registrationData.campers.forEach(c => {
      initial[c.id] = {
        allergies: c.allergies || '',
        medicalNotes: c.medicalNotes || '',
        authorizedPickups: c.authorizedPickups || [{ name: '', phone: '', relation: '' }],
        skipped: registrationData.medicalSkipped?.[c.id] || false
      };
    });
    return initial;
  });
  const [activeCamperIndex, setActiveCamperIndex] = useState(0);

  const campers = registrationData.campers;
  const activeCamper = campers[activeCamperIndex];
  const activeData = camperData[activeCamper?.id] || {};

  const updateCamperData = (field, value) => {
    setCamperData({
      ...camperData,
      [activeCamper.id]: {
        ...camperData[activeCamper.id],
        [field]: value
      }
    });
  };

  const addPickup = () => {
    updateCamperData('authorizedPickups', [
      ...activeData.authorizedPickups,
      { name: '', phone: '', relation: '' }
    ]);
  };

  const removePickup = (index) => {
    if (activeData.authorizedPickups.length > 1) {
      updateCamperData(
        'authorizedPickups',
        activeData.authorizedPickups.filter((_, i) => i !== index)
      );
    }
  };

  const updatePickup = (index, field, value) => {
    const updated = [...activeData.authorizedPickups];
    updated[index] = { ...updated[index], [field]: value };
    updateCamperData('authorizedPickups', updated);
  };

  const toggleSkip = () => {
    updateCamperData('skipped', !activeData.skipped);
  };

  const handleContinue = () => {
    // Update campers with medical data
    const updatedCampers = campers.map(c => ({
      ...c,
      allergies: camperData[c.id].allergies,
      medicalNotes: camperData[c.id].medicalNotes,
      authorizedPickups: camperData[c.id].authorizedPickups,
      medicalFormComplete: !camperData[c.id].skipped
    }));

    const medicalSkipped = {};
    Object.entries(camperData).forEach(([id, data]) => {
      medicalSkipped[id] = data.skipped;
    });

    updateData({ 
      campers: updatedCampers,
      medicalSkipped 
    });
    nextStep();
  };

  // Validate authorized pickups (mandatory)
  const hasValidPickups = Object.values(camperData).every(data =>
    data.authorizedPickups.some(p => p.name && p.phone && p.relation)
  );

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Medical & Safety</h1>
        <p className="text-gray-500">Help us keep your campers safe and healthy</p>
      </div>

      {/* Camper Tabs */}
      {campers.length > 1 && (
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {campers.map((camper, index) => (
            <Button
              key={camper.id}
              variant={activeCamperIndex === index ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-shrink-0",
                activeCamperIndex === index && "bg-slate-800"
              )}
              onClick={() => setActiveCamperIndex(index)}
            >
              {camper.firstName || `Camper ${index + 1}`}
            </Button>
          ))}
        </div>
      )}

      <div className="space-y-6">
        {/* Skip Option */}
        <Card className={cn(
          "border-2 transition-all cursor-pointer",
          activeData.skipped 
            ? "border-amber-400 bg-amber-50" 
            : "border-gray-200 hover:border-gray-300"
        )}
          onClick={toggleSkip}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded-full",
                  activeData.skipped ? "bg-amber-200" : "bg-gray-100"
                )}>
                  <Clock className={cn(
                    "w-5 h-5",
                    activeData.skipped ? "text-amber-700" : "text-gray-500"
                  )} />
                </div>
                <div>
                  <p className="font-medium">Skip Medical Form for Now</p>
                  <p className="text-sm text-gray-500">
                    You can complete this later from your dashboard
                  </p>
                </div>
              </div>
              <div className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                activeData.skipped ? "border-amber-500 bg-amber-500" : "border-gray-300"
              )}>
                {activeData.skipped && <div className="w-2 h-2 bg-white rounded-full" />}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Medical Info (conditionally shown) */}
        <AnimatePresence>
          {!activeData.skipped && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-0 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-rose-50 to-orange-50 py-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-500" />
                    Medical Information for {activeCamper.firstName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Allergies</Label>
                    <Textarea
                      placeholder="List any food, environmental, or medication allergies..."
                      value={activeData.allergies}
                      onChange={(e) => updateCamperData('allergies', e.target.value)}
                      className="h-24"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Medical Notes / Requirements</Label>
                    <Textarea
                      placeholder="Any medications, conditions, or special requirements we should know about..."
                      value={activeData.medicalNotes}
                      onChange={(e) => updateCamperData('medicalNotes', e.target.value)}
                      className="h-24"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Authorized Pickups (MANDATORY) */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 py-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              Authorized Pickup List
              <span className="text-red-500 text-sm font-normal ml-2">(Required)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500 mb-4">
              Only these people will be allowed to pick up {activeCamper.firstName}. 
              Please ensure phone numbers are correct.
            </p>

            <div className="space-y-4">
              {activeData.authorizedPickups?.map((pickup, index) => (
                <div key={index} className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                  <div className="flex-1 grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs text-gray-500">Name *</Label>
                      <Input
                        placeholder="Full name"
                        value={pickup.name}
                        onChange={(e) => updatePickup(index, 'name', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Phone *</Label>
                      <Input
                        placeholder="(555) 123-4567"
                        value={pickup.phone}
                        onChange={(e) => updatePickup(index, 'phone', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Relation *</Label>
                      <Input
                        placeholder="e.g., Grandmother"
                        value={pickup.relation}
                        onChange={(e) => updatePickup(index, 'relation', e.target.value)}
                      />
                    </div>
                  </div>
                  {activeData.authorizedPickups.length > 1 && (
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
            </div>

            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={addPickup}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Another Person
            </Button>
          </CardContent>
        </Card>

        {/* Navigation */}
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
            className="flex-1 h-12 bg-orange-500 hover:bg-orange-600 text-white"
            onClick={handleContinue}
            disabled={!hasValidPickups}
          >
            Continue to Checkout
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}