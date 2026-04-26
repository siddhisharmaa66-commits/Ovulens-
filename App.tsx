import { useEffect, useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { jsPDF } from 'jspdf';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend);

const backendUrl = 'http://127.0.0.1:8000';

const translations = {
  en: {
    languageLabel: 'Language',
    selectUser: 'Select user',
    chooseUser: 'Choose user',
    newUserName: 'New user name',
    add: 'Add',
    logNewCycle: 'Log new cycle',
    startDate: 'Start date',
    endDate: 'End date',
    flowLevel: 'Flow level',
    saveCycle: 'Save cycle',
    logSymptom: 'Log symptom',
    date: 'Date',
    symptom: 'Symptom',
    severity: 'Severity',
    saveSymptom: 'Save symptom',
    insightsDashboard: 'Insights dashboard',
    dashboardHelp: 'Run the analysis to see the predicted next date, risk score, and cycle trends.',
    dashboardDescription: 'Enter your menstrual data, record symptoms, and let the backend analyze cycle irregularity and PCOD risk patterns.',
    backendUnavailable: 'Backend is unavailable. Start the FastAPI server at',
    retryConnection: 'Retry connection',
    analyzeData: 'Analyze data',
    downloadReport: 'Download doctor report',
    deleteLastRecord: 'Delete last record',
    delete: 'Delete',
    readyStatus: 'Ready to track cycles.',
    nextPeriod: 'Next period',
    averageCycle: 'Average cycle',
    variationRange: 'Variation range',
    pcoDRisk: 'PCOD risk',
    hormoneRisk: 'Hormone imbalance risk',
    smartReminder: 'Smart reminder',
    cycleLengthTrend: 'Cycle length trend',
    cycleVariation: 'Cycle variation',
    variationNote: 'Shows each recorded cycle length and the average cycle duration. The summary variation value is the range between your longest and shortest cycle.',
    recentCycles: 'Recent cycles',
    symptoms: 'Symptoms',
    english: 'English',
    hindi: 'हिन्दी',
  },
  hi: {
    languageLabel: 'भाषा',
    selectUser: 'उपयोगकर्ता चुनें',
    chooseUser: 'उपयोगकर्ता चुनें',
    newUserName: 'नया उपयोगकर्ता नाम',
    add: 'जोड़ें',
    logNewCycle: 'नया चक्र दर्ज करें',
    startDate: 'आरंभ दिनांक',
    endDate: 'समाप्ति दिनांक',
    flowLevel: 'फ्लो स्तर',
    saveCycle: 'चक्र सहेजें',
    logSymptom: 'लक्षण दर्ज करें',
    date: 'तारीख',
    symptom: 'लक्षण',
    severity: 'गंभीरता',
    saveSymptom: 'लक्षण सहेजें',
    insightsDashboard: 'इनसाइट डैशबोर्ड',
    dashboardHelp: 'विश्लेषण चलाएँ और अनुमानित अगली तारीख, जोखिम स्कोर, और चक्र की प्रवृत्तियाँ देखें।',
    dashboardDescription: 'अपना मासिक धर्म डेटा दर्ज करें, लक्षण रिकॉर्ड करें और backend को चक्र अस्थिरता और PCOD जोखिम का विश्लेषण करने दें।',
    backendUnavailable: 'Backend उपलब्ध नहीं है। FastAPI सर्वर चलाएँ',
    retryConnection: 'पुन: प्रयास करें',
    analyzeData: 'डेटा विश्लेषण करें',
    downloadReport: 'डॉक्टर रिपोर्ट डाउनलोड करें',
    deleteLastRecord: 'अंतिम रिकॉर्ड हटाएँ',
    delete: 'हटाएँ',
    readyStatus: 'चक्र ट्रैक करने के लिए तैयार।',
    nextPeriod: 'अगला पीरियड',
    averageCycle: 'औसत चक्र',
    variationRange: 'वेरिएशन रेंज',
    pcoDRisk: 'PCOD जोखिम',
    hormoneRisk: 'हार्मोन असंतुलन जोखिम',
    smartReminder: 'स्मार्ट रिमाइंडर',
    cycleLengthTrend: 'चक्र लंबाई प्रवृत्ति',
    cycleVariation: 'चक्र वेरिएशन',
    variationNote: 'प्रत्येक दर्ज चक्र की अवधि और औसत चक्र अवधि दिखाता है। सारांश वेरिएशन मान आपके सबसे लंबे और सबसे छोटे चक्र के बीच का अंतर है।',
    recentCycles: 'हाल के चक्र',
    symptoms: 'लक्षण',
    english: 'English',
    hindi: 'हिन्दी',
  },
};

type User = {
  id: number;
  name: string;
};

type Cycle = {
  id: number;
  start_date: string;
  end_date: string;
  flow: string;
};

type Symptom = {
  id: number;
  date: string;
  type: string;
  severity: number;
};

type AnalysisResult = {
  cycle_lengths: number[];
  average_cycle_length: number;
  std_deviation: number;
  variation: number;
  last_3_cycle_gaps: number[];
  symptom_frequency: Record<string, number>;
  predicted_cycle_length: number;
  predicted_next_period_date: string;
  model_type: string;
  model_formula: string;
  prediction_evaluation: {
    mae: number;
    rmse: number;
    mape: number;
    backtest_samples: number;
  };
  smart_reminder: string;
  hormone_imbalance_score: number;
  hormone_risk_level: string;
  pcod_risk_score: number;
  risk_level: string;
  risk_disclaimer: string;
};

function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState('');
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [cycleForm, setCycleForm] = useState({ start_date: '', end_date: '', flow: 'medium' });
  const [symptomForm, setSymptomForm] = useState({ date: '', type: 'acne', severity: 1 });
  const [status, setStatus] = useState<string>('');
  const [backendHealthy, setBackendHealthy] = useState<boolean>(true);
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const t = translations[language];

  useEffect(() => {
    checkBackend();
  }, []);

  useEffect(() => {
    if (backendHealthy) {
      fetchUsers();
    }
  }, [backendHealthy]);

  useEffect(() => {
    if (selectedUserId) {
      fetchHistory(selectedUserId);
      setAnalysis(null);
    }
  }, [selectedUserId]);

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${backendUrl}/users`);
      if (!response.ok) throw new Error('Backend returned an invalid response.');
      const data = await response.json();
      setBackendHealthy(true);
      setUsers(data);
      if (data.length > 0 && selectedUserId === null) {
        setSelectedUserId(data[0].id);
      }
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to load users. Is the backend running?');
    }
  };

  const fetchHistory = async (userId: number) => {
    try {
      const response = await fetch(`${backendUrl}/get-cycles?user_id=${userId}`);
      if (!response.ok) throw new Error('Failed to fetch history');
      const data = await response.json();
      setBackendHealthy(true);
      setCycles(data.cycles);
      setSymptoms(data.symptoms);
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to load history for the selected user.');
    }
  };

  const checkBackend = async () => {
    try {
      const response = await fetch(`${backendUrl}/health`);
      if (!response.ok) throw new Error('Health endpoint returned an error');
      const data = await response.json();
      if (data.status !== 'healthy') throw new Error('Backend health check failed');
      setBackendHealthy(true);
      setStatus('Backend connected.');
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Backend connection failed. Please ensure the backend is running.');
    }
  };

  const createUser = async () => {
    if (!userName.trim()) return;
    setStatus('Creating user...');
    try {
      const response = await fetch(`${backendUrl}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: userName }),
      });
      if (!response.ok) throw new Error('Failed to create user');
      const newUser = await response.json();
      setBackendHealthy(true);
      setUsers((prev) => [...prev, newUser]);
      setSelectedUserId(newUser.id);
      setUserName('');
      setStatus('User created successfully.');
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to create user. Is the backend running?');
    }
  };

  const addCycle = async () => {
    if (!selectedUserId) return;
    setStatus('Adding cycle...');
    try {
      const response = await fetch(`${backendUrl}/add-cycle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: selectedUserId, ...cycleForm }),
      });
      const newCycle = await response.json();
      if (response.ok) {
        setBackendHealthy(true);
        setCycles((prev) => [...prev, newCycle]);
        setStatus('Cycle record added.');
      } else {
        setStatus(newCycle.detail || 'Unable to add cycle.');
      }
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to add cycle. Is the backend running?');
    }
  };

  const addSymptom = async () => {
    if (!selectedUserId) return;
    setStatus('Saving symptom...');
    try {
      const response = await fetch(`${backendUrl}/add-symptom`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: selectedUserId, ...symptomForm }),
      });
      const newSymptom = await response.json();
      if (response.ok) {
        setBackendHealthy(true);
        setSymptoms((prev) => [...prev, newSymptom]);
        setStatus('Symptom added.');
      } else {
        setStatus(newSymptom.detail || 'Unable to add symptom.');
      }
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to add symptom. Is the backend running?');
    }
  };

  const runAnalysis = async () => {
    if (!selectedUserId) return;
    setStatus('Running analysis...');
    try {
      const response = await fetch(`${backendUrl}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: selectedUserId }),
      });
      const result = await response.json();
      if (response.ok) {
        setBackendHealthy(true);
        setAnalysis(result);
        setStatus('Analysis complete.');
      } else {
        setStatus(result.detail || 'Unable to analyze data.');
      }
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to analyze data. Is the backend running?');
    }
  };

  const deleteLastCycle = async () => {
    if (!selectedUserId) return;
    setStatus('Deleting last cycle...');
    try {
      const response = await fetch(`${backendUrl}/delete-last-cycle?user_id=${selectedUserId}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (response.ok) {
        setBackendHealthy(true);
        setStatus('Last cycle deleted.');
        fetchHistory(selectedUserId);
      } else {
        setStatus(result.detail || 'Unable to delete last cycle.');
      }
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to delete the cycle. Is the backend running?');
    }
  };

  const deleteCycle = async (cycleId: number) => {
    if (!selectedUserId) return;
    setStatus('Deleting cycle...');
    try {
      const response = await fetch(`${backendUrl}/cycle/${cycleId}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (response.ok) {
        setBackendHealthy(true);
        setStatus('Cycle deleted.');
        fetchHistory(selectedUserId);
      } else {
        setStatus(result.detail || 'Unable to delete cycle.');
      }
    } catch (error) {
      setBackendHealthy(false);
      setStatus('Unable to delete cycle. Is the backend running?');
    }
  };

  const downloadDoctorReport = () => {
    if (!analysis || !selectedUserId) return;
    const user = users.find((item) => item.id === selectedUserId);
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });

    const leftMargin = 40;
    let y = 50;

    // Header
    doc.setFillColor(40, 16, 50);
    doc.rect(0, 0, 595, 70, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.text('Doctor Report', leftMargin, y + 15);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, leftMargin, y + 35);
    doc.text(`Patient: ${user?.name ?? 'Unknown'}`, leftMargin, y + 50);

    y = 110;
    doc.setTextColor(0, 0, 0);
    doc.setLineWidth(0.8);
    doc.setDrawColor(200, 182, 193);
    doc.line(leftMargin, y, 555, y);
    y += 24;

    // Summary section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Summary', leftMargin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);

    const summaryLines = [
      { label: 'Next period', value: analysis.predicted_next_period_date },
      { label: 'Average cycle', value: `${analysis.average_cycle_length} days` },
      { label: 'Variation range', value: `${analysis.variation} days` },
      { label: 'PCOD risk score', value: `${analysis.pcod_risk_score} / 100 (${analysis.risk_level})` },
      { label: 'Hormone imbalance score', value: `${analysis.hormone_imbalance_score} / 100 (${analysis.hormone_risk_level})` },
      { label: 'Prediction model', value: analysis.model_type },
    ];

    const labelColumnWidth = 230;
    const valueX = leftMargin + labelColumnWidth + 10;

    summaryLines.forEach((item) => {
      doc.setFont('helvetica', 'bold');
      const labelText = `${item.label}:`;
      const wrappedLabel = doc.splitTextToSize(labelText, labelColumnWidth);
      doc.text(wrappedLabel, leftMargin, y);
      doc.setFont('helvetica', 'normal');
      doc.text(item.value, valueX, y);
      y += wrappedLabel.length * 14 || 16;
    });

    y += 14;
    doc.setLineWidth(0.5);
    doc.setDrawColor(230, 210, 230);
    doc.line(leftMargin, y, 555, y);
    y += 24;

    // Smart advice section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Smart advice', leftMargin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const adviceLines = doc.splitTextToSize(analysis.smart_reminder, 520);
    doc.text(adviceLines, leftMargin, y);
    y += adviceLines.length * 16 + 24;

    // Recent cycles section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Recent cycles', leftMargin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    const cycleLines = cycles.map((cycle) =>
      `• ${cycle.start_date}  •  ${cycle.end_date}  •  ${cycle.flow}`,
    );

    cycleLines.forEach((line) => {
      if (y > 740) {
        doc.addPage();
        y = 60;
      }
      doc.text(line, leftMargin, y);
      y += 14;
    });

    doc.save(`doctor-report-${user?.name ?? 'user'}.pdf`);
  };

  const cycleChartData = useMemo(
    () => ({
      labels: cycles.map((cycle) => cycle.start_date),
      datasets: [
        {
          label: 'Cycle length (days)',
          data: cycles.map((cycle, index) => {
            if (index === 0) return 0;
            const prev = new Date(cycles[index - 1].start_date).getTime();
            const current = new Date(cycle.start_date).getTime();
            return Math.round((current - prev) / (1000 * 60 * 60 * 24));
          }),
          borderColor: '#ffc0cb',
          backgroundColor: 'rgba(255, 182, 193, 0.35)',
          tension: 0.3,
          fill: true,
          pointBackgroundColor: '#ffe4e1',
        },
      ],
    }),
    [cycles],
  );

  const variationChartData = useMemo(() => {
    if (!analysis || cycles.length <= 1) {
      return {
        labels: ['No data'],
        datasets: [
          {
            label: 'Cycle length (days)',
            data: [0],
            borderColor: '#ffc0cb',
            backgroundColor: 'rgba(255, 182, 193, 0.35)',
            tension: 0.3,
            fill: false,
            pointBackgroundColor: '#ffe4e1',
          },
        ],
      };
    }

    const cycleLengths = cycles.slice(1).map((cycle, index) => {
      const prev = new Date(cycles[index].start_date).getTime();
      const current = new Date(cycle.start_date).getTime();
      return Math.round((current - prev) / (1000 * 60 * 60 * 24));
    });

    return {
      labels: cycles.slice(1).map((cycle) => cycle.start_date),
      datasets: [
        {
          label: 'Cycle length (days)',
          data: cycleLengths,
          borderColor: '#ffc0cb',
          backgroundColor: 'rgba(255, 182, 193, 0.35)',
          tension: 0.3,
          fill: true,
          pointBackgroundColor: '#ffe4e1',
        },
        {
          label: 'Average cycle length',
          data: Array(cycleLengths.length).fill(analysis.average_cycle_length),
          borderColor: '#f5c2e7',
          borderDash: [6, 4],
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    };
  }, [cycles, analysis]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#ffe8f2',
          },
        },
        tooltip: {
          backgroundColor: 'rgba(255, 192, 203, 0.95)',
          titleColor: '#31102f',
          bodyColor: '#31102f',
          borderColor: '#ffb6c1',
          borderWidth: 1,
        },
      },
      scales: {
        x: {
          ticks: {
            color: '#ffe8f2',
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.07)',
          },
        },
        y: {
          ticks: {
            color: '#ffe8f2',
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.07)',
          },
          beginAtZero: true,
        },
      },
    }),
    [],
  );

  return (
    <main className="app-shell">
      <section className="dashboard-shell">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Smart Period Tracking</p>
            <h1>Ovulens</h1>
            <p className="lede">
              {t.dashboardDescription}
            </p>
          </div>
          <div className="user-select-panel">
            {!backendHealthy ? (
              <div className="backend-banner">
                <p>{t.backendUnavailable} <strong>http://127.0.0.1:8000</strong>.</p>
                <button type="button" onClick={checkBackend} className="retry-button">
                  {t.retryConnection}
                </button>
              </div>
            ) : null}
            <label htmlFor="user-select">{t.selectUser}</label>
            <select
              id="user-select"
              value={selectedUserId ?? ''}
              onChange={(event) => setSelectedUserId(Number(event.target.value))}
              disabled={!backendHealthy}
            >
              <option value="" disabled>
                {t.chooseUser}
              </option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
            <label>
              {t.languageLabel}
              <select value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'hi')}>
                <option value="en">{t.english}</option>
                <option value="hi">{t.hindi}</option>
              </select>
            </label>
            <div className="compact-input-row">
              <input
                type="text"
                value={userName}
                onChange={(event) => setUserName(event.target.value)}
                placeholder={t.newUserName}
                disabled={!backendHealthy}
              />
              <button type="button" className="primary-button" onClick={createUser} disabled={!backendHealthy}>
                {t.add}
              </button>
            </div>
          </div>
        </header>

        <div className="grid-two-columns">
          <section className="card form-card">
            <h2>{t.logNewCycle}</h2>
            <label>
              {t.startDate}
              <input
                type="date"
                value={cycleForm.start_date}
                onChange={(event) => setCycleForm({ ...cycleForm, start_date: event.target.value })}
              />
            </label>
            <label>
              {t.endDate}
              <input
                type="date"
                value={cycleForm.end_date}
                onChange={(event) => setCycleForm({ ...cycleForm, end_date: event.target.value })}
              />
            </label>
            <label>
              {t.flowLevel}
              <select
                value={cycleForm.flow}
                onChange={(event) => setCycleForm({ ...cycleForm, flow: event.target.value })}
              >
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="heavy">Heavy</option>
              </select>
            </label>
            <button type="button" onClick={addCycle} className="primary-button" disabled={!backendHealthy}>
              {t.saveCycle}
            </button>
          </section>

          <section className="card form-card">
            <h2>{t.logSymptom}</h2>
            <label>
              {t.date}
              <input
                type="date"
                value={symptomForm.date}
                onChange={(event) => setSymptomForm({ ...symptomForm, date: event.target.value })}
              />
            </label>
            <label>
              {t.symptom}
              <select
                value={symptomForm.type}
                onChange={(event) => setSymptomForm({ ...symptomForm, type: event.target.value })}
              >
                <option value="acne">Acne</option>
                <option value="weight_gain">Weight gain</option>
                <option value="hair_fall">Hair fall</option>
                <option value="hirsutism">Hirsutism</option>
                <option value="fatigue">Fatigue</option>
                <option value="mood_swings">Mood swings</option>
                <option value="cramps">Cramps</option>
                <option value="bloating">Bloating</option>
              </select>
            </label>
            <label>
              {t.severity}
              <select
                value={symptomForm.severity}
                onChange={(event) => setSymptomForm({ ...symptomForm, severity: Number(event.target.value) })}
              >
                <option value={1}>Mild</option>
                <option value={2}>Moderate</option>
                <option value={3}>Severe</option>
              </select>
            </label>
            <button type="button" onClick={addSymptom} className="primary-button" disabled={!backendHealthy}>
              {t.saveSymptom}
            </button>
          </section>
        </div>

        <section className="card analysis-card">
          <div className="analysis-header">
            <div>
              <h2>{t.insightsDashboard}</h2>
              <p>{t.dashboardHelp}</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button type="button" onClick={runAnalysis} className="secondary-button" disabled={!backendHealthy}>
                {t.analyzeData}
              </button>
              <button
                type="button"
                onClick={downloadDoctorReport}
                className="primary-button"
                disabled={!backendHealthy || !analysis}
              >
                {t.downloadReport}
              </button>
            </div>
          </div>

          <div className="status-panel">{status || t.readyStatus}</div>

          {analysis ? (
            <>
              <div className="analysis-grid">
                <article className="metric-card">
                  <h3>{t.nextPeriod}</h3>
                  <p>{analysis.predicted_next_period_date}</p>
                </article>
                <article className="metric-card">
                  <h3>{t.averageCycle}</h3>
                  <p>{analysis.average_cycle_length} days</p>
                </article>
                <article className="metric-card">
                  <h3>{t.variationRange}</h3>
                  <p>{analysis.variation} days</p>
                </article>
                <article className="metric-card">
                  <h3>{t.pcoDRisk}</h3>
                  <p>{analysis.pcod_risk_score} / 100</p>
                  <span className="risk-badge">{analysis.risk_level}</span>
                </article>
                <article className="metric-card">
                  <h3>{t.hormoneRisk}</h3>
                  <p>{analysis.hormone_imbalance_score} / 100</p>
                  <span className="risk-badge">{analysis.hormone_risk_level}</span>
                </article>
              </div>
              <div className="reminder-card">
                <h3>{t.smartReminder}</h3>
                <p>{analysis.smart_reminder}</p>
              </div>
            </>
          ) : null}

          {analysis ? (
            <div className="chart-grid">
              <section className="chart-card">
                <h3>{t.cycleLengthTrend}</h3>
                <div className="chart-wrapper">
                  <Line data={cycleChartData} options={chartOptions} />
                </div>
              </section>
              <section className="chart-card">
                <div className="chart-card-header">
                  <h3>{t.cycleVariation}</h3>
                </div>
                <p className="chart-note">
                  {t.variationNote}
                </p>
                <div className="chart-wrapper">
                  <Line data={variationChartData} options={chartOptions} />
                </div>
              </section>
            </div>
          ) : null}
        </section>

        <section className="card history-card">
          <div className="history-header-row">
            <h2>{t.recentCycles}</h2>
            <button type="button" className="secondary-button" onClick={deleteLastCycle} disabled={!backendHealthy || !selectedUserId || cycles.length === 0}>
              {t.deleteLastRecord}
            </button>
          </div>
          <div className="history-lists">
            <div>
              <h3>{t.recentCycles}</h3>
              <ul>
                {cycles.map((cycle) => (
                  <li key={cycle.id}>
                    <span>{cycle.start_date} → {cycle.end_date} • {cycle.flow}</span>
                    <button type="button" className="delete-cycle-button" onClick={() => deleteCycle(cycle.id)} disabled={!backendHealthy}>
                      {t.delete}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>{t.symptoms}</h3>
              <ul>
                {symptoms.map((symptom) => (
                  <li key={symptom.id}>
                    {symptom.date} • {symptom.type} ({symptom.severity})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

export default App;
