/**
 * @file components/TreeNode/TreeNode.tsx
 * Individual node renderer for visualizations.
 * Supports custom render via renderNode prop.
 */

import React, { useCallback } from 'react';
import type { LayoutNode, VisNodeEvent } from '../../types';
import { useTranslation } from '@waysnx/ui-i18n';

export interface TreeNodeProps {
  /** The laid-out node data */
  node: LayoutNode;
  /** Whether this node is selected */
  isSelected?: boolean;
  /** Whether this node is currently being dragged */
  isDragging?: boolean;
  /** Whether a dragged node is hovering over this node */
  isDragOver?: boolean;
  /** Whether drag-and-drop can be dropped here */
  canDropHere?: boolean;
  /** Click handler */
  onClick?: (event: VisNodeEvent) => void;
  /** Double-click handler */
  onDoubleClick?: (event: VisNodeEvent) => void;
  /** Context menu handler */
  onContextMenu?: (event: VisNodeEvent) => void;
  /** Toggle expand/collapse */
  onToggleExpand?: (nodeId: string) => void;
  /** Drag start */
  onDragStart?: (nodeId: string) => void;
  /** Drag over */
  onDragOver?: (nodeId: string) => void;
  /** Drop */
  onDrop?: (nodeId: string) => void;
  /** Whether drag-and-drop is enabled */
  enableDragDrop?: boolean;
  /** Custom node renderer — receives node, returns React element */
  renderNode?: (node: LayoutNode) => React.ReactNode;
  /** Has children (for showing expand toggle) */
  hasChildren?: boolean;
  /** CSS class override */
  className?: string;
}

function getInitials(label: string): string {
  return label
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function TreeNode({
  node,
  isSelected = false,
  isDragging = false,
  isDragOver = false,
  canDropHere = false,
  onClick,
  onDoubleClick,
  onContextMenu,
  onToggleExpand,
  onDragStart,
  onDragOver,
  onDrop,
  enableDragDrop = false,
  renderNode,
  hasChildren = false,
  className = '',
}: TreeNodeProps) {
  const { t } = useTranslation();
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!node.disabled) onClick?.({ node, originalEvent: e });
    },
    [node, onClick]
  );

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      onDoubleClick?.({ node, originalEvent: e });
    },
    [node, onDoubleClick]
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      onContextMenu?.({ node, originalEvent: e });
    },
    [node, onContextMenu]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget || node.disabled) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick?.({ node, originalEvent: e });
        return;
      }
      if (e.key === 'ArrowRight' && hasChildren && node.expanded === false) {
        e.preventDefault();
        onToggleExpand?.(node.id);
      } else if (e.key === 'ArrowRight' && hasChildren) {
        const canvas = e.currentTarget.closest('.wx-vis-canvas');
        const child = Array.from(canvas?.querySelectorAll<HTMLElement>('[role=treeitem]') ?? []).find(item =>
          item.dataset.parentId === node.id && item.getAttribute('aria-disabled') !== 'true');
        if (child) { e.preventDefault(); child.focus(); }
      } else if (e.key === 'ArrowLeft' && hasChildren && node.expanded !== false) {
        e.preventDefault();
        onToggleExpand?.(node.id);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End' || e.key === 'ArrowLeft') {
        const canvas = e.currentTarget.closest('.wx-vis-canvas');
        if (!canvas) return;
        const items = Array.from(canvas.querySelectorAll<HTMLElement>('[role="treeitem"]:not([aria-disabled="true"])'));
        const index = items.indexOf(e.currentTarget);
        const target = e.key === 'Home' ? items[0] : e.key === 'End' ? items[items.length - 1]
          : e.key === 'ArrowLeft' ? items.find(item => item.dataset.nodeId === node.parentId)
          : items[index + (e.key === 'ArrowDown' ? 1 : -1)];
        if (target) { e.preventDefault(); target.focus(); }
      }
    },
    [node, onClick, onToggleExpand, hasChildren]
  );

  const classes = [
    'wx-vis-node',
    isSelected && 'wx-vis-node--selected',
    isDragging && 'wx-vis-node--dragging',
    isDragOver && canDropHere && 'wx-vis-node--dragover',
    node.disabled && 'wx-vis-node--disabled',
    node.highlighted && 'wx-vis-node--highlighted',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const style: React.CSSProperties = {
    left: node.x,
    top: node.y,
    width: node.width,
    height: node.height,
  };

  // Custom renderer
  if (renderNode) {
    return (
      <div
        className={classes}
        style={style}
        role="treeitem"
        aria-selected={isSelected}
        aria-disabled={!!node.disabled}
        aria-label={node.label}
        aria-expanded={hasChildren ? node.expanded : undefined}
        tabIndex={node.disabled ? -1 : 0}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onKeyDown={handleKeyDown}
        draggable={enableDragDrop && !node.disabled}
        onDragStart={() => onDragStart?.(node.id)}
        onDragOver={(e) => { e.preventDefault(); onDragOver?.(node.id); }}
        onDrop={(e) => { e.preventDefault(); onDrop?.(node.id); }}
        data-node-id={node.id} data-parent-id={node.parentId ?? undefined}
      >
        {renderNode(node)}
      </div>
    );
  }

  // Default renderer
  return (
    <div
      className={classes}
      style={style}
      role="treeitem"
      aria-selected={isSelected}
      aria-disabled={!!node.disabled}
      aria-label={`${node.label}${node.subtitle ? `, ${node.subtitle}` : ''}`}
      aria-expanded={hasChildren ? node.expanded : undefined}      tabIndex={node.disabled ? -1 : 0}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onKeyDown={handleKeyDown}
      draggable={enableDragDrop && !node.disabled}
      onDragStart={() => onDragStart?.(node.id)}
      onDragOver={(e) => { e.preventDefault(); onDragOver?.(node.id); }}
      onDrop={(e) => { e.preventDefault(); onDrop?.(node.id); }}
      data-node-id={node.id} data-parent-id={node.parentId ?? undefined}
    >
      {/* Avatar */}
      <div className="wx-vis-node__avatar" aria-hidden="true">
        {node.avatarUrl ? (
          <img src={node.avatarUrl} alt="" />
        ) : (
          getInitials(node.label)
        )}
        {node.status && (
          <span
            className={`wx-vis-node__status wx-vis-node__status--${node.status}`}
            aria-label={node.status}
          />
        )}
      </div>

      {/* Text content */}
      <div className="wx-vis-node__content">
        <div className="wx-vis-node__label">{node.label}</div>
        {node.subtitle && (
          <div className="wx-vis-node__subtitle">{node.subtitle}</div>
        )}
      </div>

      {/* Badge */}
      {node.badge !== undefined && (
        <span className="wx-vis-node__badge" aria-label={`${t('visualization.node.badge')}: ${node.badge}`}>
          {node.badge}
        </span>
      )}

      {/* Expand/Collapse toggle */}
      {hasChildren && onToggleExpand && (
        <button
          className="wx-vis-node__toggle"
          disabled={node.disabled}
          onClick={(e) => { e.stopPropagation(); if (!node.disabled) onToggleExpand(node.id); }}
          aria-label={node.expanded !== false ? t('visualization.node.collapse') : t('visualization.node.expand')}
          aria-expanded={node.expanded !== false}
          type="button"
        >
          {node.expanded ? '−' : '+'}
        </button>
      )}
    </div>
  );
}

export default TreeNode;
