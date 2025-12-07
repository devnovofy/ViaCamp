import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { Sparkles, Loader2, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AIRecommendations({ camper, sessions = [], merchandise = [], type = 'sessions', onSelect }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (camper) {
      generateRecommendations();
    }
  }, [camper?.id]);

  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const generateRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      const age = calculateAge(camper.dateOfBirth);
      
      // Fetch previous registrations for this parent
      const parent = await base44.auth.me();
      const previousRegistrations = await base44.entities.Registration.filter({ 
        parent_email: parent.email 
      });
      
      const previousSessionIds = previousRegistrations.map(r => r.session_id);
      const previousSessions = sessions.filter(s => previousSessionIds.includes(s.id));

      let prompt;
      let items;
      
      if (type === 'sessions') {
        items = sessions.map(s => ({
          id: s.id,
          name: s.name,
          session_type: s.session_type,
          price: s.price,
          start_date: s.start_date,
          end_date: s.end_date
        }));

        prompt = `You are a camp recommendation AI. Based on the following camper profile, recommend the TOP 3 most suitable camp sessions.

Camper Profile:
- Name: ${camper.firstName} ${camper.lastName}
- Age: ${age || 'Unknown'}
- Grade: ${camper.grade || 'Not specified'}
- Interests: ${camper.interests || 'Not specified'}
- Previous sessions attended: ${previousSessions.length > 0 ? previousSessions.map(s => s.name).join(', ') : 'None (first-time camper)'}

Available Sessions:
${JSON.stringify(items, null, 2)}

Return recommendations as an array of objects with: session_id, reason (a friendly parent-facing explanation of why this is a good fit, max 100 chars).
Focus on matching interests, age-appropriateness, and continuity from previous sessions if applicable.
If they're a first-time camper, recommend beginner-friendly or popular sessions.`;
      } else {
        items = merchandise.map(m => ({
          id: m.id,
          name: m.name,
          category: m.category,
          description: m.description,
          price: m.price
        }));

        prompt = `You are a camp merchandise recommendation AI. Based on the following camper profile, recommend the TOP 3 most useful/relevant merchandise items.

Camper Profile:
- Name: ${camper.firstName} ${camper.lastName}
- Age: ${age || 'Unknown'}
- Grade: ${camper.grade || 'Not specified'}
- Interests: ${camper.interests || 'Not specified'}

Available Merchandise:
${JSON.stringify(items, null, 2)}

Return recommendations as an array of objects with: merchandise_id, reason (a friendly parent-facing explanation, max 100 chars).
Prioritize practical items like lunch plans, then interest-based apparel/supplies.`;
      }

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  [type === 'sessions' ? 'session_id' : 'merchandise_id']: { type: 'string' },
                  reason: { type: 'string' }
                }
              }
            }
          }
        }
      });

      setRecommendations(response.recommendations || []);
    } catch (err) {
      console.error('AI recommendation error:', err);
      setError('Unable to generate recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getItem = (rec) => {
    if (type === 'sessions') {
      return sessions.find(s => s.id === rec.session_id);
    } else {
      return merchandise.find(m => m.id === rec.merchandise_id);
    }
  };

  if (!camper?.interests && !camper?.dateOfBirth) {
    return null; // Don't show if no useful data
  }

  return (
    <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          AI Recommendations for {camper.firstName}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && (
          <div className="flex items-center justify-center py-8 text-purple-600">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            <span>Analyzing preferences...</span>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        {!loading && !error && recommendations.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-4">
            No recommendations available yet
          </p>
        )}

        {!loading && !error && recommendations.slice(0, 3).map((rec, index) => {
          const item = getItem(rec);
          if (!item) return null;

          return (
            <Card 
              key={item.id}
              className="bg-white hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => onSelect && onSelect(item)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                        #{index + 1}
                      </Badge>
                      <h4 className="font-semibold text-gray-900">{item.name}</h4>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{rec.reason}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">${item.price}</span>
                      {type === 'sessions' && item.enrolled_count !== undefined && (
                        <Badge variant="outline" className="text-xs">
                          {item.capacity - item.enrolled_count} spots left
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-purple-200 text-purple-600 hover:bg-purple-50"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect && onSelect(item);
                    }}
                  >
                    Select
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </CardContent>
    </Card>
  );
}