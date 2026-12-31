import React, { useState, useRef, useEffect, useId, TextareaHTMLAttributes } from "react";
import './SpeechToTextTextarea.css';
import { warn } from '../../dev';

const MicIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" x2="12" y1="19" y2="22"/>
  </svg>
);

const MicOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="2" x2="22" y1="2" y2="22"/>
    <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/>
    <path d="M5 10v2a7 7 0 0 0 12 5.29"/>
    <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/>
    <path d="M9 9v3a3 3 0 0 0 5.12 2.12"/>
    <line x1="12" x2="12" y1="19" y2="22"/>
  </svg>
);

export interface SpeechToTextTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  speechLanguage?: string;
}

export function SpeechToTextTextarea({
  label, error, hint, id, value, defaultValue, onChange, speechLanguage = 'en-US',
  disabled, readOnly, ...rest
}: SpeechToTextTextareaProps) {
  warn(Boolean(label || rest['aria-label']), 'SpeechToTextTextarea needs label');
  const [isListening, setIsListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [localValue, setLocalValue] = useState(String(defaultValue ?? ''));
  const recognitionRef = useRef<any>(null);
  const listeningRef = useRef(false);
  const latest = useRef({ value: '', onChange });
  latest.current = { value: value === undefined ? localValue : String(value), onChange };
  const reactId = useId();
  const textareaId = id || 'wx-speech-textarea-' + reactId;
  const statusId = textareaId + '-status';
  const errorId = textareaId + '-error';
  const hintId = textareaId + '-hint';

  useEffect(() => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) return;
    setSupported(true);
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      if (!listeningRef.current) return;
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript + ' ';
      }
      if (!transcript) return;
      const next = latest.current.value + transcript;
      latest.current.value = next;
      setLocalValue(next);
      const target = { value: next };
      latest.current.onChange?.({ target, currentTarget: target } as React.ChangeEvent<HTMLTextAreaElement>);
    };
    recognition.onerror = (event: any) => {
      listeningRef.current = false;
      setIsListening(false);
      setSpeechError('Speech recognition failed' + (event.error ? ': ' + event.error : '.'));
    };
    recognition.onend = () => {
      if (listeningRef.current) {
        try { recognition.start(); } catch {
          listeningRef.current = false;
          setIsListening(false);
          setSpeechError('Unable to restart speech recognition.');
        }
      }
    };
    recognitionRef.current = recognition;
    return () => {
      listeningRef.current = false;
      recognitionRef.current = null;
      recognition.onresult = recognition.onerror = recognition.onend = null;
      try { recognition.abort(); } catch { /* Already stopped. */ }
    };
  }, []);

  useEffect(() => {
    if ((disabled || readOnly) && listeningRef.current) {
      listeningRef.current = false;
      setIsListening(false);
      try { recognitionRef.current?.abort(); } catch { /* Already stopped. */ }
    }
  }, [disabled, readOnly]);

  const toggleListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition || disabled || readOnly) return;
    if (listeningRef.current) {
      listeningRef.current = false;
      setIsListening(false);
      try { recognition.stop(); } catch { /* Already stopped. */ }
    } else {
      setSpeechError('');
      recognition.lang = speechLanguage;
      listeningRef.current = true;
      try {
        recognition.start();
        setIsListening(true);
      } catch {
        listeningRef.current = false;
        setIsListening(false);
        setSpeechError('Unable to start speech recognition.');
      }
    }
  };

  const text = value === undefined ? localValue : String(value);
  const showCharCount = rest.maxLength !== undefined;
  return (
    <div className="wx-textarea-wrapper">
      {label && <label htmlFor={textareaId}>{label}</label>}
      <div className="wx-speech-textarea-container">
        <textarea id={textareaId} rows={6} value={text} disabled={disabled} readOnly={readOnly}
          onChange={event => {
            setLocalValue(event.target.value);
            latest.current.value = event.target.value;
            onChange?.(event);
          }}
          className={'wx-textarea wx-speech-textarea ' + (error ? 'wx-textarea-error' : '')}
          aria-invalid={!!error}
          aria-describedby={[statusId, error ? errorId : '', hint && !showCharCount ? hintId : ''].filter(Boolean).join(' ')}
          {...rest} />
        {supported && <button type="button" onClick={toggleListening} disabled={disabled || readOnly}
          className={'wx-speech-textarea-mic ' + (isListening ? 'wx-speech-textarea-mic--active' : '')}
          title={isListening ? 'Stop Listening' : 'Start Listening'}
          aria-label={isListening ? 'Stop speech recognition' : 'Start speech recognition'}
          aria-pressed={isListening}>{isListening ? <MicOffIcon /> : <MicIcon />}</button>}
      </div>
      <div id={statusId} className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {isListening ? 'Speech recognition is active' : ''}
      </div>
      {showCharCount && <div className="wx-textarea-hint" id={hintId}>{text.length}/{rest.maxLength} characters</div>}
      {hint && !showCharCount && <div className="wx-textarea-hint" id={hintId}>{hint}</div>}
      {error && <div className="wx-textarea-error-text" id={errorId} role="alert">{error}</div>}
      {speechError && <div role="alert">{speechError}</div>}
    </div>
  );
}
