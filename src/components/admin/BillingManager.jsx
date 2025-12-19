import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import { 
  CreditCard, Download, FileText, Calendar, 
  DollarSign, CheckCircle, AlertCircle, Building2, Receipt
} from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { toArray, safeString } from '@/lib/utils';

export default function BillingManager() {
  const { data: organizationsRaw } = useQuery({
    queryKey: ['billing-organization'],
    queryFn: () => base44.entities.Organization.list()
  });
  const organizations = toArray(organizationsRaw);
  const organization = organizations[0];

  const { data: invoicesRaw } = useQuery({
    queryKey: ['platform-invoices', organization?.id],
    queryFn: () => base44.entities.PlatformInvoice.filter({ 
      organization_id: organization?.id 
    }),
    enabled: !!organization
  });
  const invoices = toArray(invoicesRaw);

  const sortedInvoices = [...invoices].sort((a, b) => 
    new Date(b.created_date) - new Date(a.created_date)
  );

  const handleDownloadInvoice = (invoice) => {
    // Generate PDF invoice
    const created = invoice.created_date ? parseISO(invoice.created_date) : null;
    const periodStart = invoice.billing_period_start ? parseISO(invoice.billing_period_start) : null;
    const periodEnd = invoice.billing_period_end ? parseISO(invoice.billing_period_end) : null;
    const createdTxt = created && isValid(created) ? format(created, 'MMM d, yyyy') : 'N/A';
    const startTxt = periodStart && isValid(periodStart) ? format(periodStart, 'MMM d, yyyy') : 'N/A';
    const endTxt = periodEnd && isValid(periodEnd) ? format(periodEnd, 'MMM d, yyyy') : 'N/A';

    const lineItemsArr = toArray(invoice.line_items).map(li => {
      const desc = safeString(li?.description);
      const amt = typeof li?.amount === 'number' ? li.amount : Number(li?.amount) || 0;
      return `${desc}: $${amt.toFixed(2)}`;
    });

    const totalAmt = typeof invoice.amount === 'number' ? invoice.amount : Number(invoice.amount) || 0;

    const invoiceContent = `
  Invoice #${safeString(invoice.invoice_number)}
  Date: ${createdTxt}
  Billing Period: ${startTxt} - ${endTxt}

  ${safeString(organization?.legal_business_name || organization?.name)}
  ${safeString(organization?.official_address || organization?.address)}

  Line Items:
  ${lineItemsArr.join('\n')}

  Total: $${totalAmt.toFixed(2)}
  Status: ${safeString(invoice.status)}
    `;

    const blob = new Blob([invoiceContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${invoice.invoice_number}.txt`;
    a.click();
  };

  const planDetails = {
    starter: { name: 'Starter', color: 'bg-blue-100 text-blue-700', features: ['Up to 100 campers', 'Basic reporting', 'Email support'] },
    professional: { name: 'Professional', color: 'bg-purple-100 text-purple-700', features: ['Up to 500 campers', 'Advanced reporting', 'Priority support', 'Custom branding'] },
    enterprise: { name: 'Enterprise', color: 'bg-amber-100 text-amber-700', features: ['Unlimited campers', 'Custom features', 'Dedicated account manager', 'API access'] }
  };

  const currentPlan = planDetails[organization?.subscription_plan] || planDetails.starter;

  if (!organization) {
    return <div>Loading billing information...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing & Subscription</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your subscription and view invoices</p>
        </div>
      </div>

      {/* Subscription Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Current Subscription</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
              <div>
                <Badge className={currentPlan.color}>
                  {currentPlan.name} Plan
                </Badge>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ${organization.monthly_fee?.toFixed(2) || '0.00'}
                  <span className="text-base font-normal text-gray-600">/month</span>
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Next billing date: {organization.go_live_date 
                    ? format(new Date(new Date(organization.go_live_date).setMonth(new Date(organization.go_live_date).getMonth() + 1)), 'MMM d, yyyy')
                    : 'N/A'}
                </p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 mb-2">
                  {organization.subscription_status === 'active' ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  )}
                  <Badge variant={organization.subscription_status === 'active' ? 'default' : 'secondary'}>
                    {organization.subscription_status}
                  </Badge>
                </div>
                <Button variant="outline" size="sm">
                  Upgrade Plan
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Plan Features:</p>
              <ul className="space-y-2">
                {currentPlan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t pt-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Current Campers</p>
                  <p className="font-semibold text-gray-900">{organization.current_camper_count || 0}</p>
                </div>
                <div>
                  <p className="text-gray-500">Max Campers</p>
                  <p className="font-semibold text-gray-900">{organization.max_campers || 'Unlimited'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Payment Method
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-8 bg-gradient-to-r from-blue-600 to-blue-400 rounded flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Visa ending in 4242</p>
                  <p className="text-xs text-gray-500">Expires 12/2025</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full">
                Update Payment Method
              </Button>
            </div>

            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-700">
                Your payment information is securely stored and encrypted.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Billing Contact Information */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Billing Contact Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Legal Business Name</p>
                <p className="font-medium text-gray-900">{organization.legal_business_name || organization.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Business Registration Number</p>
                <p className="font-medium text-gray-900">{organization.business_registration_number || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Official Address</p>
                <p className="font-medium text-gray-900">{organization.official_address || organization.address || 'N/A'}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">GST Number</p>
                <p className="font-medium text-gray-900">{organization.gst_number || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">QST Number (Quebec)</p>
                <p className="font-medium text-gray-900">{organization.qst_number || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Account Representative</p>
                <p className="font-medium text-gray-900">{organization.account_representative_name || 'N/A'}</p>
                <p className="text-sm text-gray-600">{organization.account_representative_email || ''}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Receipt className="w-5 h-5" />
              Billing History
            </CardTitle>
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Download All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {sortedInvoices.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Billing Period</TableHead>
                  <TableHead>Date Issued</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedInvoices.map(invoice => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {(() => {
                        const s = invoice.billing_period_start ? parseISO(invoice.billing_period_start) : null;
                        const e = invoice.billing_period_end ? parseISO(invoice.billing_period_end) : null;
                        const sTxt = s && isValid(s) ? format(s, 'MMM d') : 'N/A';
                        const eTxt = e && isValid(e) ? format(e, 'MMM d, yyyy') : 'N/A';
                        return `${sTxt} - ${eTxt}`;
                      })()}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {(() => {
                        const d = invoice.created_date ? parseISO(invoice.created_date) : null;
                        return d && isValid(d) ? format(d, 'MMM d, yyyy') : 'N/A';
                      })()}
                    </TableCell>
                    <TableCell className="font-semibold">${invoice.amount.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={
                        invoice.status === 'paid' ? 'default' :
                        invoice.status === 'pending' ? 'secondary' :
                        invoice.status === 'overdue' ? 'destructive' :
                        'secondary'
                      }>
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {(() => {
                        const dd = invoice.due_date ? parseISO(invoice.due_date) : null;
                        return dd && isValid(dd) ? format(dd, 'MMM d, yyyy') : 'N/A';
                      })()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownloadInvoice(invoice)}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No invoices available yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Summary */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">This Month's Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <DollarSign className="w-8 h-8 mx-auto text-blue-600 mb-2" />
              <p className="text-2xl font-bold text-gray-900">${organization.total_revenue_ytd?.toFixed(2) || '0.00'}</p>
              <p className="text-sm text-gray-600 mt-1">Total Revenue (YTD)</p>
            </div>
            <div className="text-center p-4 bg-emerald-50 rounded-lg">
              <Calendar className="w-8 h-8 mx-auto text-emerald-600 mb-2" />
              <p className="text-2xl font-bold text-gray-900">{organization.current_camper_count || 0}</p>
              <p className="text-sm text-gray-600 mt-1">Active Campers</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <CheckCircle className="w-8 h-8 mx-auto text-purple-600 mb-2" />
              <p className="text-2xl font-bold text-gray-900">
                {organization.subscription_status === 'active' ? 'Good Standing' : 'Action Required'}
              </p>
              <p className="text-sm text-gray-600 mt-1">Account Status</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}