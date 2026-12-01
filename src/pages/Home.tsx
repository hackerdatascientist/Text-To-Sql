import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { askQuery, type ApiQuery } from '../lib/api';

function Login() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <main className="login"><h1>Sign in to Text2Query</h1>
    <form onSubmit={async event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setBusy(true);
      setError('');
      const result = await signIn({ username: String(data.get('username')).trim(), password: String(data.get('password')) });
      if (!result.ok) setError(result.error === 'invalid_credentials' ? 'Incorrect username or password.' :
        result.error === 'too_many_attempts' ? 'Too many attempts. Try again later.' : 'Unable to sign in. Check the server connection.');
      setBusy(false);
    }}>
      <label>Username<input name="username" autoComplete="username" required autoFocus /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form></main>;
}

function Workspace() {
  const { signOut } = useAuth();
  const [question, setQuestion] = useState('');
  const [database, setDatabase] = useState('postgresql');
  const [result, setResult] = useState<ApiQuery | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function clear() { setResult(null); setError(''); }
  async function run(interpretation?: string) {
    clear();
    setBusy(true);
    const response = await askQuery({ question: question.trim(), database, interpretation });
    if (response) setResult(response);
    else setError('Query request failed. Check the server connection and try again.');
    setBusy(false);
  }
  const execution = result?.execution;
  return <main><header><strong>Text2Query</strong><button className="secondary" onClick={() => void signOut()}>Sign out</button></header>
    <h1>Run a query</h1>
    <form onSubmit={event => { event.preventDefault(); void run(); }}>
      <label>Query dialect<select disabled={busy} value={database} onChange={event => { clear(); setDatabase(event.target.value); }}>
        <option value="postgresql">PostgreSQL</option><option value="mysql">MySQL</option><option value="mongodb">MongoDB</option>
      </select></label>
      <label>Your question<textarea required autoFocus disabled={busy} value={question} onChange={event => { clear(); setQuestion(event.target.value); }} /></label>
      <button disabled={busy || !question.trim()}>{busy ? 'Running…' : 'Run query'}</button>
    </form>
    <section aria-live="polite">
      {error && <p role="alert">{error}</p>}
      {result?.ambiguity && result.status === 'clarify' && <><h2>{result.ambiguity.prompt}</h2>
        {result.ambiguity.options.map(option => <button className="secondary choice" key={option.id} onClick={() => void run(option.id)}>{option.label}</button>)}</>}
      {result?.chosen && <><h2>Generated query</h2><pre>{result.chosen.sql}</pre></>}
      {result?.notice && <p>{result.notice}</p>}
      {(result?.error || execution?.error) && <p role="alert">{result?.error || execution?.error}</p>}
      {execution?.ok && <><h2>Results</h2>{execution.rows.length ? <div className="scroll"><table>
        <thead><tr>{execution.columns.map((column,i) => <th key={i}>{column}</th>)}</tr></thead>
        <tbody>{execution.rows.map((row,i) => <tr key={i}>{row.map((cell,j) => <td key={j}>{String(cell ?? 'NULL')}</td>)}</tr>)}</tbody>
      </table></div> : <p>No matching rows.</p>}</>}
    </section></main>;
}

export default function Home() {
  const { ready, user } = useAuth();
  useEffect(() => {
    if (ready) window.history.replaceState(null, '', user ? '/execute' : '/login');
  }, [ready, user]);
  if (!ready) return <main>Loading…</main>;
  return user ? <Workspace key={user.username} /> : <Login />;
}
