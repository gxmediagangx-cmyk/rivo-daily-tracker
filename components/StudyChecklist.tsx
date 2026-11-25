'use client';

import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { LIMITS, type StudyTask } from '@/lib/daily-tracker';

interface StudyChecklistProps {
  tasks: StudyTask[];
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onUpdateTaskTitle: (id: string, title: string) => void;
  onDeleteTask: (id: string) => void;
}

export function StudyChecklist({
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTaskTitle,
  onDeleteTask,
}: StudyChecklistProps) {
  const [newTitle, setNewTitle] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const completedCount = tasks.filter((t) => t.completed).length;
  const atLimit = tasks.length >= LIMITS.MAX_STUDY_TASKS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setErrorMsg('Type what you plan to study before adding.');
      return;
    }
    if (atLimit) {
      setErrorMsg(`Maximum of ${LIMITS.MAX_STUDY_TASKS} study items per day reached.`);
      return;
    }
    onAddTask(trimmed.slice(0, LIMITS.MAX_TASK_TITLE_LEN));
    setNewTitle('');
    setErrorMsg('');
  };

  const startEdit = (task: StudyTask) => {
    setEditingId(task.id);
    setEditValue(task.title);
  };

  const saveEdit = (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      onUpdateTaskTitle(id, trimmed.slice(0, LIMITS.MAX_TASK_TITLE_LEN));
    }
    setEditingId(null);
    setEditValue('');
  };

  return (
    <section
      aria-labelledby="study-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 id="study-heading" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Daily Study Plan
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            List what you intend to study today and check off each block.
          </p>
        </div>
        <span className="font-mono text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
          {completedCount}/{tasks.length} done
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <label htmlFor="new-study-task" className="sr-only">
          Add study task
        </label>
        <div className="flex gap-2.5">
          <input
            id="new-study-task"
            type="text"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            maxLength={LIMITS.MAX_TASK_TITLE_LEN}
            placeholder="e.g., Revise Organic Chemistry Chapter 3"
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={atLimit}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Task</span>
          </button>
        </div>
        {errorMsg && (
          <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        )}
      </form>

      {tasks.length === 0 ? (
        <div className="mt-6 py-8 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-center px-4">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No study goals added yet for this day
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Write your first study goal above to start tracking your study ratio.
          </p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800" aria-label="Study tasks">
          {tasks.map((task) => {
            const isEditing = editingId === task.id;
            return (
              <li
                key={task.id}
                className="py-3 flex items-center justify-between gap-3 group"
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-2">
                    <label htmlFor={`edit-${task.id}`} className="sr-only">
                      Edit study task
                    </label>
                    <input
                      id={`edit-${task.id}`}
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveEdit(task.id);
                        } else if (e.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                      maxLength={LIMITS.MAX_TASK_TITLE_LEN}
                      autoFocus
                      className="flex-1 min-w-0 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-emerald-700 dark:border-emerald-500 rounded-md focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(task.id)}
                      aria-label={`Save '${task.title}'`}
                      className="p-2 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-md"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel edit"
                      className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="flex-1 min-w-0 flex items-center gap-3 cursor-pointer py-1">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => onToggleTask(task.id)}
                        className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-emerald-700 accent-emerald-700 dark:accent-emerald-500 focus:ring-emerald-700 cursor-pointer shrink-0"
                      />
                      <span
                        className={`text-sm leading-snug break-words ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    </label>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        aria-label={`Edit '${task.title}'`}
                        className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete '${task.title}'`}
                        className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
