const scriptCache = new Map();

function loadScript(src, errorMessage) {
  if (scriptCache.has(src)) return scriptCache.get(src);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => {
      scriptCache.delete(src);
      reject(new Error(errorMessage));
    };
    document.head.appendChild(script);
  });
  scriptCache.set(src, promise);
  return promise;
}

export function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return loadScript(
    'https://checkout.razorpay.com/v1/checkout.js',
    'Could not load Razorpay Checkout. Check your internet connection and retry.'
  );
}

export function loadQrCodeLibrary() {
  if (window.QRCode) return Promise.resolve();
  return loadScript(
    'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
    'Could not load QR preview library.'
  );
}
