import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [devices, setDevices] = useState([]);
  const [commands, setCommands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const commandPollRef = useRef(null);
  const commandPollAttempts = useRef(0);

  const stopCommandPolling = () => {
    if (commandPollRef.current) {
      window.clearInterval(commandPollRef.current);
      commandPollRef.current = null;
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [a, d, c] = await Promise.all([
        api.get('/alerts'),
        api.get('/devices'),
        api.get('/commands'),
      ]);
      const assignedIds = new Set(d.data.map((item) => item.deviceId));
      setAlerts((a.data.data || []).filter((item) => assignedIds.has(item.deviceId)));
      setDevices(d.data);
      setCommands(c.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    return stopCommandPolling;
  }, []);

  const pollCommandStatus = (commandId) => {
    stopCommandPolling();
    commandPollAttempts.current = 0;

    commandPollRef.current = window.setInterval(async () => {
      commandPollAttempts.current += 1;

      try {
        const { data } = await api.get('/commands');
        setCommands(data);

        const command = data.find(
          (item) => String(item._id) === String(commandId)
        );

        if (command && command.status !== 'pending') {
          stopCommandPolling();
          if (command.status === 'confirmed') {
            setMessage(`LED ${command.action === 'LED_ON' ? 'ON' : 'OFF'} command confirmed`);
          } else {
            setError('LED command failed');
          }
        } else if (commandPollAttempts.current >= 30) {
          stopCommandPolling();
          setError('LED command confirmation timed out');
        }
      } catch {
        if (commandPollAttempts.current >= 30) {
          stopCommandPolling();
          setError('Unable to confirm LED command');
        }
      }
    }, 2000);
  };

  const markRead = async (id) => {
    await api.patch(`/alerts/${id}/read`);
    await load();
  };

  const sendCommand = async (deviceId, action) => {
    setMessage('');
    setError('');
    try {
      const { data: command } = await api.post('/commands', {
        deviceId,
        action,
      });
      setCommands((current) => [
        command,
        ...current.filter((item) => item._id !== command._id),
      ]);
      setMessage(`${action} command sent to ${deviceId}`);
      pollCommandStatus(command._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Command failed');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Alerts & Remote LED</h1>
        <p className="text-sm text-slate-500">Review alerts and control assigned device LEDs.</p>
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
      {loading ? <div className="card">Loading...</div> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card">
            <h2 className="mb-4 text-lg font-bold">Remote LED control</h2>
            <div className="space-y-3">
              {devices.map((device) => {
                const latest = commands.find((command) => command.deviceId === device.deviceId);
                const confirmedLatest = commands.find(
                  (command) =>
                    command.deviceId === device.deviceId &&
                    command.status === 'confirmed'
                );
                const isOn = confirmedLatest?.action === 'LED_ON';
                const pending = latest?.status === 'pending';
                return (
                  <div key={device._id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="font-semibold">{device.name}</p><p className="text-xs text-slate-500">{device.deviceId}</p></div>
                      <StatusBadge value={latest?.status || 'pending'} />
                    </div>
                    <button
                      className={`mt-4 w-full rounded-lg px-4 py-3 font-semibold text-white ${isOn ? 'bg-slate-700 hover:bg-slate-800' : 'bg-brand-600 hover:bg-brand-700'} disabled:cursor-not-allowed disabled:opacity-60`}
                      disabled={pending}
                      onClick={() => sendCommand(device.deviceId, isOn ? 'OFF' : 'ON')}
                    >
                      {pending
                        ? 'LED command pending...'
                        : `Turn LED ${isOn ? 'OFF' : 'ON'}`}
                    </button>
                  </div>
                );
              })}
              {!devices.length && <p className="text-sm text-slate-500">No assigned devices.</p>}
            </div>
          </section>
          <section className="card">
            <h2 className="mb-4 text-lg font-bold">Alerts</h2>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div key={alert._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-semibold">{alert.type.replaceAll('_', ' ')}</p><p className="mt-1 text-sm text-slate-600">{alert.message}</p><p className="mt-2 text-xs text-slate-400">{alert.deviceId} · {new Date(alert.createdAt).toLocaleString()}</p></div>
                    <StatusBadge value={alert.severity} />
                  </div>
                  {alert.status === 'new' && <button className="mt-3 text-sm font-semibold text-brand-700" onClick={() => markRead(alert._id)}>Mark as read</button>}
                </div>
              ))}
              {!alerts.length && <p className="text-sm text-slate-500">No alerts for your devices.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
