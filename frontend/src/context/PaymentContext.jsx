import { createContext } from 'react';

export const PaymentContext = createContext({
  currentPayment: null,
  isProcessing: false,
  paymentError: null,
  paymentSuccess: false,
  setCurrentPayment: () => {},
  setIsProcessing: () => {},
  setPaymentError: () => {},
  setPaymentSuccess: () => {},
  clearPaymentState: () => {},
});
