import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { ShoppingBag, Package } from 'lucide-react';

export default function MerchandiseTracker({ orders, campers }) {
  const { data: merchandise = [] } = useQuery({
    queryKey: ['merchandise-all'],
    queryFn: () => base44.entities.Merchandise.list()
  });

  const getCamper = (camperId) => campers.find(c => c.id === camperId);
  const getMerchandise = (itemId) => merchandise.find(m => m.id === itemId);

  const allOrderedItems = [];
  orders.forEach(order => {
    if (order.items) {
      order.items.forEach(item => {
        if (item.type === 'merchandise') {
          allOrderedItems.push({
            ...item,
            orderId: order.id,
            orderStatus: order.payment_status
          });
        }
      });
    }
  });

  if (allOrderedItems.length === 0) {
    return (
      <Card className="border-0 shadow-md">
        <CardContent className="p-8 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No merchandise ordered yet</p>
        </CardContent>
      </Card>
    );
  }

  const groupedByCamper = {};
  allOrderedItems.forEach(item => {
    const camperId = item.camper_id || 'general';
    if (!groupedByCamper[camperId]) {
      groupedByCamper[camperId] = [];
    }
    groupedByCamper[camperId].push(item);
  });

  return (
    <div className="space-y-4">
      {Object.entries(groupedByCamper).map(([camperId, items]) => {
        const camper = camperId !== 'general' ? getCamper(camperId) : null;
        
        return (
          <Card key={camperId} className="border-0 shadow-md">
            <CardHeader className="bg-slate-50">
              <CardTitle className="text-base flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-slate-600" />
                {camper ? `${camper.first_name} ${camper.last_name}` : 'General Items'}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-3">
                {items.map((item, idx) => {
                  const merchItem = getMerchandise(item.item_id);
                  
                  return (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {merchItem?.image_url ? (
                          <img 
                            src={merchItem.image_url} 
                            alt={item.name}
                            className="w-12 h-12 rounded object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                            <Package className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">{item.name}</p>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>Qty: {item.quantity}</span>
                            {item.size && (
                              <>
                                <span>•</span>
                                <span>Size: {item.size}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          ${(item.price * item.quantity).toFixed(2)}
                        </p>
                        <Badge 
                          variant="outline"
                          className={
                            item.orderStatus === 'paid' 
                              ? 'bg-emerald-100 text-emerald-700' 
                              : item.orderStatus === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }
                        >
                          {item.orderStatus}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}