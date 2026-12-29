import { useState } from 'react';
import { DynamicForm, DEFAULT_LAYOUT_SETTINGS } from '@waysnx/ui-form-builder';

export default function TreePermissions() {
  const [result, setResult] = useState('');
  return <div style={{ width: 'min(420px, 90vw)' }}>
    <DynamicForm schema={{ type: 'object', required: ['permissions'], properties: {
      permissions: {
        type: 'array', title: 'Permissions', items: { type: 'number' }, default: [1],
        'x-component': 'tree', 'x-tree-config': { valueMode: 'leaves', searchable: true },
        'x-data': [{ value: 0, name: 'Users', options: [
          { value: 1, name: 'View' }, { value: 2, name: 'Edit' },
        ] }],
      },
    } }} formLayout={{
      rows: [{ cells: [{ settings: { fieldName: 'permissions', 'x-col-size': 12 } }] }],
      settings: { ...DEFAULT_LAYOUT_SETTINGS, buttons: [
        { label: 'Submit', name: 'submit', type: 'submit', appearance: 'primary' },
      ] },
    }} onSubmit={values => setResult(JSON.stringify(values))} />
    <output>{result}</output>
  </div>;
}
