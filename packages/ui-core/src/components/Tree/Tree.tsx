import React, { useId, useRef, useState } from 'react';
import { useTranslation } from '@waysnx/ui-i18n';
import { filterTree, flatten, identity, keys, selection, toggle, withChecks, type Key } from './treeModel';
import { useTreeData } from './useTreeData';
import './Tree.css';

export interface TreeNode {
  value: string | number;
  name: string;
  checked?: boolean;
  options?: TreeNode[];
  disabled?: boolean;
  selectable?: boolean;
  icon?: React.ReactNode;
  hasChildren?: boolean;
  [property: string]: unknown;
}

export interface TreeNodeEvent {
  node: TreeNode;
  parent: TreeNode | null;
  level: number;
  path: Key[];
  isLeaf: boolean;
  expanded: boolean;
}

export interface TreeAction {
  name: string;
  label: string;
  icon?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost';
  hidden?: (node: TreeNode) => boolean;
  disabled?: boolean | ((node: TreeNode) => boolean);
}

export interface TreeProps {
  data: TreeNode[];
  onChange?: (data: TreeNode[]) => void;
  label?: string;
  className?: string;
  ariaLabel?: string;
  testId?: string;
  selectionMode?: 'checkbox' | 'single' | 'multiple' | 'none';
  value?: Key | Key[] | null;
  /** Change alongside controlled value to discard pending lazy checks, even when value stays []. */
  selectionResetKey?: string | number;
  defaultValue?: Key | Key[] | null;
  onValueChange?: (value: Key | Key[] | null) => void;
  cascadeSelection?: boolean;
  selectableOnlyLeaves?: boolean;
  returnOnlyLeaves?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  defaultExpandAll?: boolean;
  defaultExpandedKeys?: Key[];
  expandedKeys?: Key[];
  expandOnClick?: boolean;
  showExpandAll?: boolean;
  onExpandChange?: (keys: Key[], event?: TreeNodeEvent) => void;
  onNodeClick?: (event: TreeNodeEvent) => void;
  actions?: TreeAction[];
  actionDisplay?: 'always' | 'hover' | 'menu';
  onAction?: (event: TreeNodeEvent & { action: string }) => void;
  showLines?: boolean;
  showIcons?: boolean;
  size?: 'sm' | 'md' | 'lg';
  maxHeight?: React.CSSProperties['maxHeight'];
  renderNode?: (event: TreeNodeEvent) => React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  loading?: boolean;
  loadChildren?: (node: TreeNode) => Promise<TreeNode[]>;
  emptyMessage?: string;
  noResultsMessage?: string;
}

export function Tree(props: TreeProps) {
  const {
    data, label, ariaLabel, selectionMode: mode = 'checkbox', value, disabled, readOnly,
    defaultExpandAll = true, defaultExpandedKeys, expandedKeys, actionDisplay = 'hover',
    selectableOnlyLeaves, searchable, loadChildren,
  } = props;
  const { t } = useTranslation();
  const id = useId();
  const tree = useRef<HTMLUListElement>(null);
  const [search, setSearch] = useState('');
  const [focusKey, setFocusKey] = useState<Key>();
  const [menu, setMenu] = useState<Key>();
  const [local, setLocal] = useState<{
    data: TreeNode[]; ids: Set<Key>; pending: Key[]; resetKey?: string | number;
  }>();
  const [defaults] = useState(() => props.defaultValue);
  const [expanded, setExpanded] = useState<Set<Key> | undefined>(() =>
    defaultExpandedKeys ? new Set(defaultExpandedKeys) : undefined);
  const { nodes, request, results } = useTreeData(data, loadChildren);
  const all = flatten(nodes);
  const byId = new Map(all.map(node => [node.value, node]));
  if (byId.size !== all.length) throw new Error('Tree requires unique node values within each tree.');
  const query = searchable ? search.trim().toLocaleLowerCase() : '';
  const filtered = filterTree(nodes, query);
  const unloaded = (node: TreeNode) => !!(loadChildren && node.hasChildren && !node.options?.length);
  const branch = (node: TreeNode) => !!node.options?.length || unloaded(node);
  const cascade = mode === 'checkbox' && props.cascadeSelection !== false;
  const initial = defaults !== undefined ? keys(defaults) : new Set(all.filter(n => n.checked).map(n => n.value));
  const trackLazy = cascade && props.returnOnlyLeaves && !!loadChildren;
  const resetKey = value === undefined ? undefined : props.selectionResetKey;
  const pendingValid = trackLazy && local?.data === data && Object.is(local.resetKey, resetKey);
  const pending = pendingValid ? local.pending : [];
  const input = value !== undefined ? keys(value) : local?.data === data ? local.ids : initial;
  // A controlled leaf-only value cannot represent checked, unloaded branches.
  const selectedKeys = pending.length ? new Set([...input, ...pending]) : input;
  const { checked, mixed } = selection(nodes, mode === 'none' ? new Set() :
    mode === 'single' ? new Set([...input].slice(0, 1)) : selectedKeys, cascade);

  function selectedIds(next: Set<Key>) {
    return all.filter(n => next.has(n.value) &&
      (!(selectableOnlyLeaves || props.returnOnlyLeaves) || !branch(n))).map(n => n.value);
  }

  function remember(next: Set<Key>) {
    const waiting = trackLazy ? all.filter(n => unloaded(n) && next.has(n.value)).map(n => n.value) : [];
    setLocal({ data, ids: next, pending: waiting, resetKey });
  }

  React.useLayoutEffect(() => {
    if (local?.pending.length && !pendingValid) {
      setLocal(undefined);
      return;
    }
    // Consume successful loads once, carrying the intent into nested lazy branches.
    const resolved = pending.filter(key => Array.isArray(results.get(key)));
    if (!resolved.length) return;
    remember(checked);
    // An empty response turns the pending branch itself into a leaf.
    const ids = selectedIds(checked);
    if (ids.some(key => !input.has(key) || resolved.includes(key))) props.onValueChange?.(ids);
  });

  // Unloaded branches start closed so the default never fetches a whole hierarchy.
  const open = expandedKeys ? new Set(expandedKeys) : expanded ??
    new Set(defaultExpandAll ? all.filter(n => n.options?.length).map(n => n.value) : []);
  const isOpen = (node: TreeNode) => query ? !!node.options?.length : open.has(node.value);
  const visible: TreeNode[] = [];
  function collect(items: TreeNode[]) {
    for (const node of items) {
      visible.push(node);
      if (node.options && isOpen(node)) collect(node.options);
    }
  }
  collect(filtered);
  const tabKey = visible.some(n => n.value === focusKey) ? focusKey : visible[0]?.value;

  function expand(next: Set<Key>, event?: TreeNodeEvent) {
    if (disabled || query) return;
    if (!expandedKeys) setExpanded(next);
    props.onExpandChange?.([...next], event);
  }

  function changeExpansion(event: TreeNodeEvent) {
    if (disabled || event.node.disabled || event.isLeaf || query) return;
    const next = new Set(open);
    if (event.expanded) next.delete(event.node.value);
    else next.add(event.node.value);
    expand(next, { ...event, expanded: !event.expanded });
  }

  function choose(event: TreeNodeEvent) {
    const { node, isLeaf } = event;
    if (disabled || node.disabled || readOnly || mode === 'none' ||
        node.selectable === false || (selectableOnlyLeaves && !isLeaf)) return;
    const next = mode === 'single' ? new Set([node.value]) : toggle(nodes, node.value, checked, cascade);
    if (value === undefined || trackLazy) remember(next);
    props.onChange?.(withChecks(nodes, next));
    props.onValueChange?.(mode === 'single' ? node.value : selectedIds(next));
  }

  function activate(event: TreeNodeEvent) {
    if (disabled || event.node.disabled) return;
    props.onNodeClick?.(event);
    choose(event);
    if (props.expandOnClick) changeExpansion(event);
  }

  function keyboard(e: React.KeyboardEvent<HTMLLIElement>, event: TreeNodeEvent) {
    if (e.target !== e.currentTarget || disabled) return;
    if (!tree.current) return;
    const items = Array.from(tree.current.querySelectorAll<HTMLElement>('[role="treeitem"]'));
    const index = items.indexOf(e.currentTarget);
    switch (e.key) {
      case 'ArrowDown': items[index + 1]?.focus(); break;
      case 'ArrowUp': items[index - 1]?.focus(); break;
      case 'Home': items[0]?.focus(); break;
      case 'End': items[items.length - 1]?.focus(); break;
      case 'ArrowRight':
        if (!event.expanded) changeExpansion(event);
        else e.currentTarget.querySelector<HTMLElement>('[role="treeitem"]')?.focus();
        break;
      case 'ArrowLeft':
        if (event.expanded && !query) changeExpansion(event);
        else e.currentTarget.parentElement?.closest<HTMLElement>('[role="treeitem"]')?.focus();
        break;
      case ' ': choose(event); break;
      case 'Enter': activate(event); break;
      default: return;
    }
    e.preventDefault();
  }

  function renderItem(item: TreeNode, parent: TreeNode | null, ancestors: Key[]): React.ReactNode {
    const node = byId.get(item.value)!;
    const key = node.value;
    const path = [...ancestors, key];
    const isLeaf = !branch(node);
    const expanded = !isLeaf && isOpen(item);
    const event = { node, parent, level: ancestors.length, path, isLeaf, expanded };
    const blocked = disabled || node.disabled;
    const selectable = node.selectable !== false && (!selectableOnlyLeaves || isLeaf);
    const selected = checked.has(key);
    const partial = mixed.has(key);
    const actions = props.actions?.filter(action => !action.hidden?.(node)) ?? [];
    const toggleLabel = (expanded ? t('visualization.node.collapse') : t('visualization.node.expand')) + ' ' + node.name;
    const menuButton = actionDisplay === 'menu';
    const nameId = id + '-' + encodeURIComponent(identity(key));
    return (
      <li key={identity(key)} role="treeitem" aria-labelledby={nameId}
        aria-expanded={isLeaf ? undefined : expanded} aria-disabled={blocked}
        aria-checked={mode === 'checkbox' ? partial ? 'mixed' : selected : undefined}
        aria-selected={mode === 'single' || mode === 'multiple' ? selected : undefined}
        tabIndex={!disabled && tabKey === key ? 0 : -1}
        onFocus={e => { if (e.currentTarget === e.target) setFocusKey(key); }}
        onKeyDown={e => keyboard(e, event)}>
        <div className="wx-tree-node-content" data-selected={selected} data-disabled={!!blocked}
          onClick={e => {
            if (blocked) return;
            e.currentTarget.parentElement?.focus();
            activate(event);
          }}>
          {isLeaf ? <span className="wx-tree-spacer" /> :
            <button type="button" tabIndex={-1} className="wx-tree-expand-btn"
              disabled={blocked || !!query} aria-label={toggleLabel} aria-expanded={expanded}
              onClick={e => { e.stopPropagation(); e.currentTarget.parentElement?.parentElement?.focus(); changeExpansion(event); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M9 5l7 7-7 7-1.5-1.5L13 12 7.5 6.5z" />
              </svg>
            </button>}
          {mode === 'checkbox' && <input type="checkbox" className="wx-tree-checkbox"
            tabIndex={-1} aria-labelledby={nameId} checked={selected}
            disabled={blocked || readOnly || !selectable}
            ref={input => { if (input) input.indeterminate = partial; }}
            onClick={e => { e.stopPropagation(); e.currentTarget.closest('li')?.focus(); }}
            onChange={() => choose(event)} />}
          {props.showIcons && node.icon != null &&
            <span className="wx-tree-icon" aria-hidden="true">{node.icon}</span>}
          <span id={nameId} className="wx-tree-label">{props.renderNode?.(event) ?? node.name}</span>
          {!!actions.length && <span className="wx-tree-actions" data-display={actionDisplay}
            onClick={e => e.stopPropagation()}
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(undefined); }}
            onKeyDown={e => {
              if (e.key === 'Escape' && menuButton) {
                e.stopPropagation();
                setMenu(undefined);
                e.currentTarget.querySelector('button')?.focus();
              }
            }}>
            {menuButton && <button type="button" aria-label={t('grid.actions') + ' ' + node.name}
              aria-expanded={menu === key} disabled={blocked || readOnly}
              onClick={() => setMenu(menu === key ? undefined : key)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                {[5, 12, 19].map(x => <circle key={x} cx={x} cy="12" r="2" />)}
              </svg>
            </button>}
            {(!menuButton || menu === key) && <span className="wx-tree-action-list">
              {actions.map(action => <button type="button" key={action.name}
                title={action.label} aria-label={action.label + ' ' + node.name} data-variant={action.variant}
                disabled={blocked || readOnly || (typeof action.disabled === 'function' ? action.disabled(node) : action.disabled)}
                onClick={e => {
                  if (menuButton) e.currentTarget.closest('li')?.focus();
                  setMenu(undefined);
                  props.onAction?.({ ...event, action: action.name });
                }}>
                {action.icon}
                {(menuButton || !action.icon) && action.label}
              </button>)}
            </span>}
          </span>}
        </div>
        {expanded && <ul className="wx-tree-children" role="group">
          {item.options?.map(child => renderItem(child, node, path))}
          {unloaded(node) && <li role="none">
            {results.get(key) === 'error' ?
              <button type="button" disabled={blocked} onClick={() => request(node)}>
                {t('general.error')} — {t('communication.message.retry')}
              </button> : <LoadBranch start={() => request(node)} label={t('general.loading')} />}
          </li>}
        </ul>}
      </li>
    );
  }

  return (
    <div className={`wx-tree-wrapper ${props.className ?? ''}`} data-testid={props.testId}
      data-lines={props.showLines !== false} data-size={props.size ?? 'md'}>
      {label && <div className="wx-tree-label-header" role="heading" aria-level={2}>{label}</div>}
      {searchable && <input type="search" value={search} disabled={disabled}
        aria-label={t('general.search')} placeholder={props.searchPlaceholder ?? t('visualization.search.placeholder')}
        onChange={e => setSearch(e.target.value)} />}
      {props.showExpandAll && <div className="wx-tree-tools">
        <button type="button" disabled={disabled || !!query}
          onClick={() => expand(new Set(all.filter(branch).map(n => n.value)))}>{t('visualization.toolbar.expandAll')}</button>
        <button type="button" disabled={disabled || !!query}
          onClick={() => expand(new Set())}>{t('visualization.toolbar.collapseAll')}</button>
      </div>}
      <ul ref={tree} className="wx-tree" role="tree" aria-label={ariaLabel || label || t('visualization.tree.ariaLabel')}
        aria-busy={props.loading} aria-disabled={disabled} aria-readonly={readOnly}
        aria-multiselectable={mode === 'multiple' || mode === 'checkbox'}
        style={{ maxHeight: props.maxHeight, overflow: props.maxHeight != null ? 'auto' : undefined }}>
        {!props.loading && filtered.map(node => renderItem(node, null, []))}
      </ul>
      {(props.loading || !filtered.length) && <div role="status">
        {props.loading ? t('general.loading') : query ? props.noResultsMessage ?? t('general.noResults') :
          props.emptyMessage ?? t('grid.noData')}
      </div>}
    </div>
  );
}

function LoadBranch({ start, label }: { start: () => void; label: string }) {
  React.useEffect(() => { start(); }, [start]);
  return <span role="status">{label}</span>;
}
