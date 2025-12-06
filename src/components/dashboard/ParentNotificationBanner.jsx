import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CreditCard, FileText, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

export default function ParentNotificationBanner({ notifications = [], onDismiss }) {
  if (notifications.length === 0) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'medical': return <FileText className="w-5 h-5" />;
      case 'payment': return <CreditCard className="w-5 h-5" />;
      default: return <AlertTriangle className="w-5 h-5" />;
    }
  };

  const getStyles = (type) => {
    switch (type) {
      case 'medical': return 'bg-amber-50 border-amber-200 text-amber-800';
      case 'payment': return 'bg-red-50 border-red-200 text-red-800';
      default: return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  return (
    <div className="space-y-3">
      {notifications.map((notification, index) => (
        <Alert 
          key={index} 
          className={cn("border flex items-center justify-between", getStyles(notification.type))}
        >
          <div className="flex items-center gap-3">
            {getIcon(notification.type)}
            <AlertDescription className="font-medium">
              {notification.message}
            </AlertDescription>
          </div>
          <div className="flex items-center gap-2">
            {notification.actionLink && (
              <Link to={notification.actionLink}>
                <Button size="sm" variant="outline" className="text-current border-current/30 hover:bg-current/10">
                  {notification.actionLabel || 'Take Action'}
                </Button>
              </Link>
            )}
            {onDismiss && (
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-current hover:bg-current/10"
                onClick={() => onDismiss(index)}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </Alert>
      ))}
    </div>
  );
}