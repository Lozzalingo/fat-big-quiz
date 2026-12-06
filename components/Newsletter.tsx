"use client";

import React, { useEffect, useRef } from 'react';

const Newsletter = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const script = document.createElement('script');
    script.src = 'https://form-builder.laurence.computer/embed/4/script.js';
    container.appendChild(script);
    return () => {
      if (container.contains(script)) container.removeChild(script);
      const iframe = container.querySelector('iframe');
      if (iframe && container.contains(iframe)) container.removeChild(iframe);
    };
  }, []);

  return (
    <div className="bg-black py-5 sm:py-24 lg:py-20">
      <div className="mx-auto grid justify-items-center max-w-screen-2xl grid-cols-1 gap-10 px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        <div className="max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:col-span-7">
          <h2 className="inline sm:block lg:inline xl:block max-sm:text-xl">Want news and updates?</h2>{' '}
          <p className="inline sm:block lg:inline xl:block max-sm:text-xl">Sign up for our newsletter.</p>
        </div>
        <div ref={containerRef} className="w-full max-w-md lg:col-span-5 lg:pt-2" />
      </div>
    </div>
  );
};

export default Newsletter;
