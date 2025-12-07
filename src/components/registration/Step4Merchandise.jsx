import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRegistration } from './RegistrationContext';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, Plus, Minus, ArrowRight, ArrowLeft, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import AIRecommendations from './AIRecommendations';

export default function Step4Merchandise() {
  const { registrationData, updateData, nextStep, prevStep } = useRegistration();
  const [cart, setCart] = useState(registrationData.cartItems || []);

  const { data: merchandise = [] } = useQuery({
    queryKey: ['merchandise'],
    queryFn: () => base44.entities.Merchandise.filter({ is_active: true })
  });

  const addToCart = (item, size = null) => {
    const existingIndex = cart.findIndex(c => c.id === item.id && c.size === size);
    if (existingIndex >= 0) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([...cart, {
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: 1,
        size,
        image_url: item.image_url
      }]);
    }
  };

  const updateQuantity = (index, delta) => {
    const updated = [...cart];
    updated[index].quantity += delta;
    if (updated[index].quantity <= 0) {
      updated.splice(index, 1);
    }
    setCart(updated);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const grandTotal = registrationData.subtotal + cartTotal;

  const handleContinue = () => {
    updateData({ 
      cartItems: cart,
      total: grandTotal
    });
    nextStep();
  };

  const categoryLabels = {
    apparel: 'Apparel',
    lunch_plan: 'Lunch Plans',
    supplies: 'Supplies',
    other: 'Other'
  };

  const groupedMerchandise = merchandise.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Add-Ons & Merchandise</h1>
        <p className="text-gray-500">Pre-order camp gear and lunch plans</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products */}
        <div className="lg:col-span-2 space-y-8">
          {/* AI Recommendations */}
          {registrationData.campers.length > 0 && (
            <AIRecommendations
              camper={registrationData.campers[0]}
              merchandise={merchandise}
              type="merchandise"
              onSelect={(item) => addToCart(item)}
            />
          )}


          {Object.entries(groupedMerchandise).map(([category, items]) => (
            <div key={category}>
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-orange-500" />
                {categoryLabels[category] || category}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {items.map(item => (
                  <MerchandiseCard
                    key={item.id}
                    item={item}
                    onAdd={addToCart}
                    inCart={cart.some(c => c.id === item.id)}
                  />
                ))}
              </div>
            </div>
          ))}

          {merchandise.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <ShoppingBag className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No merchandise available at this time</p>
            </div>
          )}
        </div>

        {/* Cart Sidebar */}
        <div className="lg:col-span-1">
          <Card className="border-0 shadow-lg sticky top-4">
            <CardContent className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                Your Cart
              </h3>

              {cart.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-6">No items added yet</p>
              ) : (
                <div className="space-y-4">
                  {cart.map((item, index) => (
                    <div key={`${item.id}-${item.size}`} className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.name}</p>
                        {item.size && (
                          <p className="text-xs text-gray-500">Size: {item.size}</p>
                        )}
                        <p className="text-sm text-gray-600">${item.price.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(index, -1)}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-6 text-center text-sm">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(index, 1)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t mt-6 pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Sessions</span>
                  <span>${registrationData.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Merchandise</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg pt-2 border-t">
                  <span>Total</span>
                  <span>${grandTotal.toFixed(2)}</span>
                </div>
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
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button
          className="flex-1 h-12 bg-orange-500 hover:bg-orange-600 text-white"
          onClick={handleContinue}
        >
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}

function MerchandiseCard({ item, onAdd, inCart }) {
  const [selectedSize, setSelectedSize] = useState('');

  const handleAdd = () => {
    onAdd(item, item.sizes_available?.length > 0 ? selectedSize : null);
  };

  return (
    <Card className={cn(
      "border-0 shadow-md overflow-hidden transition-all hover:shadow-lg",
      inCart && "ring-2 ring-orange-500"
    )}>
      <div className="aspect-video bg-gray-100 relative">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 text-gray-300" />
          </div>
        )}
        {inCart && (
          <Badge className="absolute top-2 right-2 bg-orange-500">In Cart</Badge>
        )}
      </div>
      <CardContent className="p-4">
        <h4 className="font-semibold text-gray-900">{item.name}</h4>
        {item.description && (
          <p className="text-sm text-gray-500 mt-1">{item.description}</p>
        )}
        <div className="flex items-center justify-between mt-3">
          <span className="text-lg font-bold text-gray-900">${item.price.toFixed(2)}</span>
          <div className="flex items-center gap-2">
            {item.sizes_available?.length > 0 && (
              <Select value={selectedSize} onValueChange={setSelectedSize}>
                <SelectTrigger className="w-20 h-8">
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                  {item.sizes_available.map(size => (
                    <SelectItem key={size} value={size}>{size}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              size="sm"
              className="bg-slate-800 hover:bg-slate-700"
              onClick={handleAdd}
              disabled={item.sizes_available?.length > 0 && !selectedSize}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}