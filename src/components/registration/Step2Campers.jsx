import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRegistration } from './RegistrationContext';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, ArrowRight, ArrowLeft, Upload, User, Copy, Camera, Heart } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'framer-motion';

export default function Step2Campers() {
  const { registrationData, updateData, nextStep, prevStep } = useRegistration();
  const [campers, setCampers] = useState(
    registrationData.campers.length > 0 
      ? registrationData.campers 
      : [createEmptyCamper()]
  );
  const [uploading, setUploading] = useState({});

  function createEmptyCamper() {
    return {
      id: Date.now().toString(),
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      grade: '',
      gender: '',
      photoUrl: '',
      interests: '',
      address: '',
      city: '',
      postalCode: '',
      emergencyContactName: '',
      emergencyContactPhone: ''
    };
  }

  const addCamper = () => {
    setCampers([...campers, createEmptyCamper()]);
  };

  const removeCamper = (index) => {
    if (campers.length > 1) {
      setCampers(campers.filter((_, i) => i !== index));
    }
  };

  const updateCamper = (index, field, value) => {
    const updated = [...campers];
    updated[index] = { ...updated[index], [field]: value };
    setCampers(updated);
  };

  const copyFromSibling = (targetIndex, sourceIndex) => {
    const source = campers[sourceIndex];
    const updated = [...campers];
    updated[targetIndex] = {
      ...updated[targetIndex],
      address: source.address,
      city: source.city,
      postalCode: source.postalCode,
      emergencyContactName: source.emergencyContactName,
      emergencyContactPhone: source.emergencyContactPhone
    };
    setCampers(updated);
  };

  const handlePhotoUpload = async (index, file) => {
    if (!file) return;
    setUploading({ ...uploading, [index]: true });
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      updateCamper(index, 'photoUrl', file_url);
    } catch (error) {
      console.error('Upload failed:', error);
    }
    setUploading({ ...uploading, [index]: false });
  };

  const handleContinue = () => {
    updateData({ campers });
    nextStep();
  };

  const isValid = campers.every(c => 
    c.firstName && c.lastName && c.dateOfBirth && c.photoUrl
  );

  const grades = ['Pre-K', 'Kindergarten', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Add Your Campers</h1>
        <p className="text-gray-500">Tell us about the children attending camp this summer</p>
      </div>

      <div className="space-y-6">
        <AnimatePresence>
          {campers.map((camper, index) => (
            <motion.div
              key={camper.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-0 shadow-lg overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-slate-50 to-slate-100 py-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <User className="w-5 h-5 text-slate-500" />
                      Camper {index + 1}
                    </CardTitle>
                    {campers.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => removeCamper(index)}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Remove
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Photo Upload */}
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0">
                      <Label className="text-sm font-medium mb-2 block">Photo *</Label>
                      <div 
                        className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50 cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-colors overflow-hidden"
                        onClick={() => document.getElementById(`photo-${index}`).click()}
                      >
                        {camper.photoUrl ? (
                          <img src={camper.photoUrl} alt="Camper" className="w-full h-full object-cover" />
                        ) : uploading[index] ? (
                          <div className="animate-pulse text-gray-400">...</div>
                        ) : (
                          <Camera className="w-8 h-8 text-gray-300" />
                        )}
                      </div>
                      <input
                        id={`photo-${index}`}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(index, e.target.files[0])}
                      />
                      <p className="text-xs text-gray-400 mt-1 text-center">Required</p>
                    </div>

                    <div className="flex-1 grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">First Name *</Label>
                        <Input
                          placeholder="First name"
                          value={camper.firstName}
                          onChange={(e) => updateCamper(index, 'firstName', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Last Name *</Label>
                        <Input
                          placeholder="Last name"
                          value={camper.lastName}
                          onChange={(e) => updateCamper(index, 'lastName', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Date of Birth *</Label>
                      <Input
                        type="date"
                        value={camper.dateOfBirth}
                        onChange={(e) => updateCamper(index, 'dateOfBirth', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Grade</Label>
                      <Select
                        value={camper.grade}
                        onValueChange={(v) => updateCamper(index, 'grade', v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {grades.map(g => (
                            <SelectItem key={g} value={g}>{g}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Gender</Label>
                      <Select
                        value={camper.gender}
                        onValueChange={(v) => updateCamper(index, 'gender', v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Interests */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <Heart className="w-4 h-4 text-orange-500" />
                      Interests & Activities (Optional)
                    </Label>
                    <Textarea
                      placeholder="e.g., Swimming, arts & crafts, sports, science, music..."
                      value={camper.interests}
                      onChange={(e) => updateCamper(index, 'interests', e.target.value)}
                      className="h-20"
                    />
                    <p className="text-xs text-gray-400">
                      Help us recommend the best sessions for your camper
                    </p>
                  </div>

                  {/* Address & Emergency - Collapsible feel */}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <Label className="text-sm font-medium text-gray-700">Address & Emergency Contact</Label>
                      {index > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-orange-600 hover:text-orange-700"
                          onClick={() => copyFromSibling(index, 0)}
                        >
                          <Copy className="w-4 h-4 mr-1" />
                          Copy from {campers[0].firstName || 'Sibling'}
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="col-span-3 sm:col-span-1 space-y-2">
                        <Label className="text-xs text-gray-500">Street Address</Label>
                        <Input
                          placeholder="123 Main St"
                          value={camper.address}
                          onChange={(e) => updateCamper(index, 'address', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">City</Label>
                        <Input
                          placeholder="City"
                          value={camper.city}
                          onChange={(e) => updateCamper(index, 'city', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Postal Code</Label>
                        <Input
                          placeholder="A1A 1A1"
                          value={camper.postalCode}
                          onChange={(e) => updateCamper(index, 'postalCode', e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Emergency Contact Name</Label>
                        <Input
                          placeholder="Contact name"
                          value={camper.emergencyContactName}
                          onChange={(e) => updateCamper(index, 'emergencyContactName', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Emergency Contact Phone</Label>
                        <Input
                          placeholder="(555) 123-4567"
                          value={camper.emergencyContactPhone}
                          onChange={(e) => updateCamper(index, 'emergencyContactPhone', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        <Button
          variant="outline"
          className="w-full border-dashed border-2 h-14 text-gray-500 hover:text-orange-600 hover:border-orange-400"
          onClick={addCamper}
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Another Child
        </Button>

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
            disabled={!isValid}
          >
            Continue
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}