import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, Edit2, Trash2, Calendar, ShoppingBag, 
  Save, X, Users, DollarSign
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function ActivitiesManager() {
  const [activeTab, setActiveTab] = useState('sessions');
  const [selectedItems, setSelectedItems] = useState([]);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkCapacity, setBulkCapacity] = useState('');
  const queryClient = useQueryClient();

  const { data: sessions = [] } = useQuery({
    queryKey: ['admin-sessions'],
    queryFn: () => base44.entities.CampSession.list('-start_date')
  });

  const { data: merchandise = [] } = useQuery({
    queryKey: ['admin-merchandise'],
    queryFn: () => base44.entities.Merchandise.list()
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => base44.entities.CampLocation.list()
  });

  const updateSessionMutation = useMutation({
    mutationFn: async ({ ids, data }) => {
      await Promise.all(ids.map(id => 
        base44.entities.CampSession.update(id, data)
      ));
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-sessions']);
      setBulkEditOpen(false);
      setSelectedItems([]);
    }
  });

  const toggleSelect = (id) => {
    setSelectedItems(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === sessions.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(sessions.map(s => s.id));
    }
  };

  const handleBulkEdit = () => {
    const updates = {};
    if (bulkPrice) updates.price = parseFloat(bulkPrice);
    if (bulkCapacity) updates.capacity = parseInt(bulkCapacity);
    
    if (Object.keys(updates).length > 0) {
      updateSessionMutation.mutate({ ids: selectedItems, data: updates });
    }
  };

  const getLocationName = (id) => {
    return locations.find(l => l.id === id)?.name || 'Unknown';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Activities & Store</h1>
        <Button className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-2" />
          Add New
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="sessions" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Sessions
          </TabsTrigger>
          <TabsTrigger value="merchandise" className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            Merchandise
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Camp Sessions</CardTitle>
                {selectedItems.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {selectedItems.length} selected
                    </Badge>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => setBulkEditOpen(true)}
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Bulk Edit
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedItems.length === sessions.length && sessions.length > 0}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Enrolled</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map(session => (
                    <TableRow key={session.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedItems.includes(session.id)}
                          onCheckedChange={() => toggleSelect(session.id)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{session.name}</TableCell>
                      <TableCell>{getLocationName(session.location_id)}</TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {format(parseISO(session.start_date), 'MMM d')} - {format(parseISO(session.end_date), 'MMM d')}
                      </TableCell>
                      <TableCell>${session.price}</TableCell>
                      <TableCell>{session.capacity}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${(session.enrolled_count / session.capacity) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-500">
                            {session.enrolled_count || 0}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={session.is_active ? 'default' : 'secondary'}>
                          {session.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {sessions.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No sessions created yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="merchandise">
          <Card className="border-0 shadow-md">
            <CardContent className="pt-6">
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
                      <p className="text-sm text-gray-500">{item.category}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold">${item.price}</span>
                        <Button variant="ghost" size="sm">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {merchandise.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No merchandise added yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Bulk Edit Dialog */}
      <Dialog open={bulkEditOpen} onOpenChange={setBulkEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Edit {selectedItems.length} Sessions</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                New Price (leave empty to keep current)
              </label>
              <Input
                type="number"
                placeholder="Enter new price"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4" />
                New Capacity (leave empty to keep current)
              </label>
              <Input
                type="number"
                placeholder="Enter new capacity"
                value={bulkCapacity}
                onChange={(e) => setBulkCapacity(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkEditOpen(false)}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button 
              onClick={handleBulkEdit}
              disabled={!bulkPrice && !bulkCapacity}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Save className="w-4 h-4 mr-2" />
              Apply Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}