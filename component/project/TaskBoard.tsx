'use client';

import { useRef, useState } from 'react';
import styles from './TaskBoard.module.css';
import AdminSidePanel from '@/component/AdminSidePanel';
import { STAFF_TASK_LABELS } from '@/lib/staff-task-actions';
import { dropStatus, TASK_BOARD_COLUMNS } from '@/lib/task-board';
import type { TaskAssignmentStatus } from '@/lib/types/task-assignment';

export interface TaskBoardCard {
  id: number;
  title: string;
  status: TaskAssignmentStatus;
  assignee?: string | null;
  phase?: string | null;
  deadline?: string | null;
  description?: string | null;
}

export default function TaskBoard({ cards, getTransitions, onMove, onRefresh, connected, refreshing = false }: {
  cards: TaskBoardCard[];
  getTransitions: (card: TaskBoardCard) => readonly TaskAssignmentStatus[];
  onMove: (card: TaskBoardCard, next: TaskAssignmentStatus, comment: string) => Promise<string | void>;
  onRefresh: () => Promise<unknown>;
  connected: boolean;
  refreshing?: boolean;
}) {
  const [dragging, setDragging] = useState<TaskBoardCard | null>(null);
  const [highlightedColumn, setHighlightedColumn] = useState<string>();
  const [selection, setSelection] = useState<{ card: TaskBoardCard; next?: TaskAssignmentStatus }>();
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const savingLock = useRef(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const visibleColumns = TASK_BOARD_COLUMNS.filter(column =>
    (column.id !== 'cancelled' && column.id !== 'blocked')
    || cards.some(card => column.statuses.includes(card.status))
    || (dragging && dropStatus(dragging.status, column.statuses, getTransitions(dragging))),
  );
  const selected = selection && cards.find(card => card.id === selection.card.id);
  const stale = Boolean(selection && selected?.status !== selection.card.status);
  const requiresComment = selection?.next === 'REVISION_REQUIRED' || selection?.next === 'BLOCKED';

  function select(card: TaskBoardCard, next?: TaskAssignmentStatus) {
    setSelection({ card, next });
    setComment('');
    setError('');
  }

  async function move(card: TaskBoardCard, next: TaskAssignmentStatus, note: string) {
    if (savingLock.current) return;
    savingLock.current = true;
    setSaving(true);
    setError('');
    try {
      const message = await onMove(card, next, note.trim());
      if (message) {
        setSelection({ card, next });
        setError(message);
        await onRefresh().catch(() => {});
      } else {
        setSelection(undefined);
      }
    } catch (failure) {
      setSelection({ card, next });
      setError(failure instanceof Error ? failure.message : 'Không thể chuyển công việc.');
      await onRefresh().catch(() => {});
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  function jumpToColumn(id: string) {
    const track = trackRef.current;
    const column = track?.querySelector<HTMLElement>(`[data-board-column="${id}"]`);
    if (track && column) {
      track.scrollLeft += column.getBoundingClientRect().left - track.getBoundingClientRect().left;
    }
  }

  return (
    <div className={`min-w-0 space-y-3 ${styles.board}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span role="status">{connected ? 'Đồng bộ trực tiếp' : 'Đồng bộ thủ công'}</span>
        <button type="button" onClick={() => void onRefresh()} disabled={saving || refreshing} className="admin-button-secondary">
          {refreshing ? 'Đang làm mới…' : 'Làm mới bảng'}
        </button>
      </div>
      <label className={`admin-label ${styles.columnPicker}`}>
        Đến cột trạng thái
        <select className="admin-field mt-1" defaultValue="" onChange={event => jumpToColumn(event.currentTarget.value)}>
          <option value="" disabled>Chọn cột</option>
          {visibleColumns.map(column => <option key={column.id} value={column.id}>{column.title}</option>)}
        </select>
      </label>
      <div ref={trackRef} className={styles.track} role="region" aria-label="Các cột công việc" tabIndex={0}>
        {visibleColumns.map(column => {
          const columnCards = cards.filter(card => column.statuses.includes(card.status));
          const target = dragging && dropStatus(dragging.status, column.statuses, getTransitions(dragging));
          return (
            <section key={column.id} aria-label={column.title} data-board-column={column.id}
              onDragOver={event => { if (target && !saving) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setHighlightedColumn(column.id); } }}
              onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHighlightedColumn(undefined); }}
              onDrop={event => {
                event.preventDefault();
                setHighlightedColumn(undefined);
                setDragging(null);
                if (!dragging || !target || saving) return;
                if (target === 'REVISION_REQUIRED' || target === 'BLOCKED' || target === 'CANCELLED') select(dragging, target);
                else void move(dragging, target, '');
              }}
              className={styles.column} data-drop-active={highlightedColumn === column.id && Boolean(target)}>
              <h3 className="mb-2 flex items-center justify-between gap-2 px-1 text-xs font-semibold text-slate-200">{column.title}<span className={styles.count}>{columnCards.length}</span></h3>
              <ul className="min-h-20 space-y-2">
                {columnCards.map(card => (
                  <li key={card.id}>
                    <button type="button" data-board-task-id={card.id} draggable={!saving && getTransitions(card).length > 0}
                      onDragStart={event => { event.dataTransfer.setData('text/plain', String(card.id)); event.dataTransfer.effectAllowed = 'move'; setDragging(card); }}
                      onDragEnd={() => { setDragging(null); setHighlightedColumn(undefined); }}
                      onClick={() => select(card)} disabled={saving}
                      className={styles.card}>
                      <span className="block break-words font-semibold text-slate-100">{card.title}</span>
                      <span className="mt-1 block break-words text-slate-400">{card.assignee || 'Chưa phân công'}{card.phase ? ` · ${card.phase}` : ''}</span>
                      {card.deadline && <span className="mt-1 block text-slate-400">Hạn {card.deadline.slice(0, 10).split('-').reverse().join('/')}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {selection && (
        <AdminSidePanel title={selection.card.title} description={selected ? STAFF_TASK_LABELS[selected.status] : undefined}
          onClose={() => setSelection(undefined)} busy={saving}
          getReturnFocus={() => {
            const track = trackRef.current;
            return track?.querySelector<HTMLElement>(`[data-board-task-id="${selection.card.id}"]`) ?? track;
          }}
          actions={selection.next && <button type="button" className="admin-button-primary"
            disabled={saving || stale || !selected || !getTransitions(selected).includes(selection.next) || (requiresComment && !comment.trim())}
            onClick={() => { if (selection.next) void move(selection.card, selection.next, comment); }}>
            {saving ? 'Đang lưu…' : 'Lưu trạng thái'}
          </button>}>
          {selected?.description && <p className="mb-4 whitespace-pre-wrap break-words text-sm text-slate-200">{selected.description}</p>}
          {selected?.phase && <p className="mb-2 text-sm text-slate-400">{selected.phase}</p>}
          {selected?.assignee && <p className="mb-4 text-sm text-slate-400">{selected.assignee}</p>}
          {error && <p role="alert" className="mb-3 text-sm text-rose-300">{error}</p>}
          {stale && <div className="space-y-2 text-sm text-amber-200">
            <p>Công việc vừa được cập nhật.</p>
            {selected && <button type="button" className="admin-button-secondary" onClick={() => { setSelection({ card: selected }); setError(''); }}>Xem trạng thái mới</button>}
          </div>}
          {selected && !stale && getTransitions(selected).length > 0 && <>
            <label className="admin-label">Chuyển trạng thái
              <select className="admin-field mt-1" value={selection.next || ''} disabled={saving}
                onChange={event => setSelection({ ...selection, next: (event.target.value || undefined) as TaskAssignmentStatus | undefined })}>
                <option value="">Chọn trạng thái</option>
                {getTransitions(selected).map(status => <option key={status} value={status}>{STAFF_TASK_LABELS[status]}</option>)}
              </select>
            </label>
            {selection.next && <label className="admin-label mt-4">
              {requiresComment ? 'Lý do (bắt buộc)' : 'Bình luận'}
              <textarea className="admin-field mt-1" maxLength={2000} rows={4} value={comment} disabled={saving} onChange={event => setComment(event.target.value)} />
            </label>}
          </>}
        </AdminSidePanel>
      )}
    </div>
  );
}
