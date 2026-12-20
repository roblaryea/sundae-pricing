import { rememberPricingStepForReturn } from '../lib/pricingNavigationHistory';
import type { ReactNode } from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { useLocationMemoryActivity } from '../hooks/useLocationMemoryActivity';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  useLocationMemoryActivity();
  return (
    <div className="min-h-screen flex flex-col bg-sundae-dark">
      {/* Site Header */}
      <SiteHeader />

      {/* Main Content */}
      <main onClickCapture={rememberPricingStepForReturn} className="relative z-10 flex-1">
        {children}
      </main>

      {/* Site Footer */}
      <SiteFooter />
    </div>
  );
}
