import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { 
  Plus, Play, Save, Download, FileText, X, Filter, Database, BarChart3, FolderOpen, Edit2, Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { toArray } from '@/lib/utils';

const DATA_SOURCES = [
  { id: 'registrations', label: 'Registrations', entity: 'Registration' },
  { id: 'payments', label: 'Payments', entity: 'Payment' },
  { id: 'campers', label: 'Campers', entity: 'Camper' },
  { id: 'orders', label: 'Orders', entity: 'Order' },
  { id: 'sessions', label: 'Sessions', entity: 'CampSession' },
];

const FIELD_DEFINITIONS = {
  registrations: [
    { id: 'id', label: 'Registration ID', type: 'string' },
    { id: 'parent_email', label: 'Parent Email', type: 'string' },
    { id: 'status', label: 'Status', type: 'string' },
    { id: 'created_date', label: 'Registration Date', type: 'date' },
    { id: 'session_id', label: 'Session ID', type: 'string' },
  ],
  payments: [
    { id: 'parent_email', label: 'Parent Email', type: 'string' },
    { id: 'amount', label: 'Amount', type: 'number' },
    { id: 'status', label: 'Payment Status', type: 'string' },
    { id: 'payment_method', label: 'Payment Method', type: 'string' },
    { id: 'created_date', label: 'Payment Date', type: 'date' },
  ],
  campers: [
    { id: 'first_name', label: 'First Name', type: 'string' },
    { id: 'last_name', label: 'Last Name', type: 'string' },
    { id: 'parent_email', label: 'Parent Email', type: 'string' },
    { id: 'grade', label: 'Grade', type: 'string' },
    { id: 'date_of_birth', label: 'Date of Birth', type: 'date' },
    { id: 'allergies', label: 'Allergies', type: 'string' },
  ],
  orders: [
    { id: 'parent_email', label: 'Parent Email', type: 'string' },
    { id: 'total', label: 'Total Amount', type: 'number' },
    { id: 'payment_status', label: 'Payment Status', type: 'string' },
    { id: 'created_date', label: 'Order Date', type: 'date' },
  ],
  sessions: [
    { id: 'name', label: 'Session Name', type: 'string' },
    { id: 'start_date', label: 'Start Date', type: 'date' },
    { id: 'end_date', label: 'End Date', type: 'date' },
    { id: 'price', label: 'Price', type: 'number' },
    { id: 'capacity', label: 'Capacity', type: 'number' },
  ],
};

const AGGREGATE_FUNCTIONS = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];

export default function CustomReportBuilder() {
  const [reportName, setReportName] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [dataSource, setDataSource] = useState('');
  const [selectedFields, setSelectedFields] = useState([]);
  const [filters, setFilters] = useState([]);
  const [groupBy, setGroupBy] = useState('');
  const [aggregations, setAggregations] = useState([]);
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [reportResults, setReportResults] = useState(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState(null);

  const queryClient = useQueryClient();

  // Fetch all data sources
  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['rb-registrations'],
    queryFn: () => base44.entities.Registration.list()
  });

  const { data: paymentsRaw = [] } = useQuery({
    queryKey: ['rb-payments'],
    queryFn: () => base44.entities.Payment.list()
  });

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['rb-campers'],
    queryFn: () => base44.entities.Camper.list()
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['rb-orders'],
    queryFn: () => base44.entities.Order.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['rb-sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: savedReportsRaw = [] } = useQuery({
    queryKey: ['saved-reports'],
    queryFn: () => base44.entities.SavedReport.list('-created_date')
  });

  const { data: currentUser } = useQuery({
    queryKey: ['current-user-rb'],
    queryFn: () => base44.auth.me()
  });

  const saveReportMutation = useMutation({
    mutationFn: (reportData) => {
      if (editingReport) {
        return base44.entities.SavedReport.update(editingReport.id, reportData);
      }
      return base44.entities.SavedReport.create(reportData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['saved-reports']);
      toast.success(editingReport ? 'Report updated' : 'Report saved');
      setSaveDialogOpen(false);
      setEditingReport(null);
    }
  });

  const deleteReportMutation = useMutation({
    mutationFn: (id) => base44.entities.SavedReport.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['saved-reports']);
      toast.success('Report deleted');
    }
  });

  const updateLastRunMutation = useMutation({
    mutationFn: (id) => base44.entities.SavedReport.update(id, {
      last_run_date: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['saved-reports']);
    }
  });

  const registrations = toArray(registrationsRaw);
  const payments = toArray(paymentsRaw);
  const campers = toArray(campersRaw);
  const orders = toArray(ordersRaw);
  const sessions = toArray(sessionsRaw);
  const savedReports = toArray(savedReportsRaw);

  const dataSourceMap = { registrations, payments, campers, orders, sessions };

  const currentFields = dataSource ? FIELD_DEFINITIONS[dataSource] : [];

  const toggleField = (fieldId) => {
    setSelectedFields(prev =>
      prev.includes(fieldId)
        ? prev.filter(f => f !== fieldId)
        : [...prev, fieldId]
    );
  };

  const addFilter = () => {
    setFilters([...filters, { field: '', operator: 'equals', value: '' }]);
  };

  const updateFilter = (index, updates) => {
    const newFilters = [...filters];
    newFilters[index] = { ...newFilters[index], ...updates };
    setFilters(newFilters);
  };

  const removeFilter = (index) => {
    setFilters(filters.filter((_, i) => i !== index));
  };

  const addAggregation = () => {
    setAggregations([...aggregations, { function: 'COUNT', field: '' }]);
  };

  const updateAggregation = (index, updates) => {
    const newAggs = [...aggregations];
    newAggs[index] = { ...newAggs[index], ...updates };
    setAggregations(newAggs);
  };

  const removeAggregation = (index) => {
    setAggregations(aggregations.filter((_, i) => i !== index));
  };

  const loadReport = (report) => {
    const config = report.configuration;
    setReportName(report.name);
    setReportDescription(report.description || '');
    setDataSource(report.data_source);
    setSelectedFields(config.selectedFields || []);
    setFilters(config.filters || []);
    setGroupBy(config.groupBy || '');
    setAggregations(config.aggregations || []);
    setSortBy(config.sortBy || '');
    setSortOrder(config.sortDirection || 'asc');
    setLoadDialogOpen(false);
    toast.success(`Loaded report: ${report.name}`);
  };

  const handleSaveReport = () => {
    if (!reportName.trim()) {
      toast.error('Please enter a report name');
      return;
    }

    const reportData = {
      name: reportName,
      description: reportDescription,
      data_source: dataSource,
      configuration: {
        selectedFields,
        filters,
        groupBy,
        aggregations,
        sortBy,
        sortDirection: sortOrder
      },
      created_by_email: currentUser?.email
    };

    saveReportMutation.mutate(reportData);
  };

  const handleEditReport = (report) => {
    setEditingReport(report);
    setReportName(report.name);
    setReportDescription(report.description || '');
    setSaveDialogOpen(true);
  };

  const runReport = () => {
    if (!dataSource || selectedFields.length === 0) {
      toast.error('Please select a data source and at least one field');
      return;
    }

    // Update last run date if this is a saved report
    if (editingReport) {
      updateLastRunMutation.mutate(editingReport.id);
    }

    let data = [...dataSourceMap[dataSource]];

    // Apply filters
    filters.forEach(filter => {
      if (filter.field && filter.value) {
        data = data.filter(item => {
          const value = item[filter.field];
          switch (filter.operator) {
            case 'equals':
              return String(value) === String(filter.value);
            case 'contains':
              return String(value).toLowerCase().includes(String(filter.value).toLowerCase());
            case 'greater_than':
              return Number(value) > Number(filter.value);
            case 'less_than':
              return Number(value) < Number(filter.value);
            default:
              return true;
          }
        });
      }
    });

    // Apply grouping and aggregation
    if (groupBy && aggregations.length > 0) {
      const grouped = {};
      data.forEach(item => {
        const key = item[groupBy];
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key].push(item);
      });

      data = Object.entries(grouped).map(([key, items]) => {
        const result = { [groupBy]: key };
        aggregations.forEach(agg => {
          if (agg.field) {
            const values = items.map(i => Number(i[agg.field])).filter(v => !isNaN(v));
            switch (agg.function) {
              case 'COUNT':
                result[`${agg.function}_${agg.field}`] = items.length;
                break;
              case 'SUM':
                result[`${agg.function}_${agg.field}`] = values.reduce((a, b) => a + b, 0);
                break;
              case 'AVG':
                result[`${agg.function}_${agg.field}`] = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
                break;
              case 'MIN':
                result[`${agg.function}_${agg.field}`] = Math.min(...values);
                break;
              case 'MAX':
                result[`${agg.function}_${agg.field}`] = Math.max(...values);
                break;
            }
          }
        });
        return result;
      });
    } else {
      // Select only chosen fields
      data = data.map(item => {
        const filtered = {};
        selectedFields.forEach(field => {
          filtered[field] = item[field];
        });
        return filtered;
      });
    }

    // Apply sorting
    if (sortBy) {
      data.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        const comparison = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
        return sortOrder === 'asc' ? comparison : -comparison;
      });
    }

    setReportResults(data);
    toast.success(`Report generated with ${data.length} rows`);
  };

  const exportToCSV = () => {
    if (!reportResults || reportResults.length === 0) return;

    const headers = Object.keys(reportResults[0]);
    const csv = [
      headers.join(','),
      ...reportResults.map(row =>
        headers.map(h => `"${row[h] || ''}"`).join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportName || 'custom-report'}-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Custom Report Builder</h1>
          <p className="text-sm text-gray-500 mt-1">Create and save custom reports with advanced filtering</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLoadDialogOpen(true)}>
            <FolderOpen className="w-4 h-4 mr-2" />
            Load Report
          </Button>
          <Button variant="outline" onClick={() => setSaveDialogOpen(true)}>
            <Save className="w-4 h-4 mr-2" />
            Save Report
          </Button>
          <Button onClick={runReport} className="bg-green-600 hover:bg-green-700">
            <Play className="w-4 h-4 mr-2" />
            Run Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <div className="col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="w-5 h-5" />
                Data Source
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Report Name</Label>
                <Input
                  placeholder="My Custom Report"
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                />
              </div>

              <div>
                <Label>Select Data Source *</Label>
                <Select value={dataSource} onValueChange={setDataSource}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose data source..." />
                  </SelectTrigger>
                  <SelectContent>
                    {DATA_SOURCES.map(ds => (
                      <SelectItem key={ds.id} value={ds.id}>{ds.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {dataSource && (
                <>
                  <div>
                    <Label className="mb-2 block">Select Fields *</Label>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {currentFields.map(field => (
                        <div key={field.id} className="flex items-center gap-2">
                          <Checkbox
                            id={field.id}
                            checked={selectedFields.includes(field.id)}
                            onCheckedChange={() => toggleField(field.id)}
                          />
                          <Label htmlFor={field.id} className="cursor-pointer text-sm">
                            {field.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Sort By</Label>
                    <div className="flex gap-2">
                      <Select value={sortBy} onValueChange={setSortBy}>
                        <SelectTrigger>
                          <SelectValue placeholder="Field..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>None</SelectItem>
                          {selectedFields.map(f => {
                            const field = currentFields.find(cf => cf.id === f);
                            return (
                              <SelectItem key={f} value={f}>{field?.label}</SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <Select value={sortOrder} onValueChange={setSortOrder}>
                        <SelectTrigger className="w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asc">Asc</SelectItem>
                          <SelectItem value="desc">Desc</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {dataSource && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Filter className="w-5 h-5" />
                    Filters
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={addFilter}>
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {filters.map((filter, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <div className="flex-1 space-y-2">
                      <Select
                        value={filter.field}
                        onValueChange={(v) => updateFilter(idx, { field: v })}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="Field..." />
                        </SelectTrigger>
                        <SelectContent>
                          {currentFields.map(f => (
                            <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={filter.operator}
                        onValueChange={(v) => updateFilter(idx, { operator: v })}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="equals">Equals</SelectItem>
                          <SelectItem value="contains">Contains</SelectItem>
                          <SelectItem value="greater_than">Greater Than</SelectItem>
                          <SelectItem value="less_than">Less Than</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Value..."
                        value={filter.value}
                        onChange={(e) => updateFilter(idx, { value: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => removeFilter(idx)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
                {filters.length === 0 && (
                  <p className="text-xs text-gray-500 text-center py-4">
                    No filters applied
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {dataSource && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Group & Aggregate
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs">Group By</Label>
                  <Select value={groupBy} onValueChange={setGroupBy}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Field..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>None</SelectItem>
                      {selectedFields.map(f => {
                        const field = currentFields.find(cf => cf.id === f);
                        return (
                          <SelectItem key={f} value={f}>{field?.label}</SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {groupBy && (
                  <>
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Aggregations</Label>
                      <Button variant="outline" size="sm" onClick={addAggregation}>
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>

                    {aggregations.map((agg, idx) => (
                      <div key={idx} className="flex gap-2 items-start">
                        <div className="flex-1 space-y-2">
                          <Select
                            value={agg.function}
                            onValueChange={(v) => updateAggregation(idx, { function: v })}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {AGGREGATE_FUNCTIONS.map(fn => (
                                <SelectItem key={fn} value={fn}>{fn}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select
                            value={agg.field}
                            onValueChange={(v) => updateAggregation(idx, { field: v })}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="Field..." />
                            </SelectTrigger>
                            <SelectContent>
                              {currentFields.filter(f => f.type === 'number').map(f => (
                                <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => removeAggregation(idx)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Results Panel */}
        <div className="col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Report Results</CardTitle>
                {reportResults && reportResults.length > 0 && (
                  <Button variant="outline" size="sm" onClick={exportToCSV}>
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {reportResults ? (
                reportResults.length > 0 ? (
                  <div className="border rounded-lg overflow-auto max-h-[600px]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.keys(reportResults[0]).map(key => (
                            <TableHead key={key}>{key}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportResults.map((row, idx) => (
                          <TableRow key={idx}>
                            {Object.values(row).map((val, i) => (
                              <TableCell key={i} className="text-sm">
                                {typeof val === 'number' ? val.toFixed(2) : String(val || '-')}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No results found with current filters</p>
                  </div>
                )
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium mb-1">Configure your report</p>
                  <p className="text-sm">Select a data source and fields, then click "Run Report"</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Save Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingReport ? 'Update Report' : 'Save Report'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Report Name *</Label>
              <Input
                placeholder="e.g., Monthly Revenue Summary"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                className="mt-2"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                placeholder="Brief description of what this report shows..."
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                className="mt-2"
              />
            </div>
            {!dataSource && (
              <p className="text-sm text-amber-600">⚠️ Please configure your report before saving</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setSaveDialogOpen(false);
              setEditingReport(null);
            }}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveReport}
              disabled={!reportName.trim() || !dataSource || saveReportMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {saveReportMutation.isPending ? 'Saving...' : (editingReport ? 'Update' : 'Save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Load Report Dialog */}
      <Dialog open={loadDialogOpen} onOpenChange={setLoadDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Load Saved Report</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {savedReports.length > 0 ? (
              <div className="space-y-2">
                {savedReports.map(report => (
                  <div key={report.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-gray-400" />
                        <p className="font-medium">{report.name}</p>
                        <Badge variant="outline" className="text-xs">{report.data_source}</Badge>
                      </div>
                      {report.description && (
                        <p className="text-sm text-gray-500 mt-1">{report.description}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        Created by {report.created_by_email} • 
                        {report.last_run_date ? ` Last run: ${format(parseISO(report.last_run_date), 'MMM d, yyyy')}` : ' Never run'}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => loadReport(report)}
                      >
                        <Play className="w-4 h-4 mr-1" />
                        Load
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditReport(report)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm(`Delete report "${report.name}"?`)) {
                            deleteReportMutation.mutate(report.id);
                          }
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Database className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No saved reports yet</p>
                <p className="text-sm mt-1">Configure and save a report to get started</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}