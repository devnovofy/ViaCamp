import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GripVertical, X, Settings } from 'lucide-react';

export default function DashboardWidget({ widget, onRemove, onConfigure, isDragging }) {
  return (
    <Card className={`h-full ${isDragging ? 'opacity-50' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-gray-400 cursor-grab" />
            <CardTitle className="text-sm font-medium">{widget.title}</CardTitle>
          </div>
          <div className="flex gap-1">
            {widget.configurable && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => onConfigure(widget)}
              >
                <Settings className="w-3 h-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onRemove(widget.id)}
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {widget.render ? widget.render() : (
          <div className="text-center text-gray-500 py-8">
            {widget.content || 'No data'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}