import { useEffect, useState } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function UserDashboard() {
  const [devices, setDevices] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/devices'), api.get('/batches')])
      .then(([d, b]) => {
        setDevices(d.data);
        setBatches(b.data);
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load assigned resources'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">My Cold Chain</h1>
        <p className="text-sm text-slate-500">Devices and batches assigned to your account.</p>
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <div className="card">Loading...</div> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card">
            <h2 className="mb-4 text-lg font-bold">Assigned devices</h2>
            <div className="space-y-3">
              {devices.length ? devices.map((device) => (
                <div key={device._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-semibold">{device.name}</p><p className="text-sm text-slate-500">{device.deviceId} · {device.location || 'No location'}</p></div>
                    <StatusBadge value={device.status} />
                  </div>
                  <p className="mt-3 text-xs text-slate-500">Batch: {device.batch?.code || 'Not assigned'}</p>
                </div>
              )) : <p className="text-sm text-slate-500">No devices assigned.</p>}
            </div>
          </section>
          <section className="card">
            <h2 className="mb-4 text-lg font-bold">Assigned batches</h2>
            <div className="space-y-3">
              {batches.length ? batches.map((batch) => (
                <div key={batch._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-semibold">{batch.code}</p><p className="text-sm text-slate-500">{batch.productName}</p></div>
                    <StatusBadge value={batch.verdict} />
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{batch.tempMin}–{batch.tempMax}°C · {batch.humidityMin}–{batch.humidityMax}% RH</p>
                </div>
              )) : <p className="text-sm text-slate-500">No batches assigned.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
