import { createContext, useContext } from 'react';

export const IntegrityContext = createContext(null);

export function useIntegrity() {
  const context = useContext(IntegrityContext);
  if (!context) {
    throw new Error('useIntegrity must be used within an IntegrityProvider');
  }
  return context;
}
