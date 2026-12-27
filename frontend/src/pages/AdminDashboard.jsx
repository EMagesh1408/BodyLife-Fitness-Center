import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { userApi, workoutApi, attendanceApi, settingsApi, errMsg } from '../services/api';
import Modal from '../components/common/Modal';
import StatCard from '../components/common/StatCard';
import AttendanceRow from '../components/attendance/AttendanceRow';
import Avatar from '../components/common/Avatar';
import Icon from '../components/common/Icon';
import EmptyState from '../components/common/EmptyState';

const blankMember = { name: '', email: '', password: '', phone: '', role: 'member', weightKg: '', heightCm: '', goal: '', isActive: true };
const blankCat = { name: '', description: '', icon: '🏋️', color: '#7c6cff', order: 9 };
const blankEx = { category: '', name: '', targetMuscle: '', variation: '', defaultSets: 4, defaultReps: 10, restSeconds: 60 };

export default function AdminDashboard() {
  const [tab, setTab] = useState('members');
  const [members, setMembers] = useState([]);
  const [progress, setProgress] = useState([]);
  const [categories, setCategories] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [settings, setSettings] = useState(null);
  const [memberModal, setMemberModal] = useState(null); // 'new' | user | null
  const [memberForm, setMemberForm] = useState(blankMember);
  const [catForm, setCatForm] = useState(blankCat);
  const [editingCat, setEditingCat] = useState(null);
  const [exForm, setExForm] = useState(blankEx);
  const [editingEx, setEditingEx] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberHistory, setMemberHistory] = useState([]);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [memberQuery, setMemberQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState('all'); // all | active | inside | inactive

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [u, p, c, a, s] = await Promise.all([
        userApi.list(), workoutApi.adminProgress(), workoutApi.categories(), attendanceApi.list({ range: 'week' }), settingsApi.get(),
      ]);
      setMembers(u.data); setProgress(p.data); setCategories(c.data); setAttendance(a.data); setSettings(s.data);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const progOf = (id) => progress.find(p => p._id === id)?.progress || { done: 0, total: 0, percent: 0 };

  const saveMember = async (e) => {
    e.preventDefault(); setError('');
    try {
      const payload = { ...memberForm, weightKg: memberForm.weightKg ? Number(memberForm.weightKg) : null, heightCm: memberForm.heightCm ? Number(memberForm.heightCm) : null };
      if (memberModal === 'new') await userApi.create(payload);
      else { if (!payload.password) delete payload.password; await userApi.update(payload._id || memberForm._id, payload); }
      setMemberModal(null); setToast('Member saved ✓'); await load();
    } catch (e) { setError(errMsg(e)); }
  };
  const removeMember = async (m) => {
    if (!confirm(`Remove ${m.name}? Their attendance & workout history will be deleted.`)) return;
    try { await userApi.remove(m._id); setToast(`${m.name} removed.`); await load(); } catch (e) { setError(errMsg(e)); }
  };
  const viewReport = async (m) => {
    setSelectedMember(m);
    try { const { data } = await workoutApi.history(m._id); setMemberHistory(data); } catch (e) { setError(errMsg(e)); }
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) await workoutApi.updateCategory(editingCat._id, catForm); else await workoutApi.createCategory(catForm);
      setCatForm(blankCat); setEditingCat(null); setToast('Category saved ✓'); await load();
    } catch (e) { setError(errMsg(e)); }
  };
  const saveExercise = async (e) => {
    e.preventDefault();
    try {
      if (editingEx) await workoutApi.updateExercise(editingEx._id, exForm); else await workoutApi.createExercise(exForm);
      setExForm({ ...blankEx, category: exForm.category }); setEditingEx(null); setToast('Exercise saved ✓'); await load();
    } catch (e) { setError(errMsg(e)); }
  };
  const saveSettings = async (e) => {
    e.preventDefault();
    try { const { data } = await settingsApi.update(settings); setSettings(data); setToast('Gym settings saved ✓'); } catch (e) { setError(errMsg(e)); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok">{toast}</div>}
      {error && <div className="alert err">{error}</div>}

      <div className="grid stats-grid">
        <StatCard label="Members" value={members.filter(m => m.role === 'member').length} foot="Registered members" icon="👥" tint="#7c6cff" />
        <StatCard label="Inside now" value={members.filter(m => m.isInside).length} foot="Currently training" icon="🟢" tint="#2ed573" />
        <StatCard label="Categories" value={categories.length} foot={`${categories.reduce((s, c) => s + (c.exercises?.length || 0), 0)} exercises in library`} icon="🏋️" tint="#ffb020" />
        <StatCard label="Check-ins (7d)" value={attendance.length} foot="This week's sessions" icon="📅" tint="#38bdf8" />
      </div>

      <div className="admin-tabs-wrap">
        <div className="segmented" role="tablist" aria-label="Admin sections">
          {[['members', 'users', 'Members'], ['library', 'dumbbell', 'Workout Library'], ['attendance', 'clock', 'Attendance'], ['settings', 'gear', 'Gym Settings']].map(([v, icon, l]) =>
            <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'active' : ''} onClick={() => setTab(v)}><Icon name={icon} size={15} />{l}</button>)}
        </div>
      </div>

      {tab === 'members' && (
        <div className="card">
          <div className="row-between" style={{ marginBottom: 8 }}>
            <div><h3>Gym members</h3><p className="hint">Add, edit, deactivate or remove members · weekly progress is live</p></div>
            <button className="btn btn-primary btn-sm" onClick={() => { setMemberForm(blankMember); setMemberModal('new'); }}>＋ Add member</button>
          </div>
          <div className="date-filter-row" style={{ marginTop: 2, marginBottom: 12 }}>
            <div className="search-wrap" style={{ flex: '1 1 220px', maxWidth: 320 }}>
              <Icon name="search" size={16} />
              <input className="input" placeholder="Search members…" value={memberQuery} onChange={e => setMemberQuery(e.target.value)} aria-label="Search members" />
            </div>
            <div className="filter-chips">
              {[['all', 'All'], ['active', 'Active'], ['inside', 'Inside now'], ['inactive', 'Deactivated']].map(([v, l]) =>
                <button key={v} className={`fchip ${memberFilter === v ? 'active' : ''}`} onClick={() => setMemberFilter(v)}>{l}</button>)}
            </div>
          </div>
          {members.filter(m =>
            (!memberQuery || m.name.toLowerCase().includes(memberQuery.toLowerCase()) || (m.email || '').toLowerCase().includes(memberQuery.toLowerCase())) &&
            (memberFilter === 'all' || (memberFilter === 'active' && m.isActive) || (memberFilter === 'inside' && m.isInside) || (memberFilter === 'inactive' && !m.isActive))
          ).length === 0 && <EmptyState icon="users" title="No members match" hint="Try a different search or filter — or add a new member." />}
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Week progress</th><th>Actions</th></tr></thead>
            <tbody>
              {members.filter(m =>
                (!memberQuery || m.name.toLowerCase().includes(memberQuery.toLowerCase()) || (m.email || '').toLowerCase().includes(memberQuery.toLowerCase())) &&
                (memberFilter === 'all' || (memberFilter === 'active' && m.isActive) || (memberFilter === 'inside' && m.isInside) || (memberFilter === 'inactive' && !m.isActive))
              ).map(m => { const p = progOf(m._id); return (
                <tr key={m._id}>
                  <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar user={m} /><div><div style={{ fontWeight: 700 }}>{m.name} {m.isInside && <span className="chip green" style={{ marginLeft: 6 }}>Inside</span>}</div><div className="faint small">{m.email}</div></div></div></td>
                  <td style={{ textTransform: 'capitalize' }}>{m.role}</td>
                  <td>{m.isActive ? <span className="chip green">Active</span> : <span className="chip red">Deactivated</span>}</td>
                  <td style={{ minWidth: 150 }}>
                    <div className="row-between small" style={{ marginBottom: 5 }}><span>{p.done}/{p.total}</span><b>{p.percent}%</b></div>
                    <div className="progress"><div style={{ width: `${p.percent}%` }} /></div>
                  </td>
                  <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => viewReport(m)}>Report</button>
                    <button className="btn btn-outline btn-sm" onClick={() => { setMemberForm({ ...m, password: '' }); setMemberModal(m); }}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => removeMember(m)}>Remove</button>
                  </div></td>
                </tr>); })}
            </tbody></table></div>
        </div>
      )}

      {tab === 'library' && (
        <div className="grid two-col" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3>Categories & exercises</h3><p className="hint" style={{ marginBottom: 12 }}>Edits apply to future weeks — past member cycles keep their snapshots.</p>
            {categories.map(cat => (
              <div key={cat._id} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 10, marginBottom: 10 }}>
                <div className="row-between">
                  <b>{cat.icon} {cat.name} <span className="faint small">({cat.exercises?.length || 0})</span></b>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setEditingCat(cat); setCatForm(cat); }}>Edit</button>
                    <button className="btn btn-outline btn-sm" onClick={async () => { if (confirm(`Delete category ${cat.name} and its exercises?`)) { await workoutApi.deleteCategory(cat._id); await load(); } }}>Delete</button>
                  </div>
                </div>
                <div className="muted small" style={{ marginTop: 6 }}>{(cat.exercises || []).map(e => e.name).join(' · ')}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {(cat.exercises || []).map(e => (
                    <span key={e._id} className="chip">{e.name}
                      <button style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 800 }} onClick={() => { setEditingEx(e); setExForm({ ...e, category: cat._id }); }}>✎</button>
                      <button style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 800 }} onClick={async () => { if (confirm(`Delete exercise ${e.name}?`)) { await workoutApi.deleteExercise(e._id); await load(); } }}>✕</button>
                    </span>))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <form className="card" onSubmit={saveCategory}>
              <h3>{editingCat ? 'Edit category' : 'New category'}</h3>
              <div className="field" style={{ marginTop: 14 }}><label className="flabel">Name</label><input className="input" required value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 12 }}>
                <div className="field"><label className="flabel">Icon (emoji)</label><input className="input" value={catForm.icon} onChange={e => setCatForm({ ...catForm, icon: e.target.value })} /></div>
                <div className="field"><label className="flabel">Order</label><input className="input" type="number" value={catForm.order} onChange={e => setCatForm({ ...catForm, order: Number(e.target.value) })} /></div>
              </div>
              <div className="field"><label className="flabel">Description</label><input className="input" value={catForm.description || ''} onChange={e => setCatForm({ ...catForm, description: e.target.value })} /></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary btn-sm">{editingCat ? 'Save category' : 'Add category'}</button>
                {editingCat && <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingCat(null); setCatForm(blankCat); }}>Cancel</button>}
              </div>
            </form>
            <form className="card" onSubmit={saveExercise}>
              <h3>{editingEx ? 'Edit exercise' : 'New exercise'}</h3>
              <div className="field" style={{ marginTop: 14 }}><label className="flabel">Category</label>
                <select className="input" required value={exForm.category} onChange={e => setExForm({ ...exForm, category: e.target.value })}>
                  <option value="">Select category…</option>{categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select></div>
              <div className="field"><label className="flabel">Exercise name</label><input className="input" required value={exForm.name} onChange={e => setExForm({ ...exForm, name: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field"><label className="flabel">Target muscle</label><input className="input" value={exForm.targetMuscle} onChange={e => setExForm({ ...exForm, targetMuscle: e.target.value })} /></div>
                <div className="field"><label className="flabel">Variation</label><input className="input" value={exForm.variation || ''} onChange={e => setExForm({ ...exForm, variation: e.target.value })} placeholder="Barbell / Dumbbell…" /></div>
                <div className="field"><label className="flabel">Default sets</label><input className="input" type="number" value={exForm.defaultSets} onChange={e => setExForm({ ...exForm, defaultSets: Number(e.target.value) })} /></div>
                <div className="field"><label className="flabel">Default reps</label><input className="input" type="number" value={exForm.defaultReps} onChange={e => setExForm({ ...exForm, defaultReps: Number(e.target.value) })} /></div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary btn-sm">{editingEx ? 'Save exercise' : 'Add exercise'}</button>
                {editingEx && <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingEx(null); setExForm(blankEx); }}>Cancel</button>}
              </div>
            </form>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="card">
          <div className="row-between"><div><h3>Attendance — last 7 days</h3><p className="hint">Full permanent record for every member</p></div><Link to="/attendance" className="btn btn-ghost btn-sm">Open attendance →</Link></div>
          {attendance.length === 0 ? <div className="empty">No sessions this week yet.</div> : (
            <div className="table-wrap" style={{ marginTop: 10 }}><table className="table"><thead><tr><th>Member</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Duration</th></tr></thead><tbody>{attendance.map(r => <AttendanceRow key={r._id} row={r} />)}</tbody></table></div>
          )}
        </div>
      )}

      {tab === 'settings' && settings && (
        <form className="card" onSubmit={saveSettings} style={{ maxWidth: 620 }}>
          <h3>Gym settings</h3><p className="hint" style={{ marginBottom: 16 }}>Shown across the dashboard & member app.</p>
          <div className="field"><label className="flabel">Gym name</label><input className="input" value={settings.gymName} onChange={e => setSettings({ ...settings, gymName: e.target.value })} /></div>
          <div className="field"><label className="flabel">Tagline</label><input className="input" value={settings.tagline} onChange={e => setSettings({ ...settings, tagline: e.target.value })} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="field"><label className="flabel">Opens</label><input className="input" type="time" value={settings.openingTime} onChange={e => setSettings({ ...settings, openingTime: e.target.value })} /></div>
            <div className="field"><label className="flabel">Closes</label><input className="input" type="time" value={settings.closingTime} onChange={e => setSettings({ ...settings, closingTime: e.target.value })} /></div>
            <div className="field"><label className="flabel">Capacity</label><input className="input" type="number" value={settings.capacity} onChange={e => setSettings({ ...settings, capacity: Number(e.target.value) })} /></div>
          </div>
          <button className="btn btn-primary">Save gym settings</button>
        </form>
      )}

      <Modal open={!!memberModal} onClose={() => setMemberModal(null)}
        title={memberModal === 'new' ? 'Add member' : `Edit ${memberModal?.name || 'member'}`} subtitle="Password is hashed with bcrypt. Leave blank when editing to keep the current one.">
        <form onSubmit={saveMember}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field"><label className="flabel">Full name</label><input className="input" required value={memberForm.name} onChange={e => setMemberForm({ ...memberForm, name: e.target.value })} /></div>
            <div className="field"><label className="flabel">Email</label><input className="input" type="email" required value={memberForm.email} onChange={e => setMemberForm({ ...memberForm, email: e.target.value })} /></div>
            <div className="field"><label className="flabel">Password {memberModal !== 'new' && <span className="faint">(blank = keep)</span>}</label><input className="input" type="text" placeholder={memberModal === 'new' ? 'Member123!' : '••••••••'} value={memberForm.password} onChange={e => setMemberForm({ ...memberForm, password: e.target.value })} /></div>
            <div className="field"><label className="flabel">Role</label><select className="input" value={memberForm.role} onChange={e => setMemberForm({ ...memberForm, role: e.target.value })}><option value="member">Member</option><option value="admin">Admin</option></select></div>
            <div className="field"><label className="flabel">Phone</label><input className="input" value={memberForm.phone || ''} onChange={e => setMemberForm({ ...memberForm, phone: e.target.value })} /></div>
            <div className="field"><label className="flabel">Goal</label><input className="input" value={memberForm.goal || ''} onChange={e => setMemberForm({ ...memberForm, goal: e.target.value })} /></div>
          </div>
          {memberModal !== 'new' && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600, fontSize: 13.5, marginBottom: 16 }}>
              <input type="checkbox" checked={!!memberForm.isActive} onChange={e => setMemberForm({ ...memberForm, isActive: e.target.checked })} /> Active account (can log in)
            </label>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary">{memberModal === 'new' ? 'Add member' : 'Save changes'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setMemberModal(null)}>Cancel</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!selectedMember} onClose={() => setSelectedMember(null)}
        title={`${selectedMember?.name || 'Member'} — report`} subtitle={selectedMember?.email}>
        {!selectedMember ? null : (
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <span className="chip">🎯 {selectedMember.goal || 'No goal set'}</span>
              <span className="chip">⚖️ {selectedMember.weightKg || '—'} kg</span>
              <span className="chip">📏 {selectedMember.heightCm || '—'} cm</span>
              <span className="chip">📱 {selectedMember.phone || '—'}</span>
            </div>
            <h3 style={{ fontSize: 15, marginBottom: 10 }}>Weekly workout history</h3>
            {memberHistory.length === 0 && <p className="hint">No workout cycles yet — this member hasn't opened the Workout page.</p>}
            {memberHistory.map(c => (
              <div key={c._id} style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
                <div className="row-between"><b className="small">{c.weekLabel}</b><span className="chip">{c.done}/{c.total} · {c.percent}%</span></div>
                <div className="progress" style={{ marginTop: 8 }}><div style={{ width: `${c.percent}%` }} /></div>
                <div className="faint small" style={{ marginTop: 6 }}>
                  {c.categories.flatMap(cat => cat.exercises.filter(e => e.completed).map(e => `${cat.categoryName}: ${e.name}`)).join(' · ') || 'Nothing completed yet.'}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
