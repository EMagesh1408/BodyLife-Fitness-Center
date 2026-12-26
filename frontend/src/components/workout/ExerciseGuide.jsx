import { useEffect, useState } from 'react';
import { estimateExerciseKcal } from '../../utils/fitness';

const EQUIP = { Dumbbell: '🏋️', Barbell: '🏋️', Cable: '🔗', Machine: '⚙️', Bodyweight: '🤸', 'EZ-Bar': '🏋️', Treadmill: '🏃', Bike: '🚴', Rower: '🚣', Rope: '🪢', Ropes: '🎗️' };

function motionClass(name = '') {
  const n = name.toLowerCase();
  if (/row|pull|curl|raise|fly/.test(n)) return 'demo-pull';
  if (/squat|lung|press leg/.test(n)) return 'demo-squat';
  if (/run|bike|row|rope|elliptical|stair|burpee|battle/.test(n)) return 'demo-cardio';
  if (/press|push|dip/.test(n)) return 'demo-press';
  return 'demo-press';
}

/** Cinematic, animated how-to for one exercise: animated demo stage + tempo/rep coach + step cards. */
export default function ExerciseGuide({ exercise, categoryName = '', weightKg, onClose }) {
  const [playing, setPlaying] = useState(true);
  const [rep, setRep] = useState(1);
  const targetReps = exercise.defaultReps || 10;
  const kcal = estimateExerciseKcal({ weightKg, sets: exercise.defaultSets || 4, reps: targetReps, met: exercise.met, name: exercise.name, categoryName });
  const steps = exercise.guideSteps?.length ? exercise.guideSteps : [
    'Set up with a flat back, brace your core and control the weight for the full range.',
    'Tempo: 2–3 seconds down, pause 1 second, 1–2 seconds up. Breathe out on the effort.',
    exercise.targetMuscle ? `Feel it in: ${exercise.targetMuscle}. Stop 1–2 reps before form breaks.` : 'Stop 1–2 reps before form breaks.',
  ];

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setRep(r => (r >= targetReps ? 1 : r + 1)), 2200);
    return () => clearInterval(t);
  }, [playing, targetReps]);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-back guide-back" onClick={onClose}>
      <div className="guide-modal rise" onClick={e => e.stopPropagation()} role="dialog" aria-label={`How to ${exercise.name}`}>
        <div className={`guide-stage ${motionClass(exercise.name)} ${playing ? 'playing' : 'paused'}`}>
          {exercise.animationUrl
            ? (/\.(mp4|webm)$/i.test(exercise.animationUrl)
                ? <video className="guide-media" src={exercise.animationUrl} autoPlay loop muted playsInline />
                : <img className="guide-media" src={exercise.animationUrl} alt={exercise.name} />)
            : <>
                <div className="guide-figure" aria-hidden="true">
                  <div className="guide-body">🧍</div>
                  <div className="guide-weight left">{EQUIP[exercise.variation] || '🏋️'}</div>
                  <div className="guide-weight right">{EQUIP[exercise.variation] || '🏋️'}</div>
                </div>
                <div className="guide-ring" aria-hidden="true" />
              </>}
          <button type="button" className="guide-close" onClick={onClose} aria-label="Close guide">✕</button>
          <div className="guide-stage-label">
            <span className="chip cat-pct">{categoryName}</span>
            <span className="guide-rep">Rep {rep} / {targetReps}</span>
          </div>
          <div className="guide-tempo" aria-hidden="true"><div className="guide-tempo-fill" /></div>
          <button type="button" className="guide-play" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause animation' : 'Play animation'}>{playing ? '⏸' : '▶'}</button>
        </div>

        <div className="guide-body-wrap">
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ fontSize: 22 }}>{exercise.name}</h3>
              <p className="hint" style={{ marginTop: 4 }}>
                {exercise.targetMuscle && <>🎯 {exercise.targetMuscle} · </>}
                {exercise.variation && <>{EQUIP[exercise.variation] || ''} {exercise.variation} · </>}
                {exercise.defaultSets} sets × {exercise.defaultReps} reps · rest {exercise.restSeconds || 60}s
              </p>
            </div>
            <span className="chip amber" title="Estimated calories for the prescribed sets">🔥 ~{kcal} kcal</span>
          </div>

          <ol className="guide-steps">
            {steps.map((s, i) => <li key={i} style={{ animationDelay: `${i * 0.12}s` }}><span>{i + 1}</span><p>{s}</p></li>)}
          </ol>

          <div className="guide-coach">
            <div>🌬️ <b>Breathe:</b> inhale on the way down, exhale on the effort.</div>
            <div>👀 <b>Watch:</b> slow eccentric, squeeze at the top, never jerk the weight.</div>
            <div>📈 <b>Progress:</b> when you hit all reps clean, add 1–2.5 kg next session.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
