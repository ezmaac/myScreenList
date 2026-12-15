"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { reorderListAction, toggleInListAction, markWatchedAction } from "../../actions";

type Item = { id: number; name: string; poster: string | null; sub: string; caughtUp: boolean; canMarkAll: boolean };

export function SortableList({ listId, initial }: { listId: number; initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [, start] = useTransition();
  // "Hide caught up" (caught up with nothing scheduled) is remembered on this device; hidden rows keep their place in the saved order.
  const [hide, setHide] = useState(false);
  useEffect(() => setHide(!!localStorage.getItem("hideCaughtUp")), []);
  const toggleHide = () => { localStorage[hide ? "removeItem" : "setItem"]("hideCaughtUp", "1"); setHide(!hide); };
  const shown = hide ? items.filter((i) => !i.caughtUp) : items;
  const hiddenCount = items.length - shown.length;
  // Dragging starts only from the ☰ handle, so normal swipes still scroll the page on phones.
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const next = arrayMove(items, items.findIndex((i) => i.id === active.id), items.findIndex((i) => i.id === over.id));
    setItems(next); // instant on screen, then saved
    start(() => reorderListAction(listId, next.map((i) => i.id)));
  }

  return (
    <>
    <label className="flex items-center gap-2 text-sm text-neutral-300">
      <input type="checkbox" checked={hide} onChange={toggleHide} className="h-4 w-4" />
      Hide caught up & waiting for news{hide && hiddenCount ? ` (${hiddenCount} hidden)` : ""}
    </label>
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
      <SortableContext items={shown} strategy={verticalListSortingStrategy}>
        <ol className="space-y-2">
          {shown.map((item) => <Row key={item.id} item={item} n={items.indexOf(item) + 1} listId={listId} />)}
        </ol>
      </SortableContext>
    </DndContext>
    </>
  );
}

function Row({ item, n, listId }: { item: Item; n: number; listId: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-lg bg-neutral-900 p-2 ${isDragging ? "relative z-10 shadow-lg ring-1 ring-neutral-600" : ""}`}>
      <span className="w-5 text-center text-sm text-neutral-500">{n}</span>
      <Link href={`/title/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        {item.poster
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={item.poster} alt="" className="h-16 w-11 shrink-0 rounded bg-neutral-800 object-cover" />
          : <div className="h-16 w-11 shrink-0 rounded bg-neutral-800" />}
        <div className="min-w-0">
          <p className="truncate font-medium">{item.name}</p>
          <p className="truncate text-xs text-neutral-400">{item.sub}</p>
        </div>
      </Link>
      {item.canMarkAll && (
        <form action={markWatchedAction} onSubmit={(e) => { if (!confirm(`Mark every aired episode of ${item.name} watched?`)) e.preventDefault(); }}>
          <input type="hidden" name="titleId" value={item.id} />
          <button name="ep" value="every" aria-label={`Mark all of ${item.name} watched`} className="px-1 py-3 text-green-400">✓✓</button>
        </form>
      )}
      <form action={toggleInListAction}>
        <input type="hidden" name="listId" value={listId} />
        <input type="hidden" name="titleId" value={item.id} />
        <input type="hidden" name="remove" value="1" />
        <button aria-label={`Remove ${item.name} from list`} className="px-2 py-3 text-neutral-500 hover:text-red-400">✕</button>
      </form>
      <button ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Drag ${item.name}`}
        className="cursor-grab touch-none px-3 py-4 text-xl text-neutral-400 active:cursor-grabbing">☰</button>
    </li>
  );
}
