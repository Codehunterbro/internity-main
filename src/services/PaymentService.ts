
import { supabase } from '@/integrations/supabase/client';

export const initiatePayment = async (amount: number, courseId: string, userId: string) => {
  try {
    const { data, error } = await supabase.functions.invoke('razorpay', {
      body: { amount, courseId, userId }
    });

    if (error) throw error;

    if (!data.orderId) {
      throw new Error('Failed to create order');
    }

    return {
      order_id: data.orderId,
      key_id: data.key_id,
      amount: data.amount,
      currency: data.currency,
    };
  } catch (error) {
    console.error('Payment initiation failed:', error);
    throw error;
  }
};

// Helper to load Razorpay script with mobile optimizations
export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    // Check if script is already loaded
    if (document.querySelector('script[src*="razorpay"]')) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

// Create Razorpay options with enhanced isolation and mobile optimizations
export const createRazorpayOptions = (paymentData: any, options: any) => {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  
  return {
    key: paymentData.key_id,
    amount: paymentData.amount,
    currency: paymentData.currency,
    name: "Internity Education",
    description: "Course Purchase",
    order_id: paymentData.order_id,
    handler: options.handler,
    prefill: options.prefill || {},
    theme: {
      color: "#7C3AED",
    },
    modal: {
      // Enhanced modal isolation
      ondismiss: () => {
        console.log('Payment modal dismissed');
        // Clean up any modal state
        document.body.classList.remove('razorpay-checkout-open');
        // Remove any style overrides
        const existingStyles = document.querySelectorAll('style[data-razorpay-isolation]');
        existingStyles.forEach(style => style.remove());
      },
      escape: true,
      animation: true,
      confirm_close: false,
      backdrop_close: isMobile,
      // Prevent interaction with background elements
      handleback: true,
      // Enhanced z-index management
      zindex: 9999999,
    },
    // Enhanced mobile-specific configurations
    config: {
      display: {
        blocks: {
          banks: {
            name: 'Pay using ' + (isMobile ? 'UPI/Cards' : 'Net Banking'),
            instruments: isMobile ? [
              {
                method: 'upi'
              },
              {
                method: 'card'
              }
            ] : [
              {
                method: 'netbanking'
              },
              {
                method: 'card'
              },
              {
                method: 'upi'
              }
            ]
          }
        },
        sequence: isMobile ? ['block.banks'] : ['block.banks'],
        preferences: {
          show_default_blocks: true,
        }
      }
    },
    // Enhanced retry configuration for mobile networks
    retry: {
      enabled: true,
      max_count: 3
    },
    // Add mobile-specific options
    readonly: {
      contact: false,
      email: false,
      name: false
    }
  };
};

// Enhanced modal isolation utility
export const createModalIsolationStyles = () => {
  const style = document.createElement('style');
  style.setAttribute('data-razorpay-isolation', 'true');
  style.textContent = `
    /* Enhanced Modal Isolation Styles */
    body.razorpay-checkout-open {
      overflow: hidden !important;
      position: fixed !important;
      width: 100% !important;
      height: 100% !important;
    }
    
    /* Prevent background interactions */
    body.razorpay-checkout-open > *:not(.razorpay-container) {
      pointer-events: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
    }
    
    /* Ensure Razorpay container is above everything */
    .razorpay-container {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      z-index: 9999999 !important;
      background: rgba(0, 0, 0, 0.8) !important;
      overflow: hidden !important;
      pointer-events: auto !important;
      user-select: auto !important;
      -webkit-user-select: auto !important;
    }
    
    /* Enhanced mobile optimizations */
    @media (max-width: 768px) {
      .razorpay-checkout-frame {
        width: 100% !important;
        height: 100% !important;
        border-radius: 0 !important;
        border: none !important;
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
      }
      
      .razorpay-container iframe {
        width: 100% !important;
        height: 100% !important;
        border: none !important;
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
      }
      
      /* Enhanced input field optimizations */
      .razorpay-container input, 
      .razorpay-container select,
      .razorpay-container button {
        font-size: 16px !important;
        padding: 12px !important;
        border-radius: 8px !important;
        min-height: 44px !important;
        -webkit-appearance: none !important;
        appearance: none !important;
        touch-action: manipulation !important;
      }
      
      /* Fix for iOS zoom on input focus */
      .razorpay-container input[type="text"],
      .razorpay-container input[type="tel"],
      .razorpay-container input[type="email"],
      .razorpay-container input[type="number"] {
        font-size: 16px !important;
        transform: translateZ(0) !important;
        -webkit-transform: translateZ(0) !important;
      }
      
      /* Button touch improvements */
      .razorpay-container button {
        cursor: pointer !important;
        min-height: 48px !important;
        padding: 14px 20px !important;
        font-weight: 600 !important;
        border-radius: 8px !important;
        touch-action: manipulation !important;
      }
      
      /* Container scroll fixes */
      .razorpay-container .container,
      .razorpay-container .payment-container {
        overflow-y: auto !important;
        -webkit-overflow-scrolling: touch !important;
        height: 100% !important;
      }
    }
    
    /* Enhanced touch events and interactions */
    .razorpay-container * {
      touch-action: manipulation !important;
      -webkit-touch-callout: none !important;
      -webkit-tap-highlight-color: transparent !important;
    }
    
    /* Allow text selection for input fields */
    .razorpay-container input,
    .razorpay-container textarea {
      -webkit-user-select: text !important;
      user-select: text !important;
      touch-action: manipulation !important;
    }
    
    /* Input focus improvements */
    .razorpay-container input:focus,
    .razorpay-container select:focus {
      outline: 2px solid #7C3AED !important;
      outline-offset: 2px !important;
      border-color: #7C3AED !important;
      box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.1) !important;
    }
    
    /* Dropdown and select improvements */
    .razorpay-container select {
      background-image: url("data:image/svg+xml;charset=US-ASCII,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 5'><path fill='%23666' d='m2 0-2 2h4zm0 5 2-2h-4z'/></svg>") !important;
      background-repeat: no-repeat !important;
      background-position: right 12px center !important;
      background-size: 12px !important;
      padding-right: 40px !important;
    }
    
    /* Error message improvements */
    .razorpay-container .error-message {
      font-size: 14px !important;
      padding: 8px 12px !important;
      border-radius: 6px !important;
      background-color: #fee2e2 !important;
      color: #dc2626 !important;
      margin: 8px 0 !important;
    }
    
    /* High DPI display optimizations */
    @media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
      .razorpay-container button,
      .razorpay-container input {
        border-width: 0.5px !important;
      }
    }
    
    /* Landscape mode optimizations */
    @media (max-width: 768px) and (orientation: landscape) {
      .razorpay-container {
        height: 100vh !important;
        max-height: 100vh !important;
      }
      
      .razorpay-container .container {
        padding: 10px !important;
      }
    }
  `;
  
  return style;
};

// Clean up isolation styles
export const removeModalIsolationStyles = () => {
  document.body.classList.remove('razorpay-checkout-open');
  const existingStyles = document.querySelectorAll('style[data-razorpay-isolation]');
  existingStyles.forEach(style => style.remove());
};
