import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Heart, TrendingUp } from 'lucide-react';

export default function DonationCampaigns() {
  const { data: donations = [] } = useQuery({
    queryKey: ['donation-campaigns'],
    queryFn: () => base44.entities.Donation.filter({ is_active: true })
  });

  if (donations.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Heart className="w-5 h-5 text-green-600" />
        Support Our Cause
      </h3>
      
      {donations.map(campaign => {
        const progress = ((campaign.current_amount || 0) / campaign.goal_amount) * 100;
        
        return (
          <Card key={campaign.id} className="border-0 shadow-md bg-gradient-to-br from-green-50 to-emerald-50">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                {campaign.image_url && (
                  <img 
                    src={campaign.image_url} 
                    alt={campaign.campaign_name}
                    className="w-24 h-24 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1">
                  <h4 className="font-semibold text-lg mb-2">{campaign.campaign_name}</h4>
                  <p className="text-sm text-gray-600 mb-4">{campaign.description}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">
                        ${campaign.current_amount?.toLocaleString() || 0} raised
                      </span>
                      <span className="font-semibold text-green-600">
                        ${campaign.goal_amount?.toLocaleString()} goal
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <TrendingUp className="w-3 h-3" />
                      <span>{progress.toFixed(0)}% funded</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {campaign.suggested_amounts?.map((amount, idx) => (
                      <Button
                        key={idx}
                        size="sm"
                        variant="outline"
                        className="border-green-600 text-green-600 hover:bg-green-50"
                      >
                        ${amount}
                      </Button>
                    ))}
                    {campaign.allow_custom_amount && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-green-600 text-green-600 hover:bg-green-50"
                      >
                        Custom
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}