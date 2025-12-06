import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { User, Edit2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { format, parseISO, differenceInYears } from 'date-fns';
import { cn } from '@/lib/utils';

export default function CamperCard({ camper, onEdit }) {
  const age = camper.date_of_birth 
    ? differenceInYears(new Date(), parseISO(camper.date_of_birth))
    : null;

  return (
    <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
            {camper.photo_url ? (
              <img 
                src={camper.photo_url} 
                alt={camper.first_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <User className="w-8 h-8 text-gray-300" />
              </div>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {camper.first_name} {camper.last_name}
                </h3>
                <p className="text-sm text-gray-500">
                  {age && `${age} years old`}
                  {age && camper.grade && ' • '}
                  {camper.grade && camper.grade}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-gray-600"
                onClick={() => onEdit(camper)}
              >
                <Edit2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 mt-3">
              {camper.medical_form_complete ? (
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Medical Complete
                </Badge>
              ) : (
                <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Medical Pending
                </Badge>
              )}
              
              {camper.allergies && (
                <Badge variant="outline" className="text-rose-600 border-rose-200">
                  Has Allergies
                </Badge>
              )}
            </div>

            {camper.authorized_pickups?.length > 0 && (
              <p className="text-xs text-gray-400 mt-2">
                {camper.authorized_pickups.length} authorized pickup(s)
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}