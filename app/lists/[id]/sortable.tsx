"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { reorderListAction, toggleInListAction } from "../../actions";

type Item = { id: number; name: string; poster: string | null; sub: string };

export function SortableList({ listId, initial }: { listId: number; initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [, start] = useTransition();
  // Dragging starts only from the ☰ handle, so normal swipes still scroll the page on phones.
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const next = arrayMove(items, items.findIndex((i) => i.id === active.id), items.findIndex((i) => i.id === over.id));
    setItems(next); // instant on screen, then saved
    start(() => reorderListAction(listId, next.map((i) => i.id)));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ol className="space-y-2">
          {items.map((item, i) => <Row key={item.id} item={item} n={i + 1} listId={listId} />)}
        </ol>
      </SortableContext>
    </DndContext>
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
