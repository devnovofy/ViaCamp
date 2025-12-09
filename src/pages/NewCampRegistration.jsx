import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { CheckCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { createPageUrl } from '@/utils';

const packages = [
  {
    id: 'starter',
    name: 'Starter',
    price: 99,
    features: [
      'Up to 100 campers',
      'Basic registration & payments',
      'Email support',
      '1 location',
      'Standard reporting'
    ]
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 249,
    popular: true,
    features: [
      'Up to 500 campers',
      'Advanced registration & payments',
      'Priority email support',
      'Multiple locations',
      'Advanced analytics',
      'Custom branding',
      'Integration apps'
    ]
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 499,
    features: [
      'Unlimited campers',
      'Full feature access',
      'Dedicated support',
      'Unlimited locations',
      'Custom integrations',
      'API access',
      'White-label option'
    ]
  }
];

export default function NewCampRegistration() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1: Admin Info
    admin_name: '',
    admin_email: '',
    
    // Step 2: Organization Details
    org_name: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    legal_business_name: '',
    business_registration_number: '',
    gst_number: '',
    qst_number: '',
    
    // Step 3: Package Selection
    selected_package: 'professional',
    
    // Step 4: Payment Method
    card_number: '',
    card_name: '',
    card_expiry: '',
    card_cvv: '',
    billing_address: ''
  });

  const createOrgMutation = useMutation({
    mutationFn: async (data) => {
      const selectedPkg = packages.find(p => p.id === data.selected_package);
      
      // Create organization
      const org = await base44.entities.Organization.create({
        name: data.org_name,
        slug: data.org_name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        contact_email: data.contact_email,
        contact_phone: data.contact_phone,
        address: data.address,
        legal_business_name: data.legal_business_name,
        business_registration_number: data.business_registration_number,
        gst_number: data.gst_number,
        qst_number: data.qst_number,
        subscription_plan: data.selected_package,
        subscription_status: 'trial',
        monthly_fee: selectedPkg.price,
        max_campers: selectedPkg.id === 'starter' ? 100 : selectedPkg.id === 'professional' ? 500 : 999999,
        onboarding_completed: false
      });

      return org;
    },
    onSuccess: (org) => {
      toast.success('Welcome to ViaCamp! Your account is ready.');
      setTimeout(() => {
        window.location.href = createPageUrl(`Admin?org=${org.id}`);
      }, 2000);
    },
    onError: (error) => {
      toast.error('Failed to create organization. Please try again.');
      console.error(error);
    }
  });

  const handleNext = () => {
    if (currentStep === 1 && (!formData.admin_name || !formData.admin_email)) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (currentStep === 2 && (!formData.org_name || !formData.contact_email || !formData.contact_phone)) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (currentStep === 4 && (!formData.card_number || !formData.card_name || !formData.card_expiry || !formData.card_cvv)) {
      toast.error('Please fill in all payment details');
      return;
    }
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = () => {
    createOrgMutation.mutate(formData);
  };

  const updateFormData = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-green-50 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/693488b3965a7d2955516e70/dcae7fad9_InitialLogos.png" 
              alt="ViaCamp Logo" 
              className="h-12 w-auto"
            />
            <h1 className="text-3xl font-bold text-gray-900">ViaCamp</h1>
          </div>
          <p className="text-gray-600">Complete Camp Management Platform</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3, 4, 5].map((step, idx) => (
            <React.Fragment key={step}>
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  step <= currentStep ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-400'
                }`}>
                  {step < currentStep ? <CheckCircle className="w-5 h-5" /> : step}
                </div>
                <span className="text-xs mt-2 text-gray-600">
                  {step === 1 ? 'Account' : step === 2 ? 'Details' : step === 3 ? 'Package' : step === 4 ? 'Payment' : 'Confirm'}
                </span>
              </div>
              {idx < 4 && (
                <div className={`w-16 h-1 mx-2 ${
                  step < currentStep ? 'bg-emerald-600' : 'bg-gray-200'
                }`} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Step Content */}
        <Card className="border-0 shadow-2xl">
          <CardContent className="p-8">
            {/* Step 1: Admin Info */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Create Your Account</h2>
                  <p className="text-gray-600">Let's start with your basic information</p>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Full Name *</Label>
                    <Input
                      placeholder="John Doe"
                      value={formData.admin_name}
                      onChange={(e) => updateFormData('admin_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email Address *</Label>
                    <Input
                      type="email"
                      placeholder="john@campname.com"
                      value={formData.admin_email}
                      onChange={(e) => updateFormData('admin_email', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Organization Details */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Organization Details</h2>
                  <p className="text-gray-600">Tell us about your camp</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-2">
                    <Label>Camp Name *</Label>
                    <Input
                      placeholder="Summer Adventure Camp"
                      value={formData.org_name}
                      onChange={(e) => updateFormData('org_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact Email *</Label>
                    <Input
                      type="email"
                      placeholder="info@camp.com"
                      value={formData.contact_email}
                      onChange={(e) => updateFormData('contact_email', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact Phone *</Label>
                    <Input
                      placeholder="(555) 123-4567"
                      value={formData.contact_phone}
                      onChange={(e) => updateFormData('contact_phone', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>Address</Label>
                    <Input
                      placeholder="123 Camp Road, City, State"
                      value={formData.address}
                      onChange={(e) => updateFormData('address', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>Legal Business Name</Label>
                    <Input
                      placeholder="Adventure Camp Inc."
                      value={formData.legal_business_name}
                      onChange={(e) => updateFormData('legal_business_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>GST Number</Label>
                    <Input
                      placeholder="123456789RT0001"
                      value={formData.gst_number}
                      onChange={(e) => updateFormData('gst_number', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>QST Number (Quebec)</Label>
                    <Input
                      placeholder="1234567890TQ0001"
                      value={formData.qst_number}
                      onChange={(e) => updateFormData('qst_number', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Package Selection */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Choose Your Plan</h2>
                  <p className="text-gray-600">Select the package that fits your needs</p>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {packages.map(pkg => (
                    <Card
                      key={pkg.id}
                      className={`cursor-pointer transition-all ${
                        formData.selected_package === pkg.id
                          ? 'border-2 border-emerald-500 shadow-lg'
                          : 'border hover:border-gray-300'
                      } ${pkg.popular ? 'ring-2 ring-emerald-200' : ''}`}
                      onClick={() => updateFormData('selected_package', pkg.id)}
                    >
                      <CardContent className="p-6">
                        {pkg.popular && (
                          <Badge className="mb-3 bg-emerald-600 text-white">Most Popular</Badge>
                        )}
                        <h3 className="text-xl font-bold mb-2">{pkg.name}</h3>
                        <div className="mb-4">
                          <span className="text-3xl font-bold">${pkg.price}</span>
                          <span className="text-gray-500">/month</span>
                        </div>
                        <ul className="space-y-2">
                          {pkg.features.map((feature, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm">
                              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Payment Method */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Payment Information</h2>
                  <p className="text-gray-600">Enter your payment details to start your trial</p>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Cardholder Name *</Label>
                    <Input
                      placeholder="John Doe"
                      value={formData.card_name}
                      onChange={(e) => updateFormData('card_name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Card Number *</Label>
                    <Input
                      placeholder="1234 5678 9012 3456"
                      value={formData.card_number}
                      onChange={(e) => updateFormData('card_number', e.target.value)}
                      maxLength={19}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Expiry Date *</Label>
                      <Input
                        placeholder="MM/YY"
                        value={formData.card_expiry}
                        onChange={(e) => updateFormData('card_expiry', e.target.value)}
                        maxLength={5}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>CVV *</Label>
                      <Input
                        placeholder="123"
                        type="password"
                        value={formData.card_cvv}
                        onChange={(e) => updateFormData('card_cvv', e.target.value)}
                        maxLength={4}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Billing Address</Label>
                    <Input
                      placeholder="123 Main St, City, State, ZIP"
                      value={formData.billing_address}
                      onChange={(e) => updateFormData('billing_address', e.target.value)}
                    />
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-green-800">
                      <strong>Secure Payment:</strong> Your card will not be charged during the 14-day trial period. You can cancel anytime before the trial ends.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Confirmation */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Review & Confirm</h2>
                  <p className="text-gray-600">Please review your information before continuing</p>
                </div>
                <div className="space-y-4">
                  <Card className="bg-gray-50">
                    <CardContent className="p-4">
                      <h3 className="font-semibold mb-2">Organization</h3>
                      <p className="text-sm text-gray-600">{formData.org_name}</p>
                      <p className="text-sm text-gray-600">{formData.contact_email}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-50">
                    <CardContent className="p-4">
                      <h3 className="font-semibold mb-2">Selected Plan</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold">
                          {packages.find(p => p.id === formData.selected_package)?.name}
                        </span>
                        <span className="text-2xl font-bold text-emerald-600">
                          ${packages.find(p => p.id === formData.selected_package)?.price}/mo
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-800">
                      <strong>Trial Period:</strong> Start with a 14-day free trial. Cancel anytime during the trial period at no charge.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              {currentStep < 5 ? (
                <Button
                  onClick={handleNext}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={createOrgMutation.isPending}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {createOrgMutation.isPending ? 'Creating Account...' : 'Complete Registration'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}