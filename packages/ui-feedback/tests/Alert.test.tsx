import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Alert } from '../src/components/Alert';
import * as matchers from '@testing-library/jest-dom/matchers';

// Extend vitest's expect with jest-dom matchers
expect.extend(matchers);

// Mock useTranslation hook
vi.mock('@waysnx/ui-i18n', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const messages: Record<string, string> = {
        'alert.close': 'Close alert',
      };
      return messages[key] || key;
    },
  }),
}));

describe('Alert', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  describe('Defaults', () => {
    it('renders with info severity by default', () => {
      render(<Alert message="Test alert" />);
      const alert = screen.getByRole('status');
      expect(alert).toHaveClass('wx-alert-info');
    });

    it('shows close button by default', () => {
      render(<Alert message="Test alert" />);
      const closeButton = screen.getByRole('button', { name: /close alert/i });
      expect(closeButton).toBeInTheDocument();
    });

    it('remains visible when duration is omitted', () => {
      render(<Alert message="Test alert" />);
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      vi.runAllTimers();
      expect(alert).toBeInTheDocument();
    });

    it('remains visible when duration is 0', () => {
      render(<Alert message="Test alert" duration={0} />);
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      vi.runAllTimers();
      expect(alert).toBeInTheDocument();
    });
  });

  describe('Close button', () => {
    it('dismisses alert when clicked', () => {
      render(<Alert message="Test alert" />);
      
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      act(() => {
        closeButton.click();
      });

      expect(alert).not.toBeInTheDocument();
    });

    it('hides close button when closable={false}', () => {
      render(<Alert message="Test alert" closable={false} />);
      const closeButton = screen.queryByRole('button', { name: /close alert/i });
      expect(closeButton).not.toBeInTheDocument();
    });

    it('has accessible label', () => {
      render(<Alert message="Test alert" />);
      const closeButton = screen.getByRole('button', { name: /close alert/i });
      expect(closeButton).toHaveAccessibleName('Close alert');
    });

    it('supports keyboard activation with Enter', async () => {
      const user = userEvent.setup({ delay: null });
      vi.useRealTimers();
      
      render(<Alert message="Test alert" />);

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      closeButton.focus();
      await user.keyboard('{Enter}');

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      
      vi.useFakeTimers();
    });

    it('works without onClose callback', () => {
      render(<Alert message="Test alert" />);

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      act(() => {
        closeButton.click();
      });

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('Duration', () => {
    it('auto-dismisses after specified duration', () => {
      const { container } = render(<Alert message="Test alert" duration={3000} />);
      let alert = container.querySelector('[role="status"]');
      expect(alert).toBeInTheDocument();

      vi.advanceTimersByTime(2999);
      alert = container.querySelector('[role="status"]');
      expect(alert).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      alert = container.querySelector('[role="status"]');
      expect(alert).not.toBeInTheDocument();
    });

    it('remains visible before timeout', () => {
      render(<Alert message="Test alert" duration={5000} />);
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      vi.advanceTimersByTime(2500);
      expect(alert).toBeInTheDocument();
    });

    it('does not auto-dismiss with negative duration', () => {
      render(<Alert message="Test alert" duration={-1} />);
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      vi.runAllTimers();
      expect(alert).toBeInTheDocument();
    });

    it('manual close cancels pending timer', () => {
      const handleClose = vi.fn();
      render(
        <Alert
          message="Test alert"
          duration={5000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(1000);

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      closeButton.click();

      expect(handleClose).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(10000);
      expect(handleClose).toHaveBeenCalledTimes(1); // Not called again
    });

    it('clears timer on unmount', () => {
      const { unmount } = render(<Alert message="Test alert" duration={5000} />);
      vi.advanceTimersByTime(2000);
      unmount();

      expect(() => {
        vi.runAllTimers();
      }).not.toThrow();
    });

    it('restarts timer when duration changes', () => {
      const handleClose = vi.fn();
      const { rerender } = render(
        <Alert
          message="Test alert"
          duration={5000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(3000);

      rerender(
        <Alert
          message="Test alert"
          duration={2000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(1000);
      expect(handleClose).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1000);
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('cancels timer when duration changes to 0', () => {
      const handleClose = vi.fn();
      const { rerender } = render(
        <Alert
          message="Test alert"
          duration={5000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(2000);

      rerender(
        <Alert
          message="Test alert"
          duration={0}
          onClose={handleClose}
        />
      );

      vi.runAllTimers();
      expect(handleClose).not.toHaveBeenCalled();
    });

    it('does not restart timer when severity changes', () => {
      const handleClose = vi.fn();
      const { rerender } = render(
        <Alert
          severity="info"
          message="Test alert"
          duration={3000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(2000);

      rerender(
        <Alert
          severity="success"
          message="Test alert"
          duration={3000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(1000);
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('does not restart timer when message changes', () => {
      const handleClose = vi.fn();
      const { rerender } = render(
        <Alert
          message="Alert 1"
          duration={3000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(2000);

      rerender(
        <Alert
          message="Alert 2"
          duration={3000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(1000);
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('does not restart timer when onClose changes', () => {
      const handleClose1 = vi.fn();
      const handleClose2 = vi.fn();
      const { rerender } = render(
        <Alert
          message="Test alert"
          duration={3000}
          onClose={handleClose1}
        />
      );

      vi.advanceTimersByTime(2000);

      rerender(
        <Alert
          message="Test alert"
          duration={3000}
          onClose={handleClose2}
        />
      );

      vi.advanceTimersByTime(1000);
      expect(handleClose1).not.toHaveBeenCalled();
      expect(handleClose2).toHaveBeenCalledTimes(1);
    });
  });

  describe('onClose callback', () => {
    it('fires exactly once when close button is clicked', () => {
      const handleClose = vi.fn();
      render(
        <Alert
          message="Test alert"
          onClose={handleClose}
        />
      );

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      act(() => {
        closeButton.click();
      });

      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('fires exactly once when auto-dismiss completes', () => {
      const handleClose = vi.fn();
      render(
        <Alert
          message="Test alert"
          duration={1000}
          onClose={handleClose}
        />
      );

      vi.advanceTimersByTime(999);
      expect(handleClose).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('does not fire twice for manual close before timeout', () => {
      const handleClose = vi.fn();
      render(
        <Alert
          message="Test alert"
          duration={5000}
          onClose={handleClose}
        />
      );

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      act(() => {
        closeButton.click();
      });

      expect(handleClose).toHaveBeenCalledTimes(1);

      // Even if timer fires, it should not call onClose a second time
      vi.runAllTimers();
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('never fires on unmount', () => {
      const handleClose = vi.fn();
      const { unmount } = render(
        <Alert
          message="Test alert"
          onClose={handleClose}
        />
      );

      unmount();
      expect(handleClose).not.toHaveBeenCalled();
    });

    it('prevents duplicate onClose calls via ref guard', () => {
      const handleClose = vi.fn();
      const { container } = render(
        <Alert
          message="Test alert"
          duration={2000}
          onClose={handleClose}
        />
      );

      const alert = container.querySelector('[role="status"]');
      expect(alert).toBeInTheDocument();

      // Manually call dismissal via the button to simulate manual close
      const closeButton = container.querySelector('button.wx-alert-close') as HTMLButtonElement;
      closeButton.click();

      expect(handleClose).toHaveBeenCalledTimes(1);

      // Attempting to dismiss again should not call onClose again
      closeButton.click();
      expect(handleClose).toHaveBeenCalledTimes(1);

      // Even if timer fires, it should not call onClose a second time
      act(() => {
        vi.runAllTimers();
      });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('clears the timer on unmount without calling onClose', () => {
      const onClose = vi.fn();
      const { unmount } = render(
        <Alert
          message="Test alert"
          duration={5000}
          onClose={onClose}
        />
      );

      act(() => {
        vi.advanceTimersByTime(2000);
      });

      unmount();

      expect(vi.getTimerCount()).toBe(0);

      act(() => {
        vi.advanceTimersByTime(10000);
      });

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Severity and styling', () => {
    it('applies info class for info severity', () => {
      render(<Alert severity="info" message="Info" />);
      const alert = screen.getByRole('status');
      expect(alert).toHaveClass('wx-alert-info');
    });

    it('applies success class for success severity', () => {
      render(<Alert severity="success" message="Success" />);
      const alert = screen.getByRole('status');
      expect(alert).toHaveClass('wx-alert-success');
    });

    it('applies warning class for warning severity', () => {
      render(<Alert severity="warning" message="Warning" />);
      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('wx-alert-warning');
    });

    it('applies error class for error severity', () => {
      render(<Alert severity="error" message="Error" />);
      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('wx-alert-error');
    });

    it('displays correct icons for each severity', () => {
      const severities: Array<{ severity: 'info' | 'success' | 'warning' | 'error', icon: string }> = [
        { severity: 'success', icon: '\u2713' },
        { severity: 'error', icon: '\u2715' },
        { severity: 'warning', icon: '\u26A0' },
        { severity: 'info', icon: '\u2139' },
      ];

      severities.forEach(({ severity, icon }) => {
        const { container } = render(<Alert severity={severity} message={severity} testId={`alert-${severity}`} />);
        const iconEl = container.querySelector('.wx-alert-icon');
        expect(iconEl).toHaveTextContent(icon);
        cleanup();
      });
    });

    it('uses role="alert" for warning severity', () => {
      render(<Alert severity="warning" message="Warning" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('uses role="alert" for error severity', () => {
      render(<Alert severity="error" message="Error" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('uses role="status" for info severity', () => {
      render(<Alert severity="info" message="Info" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('uses role="status" for success severity', () => {
      render(<Alert severity="success" message="Success" />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('Content handling', () => {
    it('renders children as block-level content', () => {
      const { container } = render(
        <Alert severity="info">
          <div>Line 1</div>
          <div>Line 2</div>
          <div>Line 3</div>
        </Alert>
      );
      const contentWrapper = container.querySelector('.wx-alert-content');
      expect(contentWrapper).toBeInTheDocument();
      expect(contentWrapper?.innerHTML).toContain('Line 1');
      expect(contentWrapper?.innerHTML).toContain('Line 2');
      expect(contentWrapper?.innerHTML).toContain('Line 3');
    });

    it('renders message prop correctly', () => {
      render(<Alert severity="info" message="Test message" />);
      expect(screen.getByText('Test message')).toBeInTheDocument();
    });

    it('children takes precedence over message', () => {
      render(
        <Alert message="Message" severity="info">
          Children
        </Alert>
      );
      expect(screen.getByText('Children')).toBeInTheDocument();
      expect(screen.queryByText('Message')).not.toBeInTheDocument();
    });
  });

  describe('Backward compatibility', () => {
    it('works with legacy type prop', () => {
      render(<Alert type="warning" message="Warning" />);
      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('wx-alert-warning');
    });

    it('renders children correctly', () => {
      render(<Alert>Children content</Alert>);
      expect(screen.getByText('Children content')).toBeInTheDocument();
    });

    it('severity takes precedence over type', () => {
      render(
        <Alert
          type="info"
          severity="error"
          message="Test"
        />
      );
      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('wx-alert-error');
    });
  });

  describe('Custom className', () => {
    it('applies custom className', () => {
      render(
        <Alert
          message="Test"
          className="custom-class"
          testId="alert-test"
        />
      );
      const alert = screen.getByTestId('alert-test');
      expect(alert).toHaveClass('custom-class');
    });

    it('preserves default classes with custom className', () => {
      render(
        <Alert
          severity="success"
          message="Test"
          className="custom-class"
          testId="alert-test"
        />
      );
      const alert = screen.getByTestId('alert-test');
      expect(alert).toHaveClass('wx-alert');
      expect(alert).toHaveClass('wx-alert-success');
      expect(alert).toHaveClass('custom-class');
    });
  });

  describe('Invalid durations', () => {
    it('handles Infinity duration safely', () => {
      render(<Alert message="Test" duration={Infinity} />);
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      vi.runAllTimers();
      expect(alert).toBeInTheDocument();
    });

    it('handles NaN duration safely', () => {
      render(<Alert message="Test" duration={NaN} />);
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();

      vi.runAllTimers();
      expect(alert).toBeInTheDocument();
    });
  });

  describe('React StrictMode', () => {
    it('dismisses once under StrictMode', () => {
      const onClose = vi.fn();
      render(
        <React.StrictMode>
          <Alert
            message="Test alert"
            duration={3000}
            onClose={onClose}
          />
        </React.StrictMode>
      );

      expect(screen.getByRole('status')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(onClose).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(5000);
      });

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('works correctly with React.StrictMode double-rendering', () => {
      const handleClose = vi.fn();
      render(
        <React.StrictMode>
          <Alert
            message="Test alert"
            duration={2000}
            onClose={handleClose}
          />
        </React.StrictMode>
      );

      // Alert should render normally
      const alert = screen.getByRole('status');
      expect(alert).toBeInTheDocument();
      expect(handleClose).not.toHaveBeenCalled();

      // Advance timer to trigger auto-dismiss
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      // onClose should fire exactly once despite StrictMode double-rendering
      expect(handleClose).toHaveBeenCalledTimes(1);

      // Alert should be dismissed
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('respects onClose firing exactly once with manual close in StrictMode', () => {
      const handleClose = vi.fn();
      render(
        <React.StrictMode>
          <Alert
            message="Test alert"
            onClose={handleClose}
          />
        </React.StrictMode>
      );

      const closeButton = screen.getByRole('button', { name: /close alert/i });
      act(() => {
        closeButton.click();
      });

      // Should fire exactly once despite StrictMode
      expect(handleClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('cleans up timer without calling onClose on unmount in StrictMode', () => {
      const handleClose = vi.fn();
      const { unmount } = render(
        <React.StrictMode>
          <Alert
            message="Test alert"
            duration={5000}
            onClose={handleClose}
          />
        </React.StrictMode>
      );

      vi.advanceTimersByTime(2000);
      unmount();

      // onClose should never be called even after unmounting
      expect(handleClose).not.toHaveBeenCalled();

      // No error when timers run after unmount
      expect(() => {
        vi.runAllTimers();
      }).not.toThrow();
    });
  });
});
