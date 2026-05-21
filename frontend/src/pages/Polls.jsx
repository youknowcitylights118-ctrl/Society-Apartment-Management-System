import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';

export default function Polls() {
  const { user } = useAuth();
  const [polls, setPolls] = useState([]);
  const [form, setForm] = useState({
    title: '', description: '', deadline: '', options: ['', ''],
  });
  const [showForm, setShowForm] = useState(false);

  const load = () => api('/polls').then((d) => setPolls(d.polls));

  useEffect(() => { load(); }, []);

  const vote = async (pollId, optionId) => {
    await api(`/polls/${pollId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    });
    load();
  };

  const createPoll = async (e) => {
    e.preventDefault();
    await api('/polls', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        options: form.options.filter(Boolean),
      }),
    });
    setShowForm(false);
    load();
  };

  const totalVotes = (options) => options.reduce((s, o) => s + o.voteCount, 0);

  return (
    <div>
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Polls & Voting</h1>
        {user.role === 'ADMIN' && (
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm">
            {showForm ? 'Cancel' : 'Create Poll'}
          </button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={createPoll} className="space-y-4">
            <input
              placeholder="Poll title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
              required
            />
            <input
              type="datetime-local"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
              required
            />
            {form.options.map((opt, i) => (
              <input
                key={i}
                placeholder={`Option ${i + 1}`}
                value={opt}
                onChange={(e) => {
                  const opts = [...form.options];
                  opts[i] = e.target.value;
                  setForm({ ...form, options: opts });
                }}
                className="w-full border rounded-lg px-3 py-2"
              />
            ))}
            <button
              type="button"
              onClick={() => setForm({ ...form, options: [...form.options, ''] })}
              className="text-sm text-primary-600"
            >
              + Add option
            </button>
            <button type="submit" className="block px-4 py-2 bg-primary-600 text-white rounded-lg">
              Create Poll
            </button>
          </form>
        </Card>
      )}

      <div className="space-y-6">
        {polls.map((poll) => {
          const total = totalVotes(poll.options);
          return (
            <Card key={poll.id}>
              <div className="flex justify-between">
                <h3 className="font-semibold text-lg">{poll.title}</h3>
                <span className={`text-xs px-2 py-1 rounded ${poll.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100'}`}>
                  {poll.isActive ? 'Active' : 'Ended'}
                </span>
              </div>
              {poll.description && <p className="text-slate-500 text-sm mt-1">{poll.description}</p>}
              <p className="text-xs text-slate-400 mt-2">Deadline: {new Date(poll.deadline).toLocaleString()}</p>

              <div className="mt-4 space-y-2">
                {poll.options.map((opt) => {
                  const pct = total ? Math.round((opt.voteCount / total) * 100) : 0;
                  return (
                    <div key={opt.id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>{opt.text}</span>
                        <span>{opt.voteCount} votes ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-primary-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      {poll.isActive && !poll.userVoted && (
                        <button
                          onClick={() => vote(poll.id, opt.id)}
                          className="mt-1 text-xs text-primary-600"
                        >
                          Vote
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {poll.userVoted && <p className="text-xs text-green-600 mt-2">You have voted</p>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
