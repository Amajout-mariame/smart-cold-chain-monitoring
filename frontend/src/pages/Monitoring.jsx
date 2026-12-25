import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function Monitoring() {
  const [devices, setDevices] = useState([]);
  const [deviceId, setDeviceId] = useState('');
  const [measurements, setMeasurements] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [live, setLive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/devices')
      .then(({ data }) => {
        setDevices(data);
        if (data.length) setDeviceId(data[0].deviceId);
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load devices'))
      .finally(() => setLoading(false));
  }, []);

  const loadMeasurements = useCallback(async (showLoading = false) => {
    if (!deviceId) return;
    if (showLoading) setLoading(true);

    try {
      const { data } = await api.get('/measurements', {
        params: { deviceId, limit: 500 },
      });
      setMeasurements(data.data || []);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load measurements'
      );
    } finally {
      setLoading(false);
    }
  }, [deviceId]);

  useEffect(() => {
    if (!deviceId) {
      setMeasurements([]);
      return undefined;
    }

    loadMeasurements(true);

    if (!live) return undefined;

    const interval = window.setInterval(() => {
      loadMeasurements(false);
    }, 10000);

    return () => window.clearInterval(interval);
  }, [deviceId, live, loadMeasurements]);

  const chartData = useMemo(() => {
    const start = from ? new Date(from).getTime() : null;
    const end = to ? new Date(`${to}T23:59:59`).getTime() : null;
    return measurements
      .filter((item) => {
        const time = new Date(item.timestamp).getTime();
        return (!start || time >= start) && (!end || time <= end);
      })
      .map((item) => ({
        ...item,
        time: new Date(item.timestamp).toLocaleString(),
        timestampValue: new Date(item.timestamp).getTime(),
      }))
      .sort((a, b) => a.timestampValue - b.timestampValue);
  }, [measurements, from, to]);

  const source = chartData.at(-1)?.source;

  return (
    <div>
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Monitoring</h1>
            <p className="text-sm text-slate-500">Temperature and humidity history by device.</p>
          </div>
          <button
            type="button"
            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${
              live
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-200 text-slate-600'
            }`}
            aria-pressed={live}
            onClick={() => setLive((value) => !value)}
          >
            <span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-500'}`} />
            {live ? 'Live · 10s' : 'Live paused'}
          </button>
        </div>
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="card mb-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div><label className="label">Device</label><select className="input" value={deviceId} onChange={(e) => setDeviceId(e.target.value)}><option value="">Select device</option>{devices.map((d) => <option key={d._id} value={d.deviceId}>{d.name} ({d.deviceId})</option>)}</select></div>
          <div><label className="label">From date</label><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label className="label">To date</label><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <div className="flex items-end"><button className="btn-secondary w-full" onClick={() => { setFrom(''); setTo(''); }}>Clear date range</button></div>
        </div>
      </div>
      {loading ? <div className="card">Loading measurements...</div> : chartData.length ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3"><span className="text-sm font-medium text-slate-600">Latest source</span><StatusBadge value={source} /></div>
          <section className="card">
            <h2 className="mb-4 font-bold">Temperature (°C)</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} minTickGap={28} />
                  <YAxis domain={['auto', 'auto']} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="temperature" name="Temperature" stroke="#059669" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="card">
            <h2 className="mb-4 font-bold">Humidity (%)</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} minTickGap={28} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="humidity" name="Humidity" stroke="#0284c7" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      ) : <div className="card text-sm text-slate-500">No measurements match the selected device and date range.</div>}
    </div>
  );
}
