import { useIntegrity as useIntegrityContext } from '../context/IntegrityProvider';

export function useIntegrity() {
  return useIntegrityContext();
}
