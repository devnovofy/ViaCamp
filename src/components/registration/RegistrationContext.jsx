import React, { createContext, useContext, useState } from 'react';

const RegistrationContext = createContext();

export const useRegistration = () => {
  const context = useContext(RegistrationContext);
  if (!context) {
    throw new Error('useRegistration must be used within RegistrationProvider');
  }
  return context;
};

export const RegistrationProvider = ({ children }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [registrationData, setRegistrationData] = useState({
    // Parent info
    parentEmail: '',
    parentFirstName: '',
    parentLastName: '',
    isNewFamily: true,
    emailVerified: false,
    
    // Campers
    campers: [],
    
    // Sessions (per camper)
    selectedSessions: {}, // { camperId: [sessionIds] }
    selectedLocation: null,
    
    // Merchandise
    cartItems: [],
    
    // Medical (can be skipped)
    medicalSkipped: {},
    
    // Payment
    splitBilling: {
      enabled: false,
      secondaryEmail: '',
      primaryPercent: 100,
      secondaryPercent: 0
    },
    installmentPlan: 'full',
    savedCard: null,
    waiversSigned: false,
    
    // Totals
    subtotal: 0,
    discounts: [],
    total: 0
  });

  const updateData = (updates) => {
    setRegistrationData(prev => ({ ...prev, ...updates }));
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 6));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
  const goToStep = (step) => setCurrentStep(step);

  return (
    <RegistrationContext.Provider value={{
      currentStep,
      registrationData,
      updateData,
      nextStep,
      prevStep,
      goToStep,
      setCurrentStep
    }}>
      {children}
    </RegistrationContext.Provider>
  );
};

export default RegistrationContext;