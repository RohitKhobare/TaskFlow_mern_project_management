import { CalendarClock, CheckCircle2, LayoutDashboard, ListTodo } from 'lucide-react';
import Logo from './Logo.jsx';

const HIGHLIGHTS = [
  {
    icon: LayoutDashboard,
    title: 'One clear overview',
    text: 'See projects, tasks, deadlines and real progress at a glance.',
  },
  {
    icon: ListTodo,
    title: 'Tasks that stay organised',
    text: 'Prioritise work, update status and filter down to what matters now.',
  },
  {
    icon: CalendarClock,
    title: 'Never miss a deadline',
    text: 'Spot overdue and upcoming work before it becomes a problem.',
  },
];

export default function AuthShell({ children }) {
  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="auth-brand-top">
          <Logo light />
        </div>

        <div className="auth-brand-content">
          <span className="auth-eyebrow">
            <span className="auth-eyebrow-dot" />
            Smart project management
          </span>
          <h1>
            Plan clearly.
            <br />
            Ship calmly.
          </h1>
          <p className="auth-lead">
            TaskFlow brings your projects, tasks and deadlines into one focused workspace, so your
            team can spend less time chasing updates and more time doing the work.
          </p>

          <ul className="auth-highlights">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="auth-highlight-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-head">
              <span>
                <CheckCircle2 size={15} /> Weekly momentum
              </span>
              <span className="auth-preview-pill">Live workspace</span>
            </div>
            <div className="auth-preview-bars">
              {[38, 56, 44, 74, 62, 88, 70].map((height, index) => (
                <span key={index} style={{ height: `${height}%` }} />
              ))}
            </div>
            <div className="auth-preview-labels">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>
          </div>
        </div>

        <p className="auth-brand-foot">TaskFlow · Plan, prioritise and deliver.</p>
      </aside>

      <main className="auth-main">
        <div className="auth-mobile-logo">
          <Logo />
        </div>
        {children}
      </main>
    </div>
  );
}
