// Run after tsup and copyfiles. Resolve the public JS entry because Node
// cannot resolve the CSS subpath through react-datepicker v8's exports.
const fs = require('node:fs');
const path = require('node:path');
const vendor = path.dirname(require.resolve('react-datepicker'));
const dist = path.resolve(__dirname, '../dist');
const license = fs.readFileSync(path.join(vendor, '../LICENSE'), 'utf8');
const css = fs.readFileSync(path.join(vendor, 'react-datepicker.css'), 'utf8');
const base = '/*! react-datepicker\n' + license + '\n*/\n' + css.replace(/^@charset [^;]+;/i, '') + '\n';

// Base rules must precede picker overrides. The unbundled stylesheet must
// keep all its @imports before any style rules.
const bundle = path.join(dist, 'index.css');
const original = fs.readFileSync(bundle, 'utf8');
if (!original.startsWith('/*! react-datepicker\n')) {
  fs.writeFileSync(bundle, base + original);
}
fs.writeFileSync(path.join(dist, 'styles/react-datepicker.css'), base);
const styles = path.join(dist, 'styles/index.css');
const entry = '@import "./react-datepicker.css";\n';
const imports = fs.readFileSync(styles, 'utf8');
if (!imports.startsWith(entry)) fs.writeFileSync(styles, entry + imports);
