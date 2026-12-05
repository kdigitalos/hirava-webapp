import React, { useEffect } from "react";
import { Loader2 } from "lucide-react";

interface LoaderProps {
  isLoading?: boolean;
  small?: boolean;
  label?: string;
  inline?: boolean;
}

const Loader: React.FC<LoaderProps> = ({ isLoading = false, small = false, label, inline = false }) => {
  useEffect(() => {
    if (typeof window === 'undefined' || inline) return;

    const body = document.body;

    if (isLoading && !small) {
      body.style.overflow = 'hidden';
    } else {
      body.style.overflow = '';
    }

    return () => {
      body.style.overflow = '';
    };
  }, [isLoading, small, inline]);

  if (!isLoading && !small) return null;

  if (small) {
    return (
      <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
    );
  }

  if (inline) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-xs rounded-xl">
        <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div data-ui="overlay" className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/20 backdrop-blur-xs">
      <div data-ui="surface" className="flex flex-col items-center justify-center px-6 py-5 bg-white/95 rounded-2xl shadow-2xl border border-gray-100 gap-3">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <span className="text-sm font-medium text-gray-700">{label || "Loading..."}</span>
      </div>
    </div>
  );
};

export default Loader;
