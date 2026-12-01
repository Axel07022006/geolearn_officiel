let pending;

export function loadGoogle() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const script = document.createElement('script');

      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;

      script.onload = () => {
        const client = window.google?.accounts?.id;

        if (client) {
          resolve(client);
        } else {
          pending = null;
          script.remove();
          reject(new Error('GOOGLE_UNAVAILABLE'));
        }
      };

      script.onerror = () => {
        pending = null;
        script.remove();
        reject(new Error('GOOGLE_UNAVAILABLE'));
      };

      document.head.appendChild(script);
    });
  }

  return pending;
}