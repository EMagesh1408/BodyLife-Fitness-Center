import { useEffect, useMemo, useRef, useState } from 'react';
import { estimateExerciseKcal } from '../../utils/fitness';
import { categoryImage } from './categoryImages';
import Icon from '../common/Icon';

const EQUIP = { Dumbbell: '🏋️', Barbell: '🏋️', Cable: '🔗', Machine: '⚙️', Bodyweight: '🤸', 'EZ-Bar': '🏋️', Treadmill: '🏃', Bike: '🚴', Rower: '🚣', Rope: '🪢', Ropes: '🎗️' };

/**
 * Cinematic how-to guide — full-screen workout PHOTO (no video), slow Ken Burns zoom,
 * rep/tempo coach, step cards, and prev/next navigation through the category's exercises.
 * Props: exercise, categoryName, siblings[], weightKg, onSelectExercise, onMarkDone, onClose
 */
export default function ExerciseGuide({ exercise, categoryName = '', siblings = [], weightKg, onSelectExercise, onMarkDone, onClose }) {
  const [playing, setPlaying] = useState(true);
  const [rep, setRep] = useState(1);
  const closeRef = useRef(null);
  const targetReps = exercise.defaultReps || 10;
  const kcal = estimateExerciseKcal({ weightKg, sets: exercise.defaultSets || 4, reps: targetReps, met: exercise.met, name: exercise.name, categoryName });
  const steps = exercise.guideSteps?.length ? exercise.guideSteps : [
    'Set up with a flat back, brace your core and control the weight for the full range.',
    'Tempo: 2–3 seconds down, pause 1 second, 1–2 seconds up. Breathe out on the effort.',
    exercise.targetMuscle ? `Feel it in: ${exercise.targetMuscle}. Stop 1–2 reps before form breaks.` : 'Stop 1–2 reps before form breaks.',
  ];

  const idx = useMemo(() => siblings.findIndex(e => String(e._id) === String(exercise._id)), [siblings, exercise._id]);
  const go = (dir) => {
    if (idx < 0 || !siblings.length) return;
    const next = siblings[(idx + dir + siblings.length) % siblings.length];
    setRep(1); setPlaying(true);
    onSelectExercise?.(next);
  };

  useEffect(() => { closeRef.current?.focus(); }, []);
  useEffect(() => { setRep(1); }, [exercise._id]);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setRep(r => (r >= targetReps ? 1 : r + 1)), 2200);
    return () => clearInterval(t);
  }, [playing, targetReps]);
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, siblings]);

  return (
    <div className="modal-back guide-back" onClick={onClose}>
      <div className="guide-modal rise" onClick={e => e.stopPropagation()} role="dialog" aria-label={`How to do ${exercise.name}`}>
        <div className={`guide-stage ${playing ? 'playing' : 'paused'}`}>
          <img key={categoryName} className="guide-photo kenburns" src={categoryImage(categoryName)}
            alt={`${categoryName} workout — ${exercise.name}`} fetchPriority="high" />
          <div className="guide-shade" aria-hidden="true" />
          <button type="button" className="guide-close" ref={closeRef} onClick={onClose} aria-label="Close guide">✕</button>

          <div className="guide-stage-top">
            <span className="chip cat-pct">{categoryName || 'Workout'}</span>
            <span className="guide-rep" aria-live="polite">Rep {rep} / {targetReps}</span>
          </div>

          {exercise.targetMuscle && (
            <div className="guide-target" aria-hidden="true"><span className="guide-target-dot" />🎯 {exercise.targetMuscle}</div>
          )}

          {siblings.length > 1 && (
            <>
              <button type="button" className="guide-nav prev" onClick={() => go(-1)} aria-label="Previous exercise">‹</button>
              <button type="button" className="guide-nav next" onClick={() => go(1)} aria-label="Next exercise">›</button>
              <div className="guide-dots" aria-hidden="true">
                {siblings.map(e => <span key={e._id} className={String(e._id) === String(exercise._id) ? 'on' : ''} />)}
              </div>
            </>
          )}

          <div className="guide-stage-bottom">
            <div>
              <h3 className="guide-title">{exercise.name}</h3>
              <p className="guide-sub">
                {exercise.variation && <>{EQUIP[exercise.variation] || ''} {exercise.variation} · </>}
                {exercise.defaultSets} sets × {exercise.defaultReps} reps · rest {exercise.restSeconds || 60}s · 🔥 ~{kcal} kcal
              </p>
            </div>
            <button type="button" className="guide-play" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause photo zoom' : 'Play photo zoom'}><Icon name={playing ? 'stop' : 'play'} size={18} /></button>
          </div>
          <div className="guide-tempo" aria-hidden="true"><div className="guide-tempo-fill" /></div>
        </div>

        <div className="guide-body-wrap">
          <ol className="guide-steps">
            {steps.map((s, i) => <li key={i} style={{ animationDelay: `${i * 0.12}s` }}><span>{i + 1}</span><p>{s}</p></li>)}
          </ol>

          <div className="guide-coach">
            <div>🌬️ <b>Breathe:</b> inhale on the way down, exhale on the effort.</div>
            <div>👀 <b>Watch:</b> slow eccentric, squeeze at the top, never jerk the weight.</div>
            <div>📈 <b>Progress:</b> when you hit all reps clean, add 1–2.5 kg next session.</div>
          </div>

          <div className="guide-actions">
            {onMarkDone && !exercise.completed && (
              <button type="button" className="btn btn-primary" onClick={() => { onMarkDone(exercise); onClose(); }}>✓ Mark as done</button>
            )}
            {exercise.completed && <span className="chip green">✓ Completed this week</span>}
            {siblings.length > 1 && <span className="faint small">Use ‹ › or arrow keys to browse {categoryName} exercises</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
