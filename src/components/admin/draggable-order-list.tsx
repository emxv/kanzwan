"use client";

import { useState } from "react";

export interface PickerItem {
  id: string;
  label: string;
}

/**
 * Which items are included (checkboxes, unordered) + the order the checked
 * ones appear in (native HTML5 drag-and-drop, no new dependency) — the
 * spec's own example of a live-DB drag-and-drop target ("reordering
 * products/categories in the dashboard"). Submits through the *same*
 * server action as before (updateSectionItems in admin-landing-actions.ts,
 * unchanged): the checked ids and their drag-computed position are just
 * written into hidden `selected` / `order_<id>` inputs, exactly the shape
 * that action already expects from the old checkbox+number-input version.
 */
export function DraggableOrderList({
  action,
  items,
  selected,
  emptyHint,
}: {
  action: (formData: FormData) => Promise<void>;
  items: PickerItem[];
  selected: Map<string, number>;
  emptyHint: string;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    items
      .filter((item) => selected.has(item.id))
      .sort((a, b) => (selected.get(a.id) ?? 0) - (selected.get(b.id) ?? 0))
      .map((item) => item.id),
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return <p className="text-sm text-muted">{emptyHint}</p>;
  }

  const itemsById = new Map(items.map((item) => [item.id, item]));

  function toggle(id: string, checked: boolean) {
    setSelectedIds((ids) => (checked ? [...ids, id] : ids.filter((x) => x !== id)));
  }

  function handleDrop(dropIndex: number) {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    setSelectedIds((ids) => {
      const next = [...ids];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(dropIndex, 0, moved);
      return next;
    });
    setDragIndex(null);
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <p className="mb-1 text-xs text-muted">Check items to include.</p>
        <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
          {items.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedIds.includes(item.id)}
                onChange={(e) => toggle(item.id, e.target.checked)}
              />
              <span className="flex-1">{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div>
          <p className="mb-1 text-xs text-muted">Drag to reorder — top shows first on the homepage.</p>
          <ul className="flex flex-col gap-1">
            {selectedIds.map((id, index) => (
              <li
                key={id}
                draggable
                data-testid="draggable-order-item"
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(index)}
                className={`flex cursor-grab items-center gap-2 rounded border border-border bg-background px-2 py-1.5 text-sm active:cursor-grabbing ${
                  dragIndex === index ? "opacity-50" : ""
                }`}
              >
                <span aria-hidden="true" className="text-muted">
                  ⠿
                </span>
                <span className="flex-1">{itemsById.get(id)?.label}</span>
                <input type="hidden" name="selected" value={id} />
                <input type="hidden" name={`order_${id}`} value={index} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="submit"
        className="w-fit rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        Save selection
      </button>
    </form>
  );
}
