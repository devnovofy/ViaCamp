import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Edit2, Trash2, Mail, Copy, Info, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { toArray } from '@/lib/utils';

const TEMPLATE_CATEGORIES = [
  { value: 'registration', label: 'Registration', color: 'bg-blue-100 text-blue-700' },
  { value: 'payment', label: 'Payment', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'medical', label: 'Medical', color: 'bg-rose-100 text-rose-700' },
  { value: 'event', label: 'Event', color: 'bg-purple-100 text-purple-700' },
  { value: 'promotional', label: 'Promotional', color: 'bg-orange-100 text-orange-700' },
  { value: 'general', label: 'General', color: 'bg-gray-100 text-gray-700' }
];

const PLACEHOLDERS = [
  { name: '{{parent_name}}', description: 'Parent/Guardian full name' },
  { name: '{{parent_email}}', description: 'Parent email address' },
  { name: '{{camper_name}}', description: 'Camper full name' },
  { name: '{{camp_name}}', description: 'Camp/organization name' },
  { name: '{{amount}}', description: 'Amount (payment/balance)' },
  { name: '{{due_date}}', description: 'Payment due date' },
  { name: '{{session_name}}', description: 'Session/program name' },
  { name: '{{start_date}}', description: 'Session start date' },
  { name: '{{end_date}}', description: 'Session end date' }
];

export default function EmailTemplatesManager() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [showPlaceholders, setShowPlaceholders] = useState(false);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    subject: '',
    body: '',
    category: 'general'
  });

  const queryClient = useQueryClient();

  const { data: templatesRaw } = useQuery({
    queryKey: ['email-templates'],
    queryFn: () => base44.entities.EmailTemplate.list('-created_date')
  });
  const templates = toArray(templatesRaw);

  const createTemplateMutation = useMutation({
    mutationFn: (data) => base44.entities.EmailTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['email-templates']);
      setDialogOpen(false);
      resetForm();
      toast.success('Template created');
    }
  });

  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.EmailTemplate.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['email-templates']);
      setDialogOpen(false);
      resetForm();
      toast.success('Template updated');
    }
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (id) => base44.entities.EmailTemplate.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['email-templates']);
      toast.success('Template deleted');
    }
  });

  const resetForm = () => {
    setTemplateForm({ name: '', subject: '', body: '', category: 'general' });
    setEditingTemplate(null);
  };

  const handleSubmit = () => {
    if (editingTemplate) {
      updateTemplateMutation.mutate({ id: editingTemplate.id, data: templateForm });
    } else {
      createTemplateMutation.mutate(templateForm);
    }
  };

  const openDialog = (template = null) => {
    if (template) {
      setEditingTemplate(template);
      setTemplateForm({
        name: template.name,
        subject: template.subject,
        body: template.body,
        category: template.category
      });
    }
    setDialogOpen(true);
  };

  const duplicateTemplate = (template) => {
    createTemplateMutation.mutate({
      name: `${template.name} (Copy)`,
      subject: template.subject,
      body: template.body,
      category: template.category
    });
  };

  const getCategoryInfo = (category) => {
    return TEMPLATE_CATEGORIES.find(c => c.value === category) || TEMPLATE_CATEGORIES[5];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Email Templates</h1>
          <p className="text-sm text-gray-500 mt-1">Create reusable email templates with dynamic placeholders</p>
        </div>
        <Button
          onClick={() => openDialog()}
          className="bg-orange-500 hover:bg-orange-600"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Template
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map(template => {
          const categoryInfo = getCategoryInfo(template.category);
          return (
          <Card key={template.id} className="border">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <Badge className={`mt-2 ${categoryInfo.color}`}>
                    {categoryInfo.label}
                  </Badge>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => duplicateTemplate(template)}
                    title="Duplicate"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openDialog(template)}
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteTemplateMutation.mutate(template.id)}
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div>
                  <p className="text-xs font-medium text-gray-500">Subject:</p>
                  <p className="text-sm text-gray-900">{template.subject}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500">Body Preview:</p>
                  <p className="text-sm text-gray-600 line-clamp-3">
                    {template.body}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
        })}
      </div>

      {templates.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Mail className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No email templates yet</p>
        </div>
      )}

      {/* Template Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create Email Template'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Template Name *</Label>
                <Input
                  placeholder="e.g., Registration Confirmation"
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={templateForm.category}
                  onValueChange={(v) => setTemplateForm({ ...templateForm, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Placeholders Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <button
                type="button"
                onClick={() => setShowPlaceholders(!showPlaceholders)}
                className="flex items-center justify-between w-full text-left"
              >
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Available Placeholders</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-blue-600 transition-transform ${showPlaceholders ? 'rotate-180' : ''}`} />
              </button>
              {showPlaceholders && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {PLACEHOLDERS.map(ph => (
                    <button
                      key={ph.name}
                      type="button"
                      onClick={() => {
                        setTemplateForm({ ...templateForm, body: templateForm.body + ' ' + ph.name });
                      }}
                      className="text-left p-2 bg-white rounded border hover:border-blue-400 hover:bg-blue-50 transition-colors"
                    >
                      <p className="text-xs font-mono text-blue-700">{ph.name}</p>
                      <p className="text-xs text-gray-500">{ph.description}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Subject Line *</Label>
              <Input
                placeholder="e.g., Welcome to {{camp_name}}!"
                value={templateForm.subject}
                onChange={(e) => setTemplateForm({ ...templateForm, subject: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Email Body *</Label>
              <Textarea
                placeholder="Dear {{parent_name}},

Thank you for registering {{camper_name}}...

Best regards,
{{camp_name}} Team"
                value={templateForm.body}
                onChange={(e) => setTemplateForm({ ...templateForm, body: e.target.value })}
                className="h-64 font-mono text-sm"
              />
              <p className="text-xs text-gray-500">Click placeholders above to insert them into your template</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!templateForm.name || !templateForm.subject || !templateForm.body}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingTemplate ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}