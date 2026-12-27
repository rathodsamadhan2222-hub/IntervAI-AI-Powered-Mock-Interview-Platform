import { useIntegrity as useIntegrityContext } from '../context/integrityContext';

export function useIntegrity() {
  return useIntegrityContext();
}
