import { useEffect, useState } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';

const tabs = ['Users', 'Batches', 'Devices', 'Audit Log'];

function ErrorMessage({ error }) {
  return error ? <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('Users');
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [devices, setDevices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [u, b, d, a] = await Promise.all([
        api.get('/users'),
        api.get('/batches'),
        api.get('/devices'),
        api.get('/auditlogs').catch(() => ({ data: [] })),
      ]);
      setUsers(u.data);
      setBatches(b.data);
      setDevices(d.data);
      setLogs(Array.isArray(a.data) ? a.data : a.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = (type) => {
    setForm(type === 'User'
      ? { name: '', email: '', password: '', role: 'USER' }
      : type === 'Batch'
        ? { code: '', productName: '', tempMin: 2, tempMax: 8, humidityMin: 30, humidityMax: 70, maxOutOfRangeMinutes: 30, status: 'active' }
        : { deviceId: '', name: '', location: '', batch: '', authorizedUsers: [] });
    setModal({ type, action: 'create' });
  };

  const openEdit = (type, item) => {
    setForm(type === 'User'
      ? { name: item.name, role: item.role, password: '' }
      : type === 'Batch'
        ? { ...item }
        : {
          deviceId: item.deviceId,
          name: item.name,
          location: item.location || '',
          batch: item.batch?._id || item.batch || '',
          authorizedUsers: (item.authorizedUsers || []).map(String),
        });
    setModal({ type, action: 'edit', item });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const { type, action, item } = modal;
      const path = type === 'User' ? '/users' : type === 'Batch' ? '/batches' : '/devices';
      const payload = { ...form };
      if (type === 'User' && !payload.password) delete payload.password;
      if (type === 'Batch') {
        ['tempMin', 'tempMax', 'humidityMin', 'humidityMax', 'maxOutOfRangeMinutes'].forEach((key) => {
          payload[key] = Number(payload[key]);
        });
      }
      if (type === 'Device') {
        payload.batch = payload.batch || null;
      }
      if (action === 'create') await api.post(path, payload);
      else await api.put(`${path}/${item._id}`, payload);
      setModal(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    }
  };

  const remove = async (type, item) => {
    if (!window.confirm(`Delete ${item.name || item.code || item.deviceId}?`)) return;
    const path = type === 'User' ? '/users' : type === 'Batch' ? '/batches' : '/devices';
    try {
      await api.delete(`${path}/${item._id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const renderUserForm = () => (
    <>
      <label className="label">Name</label>
      <input className="input mb-3" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      {modal.action === 'create' && <>
        <label className="label">Email</label>
        <input className="input mb-3" type="email" required value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label className="label">Password</label>
        <input className="input mb-3" type="password" minLength={6} required value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </>}
      {modal.action === 'edit' && <>
        <label className="label">New password (optional)</label>
        <input className="input mb-3" type="password" minLength={6} value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </>}
      <label className="label">Role</label>
      <select className="input" value={form.role || 'USER'} onChange={(e) => setForm({ ...form, role: e.target.value })}>
        <option>USER</option><option>ADMIN</option>
      </select>
    </>
  );

  const renderBatchForm = () => (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><label className="label">Code</label><input className="input" required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
      <div><label className="label">Product</label><input className="input" required value={form.productName || ''} onChange={(e) => setForm({ ...form, productName: e.target.value })} /></div>
      {['tempMin', 'tempMax', 'humidityMin', 'humidityMax', 'maxOutOfRangeMinutes'].map((key) => (
        <div key={key}><label className="label">{key}</label><input className="input" type="number" required value={form[key] ?? ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></div>
      ))}
      <div><label className="label">Status</label><select className="input" value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>active</option><option>closed</option></select></div>
    </div>
  );

  const renderDeviceForm = () => (
    <>
      <label className="label">Device ID</label><input className="input mb-3" required value={form.deviceId || ''} onChange={(e) => setForm({ ...form, deviceId: e.target.value })} />
      <label className="label">Name</label><input className="input mb-3" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <label className="label">Location</label><input className="input mb-3" value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} />
      <label className="label">Batch</label>
      <select className="input mb-3" value={form.batch || ''} onChange={(e) => setForm({ ...form, batch: e.target.value })}>
        <option value="">No batch</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code} — {b.productName}</option>)}
      </select>
      <label className="label">Authorized users</label>
      <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 p-2">
        {users.map((u) => (
          <label key={u._id} className="flex items-center gap-2 rounded p-2 text-sm hover:bg-slate-50">
            <input type="checkbox" checked={(form.authorizedUsers || []).includes(String(u._id))} onChange={(e) => setForm({ ...form, authorizedUsers: e.target.checked ? [...(form.authorizedUsers || []), String(u._id)] : (form.authorizedUsers || []).filter((id) => id !== String(u._id)) })} />
            {u.name} ({u.email})
          </label>
        ))}
      </div>
    </>
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">ADMIN Dashboard</h1>
        <p className="text-sm text-slate-500">Manage users, batches, devices, and audit activity.</p>
      </div>
      <ErrorMessage error={error} />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        {tabs.map((name) => <button key={name} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold ${tab === name ? 'bg-brand-600 text-white' : 'bg-white text-slate-600'}`} onClick={() => setTab(name)}>{name}</button>)}
      </div>
      {loading ? <div className="card">Loading...</div> : (
        <div className="card overflow-x-auto">
          {tab === 'Users' && <>
            <div className="mb-4 flex justify-between"><h2 className="font-bold">Users</h2><button className="btn-primary" onClick={() => openCreate('User')}>Add user</button></div>
            <table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">Name</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>{users.map((u) => <tr key={u._id} className="border-b"><td className="p-3">{u.name}</td><td>{u.email}</td><td><StatusBadge value={u.role} /></td><td className="space-x-2 text-right"><button onClick={() => openEdit('User', u)} className="text-brand-700">Edit</button><button onClick={() => remove('User', u)} className="text-red-600">Delete</button></td></tr>)}</tbody></table>
          </>}
          {tab === 'Batches' && <>
            <div className="mb-4 flex justify-between"><h2 className="font-bold">Batches</h2><button className="btn-primary" onClick={() => openCreate('Batch')}>Add batch</button></div>
            <table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">Code</th><th>Product</th><th>Temperature</th><th>Humidity</th><th>Verdict</th><th></th></tr></thead><tbody>{batches.map((b) => <tr key={b._id} className="border-b"><td className="p-3 font-medium">{b.code}</td><td>{b.productName}</td><td>{b.tempMin}–{b.tempMax}°C</td><td>{b.humidityMin}–{b.humidityMax}%</td><td><StatusBadge value={b.verdict} /></td><td className="space-x-2 text-right"><button onClick={() => openEdit('Batch', b)} className="text-brand-700">Edit</button><button onClick={() => remove('Batch', b)} className="text-red-600">Delete</button></td></tr>)}</tbody></table>
          </>}
          {tab === 'Devices' && <>
            <div className="mb-4 flex justify-between"><h2 className="font-bold">Devices</h2><button className="btn-primary" onClick={() => openCreate('Device')}>Add device</button></div>
            <table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">Device ID</th><th>Name</th><th>Batch</th><th>Status</th><th></th></tr></thead><tbody>{devices.map((d) => <tr key={d._id} className="border-b"><td className="p-3 font-medium">{d.deviceId}</td><td>{d.name}</td><td>{d.batch?.code || '—'}</td><td><StatusBadge value={d.status} /></td><td className="space-x-2 text-right"><button onClick={() => openEdit('Device', d)} className="text-brand-700">Edit</button><button onClick={() => remove('Device', d)} className="text-red-600">Delete</button></td></tr>)}</tbody></table>
          </>}
          {tab === 'Audit Log' && <table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">Date</th><th>Action</th><th>User</th><th>Resource</th><th>Details</th></tr></thead><tbody>{logs.map((log) => <tr key={log._id} className="border-b"><td className="p-3">{new Date(log.createdAt).toLocaleString()}</td><td>{log.action}</td><td>{log.user?.email || log.userEmail || '—'}</td><td>{log.resource}</td><td>{log.details}</td></tr>)}</tbody></table>}
        </div>
      )}
      {modal && <Modal open title={`${modal.action === 'create' ? 'Create' : 'Edit'} ${modal.type}`} onClose={() => setModal(null)}>
        <form onSubmit={submit}>
          {modal.type === 'User' ? renderUserForm() : modal.type === 'Batch' ? renderBatchForm() : renderDeviceForm()}
          <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary">Save</button></div>
        </form>
      </Modal>}
    </div>
  );
}
