import { useState } from 'react';
import { todayKey } from '../../utils/date';

import { estimateExerciseKcal } from '../../utils/fitness';
import { categoryImage } from './categoryImages';

/** Smart checkbox row: photo thumbnail, tick to complete, log sets/reps/weight, open photo guide. */
export default function ExerciseRow({ categoryId, categoryName = '', exercise, onToggle, onLog, onGuide, busy, weightKg }) {
  const latest = exercise.logs?.[exercise.logs.length - 1];
  const [form, setForm] = useState({
    sets: latest?.sets || '', reps: latest?.reps || '', weightKg: latest?.weightKg || '',
  });
  const [editing, setEditing] = useState(false);

  const saveLog = async () => {
    await onLog(categoryId, exercise._id, {
      date: todayKey(),
      sets: Number(form.sets) || 0, reps: Number(form.reps) || 0, weightKg: Number(form.weightKg) || 0,
    });
    setEditing(false);
  };

  return (
    <div className={`ex-row ${exercise.completed ? 'done' : ''}`}>
      <button className={`check ${exercise.completed ? 'on' : ''}`} disabled={busy}
        onClick={() => onToggle(categoryId, exercise._id, !exercise.completed)} aria-label="Toggle exercise">✓</button>
      <button type="button" className="ex-thumb" onClick={() => onGuide?.(exercise, categoryName)}
        title={`View ${exercise.name} photo guide`} aria-label={`Photo guide for ${exercise.name}`}>
        <img src={categoryImage(categoryName)} alt="" loading="lazy" />
        <span className="ex-thumb-play" aria-hidden="true">▶ guide</span>
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row-between" style={{ gap: 8 }}>
          <div>
            <span className="ex-name">{exercise.name}</span>
            {exercise.targetMuscle && <span className="muted small"> · {exercise.targetMuscle}</span>}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => onGuide?.(exercise, categoryName)} title="Photo how-to guide">🖼 How to</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(v => !v)}>
              {exercise.logs?.length ? `${latest.sets || 0}×${latest.reps || 0}${latest.weightKg ? ` · ${latest.weightKg}kg` : ''} ✎` : 'Log sets'}
            </button>
          </div>
        </div>
        {editing && (
          <div className="log-grid">
            <div><label>Sets</label><input className="input" type="number" min="0" value={form.sets} onChange={e => setForm({ ...form, sets: e.target.value })} placeholder="4" /></div>
            <div><label>Reps</label><input className="input" type="number" min="0" value={form.reps} onChange={e => setForm({ ...form, reps: e.target.value })} placeholder="10" /></div>
            <div><label>Weight kg</label><input className="input" type="number" min="0" step="0.5" value={form.weightKg} onChange={e => setForm({ ...form, weightKg: e.target.value })} placeholder="20" /></div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" onClick={saveLog} disabled={busy}>Save log</button>
              <button className="btn btn-outline btn-sm" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        )}
        <div className="faint small" style={{ marginTop: 5, display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
          <span>{exercise.defaultSets}×{exercise.defaultReps} · rest {exercise.restSeconds || 60}s</span>
          <span className="kcal-pill">🔥 ~{exercise.kcalEstimate || estimateExerciseKcal({ weightKg, sets: latest?.sets || exercise.defaultSets, reps: latest?.reps || exercise.defaultReps, met: exercise.met, name: exercise.name, categoryName })} kcal</span>
          {exercise.completed && <span className="done-pill">✓ Done{exercise.completedAt ? ` · ${new Date(exercise.completedAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}` : ''}</span>}
        </div>
        {!editing && exercise.logs?.length > 1 && (
          <div className="faint small" style={{ marginTop: 4 }}>
            {exercise.logs.slice(0, -1).map(l => `${l.date.slice(5)}: ${l.sets}×${l.reps}${l.weightKg ? ` @${l.weightKg}kg` : ''}`).join(' · ')}
          </div>
        )}
      </div>
    </div>
  );
}
