'use client';

import { useEffect } from 'react';
import Script from 'next/script';

interface GTMProps {
  gtmId: string;
}

export const GoogleTagManager: React.FC<GTMProps> = ({ gtmId }) => {
  useEffect(() => {
    // Push initial dataLayer event
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        'gtm.start': new Date().getTime(),
        event: 'gtm.js'
      });
    }
  }, []);

  return (
    <>
      {/* Google Tag Manager Script */}
      <Script
        id="google-tag-manager"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${gtmId}');
          `,
        }}
      />
    </>
  );
};

export const GoogleTagManagerNoScript: React.FC<GTMProps> = ({ gtmId }) => {
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  );
};

// Analytics event tracking functions
export const trackEvent = (eventName: string, parameters?: Record<string, any>) => {
  if (typeof window !== 'undefined' && window.dataLayer) {
    window.dataLayer.push({
      event: eventName,
      ...parameters,
    });
  }
};

export const trackPageView = (url: string, title?: string) => {
  if (typeof window !== 'undefined' && window.dataLayer) {
    window.dataLayer.push({
      event: 'page_view',
      page_location: url,
      page_title: title || document.title,
    });
  }
};

export const trackUserSignup = (method: string) => {
  trackEvent('sign_up', {
    method: method,
  });
};

export const trackUserLogin = (method: string) => {
  trackEvent('login', {
    method: method,
  });
};

export const trackGuestModeActivation = () => {
  trackEvent('guest_mode_activated');
};

export const trackChatJoin = (chatId: string, distance?: number) => {
  trackEvent('join_chat', {
    chat_id: chatId,
    distance: distance,
  });
};

export const trackImageUpload = (uploadMethod: string) => {
  trackEvent('image_upload', {
    method: uploadMethod,
  });
};

// Declare global dataLayer type
declare global {
  interface Window {
    dataLayer: any[];
  }
}