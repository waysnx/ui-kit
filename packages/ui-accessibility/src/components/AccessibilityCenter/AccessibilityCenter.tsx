import React, { useState, useEffect, useId, useRef } from 'react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { AccessibilityCenterProps } from '../../types';
import type { AccessibilitySettings } from '../../types';
import { DEFAULT_SETTINGS } from '../../utils/constants';
import { FloatingButton } from '../FloatingButton/FloatingButton';
import { useTranslation } from '@waysnx/ui-i18n';
import './AccessibilityCenter.css';

/**
 * AccessibilityCenter Component
 * The main UI for accessibility settings
 */
export const AccessibilityCenter = React.forwardRef<HTMLDivElement, AccessibilityCenterProps>(
  (
    {
      position = 'bottom-right',
      variant = 'floating-button',
      showProfile = true,
      showAccessibilityScore = false,
      accessibilityScore,
      showQuickActions = true,
      showSettings = true,
      className,
      style,
      onSettingsChange,
      onProfileChange,
      customProfiles,
    },
    ref
  ) => {
    const {
      settings,
      currentProfile,
      profiles,
      updateSetting,
      applyProfile,
      resetToDefaults,
    } = useAccessibility();

    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'profiles' | 'settings' | 'score'>('profiles');
    const id = useId();
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const wasOpen = useRef(false);

    useEffect(() => {
      if (isOpen && (variant === 'modal' || variant === 'drawer')) panelRef.current?.focus();
      if (!isOpen && wasOpen.current) triggerRef.current?.focus();
      wasOpen.current = isOpen;
    }, [isOpen, variant]);

    // Helper to resolve translation with fallback
    const label = (key: string, fallback: string) => {
      const resolved = t(key as any);
      return resolved && !resolved.includes('.') ? resolved : fallback;
    };

    // Filter profiles (presets + custom)
    const availableProfiles = customProfiles ? [...profiles, ...customProfiles] : profiles;

    const handleProfileChange = (profileId: string) => {
      const profile = availableProfiles.find((p) => p.id === profileId);
      if (profile) {
        applyProfile(profile);
        onProfileChange?.(profile);
        onSettingsChange?.(profile.settings);
      }
    };

    const handleSettingChange = (key: string, value: string | boolean) => {
      updateSetting(key as keyof AccessibilitySettings, value as AccessibilitySettings[keyof AccessibilitySettings]);
      onSettingsChange?.({ ...settings, [key]: value });
    };

    // Build tabs based on visible sections
    const tabs: { id: 'profiles' | 'settings' | 'score'; label: string }[] = [];
    if (showProfile || showQuickActions) {
      tabs.push({ id: 'profiles', label: 'Profiles' });
    }
    if (showSettings) {
      tabs.push({ id: 'settings', label: 'Settings' });
    }
    if (showAccessibilityScore) {
      tabs.push({ id: 'score', label: 'Score' });
    }
    const selectedTab = tabs.some((tab) => tab.id === activeTab) ? activeTab : tabs[0]?.id;
    const handleTabKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault();
      setActiveTab(tabs[next].id);
      document.getElementById(`${id}-tab-${tabs[next].id}`)?.focus();
    };
    const handlePanelKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
      }
      if (event.key !== 'Tab' || (variant !== 'modal' && variant !== 'drawer')) return;
      const controls = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]'
      ) || []).filter((el) => el.tabIndex >= 0);
      if (!controls.length) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === controls[0] || document.activeElement === panelRef.current)) {
        event.preventDefault(); controls[controls.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) {
        event.preventDefault(); controls[0].focus();
      }
    };

    const renderContent = () => (
      <div className="wx-accessibility-center-content">
        {/* Tab Navigation */}
        {tabs.length > 1 && (
          <div className="wx-a11y-tabs" role="tablist">
            {tabs.map((tab, index) => (
              <button
                key={tab.id}
                role="tab"
                id={`${id}-tab-${tab.id}`}
                aria-controls={`${id}-panel-${tab.id}`}
                aria-selected={selectedTab === tab.id}
                tabIndex={selectedTab === tab.id ? 0 : -1}
                onKeyDown={(event) => handleTabKey(event, index)}
                className={`wx-a11y-tab ${selectedTab === tab.id ? 'wx-a11y-tab-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Profiles & Quick Actions Tab */}
        {selectedTab === 'profiles' && (showProfile || showQuickActions) && (
          <div className="wx-a11y-tab-content" role={tabs.length > 1 ? 'tabpanel' : undefined}
            id={`${id}-panel-profiles`} aria-labelledby={tabs.length > 1 ? `${id}-tab-profiles` : undefined}>
            {showProfile && (
              <div className="wx-a11y-section">
                <h3 className="wx-a11y-section-subtitle">Current Profile</h3>
                <div className="wx-profile-display">
                  <span className="wx-profile-name">
                    {currentProfile?.name || 'Default'}
                  </span>
                </div>
              </div>
            )}

            {showQuickActions && (
              <div className="wx-a11y-section">
                <div className="wx-a11y-quick-actions wx-a11y-quick-actions-grid">
                  <button
                    className="wx-quick-action-btn"
                    onClick={() => {
                      resetToDefaults();
                      onSettingsChange?.(DEFAULT_SETTINGS);
                    }}
                    aria-label="Reset all accessibility settings"
                  >
                    Reset All
                  </button>
                  {availableProfiles.map((profile) => (
                    <button
                      key={profile.id}
                      className={`wx-quick-action-btn ${
                        currentProfile?.id === profile.id ? 'wx-active' : ''
                      }`}
                      onClick={() => handleProfileChange(profile.id)}
                      aria-label={`Apply ${profile.name} profile`}
                      aria-pressed={currentProfile?.id === profile.id}
                    >
                      {profile.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {selectedTab === 'settings' && showSettings && (
          <div className="wx-a11y-tab-content" role={tabs.length > 1 ? 'tabpanel' : undefined}
            id={`${id}-panel-settings`} aria-labelledby={tabs.length > 1 ? `${id}-tab-settings` : undefined}>
            <div className="wx-settings-panel">
              {/* Text Size */}
              <div className="wx-setting">
                <label htmlFor={`${id}-text-size`}>{label('accessibility.setting.textSize', 'Text Size')}</label>
                <select
                  id={`${id}-text-size`}
                  value={settings.textSize}
                  onChange={(e) => handleSettingChange('textSize', e.target.value)}
                  className="wx-a11y-select"
                >
                  <option value="normal">{label('accessibility.option.normal', 'Normal')}</option>
                  <option value="large">{label('accessibility.option.large', 'Large')}</option>
                  <option value="x-large">{label('accessibility.option.xLarge', 'X-Large')}</option>
                  <option value="xx-large">{label('accessibility.option.xxLarge', 'XX-Large')}</option>
                </select>
              </div>

              {/* Contrast */}
              <div className="wx-setting">
                <label htmlFor={`${id}-contrast`}>{label('accessibility.setting.contrast', 'Contrast')}</label>
                <select
                  id={`${id}-contrast`}
                  value={settings.contrast}
                  onChange={(e) => handleSettingChange('contrast', e.target.value)}
                  className="wx-a11y-select"
                >
                  <option value="normal">{label('accessibility.option.normal', 'Normal')}</option>
                  <option value="high">{label('accessibility.option.high', 'High')}</option>
                  <option value="yellow-black">{label('accessibility.option.yellowBlack', 'Yellow on Black')}</option>
                </select>
              </div>

              {/* Focus Mode */}
              <div className="wx-setting">
                <label htmlFor={`${id}-focus-mode`}>{label('accessibility.setting.focusMode', 'Focus Mode')}</label>
                <select
                  id={`${id}-focus-mode`}
                  value={settings.focusMode}
                  onChange={(e) => handleSettingChange('focusMode', e.target.value)}
                  className="wx-a11y-select"
                >
                  <option value="standard">{label('accessibility.option.standard', 'Standard')}</option>
                  <option value="high-visibility">{label('accessibility.option.highVisibility', 'High Visibility')}</option>
                  <option value="box-outline">{label('accessibility.option.boxOutline', 'Box Outline')}</option>
                </select>
              </div>

              {/* Font */}
              <div className="wx-setting">
                <label htmlFor={`${id}-font`}>{label('accessibility.setting.font', 'Font')}</label>
                <select
                  id={`${id}-font`}
                  value={settings.font}
                  onChange={(e) => handleSettingChange('font', e.target.value)}
                  className="wx-a11y-select"
                >
                  <option value="default">{label('accessibility.option.default', 'Default')}</option>
                  <option value="dyslexia-friendly">{label('accessibility.option.dyslexiaFriendly', 'Dyslexia Friendly')}</option>
                </select>
              </div>

              {/* Text Spacing */}
              <div className="wx-setting">
                <label htmlFor={`${id}-text-spacing`}>{label('accessibility.setting.textSpacing', 'Text Spacing')}</label>
                <select
                  id={`${id}-text-spacing`}
                  value={settings.textSpacing}
                  onChange={(e) => handleSettingChange('textSpacing', e.target.value)}
                  className="wx-a11y-select"
                >
                  <option value="normal">{label('accessibility.option.normal', 'Normal')}</option>
                  <option value="loose">{label('accessibility.option.loose', 'Loose')}</option>
                  <option value="extra-loose">{label('accessibility.option.extraLoose', 'Extra Loose')}</option>
                </select>
              </div>

              {/* Toggle Options — inline row */}
              <div className="wx-settings-checkboxes">
                <label className="wx-setting-checkbox">
                  <input
                    id={`${id}-reduced-motion`}
                    type="checkbox"
                    checked={settings.reducedMotion}
                    onChange={(e) => handleSettingChange('reducedMotion', e.target.checked)}
                  />
                  {label('accessibility.setting.reducedMotion', 'Reduce Motion')}
                </label>

                <label className="wx-setting-checkbox">
                  <input
                    id={`${id}-reading-guide`}
                    type="checkbox"
                    checked={settings.readingGuide}
                    onChange={(e) => handleSettingChange('readingGuide', e.target.checked)}
                  />
                  {label('accessibility.setting.readingGuide', 'Reading Guide')}
                </label>

                <label className="wx-setting-checkbox">
                  <input
                    id={`${id}-highlight-links`}
                    type="checkbox"
                    checked={settings.highlightLinks}
                    onChange={(e) => handleSettingChange('highlightLinks', e.target.checked)}
                  />
                  {label('accessibility.setting.highlightLinks', 'Highlight Links')}
                </label>

                <label className="wx-setting-checkbox">
                  <input
                    id={`${id}-magnifier`}
                    type="checkbox"
                    checked={settings.magnifier}
                    onChange={(e) => handleSettingChange('magnifier', e.target.checked)}
                  />
                  Magnifier
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Score Tab */}
        {selectedTab === 'score' && showAccessibilityScore && (
          <div className="wx-a11y-tab-content" role={tabs.length > 1 ? 'tabpanel' : undefined}
            id={`${id}-panel-score`} aria-labelledby={tabs.length > 1 ? `${id}-tab-score` : undefined}>
            <div className="wx-score">
              {typeof accessibilityScore === 'number' && Number.isFinite(accessibilityScore)
                && accessibilityScore >= 0 && accessibilityScore <= 100 ? (
                <div className="wx-score-circle">{accessibilityScore}%</div>
              ) : <p>Accessibility score unavailable</p>}
            </div>
          </div>
        )}
      </div>
    );

    if (variant === 'floating-button') {
      return (
        <div ref={ref} className={`wx-accessibility-center ${className || ''}`} style={style}>
          <FloatingButton
            ref={triggerRef}
            expanded={isOpen}
            controls={isOpen ? `${id}-panel` : undefined}
            position={position}
            onClick={() => setIsOpen(!isOpen)}
            ariaLabel="Toggle accessibility settings"
          />
          {isOpen && (
            <div id={`${id}-panel`} className={`wx-accessibility-panel wx-position-${position}`}
              onKeyDown={handlePanelKey}>
              {renderContent()}
            </div>
          )}
        </div>
      );
    }

    if (variant === 'panel') {
      return (
        <div
          ref={ref}
          className={`wx-accessibility-center wx-accessibility-panel-always-visible ${className || ''}`}
          style={style}
        >
          {renderContent()}
        </div>
      );
    }

    if (variant === 'drawer') {
      return (
        <div ref={ref} className={`wx-accessibility-center ${className || ''}`} style={style}>
          <FloatingButton
            ref={triggerRef}
            expanded={isOpen}
            controls={isOpen ? `${id}-panel` : undefined}
            position={position}
            onClick={() => setIsOpen(!isOpen)}
            ariaLabel="Toggle accessibility settings"
          />
          {isOpen && (
            <>
              <div
                className="wx-accessibility-drawer-backdrop"
                onClick={() => setIsOpen(false)}
              />
              <div id={`${id}-panel`} ref={panelRef} tabIndex={-1} role="dialog"
                aria-modal="true" aria-label="Accessibility settings" onKeyDown={handlePanelKey}
                className={`wx-accessibility-drawer wx-position-${position}`}>
                <button type="button" onClick={() => setIsOpen(false)} aria-label="Close accessibility settings">Close</button>
                {renderContent()}
              </div>
            </>
          )}
        </div>
      );
    }

    if (variant === 'modal') {
      return (
        <div ref={ref} className={`wx-accessibility-center ${className || ''}`} style={style}>
          <FloatingButton
            ref={triggerRef}
            expanded={isOpen}
            controls={isOpen ? `${id}-panel` : undefined}
            position={position}
            onClick={() => setIsOpen(!isOpen)}
            ariaLabel="Toggle accessibility settings"
          />
          {isOpen && (
            <>
              <div
                className="wx-accessibility-modal-backdrop"
                onClick={() => setIsOpen(false)}
              />
              <div id={`${id}-panel`} ref={panelRef} tabIndex={-1} className="wx-accessibility-modal"
                role="dialog" aria-modal="true" aria-labelledby={`${id}-dialog-title`} onKeyDown={handlePanelKey}>
                <div className="wx-accessibility-modal-header">
                  <h2 id={`${id}-dialog-title`}>Accessibility Settings</h2>
                  <button
                    className="wx-accessibility-modal-close"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close accessibility settings"
                  >
                    ✕
                  </button>
                </div>
                <div className="wx-accessibility-modal-body">{renderContent()}</div>
              </div>
            </>
          )}
        </div>
      );
    }

    return null;
  }
);

AccessibilityCenter.displayName = 'AccessibilityCenter';
