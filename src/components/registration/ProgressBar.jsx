import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const steps = [
  { id: 1, name: 'Account' },
  { id: 2, name: 'Campers' },
  { id: 3, name: 'Safety' },
  { id: 4, name: 'Programs' },
  { id: 5, name: 'Extras' },
  { id: 6, name: 'Payment' }
];

export default function ProgressBar({ currentStep, brandColors = { primary: '#10b981', secondary: '#1e3a5f' } }) {
  return (
    <div className="w-full py-6 px-4">
      <div className="flex items-center justify-between max-w-2xl mx-auto">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300",
                  currentStep > step.id
                    ? "text-white"
                    : currentStep === step.id
                    ? "text-white ring-4"
                    : "bg-gray-100 text-gray-400"
                )}
                style={{
                  backgroundColor: currentStep > step.id ? brandColors.primary : 
                                  currentStep === step.id ? brandColors.secondary : undefined,
                  ringColor: currentStep === step.id ? `${brandColors.secondary}20` : undefined
                }}
              >
                {currentStep > step.id ? (
                  <Check className="w-5 h-5" />
                ) : (
                  step.id
                )}
              </div>
              <span
                className={cn(
                  "mt-2 text-xs font-medium hidden sm:block",
                  currentStep >= step.id ? "text-gray-900" : "text-gray-400"
                )}
              >
                {step.name}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                  className="flex-1 h-1 mx-2 rounded-full transition-all duration-500"
                  style={{
                    backgroundColor: currentStep > step.id ? brandColors.primary : '#e5e7eb'
                  }}
                />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}