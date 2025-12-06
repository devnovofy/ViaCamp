import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Check, Calendar, Package } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function ActivitiesManagement() {
  const [selectedSessions, setSelectedSessions] = useState([]);
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkCapacity, setBulkCapacity] = useState('');
  const queryClient = useQueryClient();

  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.CampSession.list()
  });

  const { data: merchandise = [] } = useQuery({
    queryKey: ['merchandise'],
    queryFn: () => base44.entities.Merchandise.list()
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async () => {
      const updates = {};
      if (bulkPrice) updates.price = parseFloat(bulkPrice);
      if (bulkCapacity) updates.capacity = parseInt(bulkCapacity);

      for (const sessionId of selectedSessions) {
        await base44.entities.CampSession.update(sessionId, updates);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['sessions']);
      setSelectedSessions([]);
      setBulkEditMode(false);
      setBulkPrice('');
      setBulkCapacity('');
    }
  });

  const toggleSession = (sessionId) => {
    setSelectedSessions(prev =>
      prev.includes(sessionId)
        ? prev.filter(id => id !== sessionId)
        : [...prev, sessionId]
    );
  };

  const selectAll = () => {
    setSelectedSessions(sessions.map(s => s.id));
  };

  const clearSelection = () => {
    setSelectedSessions([]);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="sessions">
        <TabsList>
          <TabsTrigger value="sessions" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Sessions & Weeks
          </TabsTrigger>
          <TabsTrigger value="merchandise" className="flex items-center gap-2">
            <Package className="w-4 h-4" />
            Merchandise
          </TabsTrigger>
        </TabsList>

        {/* SESSIONS TAB */}
        <TabsContent value="sessions" className="space-y-4">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Camp Sessions Management</CardTitle>
                <div className="flex gap-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="bg-slate-800 hover:bg-slate-700">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Session
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Session</DialogTitle>
                      </DialogHeader>
                      <SessionForm locations={locations} />
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Bulk Edit Controls */}
              {selectedSessions.length > 0 && (
                <div className="mb-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-medium text-amber-800">
                      {selectedSessions.length} session(s) selected
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={clearSelection}>
                        Clear
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => setBulkEditMode(!bulkEditMode)}
                      >
                        {bulkEditMode ? 'Cancel' : 'Bulk Edit'}
                      </Button>
                    </div>
                  </div>

                  {bulkEditMode && (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">New Price ($)</Label>
                        <Input
                          type="number"
                          placeholder="Leave empty to skip"
                          value={bulkPrice}
                          onChange={(e) => setBulkPrice(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">New Capacity</Label>
                        <Input
                          type="number"
                          placeholder="Leave empty to skip"
                          value={bulkCapacity}
                          onChange={(e) => setBulkCapacity(e.target.value)}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button 
                          className="w-full bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => bulkUpdateMutation.mutate()}
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Apply Changes
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex gap-2 mb-4">
                <Button size="sm" variant="outline" onClick={selectAll}>
                  Select All
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSelectedSessions(sessions.filter(s => s.session_type === 'full_week').map(s => s.id))}>
                  Select All Weeks
                </Button>
              </div>

              {/* Sessions Table */}
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedSessions.length === sessions.length}
                          onCheckedChange={(checked) => 
                            checked ? selectAll() : clearSelection()
                          }
                        />
                      </TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Capacity</TableHead>
                      <TableHead>Enrolled</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map(session => {
                      const location = locations.find(l => l.id === session.location_id);
                      return (
                        <TableRow key={session.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedSessions.includes(session.id)}
                              onCheckedChange={() => toggleSession(session.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{session.name}</TableCell>
                          <TableCell>
                            <span className="text-xs px-2 py-1 bg-slate-100 rounded">
                              {session.session_type === 'full_week' ? 'Full Week' : 'Drop-In'}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d')}
                          </TableCell>
                          <TableCell className="text-sm">{location?.name || 'N/A'}</TableCell>
                          <TableCell className="font-medium">${session.price}</TableCell>
                          <TableCell>{session.capacity}</TableCell>
                          <TableCell>
                            <span className={`font-medium ${session.enrolled_count >= session.capacity ? 'text-red-600' : 'text-emerald-600'}`}>
                              {session.enrolled_count || 0}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon">
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MERCHANDISE TAB */}
        <TabsContent value="merchandise">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Merchandise & Add-Ons</CardTitle>
                <Button className="bg-slate-800 hover:bg-slate-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Product
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {merchandise.map(item => (
                  <Card key={item.id} className="overflow-hidden">
                    <div className="aspect-video bg-gray-100">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-12 h-12 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h4 className="font-semibold">{item.name}</h4>
                      <p className="text-sm text-gray-500 mt-1">{item.category}</p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-lg font-bold">${item.price}</span>
                        <Button variant="ghost" size="icon">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SessionForm({ locations }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Session Name</Label>
        <Input placeholder="e.g., Week 1" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Start Date</Label>
          <Input type="date" />
        </div>
        <div className="space-y-2">
          <Label>End Date</Label>
          <Input type="date" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Price ($)</Label>
        <Input type="number" placeholder="299" />
      </div>
      <div className="space-y-2">
        <Label>Capacity</Label>
        <Input type="number" placeholder="50" />
      </div>
      <Button className="w-full bg-slate-800 hover:bg-slate-700">
        Create Session
      </Button>
    </div>
  );
}