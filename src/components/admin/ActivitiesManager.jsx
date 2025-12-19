import React, { useState } from 'react';
import { toArray, safeString } from '@/lib/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, Edit2, Trash2, Calendar, ShoppingBag, Copy,
  ChevronDown, ChevronRight, MapPin, Layers, Gift, Heart, DollarSign, Eye, Clock, Activity
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { format, parseISO, addWeeks } from 'date-fns';
import SessionDetailsDialog from './SessionDetailsDialog';
import SessionDetailsEditor from './SessionDetailsEditor';
import SessionActivitiesDialog from './SessionActivitiesDialog';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function ActivitiesManager() {
  const [activeTab, setActiveTab] = useState('locations');
  const [expandedLocations, setExpandedLocations] = useState(new Set());
  const [expandedPrograms, setExpandedPrograms] = useState(new Set());
  
  // Program dialog
  const [programDialogOpen, setProgramDialogOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [programForm, setProgramForm] = useState({
    name: '',
    location_id: '',
    description: '',
    duration_weeks: ''
  });

  // Session dialog
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [sessionForm, setSessionForm] = useState({
    name: '',
    program_id: '',
    start_date: '',
    end_date: '',
    session_type: 'full_week',
    daily_start_time: '',
    daily_end_time: '',
    price: '',
    tax_handling: 'excluded',
    capacity: '',
    eligible_for_rl24: false,
    rl24_time_unit: 'weeks',
    rl24_time_value: '',
    installment_eligible: false
  });

  // Session details dialogs
  const [sessionDetailsOpen, setSessionDetailsOpen] = useState(false);
  const [sessionDetailsEditorOpen, setSessionDetailsEditorOpen] = useState(false);
  const [sessionActivitiesOpen, setSessionActivitiesOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);

  // Merchandise dialog
  const [merchandiseDialogOpen, setMerchandiseDialogOpen] = useState(false);
  const [editingMerchandise, setEditingMerchandise] = useState(null);
  const [merchandiseForm, setMerchandiseForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'apparel',
    image_url: ''
  });

  // Location dialog
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [locationForm, setLocationForm] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    description: ''
  });

  // Add-On dialog
  const [addOnDialogOpen, setAddOnDialogOpen] = useState(false);
  const [editingAddOn, setEditingAddOn] = useState(null);
  const [addOnForm, setAddOnForm] = useState({
    name: '',
    description: '',
    price: '',
    pricing_type: 'per_week',
    category: 'other',
    location_id: ''
  });

  // Donation dialog
  const [donationDialogOpen, setDonationDialogOpen] = useState(false);
  const [editingDonation, setEditingDonation] = useState(null);
  const [donationForm, setDonationForm] = useState({
    campaign_name: '',
    description: '',
    goal_amount: '',
    suggested_amounts: '25,50,100,250',
    start_date: '',
    end_date: '',
    image_url: ''
  });

  const queryClient = useQueryClient();

  const { data: locationsRaw = [] } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const { data: programsRaw = [] } = useQuery({
    queryKey: ['admin-programs'],
    queryFn: () => base44.entities.Program.list()
  });

  const { data: sessionsRaw = [] } = useQuery({
    queryKey: ['admin-sessions'],
    queryFn: () => base44.entities.CampSession.list('-start_date')
  });

  const { data: merchandiseRaw = [] } = useQuery({
    queryKey: ['admin-merchandise'],
    queryFn: () => base44.entities.Merchandise.list()
  });

  const { data: addOnsRaw = [] } = useQuery({
    queryKey: ['admin-addons'],
    queryFn: () => base44.entities.AddOn.list()
  });

  const { data: donationsRaw = [] } = useQuery({
    queryKey: ['admin-donations'],
    queryFn: () => base44.entities.Donation.list()
  });

  const { data: donationRecordsRaw = [] } = useQuery({
    queryKey: ['admin-donation-records'],
    queryFn: () => base44.entities.DonationRecord.list()
  });

  const { data: installmentPlansRaw = [] } = useQuery({
    queryKey: ['installment-plans'],
    queryFn: () => base44.entities.InstallmentPlan.list()
  });

  const { data: sessionActivitiesRaw = [] } = useQuery({
    queryKey: ['session-activities'],
    queryFn: () => base44.entities.SessionActivity.list()
  });

  const locations = toArray(locationsRaw);
  const programs = toArray(programsRaw);
  const sessions = toArray(sessionsRaw);
  const merchandise = toArray(merchandiseRaw);
  const addOns = toArray(addOnsRaw);
  const donations = toArray(donationsRaw);
  const donationRecords = toArray(donationRecordsRaw);
  const installmentPlans = toArray(installmentPlansRaw);
  const sessionActivities = toArray(sessionActivitiesRaw);

  // Mutations
  const createProgramMutation = useMutation({
    mutationFn: (data) => base44.entities.Program.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-programs']);
      setProgramDialogOpen(false);
      resetProgramForm();
    }
  });

  const updateProgramMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Program.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-programs']);
      setProgramDialogOpen(false);
      resetProgramForm();
    }
  });

  const duplicateProgramMutation = useMutation({
    mutationFn: async (programId) => {
      const program = programs.find(p => p.id === programId);
      const programSessions = sessions.filter(s => s.program_id === programId);
      
      // Create new program
      const newProgram = await base44.entities.Program.create({
        name: `${program.name} (Copy)`,
        location_id: program.location_id,
        description: program.description,
        duration_weeks: program.duration_weeks,
        is_active: program.is_active
      });

      // Duplicate all sessions
      await Promise.all(programSessions.map(session => 
        base44.entities.CampSession.create({
          name: session.name,
          program_id: newProgram.id,
          start_date: session.start_date,
          end_date: session.end_date,
          session_type: session.session_type,
          price: session.price,
          capacity: session.capacity,
          is_active: session.is_active
        })
      ));
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-programs']);
      queryClient.invalidateQueries(['admin-sessions']);
    }
  });

  const createSessionMutation = useMutation({
    mutationFn: (data) => base44.entities.CampSession.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-sessions']);
      setSessionDialogOpen(false);
      resetSessionForm();
    }
  });

  const updateSessionMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CampSession.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-sessions']);
      setSessionDialogOpen(false);
      setSessionDetailsEditorOpen(false);
      resetSessionForm();
    }
  });

  const saveSessionDetails = async (details) => {
    if (selectedSession) {
      await updateSessionMutation.mutateAsync({
        id: selectedSession.id,
        data: details
      });
      setSessionDetailsEditorOpen(false);
      setSelectedSession(null);
    }
  };

  const createMerchandiseMutation = useMutation({
    mutationFn: (data) => base44.entities.Merchandise.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-merchandise']);
      setMerchandiseDialogOpen(false);
      resetMerchandiseForm();
    }
  });

  const updateMerchandiseMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Merchandise.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-merchandise']);
      setMerchandiseDialogOpen(false);
      resetMerchandiseForm();
    }
  });

  const duplicateMerchandiseMutation = useMutation({
    mutationFn: async (itemId) => {
      const item = merchandise.find(m => m.id === itemId);
      await base44.entities.Merchandise.create({
        name: `${item.name} (Copy)`,
        description: item.description,
        price: item.price,
        category: item.category,
        image_url: item.image_url,
        sizes_available: item.sizes_available,
        is_active: item.is_active
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-merchandise']);
    }
  });

  const createLocationMutation = useMutation({
    mutationFn: (data) => base44.entities.CampLocation.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-locations']);
      setLocationDialogOpen(false);
      resetLocationForm();
    }
  });

  const updateLocationMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CampLocation.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-locations']);
      setLocationDialogOpen(false);
      resetLocationForm();
    }
  });

  const toggleLocationStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.CampLocation.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries(['admin-locations'])
  });

  const toggleProgramStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Program.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries(['admin-programs'])
  });

  const createAddOnMutation = useMutation({
    mutationFn: (data) => base44.entities.AddOn.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-addons']);
      setAddOnDialogOpen(false);
      resetAddOnForm();
    }
  });

  const updateAddOnMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.AddOn.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-addons']);
      setAddOnDialogOpen(false);
      resetAddOnForm();
    }
  });

  const createDonationMutation = useMutation({
    mutationFn: (data) => base44.entities.Donation.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-donations']);
      setDonationDialogOpen(false);
      resetDonationForm();
    }
  });

  const updateDonationMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Donation.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-donations']);
      setDonationDialogOpen(false);
      resetDonationForm();
    }
  });

  // Reset forms
  const resetProgramForm = () => {
    setProgramForm({ name: '', location_id: '', description: '', duration_weeks: '' });
    setEditingProgram(null);
  };

  const resetSessionForm = () => {
    setSessionForm({ 
      name: '', 
      program_id: '', 
      start_date: '', 
      end_date: '', 
      session_type: 'full_week',
      daily_start_time: '',
      daily_end_time: '',
      price: '', 
      tax_handling: 'excluded',
      capacity: '',
      eligible_for_rl24: false,
      rl24_time_unit: 'weeks',
      rl24_time_value: '',
      installment_eligible: false
    });
    setEditingSession(null);
  };

  const resetMerchandiseForm = () => {
    setMerchandiseForm({ name: '', description: '', price: '', category: 'apparel', image_url: '' });
    setEditingMerchandise(null);
  };

  const resetLocationForm = () => {
    setLocationForm({ name: '', address: '', phone: '', email: '', description: '' });
    setEditingLocation(null);
  };

  const resetAddOnForm = () => {
    setAddOnForm({ name: '', description: '', price: '', pricing_type: 'per_week', category: 'other', location_id: '' });
    setEditingAddOn(null);
  };

  const resetDonationForm = () => {
    setDonationForm({ campaign_name: '', description: '', goal_amount: '', suggested_amounts: '25,50,100,250', start_date: '', end_date: '', image_url: '' });
    setEditingDonation(null);
  };

  // Handlers
  const handleProgramSubmit = () => {
    const data = {
      ...programForm,
      duration_weeks: parseInt(programForm.duration_weeks)
    };
    
    if (editingProgram) {
      updateProgramMutation.mutate({ id: editingProgram.id, data });
    } else {
      createProgramMutation.mutate(data);
    }
  };

  const handleSessionSubmit = () => {
    const data = {
      ...sessionForm,
      price: parseFloat(sessionForm.price),
      capacity: parseInt(sessionForm.capacity),
      rl24_time_value: sessionForm.rl24_time_value ? parseFloat(sessionForm.rl24_time_value) : null
    };
    
    if (editingSession) {
      updateSessionMutation.mutate({ id: editingSession.id, data });
    } else {
      createSessionMutation.mutate(data);
    }
  };

  const handleMerchandiseSubmit = () => {
    const data = {
      ...merchandiseForm,
      price: parseFloat(merchandiseForm.price)
    };
    
    if (editingMerchandise) {
      updateMerchandiseMutation.mutate({ id: editingMerchandise.id, data });
    } else {
      createMerchandiseMutation.mutate(data);
    }
  };

  const handleLocationSubmit = () => {
    if (editingLocation) {
      updateLocationMutation.mutate({ id: editingLocation.id, data: locationForm });
    } else {
      createLocationMutation.mutate(locationForm);
    }
  };

  const handleAddOnSubmit = () => {
    const data = {
      ...addOnForm,
      price: parseFloat(addOnForm.price)
    };
    
    if (editingAddOn) {
      updateAddOnMutation.mutate({ id: editingAddOn.id, data });
    } else {
      createAddOnMutation.mutate(data);
    }
  };

  const handleDonationSubmit = () => {
    const data = {
      ...donationForm,
      goal_amount: parseFloat(donationForm.goal_amount),
      suggested_amounts: donationForm.suggested_amounts.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n))
    };
    
    if (editingDonation) {
      updateDonationMutation.mutate({ id: editingDonation.id, data });
    } else {
      createDonationMutation.mutate(data);
    }
  };

  const openProgramDialog = (program = null, locationId = null) => {
    if (program) {
      setEditingProgram(program);
      setProgramForm({
        name: program.name,
        location_id: program.location_id,
        description: program.description || '',
        duration_weeks: program.duration_weeks.toString()
      });
    } else if (locationId) {
      setProgramForm({ ...programForm, location_id: locationId });
    }
    setProgramDialogOpen(true);
  };

  const openSessionDialog = (session = null, programId = null) => {
    if (session) {
      setEditingSession(session);
      setSessionForm({
        name: session.name,
        program_id: session.program_id,
        start_date: session.start_date,
        end_date: session.end_date,
        session_type: session.session_type,
        daily_start_time: session.daily_start_time || '',
        daily_end_time: session.daily_end_time || '',
        price: session.price.toString(),
        tax_handling: session.tax_handling || 'excluded',
        capacity: session.capacity.toString(),
        eligible_for_rl24: session.eligible_for_rl24 || false,
        rl24_time_unit: session.rl24_time_unit || 'weeks',
        rl24_time_value: session.rl24_time_value?.toString() || '',
        installment_eligible: session.installment_eligible || false
      });
    } else if (programId) {
      setSessionForm({ ...sessionForm, program_id: programId });
    }
    setSessionDialogOpen(true);
  };

  const openMerchandiseDialog = (item = null) => {
    if (item) {
      setEditingMerchandise(item);
      setMerchandiseForm({
        name: item.name,
        description: item.description || '',
        price: item.price.toString(),
        category: item.category,
        image_url: item.image_url || ''
      });
    }
    setMerchandiseDialogOpen(true);
  };

  const openLocationDialog = (location = null) => {
    if (location) {
      setEditingLocation(location);
      setLocationForm({
        name: location.name,
        address: location.address || '',
        phone: location.phone || '',
        email: location.email || '',
        description: location.description || ''
      });
    }
    setLocationDialogOpen(true);
  };

  const openAddOnDialog = (addOn = null) => {
    if (addOn) {
      setEditingAddOn(addOn);
      setAddOnForm({
        name: addOn.name,
        description: addOn.description || '',
        price: addOn.price.toString(),
        pricing_type: addOn.pricing_type,
        category: addOn.category,
        location_id: addOn.location_id || ''
      });
    }
    setAddOnDialogOpen(true);
  };

  const openDonationDialog = (donation = null) => {
    if (donation) {
      setEditingDonation(donation);
      setDonationForm({
        campaign_name: donation.campaign_name,
        description: donation.description || '',
        goal_amount: donation.goal_amount.toString(),
        suggested_amounts: donation.suggested_amounts?.join(',') || '25,50,100,250',
        start_date: donation.start_date || '',
        end_date: donation.end_date || '',
        image_url: donation.image_url || ''
      });
    }
    setDonationDialogOpen(true);
  };

  const toggleLocation = (locationId) => {
    setExpandedLocations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(locationId)) {
        newSet.delete(locationId);
      } else {
        newSet.add(locationId);
      }
      return newSet;
    });
  };

  const toggleProgram = (programId) => {
    setExpandedPrograms(prev => {
      const newSet = new Set(prev);
      if (newSet.has(programId)) {
        newSet.delete(programId);
      } else {
        newSet.add(programId);
      }
      return newSet;
    });
  };

  const getLocationPrograms = (locationId) => {
    return programs.filter(p => p.location_id === locationId);
  };

  const getProgramSessions = (programId) => {
    return sessions.filter(s => s.program_id === programId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Activities & Store</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="locations" className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            Locations
          </TabsTrigger>
          <TabsTrigger value="programs" className="flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Programs & Sessions
          </TabsTrigger>
          <TabsTrigger value="merchandise" className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            Merchandise
          </TabsTrigger>
          <TabsTrigger value="addons" className="flex items-center gap-2">
            <Gift className="w-4 h-4" />
            Add-Ons
          </TabsTrigger>
          <TabsTrigger value="donations" className="flex items-center gap-2">
            <Heart className="w-4 h-4" />
            Donations
          </TabsTrigger>
        </TabsList>

        {/* LOCATIONS TAB */}
        <TabsContent value="locations">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Camp Locations</CardTitle>
                <Button
                  className="bg-orange-500 hover:bg-orange-600"
                  onClick={() => openLocationDialog()}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Location
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {locations.map(location => (
                  <Card key={location.id} className="border">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg">{location.name}</h3>
                            <Badge variant={location.status === 'published' ? 'default' : 'secondary'}>
                              {location.status === 'published' ? 'Published' : 'Draft'}
                            </Badge>
                          </div>
                          {location.address && (
                            <p className="text-sm text-gray-600 mt-1">{location.address}</p>
                          )}
                          <div className="flex gap-4 mt-2 text-sm text-gray-500">
                            {location.phone && <span>📞 {location.phone}</span>}
                            {location.email && <span>📧 {location.email}</span>}
                          </div>
                          {location.description && (
                            <p className="text-sm text-gray-500 mt-2">{location.description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-3">
                            <Switch
                              checked={location.status === 'published'}
                              onCheckedChange={(checked) => 
                                toggleLocationStatus.mutate({ 
                                  id: location.id, 
                                  status: checked ? 'published' : 'draft' 
                                })
                              }
                            />
                            <span className="text-sm text-gray-600">
                              {location.status === 'published' ? 'Visible to parents' : 'Hidden from parents'}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openLocationDialog(location)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {locations.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No locations added yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PROGRAMS TAB */}
        <TabsContent value="programs">
          <Card className="border-0 shadow-md">
            <CardContent className="p-6">
              <div className="space-y-4">
                {locations.map(location => {
                  const locationPrograms = getLocationPrograms(location.id);
                  const isExpanded = expandedLocations.has(location.id);
                  
                  return (
                    <div key={location.id} className="border rounded-lg">
                      {/* Location Header */}
                      <div className="flex items-center justify-between p-4 bg-slate-50">
                        <div className="flex items-center gap-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleLocation(location.id)}
                          >
                            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </Button>
                          <MapPin className="w-5 h-5 text-slate-600" />
                          <div>
                            <h3 className="font-semibold text-lg">{location.name}</h3>
                            <p className="text-sm text-slate-500">{locationPrograms.length} programs</p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="bg-orange-500 hover:bg-orange-600"
                          onClick={() => openProgramDialog(null, location.id)}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add Program
                        </Button>
                      </div>

                      {/* Programs */}
                      {isExpanded && (
                        <div className="p-4 space-y-3">
                          {locationPrograms.map(program => {
                            const programSessions = getProgramSessions(program.id);
                            const isProgramExpanded = expandedPrograms.has(program.id);
                            
                            return (
                              <div key={program.id} className="border rounded-lg bg-white">
                                {/* Program Header */}
                                <div className="flex items-center justify-between p-3 bg-slate-50">
                                  <div className="flex items-center gap-3 flex-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => toggleProgram(program.id)}
                                    >
                                      {isProgramExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                    </Button>
                                    <Calendar className="w-5 h-5 text-blue-600" />
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2">
                                        <h4 className="font-semibold">{program.name}</h4>
                                        <Badge variant={program.status === 'published' ? 'default' : 'secondary'} className="text-xs">
                                          {program.status === 'published' ? 'Published' : 'Draft'}
                                        </Badge>
                                      </div>
                                      <p className="text-sm text-slate-500">
                                        {program.duration_weeks} weeks • {programSessions.length} sessions
                                      </p>
                                      <div className="flex items-center gap-2 mt-1">
                                        <Switch
                                          checked={program.status === 'published'}
                                          onCheckedChange={(checked) => 
                                            toggleProgramStatus.mutate({ 
                                              id: program.id, 
                                              status: checked ? 'published' : 'draft' 
                                            })
                                          }
                                        />
                                        <span className="text-xs text-gray-500">
                                          {program.status === 'published' ? 'Visible' : 'Hidden'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => duplicateProgramMutation.mutate(program.id)}
                                    >
                                      <Copy className="w-4 h-4 mr-1" />
                                      Duplicate
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => openProgramDialog(program)}
                                    >
                                      <Edit2 className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openSessionDialog(null, program.id)}
                                    >
                                      <Plus className="w-4 h-4 mr-1" />
                                      Add Session
                                    </Button>
                                  </div>
                                </div>

                                {/* Sessions */}
                                {isProgramExpanded && programSessions.length > 0 && (
                                  <div className="p-3">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Name</TableHead>
                                          <TableHead>Dates</TableHead>
                                          <TableHead>Type</TableHead>
                                          <TableHead>Price</TableHead>
                                          <TableHead>Capacity</TableHead>
                                          <TableHead>Enrolled</TableHead>
                                          <TableHead>Activities</TableHead>
                                          <TableHead></TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                       {programSessions.map(session => (
                                         <TableRow key={session.id}>
                                           <TableCell className="font-medium">{session.name}</TableCell>
                                           <TableCell className="text-sm">
                                             {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d')}
                                           </TableCell>
                                           <TableCell>
                                             <Badge variant="outline">
                                               {session.session_type === 'full_week' ? 'Full Week' : 'Drop-in'}
                                             </Badge>
                                           </TableCell>
                                           <TableCell>${session.price}</TableCell>
                                           <TableCell>{session.capacity}</TableCell>
                                           <TableCell>
                                             <Link to={createPageUrl(`SessionEnrollments?session_id=${session.id}`)}>
                                               <Button variant="link" className="p-0 h-auto text-orange-600 hover:text-orange-700">
                                                 {session.enrolled_count || 0}
                                               </Button>
                                             </Link>
                                           </TableCell>
                                           <TableCell>
                                             <Button
                                               variant="ghost"
                                               size="sm"
                                               onClick={() => {
                                                 setSelectedSession(session);
                                                 setSessionActivitiesOpen(true);
                                               }}
                                               className="text-orange-600"
                                             >
                                               <Activity className="w-4 h-4 mr-1" />
                                               {sessionActivities.filter(a => a.session_id === session.id).length}
                                             </Button>
                                           </TableCell>
                                           <TableCell>
                                             <div className="flex gap-1">
                                               <Button
                                                 variant="ghost"
                                                 size="icon"
                                                 onClick={() => {
                                                   setSelectedSession(session);
                                                   setSessionDetailsOpen(true);
                                                 }}
                                                 title="View Details"
                                               >
                                                 <Eye className="w-4 h-4" />
                                               </Button>
                                               <Button
                                                 variant="ghost"
                                                 size="icon"
                                                 onClick={() => openSessionDialog(session)}
                                                 title="Edit Session"
                                               >
                                                 <Edit2 className="w-4 h-4" />
                                               </Button>
                                               <Button
                                                 variant="ghost"
                                                 size="icon"
                                                 onClick={() => {
                                                   setSelectedSession(session);
                                                   setSessionDetailsEditorOpen(true);
                                                 }}
                                                 title="Edit Details"
                                                 className="text-orange-600"
                                               >
                                                 <Plus className="w-4 h-4" />
                                               </Button>
                                             </div>
                                           </TableCell>
                                         </TableRow>
                                       ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                )}
                                {isProgramExpanded && programSessions.length === 0 && (
                                  <div className="p-6 text-center text-slate-500">
                                    No sessions yet. Click "Add Session" to create one.
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          
                          {locationPrograms.length === 0 && (
                            <div className="text-center py-8 text-slate-500">
                              No programs yet. Click "Add Program" to create one.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ADD-ONS TAB */}
        <TabsContent value="addons">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Add-Ons & Upgrades</CardTitle>
                <Button
                  className="bg-orange-500 hover:bg-orange-600"
                  onClick={() => openAddOnDialog()}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Pricing Type</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {addOns.map(addOn => {
                    const location = locations.find(l => l.id === addOn.location_id);
                    return (
                      <TableRow key={addOn.id}>
                        <TableCell className="font-medium">{addOn.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{addOn.category}</Badge>
                        </TableCell>
                        <TableCell>${addOn.price}</TableCell>
                        <TableCell className="capitalize">{addOn.pricing_type.replace('_', ' ')}</TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {location?.name || 'All Locations'}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openAddOnDialog(addOn)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {addOns.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Gift className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No add-ons created yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* DONATIONS TAB */}
        <TabsContent value="donations">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Fundraising Campaigns</CardTitle>
                <Button
                  className="bg-orange-500 hover:bg-orange-600"
                  onClick={() => openDonationDialog()}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Campaign
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {donations.map(donation => {
                  const raised = donationRecords
                    .filter(r => r.donation_campaign_id === donation.id && r.payment_status === 'completed')
                    .reduce((sum, r) => sum + r.amount, 0);
                  const progress = (raised / donation.goal_amount) * 100;
                  
                  return (
                    <Card key={donation.id} className="border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">{donation.campaign_name}</h3>
                            {donation.description && (
                              <p className="text-sm text-gray-600 mt-1">{donation.description}</p>
                            )}
                            {donation.start_date && donation.end_date && (
                              <p className="text-xs text-gray-500 mt-2">
                                {format(parseISO(donation.start_date), 'MMM d')} - {format(parseISO(donation.end_date), 'MMM d, yyyy')}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDonationDialog(donation)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Progress</span>
                            <span className="font-semibold">${raised.toLocaleString()} / ${donation.goal_amount.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3">
                            <div 
                              className="bg-gradient-to-r from-orange-500 to-pink-500 h-3 rounded-full transition-all"
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-500">{progress.toFixed(1)}% of goal</p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                {donations.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <Heart className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No donation campaigns yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MERCHANDISE TAB */}
        <TabsContent value="merchandise">
          <Card className="border-0 shadow-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Store Items</CardTitle>
                <Button
                  className="bg-orange-500 hover:bg-orange-600"
                  onClick={() => openMerchandiseDialog()}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {merchandise.map(item => (
                  <Card key={item.id} className="border">
                    <div className="aspect-video bg-gray-100">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <ShoppingBag className="w-12 h-12" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="text-sm text-gray-500 capitalize">{item.category}</p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="font-bold text-lg">${item.price}</span>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => duplicateMerchandiseMutation.mutate(item.id)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openMerchandiseDialog(item)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {merchandise.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No merchandise added yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Program Dialog */}
      <Dialog open={programDialogOpen} onOpenChange={setProgramDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingProgram ? 'Edit Program' : 'Create Program'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Program Name *</Label>
              <Input
                placeholder="e.g., Summer Camp 2025"
                value={programForm.name}
                onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Location *</Label>
              <Select
                value={programForm.location_id}
                onValueChange={(v) => setProgramForm({ ...programForm, location_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(loc => (
                    <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Duration (Weeks) *</Label>
              <Input
                type="number"
                placeholder="e.g., 8"
                value={programForm.duration_weeks}
                onChange={(e) => setProgramForm({ ...programForm, duration_weeks: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Program description..."
                value={programForm.description}
                onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProgramDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleProgramSubmit}
              disabled={!programForm.name || !programForm.location_id || !programForm.duration_weeks}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingProgram ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Session Dialog */}
      <Dialog open={sessionDialogOpen} onOpenChange={setSessionDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSession ? 'Edit Session' : 'Create Session'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Session Name *</Label>
              <Input
                placeholder="e.g., Week 1"
                value={sessionForm.name}
                onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date *</Label>
                <Input
                  type="date"
                  value={sessionForm.start_date}
                  onChange={(e) => setSessionForm({ ...sessionForm, start_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date *</Label>
                <Input
                  type="date"
                  value={sessionForm.end_date}
                  onChange={(e) => setSessionForm({ ...sessionForm, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Daily Start Time</Label>
                <Input
                  type="time"
                  value={sessionForm.daily_start_time}
                  onChange={(e) => setSessionForm({ ...sessionForm, daily_start_time: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Daily End Time</Label>
                <Input
                  type="time"
                  value={sessionForm.daily_end_time}
                  onChange={(e) => setSessionForm({ ...sessionForm, daily_end_time: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Type *</Label>
              <Select
                value={sessionForm.session_type}
                onValueChange={(v) => setSessionForm({ ...sessionForm, session_type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_week">Full Week</SelectItem>
                  <SelectItem value="drop_in_day">Drop-in Day</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Price *</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={sessionForm.price}
                  onChange={(e) => setSessionForm({ ...sessionForm, price: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Tax Handling *</Label>
                <Select
                  value={sessionForm.tax_handling}
                  onValueChange={(v) => setSessionForm({ ...sessionForm, tax_handling: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="excluded">Taxes Excluded</SelectItem>
                    <SelectItem value="included">Taxes Included</SelectItem>
                    <SelectItem value="waived">Taxes Waived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Capacity *</Label>
              <Input
                type="number"
                placeholder="30"
                value={sessionForm.capacity}
                onChange={(e) => setSessionForm({ ...sessionForm, capacity: e.target.value })}
              />
            </div>

            <div className="border-t pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Eligible for RL-24 Tax Credit (Quebec)</Label>
                  <p className="text-xs text-gray-500">This activity qualifies for Quebec tax credit</p>
                </div>
                <input
                  type="checkbox"
                  checked={sessionForm.eligible_for_rl24}
                  onChange={(e) => setSessionForm({ ...sessionForm, eligible_for_rl24: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
              </div>

              {sessionForm.eligible_for_rl24 && (
                <div className="grid grid-cols-2 gap-4 pl-6">
                  <div className="space-y-2">
                    <Label>RL-24 Time Declared</Label>
                    <Select
                      value={sessionForm.rl24_time_unit}
                      onValueChange={(v) => setSessionForm({ ...sessionForm, rl24_time_unit: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weeks">In Weeks</SelectItem>
                        <SelectItem value="days">In Days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>RL-24 Time Value</Label>
                    <Input
                      type="number"
                      placeholder="e.g., 1"
                      value={sessionForm.rl24_time_value}
                      onChange={(e) => setSessionForm({ ...sessionForm, rl24_time_value: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>

            {installmentPlans.length > 0 && (
              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Eligible for Installment Payments</Label>
                    <p className="text-xs text-gray-500">Allow this session to be paid in installments</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={sessionForm.installment_eligible}
                    onChange={(e) => setSessionForm({ ...sessionForm, installment_eligible: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSessionDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSessionSubmit}
              disabled={!sessionForm.name || !sessionForm.start_date || !sessionForm.end_date || !sessionForm.price || !sessionForm.capacity}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingSession ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Location Dialog */}
      <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLocation ? 'Edit Location' : 'Add Location'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Location Name *</Label>
              <Input
                placeholder="e.g., Main Campus"
                value={locationForm.name}
                onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input
                placeholder="123 Camp Road"
                value={locationForm.address}
                onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  placeholder="(555) 123-4567"
                  value={locationForm.phone}
                  onChange={(e) => setLocationForm({ ...locationForm, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  placeholder="location@camp.com"
                  value={locationForm.email}
                  onChange={(e) => setLocationForm({ ...locationForm, email: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Additional details about this location..."
                value={locationForm.description}
                onChange={(e) => setLocationForm({ ...locationForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLocationDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleLocationSubmit}
              disabled={!locationForm.name}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingLocation ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add-On Dialog */}
      <Dialog open={addOnDialogOpen} onOpenChange={setAddOnDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingAddOn ? 'Edit Add-On' : 'Create Add-On'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                placeholder="e.g., Extended Care, Lunch Program"
                value={addOnForm.name}
                onChange={(e) => setAddOnForm({ ...addOnForm, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select
                  value={addOnForm.category}
                  onValueChange={(v) => setAddOnForm({ ...addOnForm, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="food">Food</SelectItem>
                    <SelectItem value="care">Care</SelectItem>
                    <SelectItem value="transportation">Transportation</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pricing Type *</Label>
                <Select
                  value={addOnForm.pricing_type}
                  onValueChange={(v) => setAddOnForm({ ...addOnForm, pricing_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="per_day">Per Day</SelectItem>
                    <SelectItem value="per_week">Per Week</SelectItem>
                    <SelectItem value="per_session">Per Session</SelectItem>
                    <SelectItem value="one_time">One Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Price *</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={addOnForm.price}
                  onChange={(e) => setAddOnForm({ ...addOnForm, price: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Select
                  value={addOnForm.location_id}
                  onValueChange={(v) => setAddOnForm({ ...addOnForm, location_id: v })}
                >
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
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Details about this add-on..."
                value={addOnForm.description}
                onChange={(e) => setAddOnForm({ ...addOnForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOnDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddOnSubmit}
              disabled={!addOnForm.name || !addOnForm.price}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingAddOn ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Donation Dialog */}
      <Dialog open={donationDialogOpen} onOpenChange={setDonationDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingDonation ? 'Edit Campaign' : 'Create Fundraising Campaign'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Campaign Name *</Label>
              <Input
                placeholder="e.g., New Playground Fund"
                value={donationForm.campaign_name}
                onChange={(e) => setDonationForm({ ...donationForm, campaign_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Tell parents what this fundraiser supports..."
                value={donationForm.description}
                onChange={(e) => setDonationForm({ ...donationForm, description: e.target.value })}
                className="h-24"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Goal Amount *</Label>
                <Input
                  type="number"
                  placeholder="10000"
                  value={donationForm.goal_amount}
                  onChange={(e) => setDonationForm({ ...donationForm, goal_amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Suggested Amounts (comma-separated)</Label>
                <Input
                  placeholder="25,50,100,250"
                  value={donationForm.suggested_amounts}
                  onChange={(e) => setDonationForm({ ...donationForm, suggested_amounts: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={donationForm.start_date}
                  onChange={(e) => setDonationForm({ ...donationForm, start_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={donationForm.end_date}
                  onChange={(e) => setDonationForm({ ...donationForm, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Image URL</Label>
              <Input
                placeholder="https://..."
                value={donationForm.image_url}
                onChange={(e) => setDonationForm({ ...donationForm, image_url: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDonationDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleDonationSubmit}
              disabled={!donationForm.campaign_name || !donationForm.goal_amount}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingDonation ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Session Details Dialogs */}
      <SessionDetailsDialog
        session={selectedSession}
        open={sessionDetailsOpen}
        onClose={() => {
          setSessionDetailsOpen(false);
          setSelectedSession(null);
        }}
      />

      <SessionDetailsEditor
        session={selectedSession}
        open={sessionDetailsEditorOpen}
        onClose={() => {
          setSessionDetailsEditorOpen(false);
          setSelectedSession(null);
        }}
        onSave={saveSessionDetails}
      />

      <SessionActivitiesDialog
        session={selectedSession}
        open={sessionActivitiesOpen}
        onClose={() => {
          setSessionActivitiesOpen(false);
          setSelectedSession(null);
        }}
      />

      {/* Merchandise Dialog */}
      <Dialog open={merchandiseDialogOpen} onOpenChange={setMerchandiseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingMerchandise ? 'Edit Item' : 'Create Store Item'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Item Name *</Label>
              <Input
                placeholder="e.g., Camp T-Shirt"
                value={merchandiseForm.name}
                onChange={(e) => setMerchandiseForm({ ...merchandiseForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select
                value={merchandiseForm.category}
                onValueChange={(v) => setMerchandiseForm({ ...merchandiseForm, category: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apparel">Apparel</SelectItem>
                  <SelectItem value="lunch_plan">Lunch Plan</SelectItem>
                  <SelectItem value="supplies">Supplies</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Price *</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={merchandiseForm.price}
                onChange={(e) => setMerchandiseForm({ ...merchandiseForm, price: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Item description..."
                value={merchandiseForm.description}
                onChange={(e) => setMerchandiseForm({ ...merchandiseForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMerchandiseDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleMerchandiseSubmit}
              disabled={!merchandiseForm.name || !merchandiseForm.price}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {editingMerchandise ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}