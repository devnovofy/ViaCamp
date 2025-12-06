import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, Copy, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

export default function PinDisplay({ pin }) {
  const [copied, setCopied] = useState(false);

  const copyPin = () => {
    navigator.clipboard.writeText(pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-slate-800 to-slate-900 text-white overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-xl">
              <Shield className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <p className="text-slate-400 text-sm font-medium">Your Daily Pickup PIN</p>
              <p className="text-4xl font-mono font-bold tracking-[0.3em] mt-1">{pin}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/10"
            onClick={copyPin}
          >
            {copied ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Copy className="w-5 h-5" />
            )}
          </Button>
        </div>
        <p className="text-slate-400 text-xs mt-4">
          Share this PIN with anyone authorized to pick up your camper(s)
        </p>
      </CardContent>
    </Card>
  );
}