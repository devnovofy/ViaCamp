import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useRegistration } from './RegistrationContext';
import { Plus, Trash2, ArrowRight, ArrowLeft, AlertTriangle, Shield, Clock, UserCheck, Pill, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { base44 } from '@/api/base44Client';

export default function Step5Medical() {
  const { registrationData, updateData, nextStep, prevStep } = useRegistration();
  const [camperData, setCamperData] = useState(() => {
    const initial = {};
    registrationData.campers.forEach(c => {
      initial[c.id] = {
        medicalConditions: c.medicalConditions || [],
        foodAllergies: c.foodAllergies || [],
        environmentalAllergies: c.environmentalAllergies || [],
        medicationAllergies: c.medicationAllergies || [],
        medications: c.medications || [],
        emergencyContacts: c.emergencyContacts || [{ name: '', relationship: '', phone: '', is_primary: true }],
        doctorName: c.doctorName || '',
        doctorPhone: c.doctorPhone || '',
        doctorClinic: c.doctorClinic || '',
        insuranceProvider: c.insuranceProvider || '',
        insurancePolicy: c.insurancePolicy || '',
        insuranceGroup: c.insuranceGroup || '',
        dietaryRestrictions: c.dietaryRestrictions || [],
        specialNeeds: c.specialNeeds || '',
        immunizationsCurrent: c.immunizationsCurrent || false,
        consentToTreat: c.consentToTreat || false,
        lastTetanusDate: c.lastTetanusDate || '',
        additionalNotes: c.additionalNotes || '',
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

  const handleContinue = async () => {
    // Update campers with medical data
    const updatedCampers = campers.map(c => ({
      ...c,
      ...camperData[c.id],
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

        {/* Comprehensive Health Form */}
        <AnimatePresence>
          {!activeData.skipped && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4"
            >
              {/* Allergies */}
              <Card className="border-0 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-red-50 to-rose-50 py-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                    Allergies
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-2">
                    <Label>Food Allergies</Label>
                    <Textarea
                      placeholder="e.g., Peanuts, Tree nuts, Dairy, Eggs..."
                      value={activeData.foodAllergies.join(', ')}
                      onChange={(e) => updateCamperData('foodAllergies', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                      className="h-20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Environmental Allergies</Label>
                    <Textarea
                      placeholder="e.g., Pollen, Bee stings, Poison ivy..."
                      value={activeData.environmentalAllergies.join(', ')}
                      onChange={(e) => updateCamperData('environmentalAllergies', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                      className="h-20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Medication Allergies</Label>
                    <Textarea
                      placeholder="e.g., Penicillin, Aspirin..."
                      value={activeData.medicationAllergies.join(', ')}
                      onChange={(e) => updateCamperData('medicationAllergies', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                      className="h-20"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Medical Conditions */}
              <Card className="border-0 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 py-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-500" />
                    Medical Conditions
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-2">
                  <Textarea
                    placeholder="e.g., Asthma, Diabetes, Epilepsy... (comma separated)"
                    value={activeData.medicalConditions.join(', ')}
                    onChange={(e) => updateCamperData('medicalConditions', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                    className="h-20"
                  />
                </CardContent>
              </Card>

              {/* Medications */}
              <Card className="border-0 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 py-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Pill className="w-5 h-5 text-blue-500" />
                    Current Medications
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  {activeData.medications.map((med, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-3 mb-3 p-3 bg-gray-50 rounded">
                      <Input placeholder="Medication name" value={med.name || ''} 
                        onChange={(e) => {
                          const meds = [...activeData.medications];
                          meds[idx] = { ...meds[idx], name: e.target.value };
                          updateCamperData('medications', meds);
                        }} />
                      <Input placeholder="Dosage" value={med.dosage || ''} 
                        onChange={(e) => {
                          const meds = [...activeData.medications];
                          meds[idx] = { ...meds[idx], dosage: e.target.value };
                          updateCamperData('medications', meds);
                        }} />
                      <Input placeholder="Frequency" value={med.frequency || ''} 
                        onChange={(e) => {
                          const meds = [...activeData.medications];
                          meds[idx] = { ...meds[idx], frequency: e.target.value };
                          updateCamperData('medications', meds);
                        }} />
                      <div className="flex gap-2">
                        <Input placeholder="Instructions" value={med.instructions || ''} 
                          onChange={(e) => {
                            const meds = [...activeData.medications];
                            meds[idx] = { ...meds[idx], instructions: e.target.value };
                            updateCamperData('medications', meds);
                          }} className="flex-1" />
                        <Button variant="ghost" size="icon" onClick={() => {
                          updateCamperData('medications', activeData.medications.filter((_, i) => i !== idx));
                        }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => 
                    updateCamperData('medications', [...activeData.medications, { name: '', dosage: '', frequency: '', instructions: '' }])
                  }>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Medication
                  </Button>
                </CardContent>
              </Card>

              {/* Emergency Contacts */}
              <Card className="border-0 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 py-4">
                  <CardTitle className="text-lg">Emergency Contacts</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  {activeData.emergencyContacts.map((contact, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-3 mb-3 p-3 bg-gray-50 rounded">
                      <Input placeholder="Name" value={contact.name || ''} 
                        onChange={(e) => {
                          const contacts = [...activeData.emergencyContacts];
                          contacts[idx] = { ...contacts[idx], name: e.target.value };
                          updateCamperData('emergencyContacts', contacts);
                        }} />
                      <Input placeholder="Relationship" value={contact.relationship || ''} 
                        onChange={(e) => {
                          const contacts = [...activeData.emergencyContacts];
                          contacts[idx] = { ...contacts[idx], relationship: e.target.value };
                          updateCamperData('emergencyContacts', contacts);
                        }} />
                      <div className="flex gap-2">
                        <Input placeholder="Phone" value={contact.phone || ''} 
                          onChange={(e) => {
                            const contacts = [...activeData.emergencyContacts];
                            contacts[idx] = { ...contacts[idx], phone: e.target.value };
                            updateCamperData('emergencyContacts', contacts);
                          }} className="flex-1" />
                        {activeData.emergencyContacts.length > 1 && (
                          <Button variant="ghost" size="icon" onClick={() => {
                            updateCamperData('emergencyContacts', activeData.emergencyContacts.filter((_, i) => i !== idx));
                          }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => 
                    updateCamperData('emergencyContacts', [...activeData.emergencyContacts, { name: '', relationship: '', phone: '', is_primary: false }])
                  }>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Contact
                  </Button>
                </CardContent>
              </Card>

              {/* Doctor & Insurance */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="border-0 shadow-lg">
                  <CardHeader className="py-4">
                    <CardTitle className="text-base">Family Doctor</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Input placeholder="Doctor name" value={activeData.doctorName} 
                      onChange={(e) => updateCamperData('doctorName', e.target.value)} />
                    <Input placeholder="Clinic name" value={activeData.doctorClinic} 
                      onChange={(e) => updateCamperData('doctorClinic', e.target.value)} />
                    <Input placeholder="Phone" value={activeData.doctorPhone} 
                      onChange={(e) => updateCamperData('doctorPhone', e.target.value)} />
                  </CardContent>
                </Card>
                <Card className="border-0 shadow-lg">
                  <CardHeader className="py-4">
                    <CardTitle className="text-base">Insurance</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Input placeholder="Provider" value={activeData.insuranceProvider} 
                      onChange={(e) => updateCamperData('insuranceProvider', e.target.value)} />
                    <Input placeholder="Policy number" value={activeData.insurancePolicy} 
                      onChange={(e) => updateCamperData('insurancePolicy', e.target.value)} />
                    <Input placeholder="Group number" value={activeData.insuranceGroup} 
                      onChange={(e) => updateCamperData('insuranceGroup', e.target.value)} />
                  </CardContent>
                </Card>
              </div>

              {/* Additional Info */}
              <Card className="border-0 shadow-lg">
                <CardHeader className="py-4">
                  <CardTitle className="text-base">Additional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Dietary Restrictions</Label>
                    <Textarea placeholder="e.g., Vegetarian, Gluten-free..."
                      value={activeData.dietaryRestrictions.join(', ')}
                      onChange={(e) => updateCamperData('dietaryRestrictions', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Special Needs / Accommodations</Label>
                    <Textarea placeholder="Any special needs or accommodations..."
                      value={activeData.specialNeeds}
                      onChange={(e) => updateCamperData('specialNeeds', e.target.value)}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Checkbox checked={activeData.immunizationsCurrent}
                        onCheckedChange={(checked) => updateCamperData('immunizationsCurrent', checked)} />
                      <Label>Immunizations are up to date</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox checked={activeData.consentToTreat}
                        onCheckedChange={(checked) => updateCamperData('consentToTreat', checked)} />
                      <Label>I give consent to treat in case of emergency</Label>
                    </div>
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