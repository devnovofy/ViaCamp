import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useRegistration } from './RegistrationContext';
import { base44 } from '@/api/base44Client';
import { 
  CreditCard, Split, Calendar, FileText, ArrowLeft, 
  CheckCircle2, Loader2, ShieldCheck, Lock
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Step6Checkout() {
  const { registrationData, updateData, prevStep } = useRegistration();
  const [splitBilling, setSplitBilling] = useState(registrationData.splitBilling);
  const [installmentPlan, setInstallmentPlan] = useState(registrationData.installmentPlan);
  const [saveCard, setSaveCard] = useState(true);
  const [waiversSigned, setWaiversSigned] = useState(registrationData.waiversSigned);
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvc: '',
    name: ''
  });
  const [processing, setProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);

  const total = registrationData.total || 0;
  
  const calculateInstallments = () => {
    if (installmentPlan === 'full') return [{ amount: total, label: 'Today' }];
    const perMonth = total / 4;
    return [
      { amount: perMonth, label: 'Today (25%)' },
      { amount: perMonth, label: 'May 1st (25%)' },
      { amount: perMonth, label: 'June 1st (25%)' },
      { amount: perMonth, label: 'July 1st (25%)' }
    ];
  };

  const handleSubmit = async () => {
    if (!waiversSigned) return;
    
    setProcessing(true);
    
    try {
      // Create camper records
      for (const camper of registrationData.campers) {
        await base44.entities.Camper.create({
          parent_email: registrationData.parentEmail,
          first_name: camper.firstName,
          last_name: camper.lastName,
          date_of_birth: camper.dateOfBirth,
          grade: camper.grade,
          gender: camper.gender,
          photo_url: camper.photoUrl,
          allergies: camper.allergies,
          medical_notes: camper.medicalNotes,
          medical_form_complete: camper.medicalFormComplete,
          authorized_pickups: camper.authorizedPickups,
          emergency_contact_name: camper.emergencyContactName,
          emergency_contact_phone: camper.emergencyContactPhone,
          address: camper.address,
          city: camper.city,
          postal_code: camper.postalCode
        });
      }

      // Create order
      const orderItems = [];
      
      // Add session items
      Object.entries(registrationData.selectedSessions).forEach(([camperId, sessionIds]) => {
        const camper = registrationData.campers.find(c => c.id === camperId);
        sessionIds.forEach(sessionId => {
          orderItems.push({
            type: 'session',
            item_id: sessionId,
            camper_id: camperId,
            camper_name: `${camper.firstName} ${camper.lastName}`
          });
        });
      });

      // Add merchandise items
      registrationData.cartItems.forEach(item => {
        orderItems.push({
          type: 'merchandise',
          item_id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          size: item.size
        });
      });

      // Apply conditional discounts
      const discounts = await base44.entities.Discount.filter({ is_active: true });
      const applicableDiscounts = [];
      let totalDiscount = 0;

      for (const discount of discounts) {
        let canApply = false;

        // Check if auto-apply
        if (!discount.auto_apply) continue;

        // Check applies_to
        if (discount.applies_to === 'all') {
          canApply = true;
        } else if (discount.applies_to === 'sessions') {
          const sessionItems = orderItems.filter(item => item.type === 'session');
          
          // Check specific session IDs
          if (discount.applies_to_session_ids && discount.applies_to_session_ids.length > 0) {
            canApply = sessionItems.some(item => discount.applies_to_session_ids.includes(item.item_id));
          } else {
            canApply = sessionItems.length > 0;
          }

          // Check session types
          if (canApply && discount.applies_to_session_types && discount.applies_to_session_types.length > 0) {
            const sessions = await base44.entities.CampSession.list();
            canApply = sessionItems.some(item => {
              const session = sessions.find(s => s.id === item.item_id);
              return session && discount.applies_to_session_types.includes(session.session_type);
            });
          }
        } else if (discount.applies_to === 'merchandise') {
          const merchItems = orderItems.filter(item => item.type === 'merchandise');
          
          // Check specific merchandise IDs
          if (discount.applies_to_merchandise_ids && discount.applies_to_merchandise_ids.length > 0) {
            canApply = merchItems.some(item => discount.applies_to_merchandise_ids.includes(item.item_id));
          } else {
            canApply = merchItems.length > 0;
          }
        }

        // Check date validity
        if (canApply) {
          const now = new Date();
          if (discount.valid_from && new Date(discount.valid_from) > now) canApply = false;
          if (discount.valid_until && new Date(discount.valid_until) < now) canApply = false;
        }

        // Check max uses
        if (canApply && discount.max_uses && discount.times_used >= discount.max_uses) {
          canApply = false;
        }

        // Calculate discount amount
        if (canApply) {
          let discountAmount = 0;
          if (discount.type === 'percentage') {
            discountAmount = total * (discount.value / 100);
          } else if (discount.type === 'fixed_amount') {
            discountAmount = discount.value;
          }

          applicableDiscounts.push({
            code: discount.code,
            amount: discountAmount
          });
          totalDiscount += discountAmount;

          // Update discount usage
          await base44.entities.Discount.update(discount.id, {
            times_used: (discount.times_used || 0) + 1
          });
        }
      }

      const finalTotal = Math.max(0, total - totalDiscount);

      await base44.entities.Order.create({
        parent_email: registrationData.parentEmail,
        items: orderItems,
        subtotal: registrationData.subtotal,
        discounts_applied: applicableDiscounts,
        total: finalTotal,
        payment_status: 'pending',
        payment_method: splitBilling.enabled ? 'split_billing' : 'card',
        split_billing: splitBilling,
        installment_plan: installmentPlan,
        waivers_signed: true
      });

      // Save payment card
      if (saveCard) {
        await base44.entities.PaymentCard.create({
          parent_email: registrationData.parentEmail,
          card_last_four: cardDetails.number.slice(-4),
          card_brand: 'visa', // Would detect from number
          expiry_month: cardDetails.expiry.split('/')[0],
          expiry_year: cardDetails.expiry.split('/')[1],
          is_default: true
        });
      }

      // Send automated welcome email
      try {
        const templates = await base44.entities.EmailTemplate.filter({ 
          category: 'registration', 
          is_active: true 
        });
        
        if (templates.length > 0) {
          const welcomeTemplate = templates[0];
          
          // Replace placeholders in subject and body
          let subject = welcomeTemplate.subject;
          let body = welcomeTemplate.body;
          
          const organizations = await base44.entities.Organization.list();
          const org = organizations[0];
          
          const camperNames = registrationData.campers.map(c => `${c.firstName} ${c.lastName}`).join(', ');
          const sessionCount = Object.values(registrationData.selectedSessions).flat().length;
          
          // Replace common placeholders
          const replacements = {
            '{{parent_email}}': registrationData.parentEmail,
            '{{parent_name}}': `${registrationData.parentFirstName} ${registrationData.parentLastName}`,
            '{{camper_names}}': camperNames,
            '{{camp_name}}': org?.name || 'Camp',
            '{{total_amount}}': `$${finalTotal.toFixed(2)}`,
            '{{session_count}}': sessionCount.toString(),
            '{{registration_date}}': new Date().toLocaleDateString()
          };
          
          Object.entries(replacements).forEach(([placeholder, value]) => {
            subject = subject.replace(new RegExp(placeholder, 'g'), value);
            body = body.replace(new RegExp(placeholder, 'g'), value);
          });
          
          await base44.integrations.Core.SendEmail({
            to: registrationData.parentEmail,
            subject,
            body
          });
        }
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        // Don't fail registration if email fails
      }

      setCompleted(true);
    } catch (error) {
      console.error('Registration failed:', error);
    }
    
    setProcessing(false);
  };

  if (completed) {
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Registration Complete!</h1>
        <p className="text-gray-500 mb-8">
          Welcome to camp! We've sent a confirmation email to {registrationData.parentEmail}
        </p>
        <Button
          className="bg-green-600 hover:bg-green-700"
          onClick={() => window.location.href = '/Dashboard'}
        >
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Checkout</h1>
        <p className="text-gray-500">Review and complete your registration</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Split Billing Option */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="py-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Split className="w-5 h-5 text-slate-500" />
                Split Billing (Optional)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Checkbox
                  checked={splitBilling.enabled}
                  onCheckedChange={(checked) => 
                    setSplitBilling({ ...splitBilling, enabled: checked })
                  }
                />
                <Label>Split costs with another parent/guardian</Label>
              </div>
              
              {splitBilling.enabled && (
                <div className="space-y-4 pl-7">
                  <div className="space-y-2">
                    <Label className="text-sm">Second Parent's Email</Label>
                    <Input
                      type="email"
                      placeholder="ex-spouse@email.com"
                      value={splitBilling.secondaryEmail}
                      onChange={(e) => setSplitBilling({
                        ...splitBilling,
                        secondaryEmail: e.target.value
                      })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm">Your Share (%)</Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={splitBilling.primaryPercent}
                        onChange={(e) => setSplitBilling({
                          ...splitBilling,
                          primaryPercent: parseInt(e.target.value),
                          secondaryPercent: 100 - parseInt(e.target.value)
                        })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Their Share (%)</Label>
                      <Input
                        type="number"
                        value={splitBilling.secondaryPercent}
                        disabled
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Plan */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="py-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-slate-500" />
                Payment Plan
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <RadioGroup value={installmentPlan} onValueChange={setInstallmentPlan}>
                <div className={cn(
                  "flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-all",
                  installmentPlan === 'full' ? "border-orange-500 bg-orange-50" : "border-gray-200"
                )}
                  onClick={() => setInstallmentPlan('full')}
                >
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="full" />
                    <div>
                      <p className="font-medium">Pay in Full</p>
                      <p className="text-sm text-gray-500">Complete payment today</p>
                    </div>
                  </div>
                  <span className="font-bold">${total.toFixed(2)}</span>
                </div>
                
                <div className={cn(
                  "flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-all mt-3",
                  installmentPlan === 'monthly' ? "border-green-500 bg-green-50" : "border-gray-200"
                )}
                  onClick={() => setInstallmentPlan('monthly')}
                >
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="monthly" />
                    <div>
                      <p className="font-medium">Monthly Installments</p>
                      <p className="text-sm text-gray-500">4 payments of ${(total / 4).toFixed(2)}</p>
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">25% today</span>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Billing Address */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="py-4">
              <CardTitle className="text-lg">Billing Address</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-3 sm:col-span-2 space-y-2">
                  <Label className="text-sm font-medium">Street Address *</Label>
                  <Input placeholder="123 Main Street" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">City *</Label>
                  <Input placeholder="City" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Postal Code *</Label>
                  <Input placeholder="A1A 1A1" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Credit Card */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="py-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-slate-500" />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Cardholder Name</Label>
                <Input
                  placeholder="Name on card"
                  value={cardDetails.name}
                  onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Card Number</Label>
                <div className="relative">
                  <Input
                    placeholder="1234 5678 9012 3456"
                    value={cardDetails.number}
                    onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })}
                    className="pr-12"
                  />
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Expiry</Label>
                  <Input
                    placeholder="MM/YY"
                    value={cardDetails.expiry}
                    onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">CVC</Label>
                  <Input
                    placeholder="123"
                    value={cardDetails.cvc}
                    onChange={(e) => setCardDetails({ ...cardDetails, cvc: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-2">
                <Checkbox checked={saveCard} onCheckedChange={setSaveCard} />
                <Label className="text-sm text-gray-600">
                  Save this card for future payments
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Waivers */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="py-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-500" />
                Terms & Waivers
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="bg-gray-50 rounded-lg p-4 max-h-40 overflow-y-auto mb-4 text-sm text-gray-600">
                <p className="font-medium mb-2">Camp Registration Agreement</p>
                <p>By signing below, I agree to the camp policies and procedures, 
                including the release of liability for camp activities, 
                photo/video usage consent, and acknowledgment of the refund policy...</p>
              </div>
              
              <div className="flex items-start gap-3 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                <Checkbox
                  checked={waiversSigned}
                  onCheckedChange={setWaiversSigned}
                  className="mt-0.5"
                />
                <div>
                  <Label className="font-medium text-emerald-800">
                    I have read and agree to the terms and conditions
                  </Label>
                  <p className="text-sm text-emerald-600 mt-1">
                    Digital signature: {registrationData.parentFirstName} {registrationData.parentLastName}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <Card className="border-0 shadow-lg sticky top-4">
            <CardHeader className="py-4 bg-gradient-to-r from-slate-800 to-slate-900">
              <CardTitle className="text-lg text-white">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {/* Campers Summary */}
              <div className="space-y-3 mb-4">
                <h4 className="font-medium text-sm text-gray-500 uppercase tracking-wide">Campers</h4>
                {registrationData.campers.map(camper => (
                  <div key={camper.id} className="flex items-center gap-3">
                    <img
                      src={camper.photoUrl || '/placeholder.png'}
                      alt={camper.firstName}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <span className="font-medium">{camper.firstName} {camper.lastName}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Sessions</span>
                  <span>${registrationData.subtotal?.toFixed(2)}</span>
                </div>
                {registrationData.cartItems?.length > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Merchandise</span>
                    <span>
                      ${registrationData.cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg pt-4 border-t">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              {/* Installment Preview */}
              {installmentPlan === 'monthly' && (
                <div className="mt-4 p-3 bg-amber-50 rounded-lg">
                  <p className="text-xs font-medium text-amber-800 mb-2">Payment Schedule:</p>
                  {calculateInstallments().map((inst, i) => (
                    <div key={i} className="flex justify-between text-xs text-amber-700">
                      <span>{inst.label}</span>
                      <span>${inst.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-gray-400 mt-4">
                <ShieldCheck className="w-4 h-4" />
                <span>Secure, encrypted payment</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-4 mt-8">
        <Button
          variant="outline"
          className="flex-1 h-12"
          onClick={prevStep}
          disabled={processing}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button
          className="flex-1 h-12 bg-emerald-600 hover:bg-emerald-700 text-white text-lg"
          onClick={handleSubmit}
          disabled={!waiversSigned || processing}
        >
          {processing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              Complete Registration
              <CheckCircle2 className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}