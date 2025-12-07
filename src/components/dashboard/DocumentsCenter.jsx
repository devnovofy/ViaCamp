import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, ExternalLink, BookOpen, ShieldCheck, Heart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function DocumentsCenter() {
  const { data: policies = [] } = useQuery({
    queryKey: ['policies'],
    queryFn: () => base44.entities.Policy.filter({ is_active: true })
  });

  const documents = [
    {
      title: 'Camp Handbook 2025',
      description: 'Complete guide to daily schedules, activities, and camp policies',
      icon: BookOpen,
      type: 'handbook',
      color: 'bg-blue-100 text-blue-700'
    },
    {
      title: 'Health & Safety Guidelines',
      description: 'Medical requirements, emergency procedures, and safety protocols',
      icon: Heart,
      type: 'safety',
      color: 'bg-red-100 text-red-700'
    },
    {
      title: 'Code of Conduct',
      description: 'Behavior expectations and camp rules for campers',
      icon: ShieldCheck,
      type: 'conduct',
      color: 'bg-green-100 text-green-700'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Camp Documents */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Camp Documents</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((doc, idx) => (
            <Card key={idx} className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${doc.color}`}>
                    <doc.icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">{doc.title}</h4>
                    <p className="text-sm text-gray-600 mb-3">{doc.description}</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Download PDF
                      </Button>
                      <Button size="sm" variant="ghost">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View Online
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Policies */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Policies & Terms</h3>
        <div className="space-y-3">
          {policies.map(policy => (
            <Card key={policy.id} className="border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <FileText className="w-5 h-5 text-gray-400 mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium">{policy.name}</h4>
                        <Badge variant="outline" className="text-xs">
                          {policy.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">{policy.content}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {policies.length === 0 && (
            <Card className="border-0 shadow-md">
              <CardContent className="p-8 text-center">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No policies available</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* FAQs Section */}
      <Card className="border-0 shadow-md bg-gradient-to-br from-green-50 to-emerald-50">
        <CardHeader>
          <CardTitle>Frequently Asked Questions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { q: 'What time is drop-off and pick-up?', a: 'Drop-off is between 8:00-9:00 AM, pick-up is between 3:00-4:00 PM' },
            { q: 'What should my child bring to camp?', a: 'Lunch, water bottle, sunscreen, hat, and any required medications' },
            { q: 'What happens if it rains?', a: 'We have indoor activities planned. Camp is never cancelled due to weather' }
          ].map((faq, idx) => (
            <div key={idx} className="p-3 bg-white rounded-lg">
              <p className="font-medium text-sm mb-1">{faq.q}</p>
              <p className="text-sm text-gray-600">{faq.a}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}