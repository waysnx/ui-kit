// Keep the CommonJS surface aligned with index.js.
const core = require('@waysnx/ui-core');
const forms = require('@waysnx/ui-form-builder');
const layout = require('@waysnx/ui-layout');
const feedback = require('@waysnx/ui-feedback');
const grid = require('@waysnx/ui-grid-builder');
module.exports = { ...core, ...forms, ...layout, ...feedback, ...grid,
  Grid: layout.Grid, DataGrid: grid.Grid };
