import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Building2, Palette, MapPin, Calendar, Users, ArrowRight, ArrowLeft, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

const steps = [
  { id: 1, title: 'Organization Details', icon: Building2 },
  { id: 2, title: 'Branding', icon: Palette },
  { id: 3, title: 'First Location', icon: MapPin },
  { id: 4, title: 'First Session', icon: Calendar },
  { id: 5, title: 'Add Staff', icon: Users }
];

export default function OnboardingWizard({ organization, onComplete }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1
    name: organization?.name || '',
    contact_email: organization?.contact_email || '',
    contact_phone: '',
    address: '',
    timezone: 'America/Toronto',
    currency: 'CAD',
    
    // Step 2
    primary_color: '#f97316',
    logo_url: '',
    
    // Step 3
    location_name: '',
    location_address: '',
    location_description: '',
    
    // Step 4
    session_name: '',
    session_type: 'full_week',
    start_date: '',
    end_date: '',
    price: '',
    capacity: '',
    
    // Step 5
    staff_email: '',
    staff_first_name: '',
    staff_last_name: '',
    staff_role: 'director',
    staff_phone: ''
  });

  const queryClient = useQueryClient();

  const completeMutation = useMutation({
    mutationFn: async () => {
      // Update organization
      await base44.entities.Organization.update(organization.id, {
        name: formData.name,
        contact_email: formData.contact_email,
        contact_phone: formData.contact_phone,
        address: formData.address,
        timezone: formData.timezone,
        currency: formData.currency,
        primary_color: formData.primary_color,
        logo_url: formData.logo_url,
        onboarding_completed: true
      });

      // Create location
      const location = await base44.entities.CampLocation.create({
        name: formData.location_name,
        address: formData.location_address,
        description: formData.location_description,
        is_active: true
      });

      // Create session
      await base44.entities.CampSession.create({
        name: formData.session_name,
        location_id: location.id,
        session_type: formData.session_type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        price: parseFloat(formData.price),
        capacity: parseInt(formData.capacity),
        enrolled_count: 0,
        is_active: true
      });

      // Create staff
      await base44.entities.Staff.create({
        email: formData.staff_email,
        first_name: formData.staff_first_name,
        last_name: formData.staff_last_name,
        role: formData.staff_role,
        phone: formData.staff_phone,
        is_active: true,
        contract_signed: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      onComplete();
    }
  });

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      completeMutation.mutate();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return formData.name && formData.contact_email && formData.timezone && formData.currency;
      case 2:
        return formData.primary_color;
      case 3:
        return formData.location_name && formData.location_address;
      case 4:
        return formData.session_name && formData.start_date && formData.end_date && formData.price && formData.capacity;
      case 5:
        return formData.staff_email && formData.staff_first_name && formData.staff_last_name;
      default:
        return true;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Camp Name *</Label>
              <Input
                placeholder="e.g., Sunshine Day Camp"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Contact Email *</Label>
                <Input
                  type="email"
                  placeholder="admin@camp.com"
                  value={formData.contact_email}
                  onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  placeholder="(555) 123-4567"
                  value={formData.contact_phone}
                  onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea
                placeholder="123 Main St, City, State"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Timezone *</Label>
                <Select value={formData.timezone} onValueChange={(v) => setFormData({ ...formData, timezone: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="America/Toronto">Eastern Time (ET)</SelectItem>
                    <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                    <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                    <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Currency *</Label>
                <Select value={formData.currency} onValueChange={(v) => setFormData({ ...formData, currency: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CAD">CAD ($)</SelectItem>
                    <SelectItem value="USD">USD ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Primary Brand Color</Label>
              <div className="flex gap-4">
                <Input
                  type="color"
                  value={formData.primary_color}
                  onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                  className="w-20 h-12"
                />
                <Input
                  value={formData.primary_color}
                  onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                  placeholder="#f97316"
                  className="flex-1"
                />
              </div>
              <p className="text-sm text-gray-500">This color will be used throughout your camp's website</p>
            </div>

            <div className="space-y-2">
              <Label>Logo URL (Optional)</Label>
              <Input
                placeholder="https://example.com/logo.png"
                value={formData.logo_url}
                onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
              />
              <p className="text-sm text-gray-500">You can upload a logo later</p>
            </div>

            <div className="p-6 border-2 rounded-lg" style={{ borderColor: formData.primary_color }}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: formData.primary_color }}>
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{formData.name || 'Your Camp Name'}</p>
                  <p className="text-sm text-gray-500">Brand Preview</p>
                </div>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Location Name *</Label>
              <Input
                placeholder="e.g., Main Campus"
                value={formData.location_name}
                onChange={(e) => setFormData({ ...formData, location_name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Location Address *</Label>
              <Textarea
                placeholder="123 Summer Lane, City, State"
                value={formData.location_address}
                onChange={(e) => setFormData({ ...formData, location_address: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Description (Optional)</Label>
              <Textarea
                placeholder="Main campus with pool and sports fields"
                value={formData.location_description}
                onChange={(e) => setFormData({ ...formData, location_description: e.target.value })}
              />
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Session Name *</Label>
              <Input
                placeholder="e.g., Week 1"
                value={formData.session_name}
                onChange={(e) => setFormData({ ...formData, session_name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Session Type</Label>
              <Select value={formData.session_type} onValueChange={(v) => setFormData({ ...formData, session_type: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_week">Full Week</SelectItem>
                  <SelectItem value="drop_in_day">Drop-In Day</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date *</Label>
                <Input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date *</Label>
                <Input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Price ($) *</Label>
                <Input
                  type="number"
                  placeholder="395"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Capacity *</Label>
                <Input
                  type="number"
                  placeholder="50"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                />
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>First Name *</Label>
                <Input
                  placeholder="John"
                  value={formData.staff_first_name}
                  onChange={(e) => setFormData({ ...formData, staff_first_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Last Name *</Label>
                <Input
                  placeholder="Doe"
                  value={formData.staff_last_name}
                  onChange={(e) => setFormData({ ...formData, staff_last_name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                placeholder="staff@camp.com"
                value={formData.staff_email}
                onChange={(e) => setFormData({ ...formData, staff_email: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  placeholder="(555) 123-4567"
                  value={formData.staff_phone}
                  onChange={(e) => setFormData({ ...formData, staff_phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={formData.staff_role} onValueChange={(v) => setFormData({ ...formData, staff_role: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="director">Director</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="counselor">Counselor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-3xl border-0 shadow-2xl">
        <CardHeader className="pb-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-t-lg">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles className="w-6 h-6" />
            <CardTitle className="text-2xl">Welcome to CampOS!</CardTitle>
          </div>
          <p className="text-white/90">Let's get your camp set up in just a few steps</p>
        </CardHeader>

        <CardContent className="p-8">
          {/* Progress */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300",
                    currentStep > step.id ? "bg-emerald-500 text-white" :
                    currentStep === step.id ? "bg-orange-500 text-white ring-4 ring-orange-100" :
                    "bg-gray-200 text-gray-400"
                  )}>
                    {currentStep > step.id ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <step.icon className="w-6 h-6" />
                    )}
                  </div>
                  <span className={cn(
                    "text-xs mt-2 text-center hidden sm:block",
                    currentStep >= step.id ? "text-gray-900 font-medium" : "text-gray-400"
                  )}>
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className={cn(
                    "flex-1 h-1 mx-2 rounded-full transition-all duration-500",
                    currentStep > step.id ? "bg-emerald-500" : "bg-gray-200"
                  )} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-8">
                <h3 className="text-xl font-semibold text-gray-900 mb-6">
                  {steps[currentStep - 1].title}
                </h3>
                {renderStepContent()}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex justify-between pt-6 border-t">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button
              onClick={handleNext}
              disabled={!isStepValid() || completeMutation.isPending}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {completeMutation.isPending ? (
                'Setting up...'
              ) : currentStep === steps.length ? (
                <>
                  Complete Setup
                  <CheckCircle2 className="w-4 h-4 ml-2" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}