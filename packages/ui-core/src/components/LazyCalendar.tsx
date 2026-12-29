import React, { useEffect, useState } from 'react';
import type Calendar from 'react-datepicker';
import { useTranslation } from '@waysnx/ui-i18n';

type Picker = typeof Calendar;
let loaded: Picker | undefined;
let pending: Promise<Picker> | undefined;

function loadCalendar() {
  // Share the first request across all four controls and allow retry after failure.
  pending ??= import('react-datepicker').then(module => {
    // Node can wrap the CommonJS default export in another namespace.
    loaded = typeof module.default === 'function' ? module.default : module.DatePicker;
    return loaded;
  }).catch(error => {
    pending = undefined;
    throw error;
  });
  return pending;
}

export default function LazyCalendar(props: React.ComponentProps<Picker>) {
  const { t } = useTranslation();
  const [Component, setComponent] = useState(() => loaded);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (Component || failed) return;
    let active = true;
    loadCalendar().then(
      picker => { if (active) setComponent(() => picker); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [Component, failed]);

  if (Component) return <Component {...props} />;

  return (
    <div className={props.wrapperClassName} aria-busy={!failed}>
      {failed ? (
        <button type="button" className={props.className} onClick={() => setFailed(false)}>
          {props.placeholderText} — {t('communication.message.retry')}
        </button>
      ) : (
        <input id={props.id} className={props.className} disabled
          placeholder={props.placeholderText} aria-busy="true" />
      )}
    </div>
  );
}
