import React from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
            <span className="font-display font-bold text-white text-lg">C</span>
          </div>
          <span className="font-display font-bold text-text-primary text-2xl tracking-tight">
            BreviqOS
          </span>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border rounded-2xl p-8 shadow-2xl">
          <Outlet />
        </div>

        <p className="text-center text-text-muted text-xs mt-6">
          &copy; {new Date().getFullYear()} BreviqOS. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
