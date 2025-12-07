import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Building2, Phone, Mail, MapPin, FileText } from 'lucide-react';

export default function BusinessProfileManager() {
  const [form, setForm] = useState({
    legal_business_name: '',
    gst_number: '',
    qst_number: '',
    official_phone: '',
    official_address: '',
    account_representative_name: '',
    account_representative_email: '',
    business_registration_number: ''
  });

  const queryClient = useQueryClient();

  const { data: organization, isLoading } = useQuery({
    queryKey: ['organization-business'],
    queryFn: async () => {
      const orgs = await base44.entities.Organization.list();
      return orgs[0] || null;
    }
  });

  const updateBusinessInfoMutation = useMutation({
    mutationFn: async (data) => {
      if (organization) {
        await base44.entities.Organization.update(organization.id, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['organization-business']);
      toast.success('Business information updated');
    }
  });

  React.useEffect(() => {
    if (organization) {
      setForm({
        legal_business_name: organization.legal_business_name || '',
        gst_number: organization.gst_number || '',
        qst_number: organization.qst_number || '',
        official_phone: organization.official_phone || organization.contact_phone || '',
        official_address: organization.official_address || organization.address || '',
        account_representative_name: organization.account_representative_name || '',
        account_representative_email: organization.account_representative_email || organization.contact_email || '',
        business_registration_number: organization.business_registration_number || ''
      });
    }
  }, [organization]);

  const handleSubmit = () => {
    updateBusinessInfoMutation.mutate(form);
  };

  if (isLoading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Business Profile & Legal Information</h1>

      {/* Legal Business Information */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Legal Business Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Legal Business Name</Label>
              <Input
                placeholder="ABC Summer Camps Inc."
                value={form.legal_business_name}
                onChange={(e) => setForm({ ...form, legal_business_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Business Registration Number</Label>
              <Input
                placeholder="123456789"
                value={form.business_registration_number}
                onChange={(e) => setForm({ ...form, business_registration_number: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tax Information */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Tax Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>GST Number</Label>
              <Input
                placeholder="123456789 RT0001"
                value={form.gst_number}
                onChange={(e) => setForm({ ...form, gst_number: e.target.value })}
              />
              <p className="text-xs text-gray-500">
                Goods and Services Tax registration number
              </p>
            </div>
            <div className="space-y-2">
              <Label>QST Number</Label>
              <Input
                placeholder="1234567890 TQ0001"
                value={form.qst_number}
                onChange={(e) => setForm({ ...form, qst_number: e.target.value })}
              />
              <p className="text-xs text-gray-500">
                Quebec Sales Tax registration number
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Official Contact Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Official Phone Number</Label>
              <Input
                type="tel"
                placeholder="(555) 123-4567"
                value={form.official_phone}
                onChange={(e) => setForm({ ...form, official_phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Official Address</Label>
              <Input
                placeholder="123 Main St, City, Province, Postal Code"
                value={form.official_address}
                onChange={(e) => setForm({ ...form, official_address: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Representative */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Account Representative
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Representative Name</Label>
              <Input
                placeholder="John Smith (Owner)"
                value={form.account_representative_name}
                onChange={(e) => setForm({ ...form, account_representative_name: e.target.value })}
              />
              <p className="text-xs text-gray-500">
                Usually the camp owner or director
              </p>
            </div>
            <div className="space-y-2">
              <Label>Representative Email</Label>
              <Input
                type="email"
                placeholder="owner@camp.com"
                value={form.account_representative_email}
                onChange={(e) => setForm({ ...form, account_representative_email: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={handleSubmit}
          disabled={updateBusinessInfoMutation.isPending}
          className="bg-orange-500 hover:bg-orange-600"
        >
          {updateBusinessInfoMutation.isPending ? 'Saving...' : 'Save Business Information'}
        </Button>
      </div>
    </div>
  );
}