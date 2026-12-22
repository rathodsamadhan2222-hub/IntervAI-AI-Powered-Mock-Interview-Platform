import { useEffect, useRef, useState } from 'react';

export default function GoogleButton({ onSuccess, onError }) {
  const containerRef = useRef(null);
  const [gisLoaded, setGisLoaded] = useState(false);

  const initializedRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  // Keep refs up-to-date with parent callbacks
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  useEffect(() => {
    const checkGis = () => {
      if (window.google?.accounts?.id) {
        setGisLoaded(true);
      } else {
        // Poll for script load
        setTimeout(checkGis, 200);
      }
    };
    checkGis();
  }, []);

  useEffect(() => {
    if (!gisLoaded || !containerRef.current || initializedRef.current) return;

    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.warn("VITE_GOOGLE_CLIENT_ID is not configured in .env");
      return;
    }

    try {
      initializedRef.current = true;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (onSuccessRef.current) onSuccessRef.current(response.credential);
        },
        auto_select: false,
      });

      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        type: 'standard',
        shape: 'rectangular',
        text: 'continue_with',
        logo_alignment: 'left',
        width: 380,
      });
    } catch (err) {
      console.error("Failed to initialize Google Sign-In:", err);
      // Reset ref so we can retry if needed, but avoid direct synchronous loop
      initializedRef.current = false;
      if (onErrorRef.current) onErrorRef.current(err);
    }
  }, [gisLoaded]);

  return (
    <div className="w-full flex justify-center py-1">
      <div 
        ref={containerRef} 
        className="w-full max-w-[380px]" 
        style={{ minHeight: '44px' }} 
      />
    </div>
  );
}
