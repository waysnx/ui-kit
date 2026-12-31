import React from 'react';
import { ConfiguredDrawer } from './ConfiguredDrawer';
import './Drawer.css';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  position?: 'left' | 'right';
  size?: 'sm' | 'md' | 'lg';
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  children: React.ReactNode;
  className?: string;
  testId?: string;
}

export function Drawer({ open, onClose, title, position = 'right', size = 'md',
  showCloseButton = true, closeOnBackdrop = true, children, className = '', testId }: DrawerProps) {
  const widths = { sm: 320, md: 480, lg: 640 };
  return <ConfiguredDrawer isOpen={open} onClose={onClose} title={title} position={position}
    width={widths[size]} appearance="feedback" showCloseButton={showCloseButton}
    testId={testId} closeOnBackdropClick={closeOnBackdrop} className={`wx-drawer-${size} ${className}`}>
    {children}
  </ConfiguredDrawer>;
}
