import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { 
  ArrowRight, ArrowLeft, Users, Calendar, ShoppingBag, 
  Heart, DollarSign, AlertTriangle, CheckCircle2 
} from 'lucide-react';

const STEPS = ['Campers', 'Sessions', 'Merchandise', 'Medical', 'Payment'];

export default function AdminRegistrationDialog({ client, open, onClose }) {
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [registrationData, setRegistrationData] = useState({
    parent_email: client?.email || '',
    campers: [],
    selectedSessions: {},
    selectedMerchandise: [],
    medicalInfo: {},
    overrideCapacity: false,
    paymentMethod: 'cash',
    paymentNotes: ''
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: programs = [] } = useQuery({
    queryKey: ['programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: merchandise = [] } = useQuery({
    queryKey: ['merchandise'],
    queryFn: () => base44.entities.Merchandise.list()
  });

  const { data: existingCampers = [] } = useQuery({
    queryKey: ['campers', client?.email],
    queryFn: () => base44.entities.Camper.filter({ parent_email: client?.email }),
    enabled: !!client?.email
  });

  useEffect(() => {
    if (open && client) {
      setRegistrationData(prev => ({ ...prev, parent_email: client.email }));
    }
  }, [open, client]);

  const createRegistrationMutation = useMutation({
    mutationFn: async (data) => {
      const createdCampers = [];
      
      // Create campers
      for (let i = 0; i < data.campers.length; i++) {
        const camperData = {
          ...data.campers[i],
          parent_email: data.parent_email
        };
        const newCamper = await base44.entities.Camper.create(camperData);
        createdCampers.push({ camper: newCamper, index: i });
      }

      // Create registrations and update enrollments
      const registrationPromises = [];
      for (const { camper, index } of createdCampers) {
        const sessionIds = data.selectedSessions[index] || [];
        for (const sessionId of sessionIds) {
          const session = sessions.find(s => s.id === sessionId);
          
          registrationPromises.push(
            base44.entities.Registration.create({
              camper_id: camper.id,
              session_id: sessionId,
              parent_email: data.parent_email,
              status: 'confirmed',
              pickup_pin: Math.floor(1000 + Math.random() * 9000).toString()
            }).then(() => {
              // Update session enrollment
              return base44.entities.CampSession.update(sessionId, {
                enrolled_count: (session.enrolled_count || 0) + 1
              });
            })
          );
        }
      }

      await Promise.all(registrationPromises);

      // Calculate total
      let total = 0;
      Object.values(data.selectedSessions).forEach(sessionIds => {
        sessionIds.forEach(id => {
          const session = sessions.find(s => s.id === id);
          if (session) total += session.price;
        });
      });
      data.selectedMerchandise.forEach(item => {
        total += item.price * item.quantity;
      });

      // Create order
      const paymentStatus = data.paymentMethod === 'paid' ? 'paid' : 'pending';
      await base44.entities.Order.create({
        parent_email: data.parent_email,
        items: [],
        total,
        payment_status: paymentStatus,
        waivers_signed: true
      });

      // Create payment record
      await base44.entities.Payment.create({
        parent_email: data.parent_email,
        amount: total,
        status: data.paymentMethod === 'paid' ? 'completed' : 'pending_approval',
        method: data.paymentMethod,
        notes: data.paymentNotes || 'Admin-created registration'
      });

      // Create health records if medical info provided
      for (const { camper, index } of createdCampers) {
        const camperMedical = data.medicalInfo[index];
        if (camperMedical && (camperMedical.allergies?.food?.length > 0 || camperMedical.medical_conditions?.length > 0 || camperMedical.consent_to_treat)) {
          await base44.entities.HealthRecord.create({
            camper_id: camper.id,
            parent_email: data.parent_email,
            allergies: camperMedical.allergies || {},
            medical_conditions: camperMedical.medical_conditions || [],
            medications: camperMedical.medications || [],
            emergency_contacts: camperMedical.emergency_contacts || [],
            doctor_info: camperMedical.doctor_info || {},
            insurance_info: camperMedical.insurance_info || {},
            dietary_restrictions: camperMedical.dietary_restrictions || [],
            special_needs: camperMedical.special_needs || '',
            consent_to_treat: camperMedical.consent_to_treat || false,
            form_completed: true
          });
          
          // Update camper medical status
          await base44.entities.Camper.update(camper.id, {
            medical_form_complete: true
          });
        }
      }

      return { success: true };
    },
    onSuccess: () => {
      toast.success('Registration created successfully');
      queryClient.invalidateQueries();
      onClose();
      resetForm();
    },
    onError: (error) => {
      toast.error('Failed to create registration');
      console.error(error);
    }
  });

  const resetForm = () => {
    setCurrentStep(0);
    setRegistrationData({
      parent_email: client?.email || '',
      campers: [],
      selectedSessions: {},
      selectedMerchandise: [],
      medicalInfo: {},
      overrideCapacity: false,
      paymentMethod: 'cash',
      paymentNotes: ''
    });
  };

  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    createRegistrationMutation.mutate(registrationData);
  };

  if (!client) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Registration for {client.email}</DialogTitle>
          <div className="flex items-center gap-2 mt-4">
            {STEPS.map((step, index) => (
              <React.Fragment key={step}>
                <div className={`flex items-center gap-2 ${index <= currentStep ? 'text-orange-600' : 'text-gray-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                    index <= currentStep ? 'border-orange-600 bg-orange-50' : 'border-gray-300'
                  }`}>
                    {index < currentStep ? <CheckCircle2 className="w-5 h-5" /> : index + 1}
                  </div>
                  <span className="text-sm font-medium">{step}</span>
                </div>
                {index < STEPS.length - 1 && (
                  <div className={`h-0.5 w-12 ${index < currentStep ? 'bg-orange-600' : 'bg-gray-300'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </DialogHeader>

        <div className="py-6">
          {/* Step 0: Campers */}
          {currentStep === 0 && (
            <CampersStep
              data={registrationData}
              existingCampers={existingCampers}
              onChange={(campers) => setRegistrationData({ ...registrationData, campers })}
            />
          )}

          {/* Step 1: Sessions */}
          {currentStep === 1 && (
            <SessionsStep
              data={registrationData}
              sessions={sessions}
              locations={locations}
              programs={programs}
              onChange={(selectedSessions, overrideCapacity) => 
                setRegistrationData({ ...registrationData, selectedSessions, overrideCapacity })
              }
            />
          )}

          {/* Step 2: Merchandise */}
          {currentStep === 2 && (
            <MerchandiseStep
              data={registrationData}
              merchandise={merchandise}
              onChange={(selectedMerchandise) => 
                setRegistrationData({ ...registrationData, selectedMerchandise })
              }
            />
          )}

          {/* Step 3: Medical */}
          {currentStep === 3 && (
            <MedicalStep
              data={registrationData}
              onChange={(medicalInfo) => 
                setRegistrationData({ ...registrationData, medicalInfo })
              }
            />
          )}

          {/* Step 4: Payment */}
          {currentStep === 4 && (
            <PaymentStep
              data={registrationData}
              sessions={sessions}
              merchandise={merchandise}
              onChange={(paymentMethod, paymentNotes) => 
                setRegistrationData({ ...registrationData, paymentMethod, paymentNotes })
              }
            />
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          
          {currentStep < STEPS.length - 1 ? (
            <Button
              onClick={nextStep}
              disabled={
                (currentStep === 0 && registrationData.campers.length === 0) ||
                (currentStep === 1 && Object.values(registrationData.selectedSessions).every(arr => arr.length === 0))
              }
              className="bg-orange-500 hover:bg-orange-600"
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleComplete}
              disabled={createRegistrationMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {createRegistrationMutation.isPending ? 'Creating...' : 'Complete Registration'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Step Components
function CampersStep({ data, existingCampers, onChange }) {
  const [campers, setCampers] = useState(data.campers.length > 0 ? data.campers : [{ first_name: '', last_name: '', date_of_birth: '', grade: '', gender: 'male' }]);

  useEffect(() => {
    onChange(campers);
  }, [campers]);

  const addCamper = () => {
    setCampers([...campers, { first_name: '', last_name: '', date_of_birth: '', grade: '', gender: 'male' }]);
  };

  const updateCamper = (index, field, value) => {
    const updated = [...campers];
    updated[index] = { ...updated[index], [field]: value };
    setCampers(updated);
  };

  const removeCamper = (index) => {
    setCampers(campers.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Camper Information</h3>
      
      {existingCampers.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <p className="text-sm text-blue-800 mb-2">Existing Campers:</p>
            <div className="space-y-1">
              {existingCampers.map(camper => (
                <div key={camper.id} className="text-sm text-blue-700">
                  • {camper.first_name} {camper.last_name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {campers.map((camper, index) => (
        <Card key={index}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium">Camper {index + 1}</h4>
              {campers.length > 1 && (
                <Button variant="ghost" size="sm" onClick={() => removeCamper(index)}>
                  Remove
                </Button>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>First Name *</Label>
                <Input
                  value={camper.first_name}
                  onChange={(e) => updateCamper(index, 'first_name', e.target.value)}
                  placeholder="First name"
                />
              </div>
              <div>
                <Label>Last Name *</Label>
                <Input
                  value={camper.last_name}
                  onChange={(e) => updateCamper(index, 'last_name', e.target.value)}
                  placeholder="Last name"
                />
              </div>
              <div>
                <Label>Date of Birth *</Label>
                <Input
                  type="date"
                  value={camper.date_of_birth}
                  onChange={(e) => updateCamper(index, 'date_of_birth', e.target.value)}
                />
              </div>
              <div>
                <Label>Grade</Label>
                <Input
                  value={camper.grade}
                  onChange={(e) => updateCamper(index, 'grade', e.target.value)}
                  placeholder="e.g., 5th"
                />
              </div>
              <div>
                <Label>Gender</Label>
                <Select
                  value={camper.gender}
                  onValueChange={(v) => updateCamper(index, 'gender', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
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
          </CardContent>
        </Card>
      ))}

      <Button onClick={addCamper} variant="outline" className="w-full">
        <Users className="w-4 h-4 mr-2" />
        Add Another Camper
      </Button>
    </div>
  );
}

function SessionsStep({ data, sessions, locations, programs, onChange }) {
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedSessions, setSelectedSessions] = useState(data.selectedSessions);
  const [overrideCapacity, setOverrideCapacity] = useState(data.overrideCapacity);

  useEffect(() => {
    onChange(selectedSessions, overrideCapacity);
  }, [selectedSessions, overrideCapacity]);

  const filteredSessions = sessions.filter(s => {
    if (!selectedLocation) return true;
    const program = programs.find(p => p.id === s.program_id);
    return program?.location_id === selectedLocation;
  });

  const toggleSession = (camperId, sessionId) => {
    const camperSessions = selectedSessions[camperId] || [];
    if (camperSessions.includes(sessionId)) {
      setSelectedSessions({
        ...selectedSessions,
        [camperId]: camperSessions.filter(id => id !== sessionId)
      });
    } else {
      setSelectedSessions({
        ...selectedSessions,
        [camperId]: [...camperSessions, sessionId]
      });
    }
  };

  const hasCapacityIssue = filteredSessions.some(s => {
    const isSelected = Object.values(selectedSessions).some(arr => arr.includes(s.id));
    return isSelected && s.enrolled_count >= s.capacity;
  });

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Select Sessions</h3>

      <div>
        <Label>Filter by Location</Label>
        <Select value={selectedLocation} onValueChange={setSelectedLocation}>
          <SelectTrigger>
            <SelectValue placeholder="All Locations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={null}>All Locations</SelectItem>
            {locations.map(loc => (
              <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {data.campers.map((camper, camperIndex) => (
        <Card key={camperIndex}>
          <CardContent className="p-4">
            <h4 className="font-medium mb-3">{camper.first_name} {camper.last_name}</h4>
            <div className="grid grid-cols-2 gap-3">
              {filteredSessions.map(session => {
                const isSelected = (selectedSessions[camperIndex] || []).includes(session.id);
                const isFull = session.enrolled_count >= session.capacity;
                
                return (
                  <div
                    key={session.id}
                    className={`border rounded-lg p-3 cursor-pointer transition ${
                      isSelected ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => toggleSession(camperIndex, session.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-sm">{session.name}</p>
                        <p className="text-xs text-gray-500">${session.price}</p>
                      </div>
                      <Checkbox checked={isSelected} />
                    </div>
                    {isFull && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-red-600">
                        <AlertTriangle className="w-3 h-3" />
                        Full
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}

      {hasCapacityIssue && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={overrideCapacity}
                onCheckedChange={setOverrideCapacity}
              />
              <span className="text-sm font-medium">Override capacity limits</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MerchandiseStep({ data, merchandise, onChange }) {
  const [selectedItems, setSelectedItems] = useState(data.selectedMerchandise);

  useEffect(() => {
    onChange(selectedItems);
  }, [selectedItems]);

  const addItem = (item) => {
    const existing = selectedItems.find(i => i.id === item.id);
    if (existing) {
      setSelectedItems(selectedItems.map(i => 
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      ));
    } else {
      setSelectedItems([...selectedItems, { ...item, quantity: 1 }]);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Merchandise & Add-Ons (Optional)</h3>
      
      <div className="grid grid-cols-2 gap-4">
        {merchandise.map(item => (
          <Card key={item.id} className="cursor-pointer hover:border-orange-300" onClick={() => addItem(item)}>
            <CardContent className="p-4">
              <p className="font-medium">{item.name}</p>
              <p className="text-sm text-gray-500">${item.price}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedItems.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium mb-2">Selected Items</h4>
            {selectedItems.map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>{item.name} x{item.quantity}</span>
                <span>${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MedicalStep({ data, onChange }) {
  const [activeCamperIndex, setActiveCamperIndex] = useState(0);
  const [medicalInfo, setMedicalInfo] = useState(data.medicalInfo);
  
  const activeCamper = data.campers[activeCamperIndex];
  const camperMedical = medicalInfo[activeCamperIndex] || {
    allergies: { food: [], environmental: [], medication: [] },
    medical_conditions: [],
    medications: [],
    emergency_contacts: [{ name: '', phone: '', relationship: '', is_primary: true }],
    doctor_info: { name: '', phone: '', clinic: '' },
    insurance_info: { provider: '', policy_number: '', group_number: '' },
    dietary_restrictions: [],
    special_needs: '',
    consent_to_treat: false
  };

  useEffect(() => {
    onChange(medicalInfo);
  }, [medicalInfo]);

  const updateField = (field, value) => {
    setMedicalInfo({
      ...medicalInfo,
      [activeCamperIndex]: {
        ...camperMedical,
        [field]: value
      }
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Medical Information</h3>
      
      {data.campers.length > 1 && (
        <div className="flex gap-2">
          {data.campers.map((camper, index) => (
            <Button
              key={index}
              variant={activeCamperIndex === index ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCamperIndex(index)}
            >
              {camper.first_name}
            </Button>
          ))}
        </div>
      )}

      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-3">
          <p className="text-xs text-blue-800">
            Optional: Fill out medical forms now, or skip and parents can complete them later via their dashboard.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div>
          <Label>Allergies</Label>
          <Textarea
            placeholder="List any food, environmental, or medication allergies..."
            value={camperMedical.allergies.food?.join(', ') || ''}
            onChange={(e) => updateField('allergies', {
              ...camperMedical.allergies,
              food: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
            })}
            className="h-20"
          />
        </div>

        <div>
          <Label>Medical Conditions</Label>
          <Textarea
            placeholder="List any medical conditions (e.g., Asthma, Diabetes)..."
            value={camperMedical.medical_conditions?.join(', ') || ''}
            onChange={(e) => updateField('medical_conditions', 
              e.target.value.split(',').map(s => s.trim()).filter(Boolean)
            )}
            className="h-20"
          />
        </div>

        <div>
          <Label>Current Medications</Label>
          <Textarea
            placeholder="List medications and dosages..."
            value={camperMedical.medications?.map(m => `${m.name} - ${m.dosage}`).join(', ') || ''}
            onChange={(e) => {
              const meds = e.target.value.split(',').map(s => s.trim()).filter(Boolean).map(text => {
                const [name, dosage] = text.split('-').map(s => s.trim());
                return { name, dosage: dosage || '' };
              });
              updateField('medications', meds);
            }}
            className="h-20"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Emergency Contact Name</Label>
            <Input
              value={camperMedical.emergency_contacts?.[0]?.name || ''}
              onChange={(e) => updateField('emergency_contacts', [{
                ...camperMedical.emergency_contacts?.[0],
                name: e.target.value
              }])}
            />
          </div>
          <div>
            <Label>Emergency Contact Phone</Label>
            <Input
              value={camperMedical.emergency_contacts?.[0]?.phone || ''}
              onChange={(e) => updateField('emergency_contacts', [{
                ...camperMedical.emergency_contacts?.[0],
                phone: e.target.value
              }])}
            />
          </div>
        </div>

        <div>
          <Label>Special Needs / Accommodations</Label>
          <Textarea
            placeholder="Any special accommodations needed..."
            value={camperMedical.special_needs || ''}
            onChange={(e) => updateField('special_needs', e.target.value)}
            className="h-20"
          />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            checked={camperMedical.consent_to_treat}
            onCheckedChange={(checked) => updateField('consent_to_treat', checked)}
          />
          <Label>Consent to emergency medical treatment</Label>
        </div>
      </div>
    </div>
  );
}

function PaymentStep({ data, sessions, merchandise, onChange }) {
  const [paymentMethod, setPaymentMethod] = useState(data.paymentMethod || 'cash');
  const [paymentNotes, setPaymentNotes] = useState(data.paymentNotes || '');

  useEffect(() => {
    onChange(paymentMethod, paymentNotes);
  }, [paymentMethod, paymentNotes]);

  const calculateTotal = () => {
    let total = 0;
    Object.values(data.selectedSessions).forEach(sessionIds => {
      sessionIds.forEach(id => {
        const session = sessions.find(s => s.id === id);
        if (session) total += session.price;
      });
    });
    data.selectedMerchandise.forEach(item => {
      total += item.price * item.quantity;
    });
    return total;
  };

  const medicalCompletedCount = Object.keys(data.medicalInfo).filter(key => {
    const info = data.medicalInfo[key];
    return info && (info.allergies?.food?.length > 0 || info.medical_conditions?.length > 0 || info.consent_to_treat);
  }).length;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Payment & Review</h3>
      
      <Card>
        <CardContent className="p-4 space-y-3">
          <div>
            <p className="text-sm text-gray-500">Parent Email</p>
            <p className="font-medium">{data.parent_email}</p>
          </div>
          
          <div>
            <p className="text-sm text-gray-500">Campers</p>
            <div className="space-y-1">
              {data.campers.map((camper, i) => (
                <p key={i} className="font-medium">{camper.first_name} {camper.last_name}</p>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-500">Sessions Selected</p>
            <p className="font-medium">
              {Object.values(data.selectedSessions).reduce((sum, arr) => sum + arr.length, 0)} sessions
            </p>
          </div>

          {data.selectedMerchandise.length > 0 && (
            <div>
              <p className="text-sm text-gray-500">Merchandise</p>
              <p className="font-medium">{data.selectedMerchandise.length} items</p>
            </div>
          )}

          {medicalCompletedCount > 0 && (
            <div>
              <p className="text-sm text-gray-500">Medical Forms</p>
              <p className="font-medium text-emerald-600">{medicalCompletedCount} of {data.campers.length} completed</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-orange-600" />
              <span className="font-semibold text-orange-900">Total Amount</span>
            </div>
            <span className="text-2xl font-bold text-orange-900">${calculateTotal().toFixed(2)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div>
            <Label>Payment Method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="check">Check</SelectItem>
                <SelectItem value="card">Credit/Debit Card</SelectItem>
                <SelectItem value="transfer">Bank Transfer</SelectItem>
                <SelectItem value="paid">Mark as Paid</SelectItem>
                <SelectItem value="pending">Leave as Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Payment Notes</Label>
            <Textarea
              placeholder="Add notes about the payment (optional)..."
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              className="h-20"
            />
          </div>

          {paymentMethod === 'paid' && (
            <Card className="bg-emerald-50 border-emerald-200">
              <CardContent className="p-3">
                <p className="text-sm text-emerald-800">
                  ✓ Registration will be marked as fully paid
                </p>
              </CardContent>
            </Card>
          )}

          {paymentMethod === 'pending' && (
            <Card className="bg-amber-50 border-amber-200">
              <CardContent className="p-3">
                <p className="text-sm text-amber-800">
                  ⏱ Payment status will be "Pending Approval" - requires follow-up
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}