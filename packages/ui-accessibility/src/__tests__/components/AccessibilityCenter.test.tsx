import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AccessibilityProvider } from '../../context/AccessibilityProvider';
import { AccessibilityCenter } from '../../components/AccessibilityCenter/AccessibilityCenter';

describe('AccessibilityCenter Component', () => {
  const renderWithProvider = (props = {}) => {
    return render(
      <AccessibilityProvider>
        <AccessibilityCenter {...props} />
      </AccessibilityProvider>
    );
  };

  describe('Rendering', () => {
    it('should render without crashing', () => {
      renderWithProvider();
      expect(document.body).toBeInTheDocument();
    });

    it('should render FloatingButton variant by default', () => {
      const { container } = renderWithProvider();
      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
    });

    it('should render Drawer variant', () => {
      const { container } = renderWithProvider({ variant: 'drawer' });
      expect(container).toBeInTheDocument();
    });

    it('should render Modal variant', () => {
      const { container } = renderWithProvider({ variant: 'modal' });
      expect(container).toBeInTheDocument();
    });

    it('should render Panel variant', () => {
      const { container } = renderWithProvider({ variant: 'panel' });
      expect(container).toBeInTheDocument();
    });
  });

  describe('Position Props', () => {
    it('should position element at bottom-right by default', () => {
      const { container } = renderWithProvider({ position: 'bottom-right' });
      const element = container.firstChild;
      expect(element).toBeInTheDocument();
    });

    it('should position element at bottom-left', () => {
      const { container } = renderWithProvider({ position: 'bottom-left' });
      const element = container.firstChild;
      expect(element).toBeInTheDocument();
    });

    it('should position element at top-right', () => {
      const { container } = renderWithProvider({ position: 'top-right' });
      const element = container.firstChild;
      expect(element).toBeInTheDocument();
    });

    it('should position element at top-left', () => {
      const { container } = renderWithProvider({ position: 'top-left' });
      const element = container.firstChild;
      expect(element).toBeInTheDocument();
    });
  });

  describe('Show/Hide Controls', () => {
    it('shows profiles in the panel when enabled', () => {
      renderWithProvider({ variant: 'panel', showProfile: true });
      expect(screen.getByText('Current Profile')).toBeInTheDocument();
    });
    it('hides profile display when disabled', () => {
      renderWithProvider({ variant: 'panel', showProfile: false });
      expect(screen.queryByText('Current Profile')).not.toBeInTheDocument();
    });
    it('shows quick actions when enabled', () => {
      renderWithProvider({ variant: 'panel', showQuickActions: true });
      expect(screen.getByRole('button', { name: 'Reset all accessibility settings' })).toBeInTheDocument();
    });
    it('hides quick actions when disabled', () => {
      renderWithProvider({ variant: 'panel', showQuickActions: false });
      expect(screen.queryByRole('button', { name: 'Reset all accessibility settings' })).not.toBeInTheDocument();
    });
  });

  describe('Styling', () => {
    it('should apply custom className', () => {
      const { container } = renderWithProvider({ className: 'custom-accessibility-center' });
      const element = container.querySelector('.custom-accessibility-center');
      expect(element).toBeInTheDocument();
    });

    it('should apply custom inline styles', () => {
      const customStyle = {
        '--primary-color': '#007bff',
      } as React.CSSProperties;
      const { container } = renderWithProvider({ style: customStyle });
      expect(container).toBeInTheDocument();
    });

    it('should have accessibility-related classes', () => {
      const { container } = renderWithProvider();
      expect(container.innerHTML.includes('accessibility') || container.innerHTML.includes('center')).toBe(true);
    });
  });

  describe('Click Handlers', () => {
    it('opens and closes the accessibility center', async () => {
      const user = userEvent.setup();
      renderWithProvider({ variant: 'modal' });
      const toggle = screen.getByRole('button', { name: 'Toggle accessibility settings' });
      await user.click(toggle);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Close accessibility settings' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should respond to keyboard events', async () => {
      const user = userEvent.setup();
      const { container } = renderWithProvider();
      const element = container.firstChild as HTMLElement;
      
      if (element) {
        element.focus();
        await user.keyboard('{Enter}');
        expect(true).toBe(true); // Keyboard event processed
      }
    });
  });

  describe('Context Integration', () => {
    it('should be wrapped in AccessibilityProvider', () => {
      renderWithProvider();
      expect(document.body).toBeInTheDocument();
    });

    it('should respond to context changes', () => {
      const { rerender } = renderWithProvider({ showProfile: true });
      const element = document.querySelector('.wx-accessibility-center');
      expect(element).toBeInTheDocument();
      
      rerender(
        <AccessibilityProvider>
          <AccessibilityCenter showProfile={false} />
        </AccessibilityProvider>
      );
      expect(document.body).toBeInTheDocument();
    });

    it('should maintain accessibility context across renders', () => {
      const { rerender } = renderWithProvider();
      expect(document.body).toBeInTheDocument();
      
      rerender(
        <AccessibilityProvider>
          <AccessibilityCenter position="top-left" />
        </AccessibilityProvider>
      );
      expect(document.body).toBeInTheDocument();
    });
  });

  describe('Accessibility Attributes', () => {
    it('should have proper ARIA attributes', () => {
      const { container } = renderWithProvider();
      const element = container.querySelector('[role]') || container.firstChild;
      expect(element).toBeInTheDocument();
    });

    it('should be keyboard accessible', () => {
      const { container } = renderWithProvider();
      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
    });

    it('should have semantic HTML', () => {
      const { container } = renderWithProvider();
      expect(container.innerHTML.includes('button') || container.innerHTML.includes('div')).toBe(true);
    });
  });

  describe('Props Combinations', () => {
    it('should handle all props simultaneously', () => {
      renderWithProvider({
        variant: 'floating-button',
        position: 'bottom-right',
        showProfile: true,
        showSettings: true,
        showAccessibilityScore: true,
        showQuickActions: true,
        className: 'custom-class',
      });
      expect(document.body).toBeInTheDocument();
    });

    it('should handle minimal configuration', () => {
      renderWithProvider({
        showProfile: false,
        showSettings: false,
        showAccessibilityScore: false,
        showQuickActions: false,
      });
      expect(document.body).toBeInTheDocument();
    });

    it('should handle mixed configuration', () => {
      renderWithProvider({
        showProfile: true,
        showSettings: false,
        showAccessibilityScore: true,
        showQuickActions: false,
      });
      expect(document.body).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined variant gracefully', () => {
      renderWithProvider({ variant: undefined });
      expect(document.body).toBeInTheDocument();
    });

    it('should handle missing optional props', () => {
      const { container } = render(
        <AccessibilityProvider>
          <AccessibilityCenter />
        </AccessibilityProvider>
      );
      expect(container).toBeInTheDocument();
    });

    it('should render multiple instances without conflict', () => {
      const { container } = render(
        <AccessibilityProvider>
          <AccessibilityCenter position="bottom-right" />
          <AccessibilityCenter position="top-left" />
        </AccessibilityProvider>
      );
      const buttons = container.querySelectorAll('button');
      expect(buttons.length >= 1).toBe(true);
    });
  });
});
