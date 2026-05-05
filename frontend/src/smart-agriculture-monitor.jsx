import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleOff,
  Droplets,
  Eye,
  EyeOff,
  Gauge,
  History,
  Leaf,
  LogOut,
  Power,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Waves,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_BASE = (process.env.REACT_APP_API_BASE || "/api").replace(/\/$/, "");
const TOKEN_KEY = "agrisense_token";
const USER_KEY = "agrisense_user";
const POLL_MS = 1500;

const palette = {
  bg: "#07120d",
  panel: "#0d1c14",
  panel2: "#10271a",
  panel3: "#123121",
  border: "rgba(132, 204, 180, 0.16)",
  borderStrong: "rgba(132, 204, 180, 0.28)",
  text: "#eef8f1",
  text2: "#a9c8b4",
  text3: "#688c75",
  green: "#4ade80",
  cyan: "#38bdf8",
  amber: "#fbbf24",
  red: "#f87171",
  violet: "#a78bfa",
};

const toneStyles = {
  good: {
    color: palette.green,
    bg: "rgba(74, 222, 128, 0.09)",
    border: "rgba(74, 222, 128, 0.25)",
  },
  info: {
    color: palette.cyan,
    bg: "rgba(56, 189, 248, 0.08)",
    border: "rgba(56, 189, 248, 0.22)",
  },
  warning: {
    color: palette.amber,
    bg: "rgba(251, 191, 36, 0.09)",
    border: "rgba(251, 191, 36, 0.25)",
  },
  danger: {
    color: palette.red,
    bg: "rgba(248, 113, 113, 0.09)",
    border: "rgba(248, 113, 113, 0.25)",
  },
  neutral: {
    color: palette.text3,
    bg: "rgba(255, 255, 255, 0.04)",
    border: "rgba(255, 255, 255, 0.08)",
  },
};

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Token ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.detail ||
      data?.non_field_errors?.[0] ||
      Object.values(data || {})?.flat?.()?.[0] ||
      "Request failed";
    throw new ApiError(message, response.status);
  }

  return data;
}

const authApi = {
  signup: (payload) => apiRequest("/auth/signup/", { method: "POST", body: payload }),
  login: (payload) => apiRequest("/auth/login/", { method: "POST", body: payload }),
  me: (token) => apiRequest("/auth/me/", { token }),
};

const sensorApi = {
  latest: (token) => apiRequest("/sensors/latest/", { token }),
  history: (token, limit = 100) => apiRequest(`/sensors/readings/?limit=${limit}`, { token }),
};

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

function formatNumber(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "--";
  return Number(value).toFixed(decimals);
}

function formatInteger(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "--";
  return Math.round(Number(value)).toString();
}

function formatTime(value) {
  if (!value) return "--";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatShortTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function waterSafeTone(value) {
  if (value === null || value === undefined) return "neutral";
  return value ? "good" : "danger";
}

function phTone(value) {
  if (value === null || value === undefined) return "neutral";
  if (value < 6.5 || value > 8.5) return "danger";
  if (value < 6.8 || value > 8.2) return "warning";
  return "good";
}

function tdsTone(value) {
  if (value === null || value === undefined) return "neutral";
  if (value > 300) return "danger";
  if (value > 250) return "warning";
  return "good";
}

function levelTone(value) {
  if (value === null || value === undefined) return "neutral";
  if (value < 10) return "danger";
  if (value < 25) return "warning";
  return "good";
}

function moistureTone(value) {
  if (value === null || value === undefined) return "neutral";
  if (value < 350) return "danger";
  if (value < 420) return "warning";
  return "good";
}

function pumpTone(value) {
  if (value === null || value === undefined) return "neutral";
  return value ? "info" : "neutral";
}

function buildAlerts(latest) {
  if (!latest) return [];
  const alerts = [];
  if (latest.water_safe === false) alerts.push("Water marked unsafe");
  if (latest.water_ph !== null && latest.water_ph !== undefined && (latest.water_ph < 6.5 || latest.water_ph > 8.5)) {
    alerts.push("Water pH outside 6.5-8.5");
  }
  if (latest.tds !== null && latest.tds !== undefined && latest.tds > 300) {
    alerts.push("TDS above 300 ppm");
  }
  if (latest.water_level_percent !== null && latest.water_level_percent !== undefined && latest.water_level_percent < 10) {
    alerts.push("Water level below 10%");
  }
  if (latest.moisture !== null && latest.moisture !== undefined && latest.moisture < 350) {
    alerts.push("Soil moisture below dry threshold");
  }
  return alerts;
}

function LogoMark({ size = 44 }) {
  return (
    <img
      src="/agrisense-logo.png"
      alt="AgriSense"
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        objectFit: "cover",
        border: `1px solid ${palette.borderStrong}`,
        background: palette.panel2,
      }}
    />
  );
}

function IconButton({ children, label, onClick, type = "button", disabled }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      style={{
        width: 38,
        height: 38,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 8,
        border: `1px solid ${palette.border}`,
        background: disabled ? "rgba(255,255,255,0.03)" : palette.panel2,
        color: disabled ? palette.text3 : palette.text2,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      {children}
    </button>
  );
}

function AuthScreen({ onSession }) {
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isSignup = mode === "signup";

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = isSignup
        ? await authApi.signup({ name, email, password })
        : await authApi.login({ username: email, password });
      onSession(payload);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="authShell">
      <main className="authCard">
        <div className="brandBlock">
          <LogoMark size={54} />
          <div>
            <h1>AgriSense</h1>
            <p>Live water and irrigation telemetry</p>
          </div>
        </div>

        <div className="authTabs" role="tablist" aria-label="Authentication mode">
          <button
            className={mode === "signin" ? "active" : ""}
            type="button"
            onClick={() => {
              setMode("signin");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            className={mode === "signup" ? "active" : ""}
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Sign up
          </button>
        </div>

        {error && (
          <div className="errorBox" role="alert">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="authForm">
          {isSignup && (
            <label>
              <span>Name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </label>
          )}

          <label>
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            <span>Password</span>
            <div className="passwordField">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={6}
                required
              />
              <IconButton
                label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </IconButton>
            </div>
          </label>

          <button className="primaryButton" disabled={loading} type="submit">
            {isSignup ? <UserPlus size={17} /> : <ShieldCheck size={17} />}
            <span>{loading ? "Working..." : isSignup ? "Create account" : "Sign in"}</span>
          </button>
        </form>
      </main>
    </div>
  );
}

function MetricCard({ title, value, unit, tone, icon: Icon, detail }) {
  const styles = toneStyles[tone] || toneStyles.neutral;

  return (
    <section className="metricCard" style={{ background: styles.bg, borderColor: styles.border }}>
      <div className="metricTop">
        <span>{title}</span>
        <Icon size={18} color={styles.color} />
      </div>
      <div className="metricValue">
        <span>{value}</span>
        {unit && <small>{unit}</small>}
      </div>
      <div className="metricDetail" style={{ color: styles.color }}>
        {detail}
      </div>
    </section>
  );
}

function StatusBanner({ loading, error, latest, paused }) {
  if (loading) {
    return (
      <div className="statusBanner">
        <RefreshCw size={17} className="spin" />
        <span>Connecting to backend...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="statusBanner danger">
        <WifiOff size={17} />
        <span>{error}</span>
      </div>
    );
  }

  if (!latest) {
    return (
      <div className="statusBanner muted">
        <CircleOff size={17} />
        <span>No sensor readings yet</span>
      </div>
    );
  }

  return (
    <div className={paused ? "statusBanner muted" : "statusBanner"}>
      <Activity size={17} className={paused ? "" : "pulseIcon"} />
      <span>{paused ? "Polling paused" : `Live feed updated ${formatTime(latest.timestamp)}`}</span>
    </div>
  );
}

function SensorCharts({ history }) {
  const chartData = useMemo(
    () =>
      history.map((row) => ({
        time: formatShortTime(row.timestamp),
        water_ph: row.water_ph,
        moisture: row.moisture,
      })),
    [history]
  );

  if (chartData.length < 2) {
    return (
      <section className="panel emptyPanel">
        <History size={18} />
        <span>Recent history will appear after at least two readings.</span>
      </section>
    );
  }

  return (
    <section className="chartGrid">
      <div className="panel chartPanel">
        <div className="panelTitle">Water pH trend</div>
        <ResponsiveContainer width="100%" height={210}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
            <XAxis dataKey="time" tick={{ fill: palette.text3, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 14]} tick={{ fill: palette.text3, fontSize: 11 }} tickLine={false} axisLine={false} width={34} />
            <Tooltip contentStyle={{ background: palette.panel, border: `1px solid ${palette.border}`, borderRadius: 8, color: palette.text }} />
            <Line type="monotone" dataKey="water_ph" stroke={palette.cyan} strokeWidth={2} dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="panel chartPanel">
        <div className="panelTitle">Moisture trend</div>
        <ResponsiveContainer width="100%" height={210}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
            <XAxis dataKey="time" tick={{ fill: palette.text3, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 1023]} tick={{ fill: palette.text3, fontSize: 11 }} tickLine={false} axisLine={false} width={42} />
            <Tooltip contentStyle={{ background: palette.panel, border: `1px solid ${palette.border}`, borderRadius: 8, color: palette.text }} />
            <Line type="monotone" dataKey="moisture" stroke={palette.green} strokeWidth={2} dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function RecentTable({ history }) {
  const rows = history.slice(-8).reverse();

  if (!rows.length) return null;

  return (
    <section className="panel">
      <div className="panelTitle">Recent readings</div>
      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>pH</th>
              <th>TDS</th>
              <th>Level</th>
              <th>Moisture</th>
              <th>Pump</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatTime(row.timestamp)}</td>
                <td>{formatNumber(row.water_ph, 2)}</td>
                <td>{formatInteger(row.tds)}</td>
                <td>{row.water_level_percent ?? "--"}%</td>
                <td>{formatInteger(row.moisture)}</td>
                <td>{row.pump_state === null || row.pump_state === undefined ? "--" : row.pump_state ? "ON" : "OFF"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Dashboard({ token, user, onLogout }) {
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paused, setPaused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setRefreshing(true);
      try {
        const [latestReading, recentReadings] = await Promise.all([
          sensorApi.latest(token),
          sensorApi.history(token, 100),
        ]);
        setLatest(latestReading);
        setHistory(Array.isArray(recentReadings) ? recentReadings : []);
        setError("");
      } catch (err) {
        if (err.status === 404) {
          setLatest(null);
          setHistory([]);
          setError("");
        } else {
          setError(err.message || "Backend unavailable");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => loadData({ quiet: true }), POLL_MS);
    return () => clearInterval(timer);
  }, [loadData, paused]);

  const alerts = useMemo(() => buildAlerts(latest), [latest]);
  const waterSafeText =
    latest?.water_safe === null || latest?.water_safe === undefined
      ? "--"
      : latest.water_safe
        ? "SAFE"
        : "BAD";

  return (
    <div className="appShell">
      <header className="topbar">
        <div className="brandInline">
          <LogoMark />
          <div>
            <div className="brandName">AgriSense</div>
            <div className="brandSub">Water quality + irrigation</div>
          </div>
        </div>

        <div className="topActions">
          <IconButton label={paused ? "Resume live polling" : "Pause live polling"} onClick={() => setPaused((value) => !value)}>
            {paused ? <Activity size={17} /> : <CircleOff size={17} />}
          </IconButton>
          <IconButton label="Refresh readings" onClick={() => loadData()} disabled={refreshing}>
            <RefreshCw size={17} className={refreshing ? "spin" : ""} />
          </IconButton>
          <div className="userPill">{user?.name || user?.email || "User"}</div>
          <IconButton label="Sign out" onClick={onLogout}>
            <LogOut size={17} />
          </IconButton>
        </div>
      </header>

      <main className="dashboard">
        <section className="heroStrip">
          <div>
            <h1>Live Sensor Dashboard</h1>
            <p>{latest?.source ? `Source: ${latest.source}` : "Waiting for Arduino data"}</p>
          </div>
          <StatusBanner loading={loading} error={error} latest={latest} paused={paused} />
        </section>

        {alerts.length > 0 && (
          <section className="alertStack">
            {alerts.map((alert) => (
              <div className="alertItem" key={alert}>
                <AlertTriangle size={16} />
                <span>{alert}</span>
              </div>
            ))}
          </section>
        )}

        <section className="sectionHeader">
          <Waves size={18} />
          <h2>Water Quality</h2>
        </section>

        <section className="metricGrid">
          <MetricCard
            title="Water status"
            value={waterSafeText}
            tone={waterSafeTone(latest?.water_safe)}
            icon={latest?.water_safe ? CheckCircle2 : AlertTriangle}
            detail="pH 6.5-8.5, TDS <= 300, level >= 10%"
          />
          <MetricCard
            title="Water pH"
            value={formatNumber(latest?.water_ph, 2)}
            tone={phTone(latest?.water_ph)}
            icon={Gauge}
            detail="Safe range 6.5-8.5"
          />
          <MetricCard
            title="TDS"
            value={formatInteger(latest?.tds)}
            unit="ppm"
            tone={tdsTone(latest?.tds)}
            icon={Zap}
            detail="Alert above 300 ppm"
          />
          <MetricCard
            title="Water level"
            value={latest?.water_level_percent ?? "--"}
            unit="%"
            tone={levelTone(latest?.water_level_percent)}
            icon={Droplets}
            detail="Critical below 10%"
          />
        </section>

        <section className="sectionHeader">
          <Leaf size={18} />
          <h2>Irrigation</h2>
        </section>

        <section className="metricGrid two">
          <MetricCard
            title="Soil moisture"
            value={formatInteger(latest?.moisture)}
            tone={moistureTone(latest?.moisture)}
            icon={Activity}
            detail="Dry below 350, wet above 520"
          />
          <MetricCard
            title="Pump"
            value={latest?.pump_state === null || latest?.pump_state === undefined ? "--" : latest.pump_state ? "ON" : "OFF"}
            tone={pumpTone(latest?.pump_state)}
            icon={Power}
            detail="Relay state from Arduino"
          />
        </section>

        <section className="sectionHeader">
          <History size={18} />
          <h2>History</h2>
        </section>

        <SensorCharts history={history} />
        <RecentTable history={history} />
      </main>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [checkingSession, setCheckingSession] = useState(Boolean(token));

  const saveSession = useCallback((payload) => {
    localStorage.setItem(TOKEN_KEY, payload.token);
    localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function validateSession() {
      if (!token) {
        setCheckingSession(false);
        return;
      }

      try {
        const payload = await authApi.me(token);
        if (!cancelled) {
          setUser(payload.user);
          localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
        }
      } catch {
        if (!cancelled) logout();
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    }

    validateSession();
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  return (
    <>
      <GlobalStyles />
      {checkingSession ? (
        <div className="loadingScreen">
          <LogoMark size={54} />
          <span>Opening AgriSense...</span>
        </div>
      ) : token ? (
        <Dashboard token={token} user={user} onLogout={logout} />
      ) : (
        <AuthScreen onSession={saveSession} />
      )}
    </>
  );
}

function GlobalStyles() {
  return (
    <style>{`
      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: ${palette.bg};
        color: ${palette.text};
        font-family: "Instrument Sans", "Segoe UI", system-ui, sans-serif;
      }
      button, input { font: inherit; }
      button { transition: opacity 0.16s ease, transform 0.16s ease, border-color 0.16s ease; }
      button:hover:not(:disabled) { opacity: 0.88; }
      button:active:not(:disabled) { transform: translateY(1px); }
      .authShell, .loadingScreen {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background:
          radial-gradient(circle at top left, rgba(56, 189, 248, 0.12), transparent 34%),
          linear-gradient(135deg, #07120d 0%, #10271a 52%, #111827 100%);
      }
      .loadingScreen {
        flex-direction: column;
        gap: 14px;
        color: ${palette.text2};
        font-size: 14px;
      }
      .authCard {
        width: min(420px, 100%);
        background: rgba(13, 28, 20, 0.94);
        border: 1px solid ${palette.borderStrong};
        border-radius: 8px;
        padding: 26px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.32);
      }
      .brandBlock, .brandInline {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .brandBlock { margin-bottom: 22px; }
      .brandBlock h1 {
        margin: 0;
        font-size: 26px;
        line-height: 1;
        letter-spacing: 0;
      }
      .brandBlock p, .brandSub {
        margin: 4px 0 0;
        color: ${palette.text3};
        font-size: 12px;
      }
      .authTabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        padding: 4px;
        border: 1px solid ${palette.border};
        border-radius: 8px;
        background: rgba(255,255,255,0.03);
        margin-bottom: 18px;
      }
      .authTabs button {
        border: 0;
        border-radius: 6px;
        padding: 9px 12px;
        color: ${palette.text2};
        background: transparent;
        cursor: pointer;
      }
      .authTabs button.active {
        color: ${palette.text};
        background: ${palette.panel3};
      }
      .authForm {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .authForm label {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .authForm label span {
        color: ${palette.text3};
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .authForm input {
        width: 100%;
        min-height: 42px;
        color: ${palette.text};
        background: ${palette.panel2};
        border: 1px solid ${palette.border};
        border-radius: 8px;
        outline: none;
        padding: 10px 12px;
      }
      .authForm input:focus { border-color: ${palette.green}; }
      .passwordField {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
      }
      .primaryButton {
        min-height: 44px;
        border: 0;
        border-radius: 8px;
        background: ${palette.green};
        color: #04100a;
        cursor: pointer;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .primaryButton:disabled { opacity: 0.58; cursor: not-allowed; }
      .errorBox {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 14px;
        padding: 10px 12px;
        border-radius: 8px;
        color: ${palette.red};
        background: rgba(248, 113, 113, 0.09);
        border: 1px solid rgba(248, 113, 113, 0.24);
        font-size: 13px;
      }
      .appShell {
        min-height: 100vh;
        background:
          radial-gradient(circle at top right, rgba(167, 139, 250, 0.11), transparent 28%),
          linear-gradient(180deg, #07120d 0%, #091810 100%);
      }
      .topbar {
        position: sticky;
        top: 0;
        z-index: 20;
        min-height: 68px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px clamp(16px, 4vw, 34px);
        border-bottom: 1px solid ${palette.border};
        background: rgba(7, 18, 13, 0.88);
        backdrop-filter: blur(14px);
      }
      .brandName {
        font-size: 17px;
        font-weight: 800;
      }
      .topActions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .userPill {
        min-height: 38px;
        max-width: 180px;
        display: flex;
        align-items: center;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid ${palette.border};
        color: ${palette.text2};
        background: ${palette.panel2};
        font-size: 13px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dashboard {
        width: min(1180px, 100%);
        margin: 0 auto;
        padding: 24px clamp(16px, 4vw, 34px) 48px;
      }
      .heroStrip {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 18px;
      }
      .heroStrip h1 {
        margin: 0;
        font-size: clamp(24px, 4vw, 34px);
        letter-spacing: 0;
        line-height: 1.05;
      }
      .heroStrip p {
        margin: 7px 0 0;
        color: ${palette.text3};
        font-size: 13px;
      }
      .statusBanner {
        min-height: 40px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 9px 12px;
        border-radius: 8px;
        color: ${palette.green};
        background: rgba(74, 222, 128, 0.08);
        border: 1px solid rgba(74, 222, 128, 0.2);
        font-size: 13px;
        white-space: nowrap;
      }
      .statusBanner.danger {
        color: ${palette.red};
        background: rgba(248, 113, 113, 0.09);
        border-color: rgba(248, 113, 113, 0.24);
      }
      .statusBanner.muted {
        color: ${palette.text3};
        background: rgba(255,255,255,0.04);
        border-color: rgba(255,255,255,0.08);
      }
      .alertStack {
        display: grid;
        gap: 8px;
        margin-bottom: 20px;
      }
      .alertItem {
        min-height: 40px;
        display: flex;
        align-items: center;
        gap: 8px;
        color: ${palette.red};
        background: rgba(248, 113, 113, 0.09);
        border: 1px solid rgba(248, 113, 113, 0.22);
        border-radius: 8px;
        padding: 9px 12px;
        font-size: 13px;
      }
      .sectionHeader {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 22px 0 10px;
        color: ${palette.text2};
      }
      .sectionHeader h2 {
        margin: 0;
        font-size: 13px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .metricGrid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 10px;
      }
      .metricGrid.two {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .metricCard, .panel {
        border: 1px solid ${palette.border};
        border-radius: 8px;
      }
      .metricCard {
        min-height: 142px;
        padding: 15px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .metricTop {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        color: ${palette.text2};
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .metricValue {
        display: flex;
        align-items: baseline;
        gap: 6px;
        color: ${palette.text};
      }
      .metricValue span {
        font-family: "JetBrains Mono", "SFMono-Regular", monospace;
        font-size: clamp(24px, 4vw, 34px);
        line-height: 1;
        font-weight: 700;
      }
      .metricValue small {
        color: ${palette.text3};
        font-size: 13px;
      }
      .metricDetail {
        min-height: 18px;
        font-size: 12px;
      }
      .chartGrid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .panel {
        background: rgba(13, 28, 20, 0.74);
        padding: 14px;
      }
      .chartPanel {
        min-height: 268px;
      }
      .panelTitle {
        color: ${palette.text2};
        font-size: 13px;
        font-weight: 700;
        margin-bottom: 12px;
      }
      .emptyPanel {
        min-height: 84px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: ${palette.text3};
        font-size: 13px;
      }
      .tableWrap {
        width: 100%;
        overflow-x: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        min-width: 680px;
      }
      th, td {
        text-align: left;
        padding: 10px 8px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
        font-size: 13px;
      }
      th {
        color: ${palette.text3};
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      td {
        color: ${palette.text2};
        font-family: "JetBrains Mono", "SFMono-Regular", monospace;
      }
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
      .spin { animation: spin 0.9s linear infinite; }
      .pulseIcon { animation: pulse 1.4s ease-in-out infinite; }
      @media (max-width: 860px) {
        .topbar, .heroStrip {
          align-items: stretch;
          flex-direction: column;
        }
        .topActions {
          width: 100%;
          flex-wrap: wrap;
        }
        .userPill { flex: 1; max-width: none; }
        .metricGrid, .metricGrid.two, .chartGrid {
          grid-template-columns: 1fr;
        }
        .statusBanner { white-space: normal; }
      }
    `}</style>
  );
}
