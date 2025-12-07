import React from 'react';
import { RegistrationProvider, useRegistration } from '@/components/registration/RegistrationContext';
import ProgressBar from '@/components/registration/ProgressBar';
import Step1Auth from '@/components/registration/Step1Auth';
import Step2ACamperProfile from '@/components/registration/Step2ACamperProfile';
import Step2BEmergencyContact from '@/components/registration/Step2BEmergencyContact';
import Step3Sessions from '@/components/registration/Step3Sessions';
import Step4Merchandise from '@/components/registration/Step4Merchandise';
import Step5Medical from '@/components/registration/Step5Medical';
import Step6Checkout from '@/components/registration/Step6Checkout';
import { motion, AnimatePresence } from 'framer-motion';

function RegistrationContent() {
  const { currentStep } = useRegistration();

  const renderStep = () => {
    switch (currentStep) {
      case 1: return <Step1Auth />;
      case 2: return <Step2ACamperProfile />;
      case 3: return <Step2BEmergencyContact />;
      case 4: return <Step3Sessions />;
      case 5: return <Step4Merchandise />;
      case 6: return <Step5Medical />;
      case 7: return <Step6Checkout />;
      default: return <Step1Auth />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-green-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">V</span>
            </div>
            <span className="font-bold text-xl text-gray-900">ViaCamp Registration</span>
          </div>
          <a href="#" className="text-sm text-gray-500 hover:text-gray-700">
            Need help?
          </a>
        </div>
      </header>

      {/* Progress Bar */}
      <ProgressBar currentStep={currentStep} />

      {/* Step Content */}
      <main className="max-w-5xl mx-auto px-4 pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderStep()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-6">
        <div className="max-w-5xl mx-auto px-4 text-center text-sm text-gray-400">
          <p>© 2025 Camp Registration. Secure & encrypted.</p>
        </div>
      </footer>
    </div>
  );
}

export default function Registration() {
  return (
    <RegistrationProvider>
      <RegistrationContent />
    </RegistrationProvider>
  );
}