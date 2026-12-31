import React from 'react';
import { DynamicForm, type FieldChangeArgs, type TypedJSONSchema } from '../src';

interface Employee { name: string; age: number }
const schema: TypedJSONSchema<Employee> = {
  type: 'object',
  properties: { name: { type: 'string' }, age: { type: 'integer', default: 0 } },
  required: ['name'],
};

const typed = <DynamicForm<Employee> schema={schema} formData={{ name: 'Ada', age: 30 }}
  onSubmit={data => data.age.toFixed()}
  onFieldChange={(...args) => { if (args[0] === 'age' && typeof args[1] === 'number') args[1].toFixed(); }}
  actions={{ preview: data => { if (typeof data.name === 'string') data.name.toUpperCase(); } }} />;
const legacy = <DynamicForm schema={{ type: 'object', properties: { name: { type: 'string' } } }}
  onSubmit={data => console.log(data.name)} />;

declare const change: (...args: FieldChangeArgs<Employee>) => void;
change('age', 42, { name: 'Ada', age: 42 });
change('age', '42', { name: 'Ada', age: 42 });
// @ts-expect-error A numeric field cannot receive an unrelated value.
change('age', false, { name: 'Ada', age: 42 });
// @ts-expect-error Schema type must match the field's value type.
const invalid: TypedJSONSchema<Employee>['properties']['age'] = { type: 'string' };
void [typed, legacy, invalid];
