import { useEffect, useRef, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  actions,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" ref={ref}>
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2>{title}</h2>
            {subtitle ? <p className="muted" style={{ marginTop: 4 }}>{subtitle}</p> : null}
          </div>
          <button className="btn quiet" onClick={onClose} aria-label="ዝጋ">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div style={{ marginTop: 14 }}>{children}</div>
        {actions ? <div className="modal-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="row-between"
      style={{
        background: 'none',
        border: 0,
        padding: '11px 0',
        width: '100%',
        textAlign: 'left',
        borderBottom: '1px solid var(--line)',
      }}
      aria-pressed={checked}
    >
      <span className="grow">
        <span style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem' }}>{label}</span>
        {description ? <span className="tiny" style={{ display: 'block' }}>{description}</span> : null}
      </span>
      <span
        aria-hidden="true"
        style={{
          width: 44,
          height: 26,
          borderRadius: 999,
          background: checked ? 'var(--brand)' : 'var(--surface-3)',
          border: `1px solid ${checked ? 'var(--brand)' : 'var(--line-strong)'}`,
          position: 'relative',
          flex: 'none',
          transition: 'background 160ms ease',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: checked ? 20 : 2,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: checked ? 'var(--brand-ink)' : 'var(--surface)',
            boxShadow: 'var(--shadow-sm)',
            transition: 'left 160ms ease',
          }}
        />
      </span>
    </button>
  );
}

export function Notice({
  tone = 'default',
  icon = 'info',
  children,
}: {
  tone?: 'default' | 'warn' | 'danger' | 'info' | 'success';
  icon?: IconName;
  children: ReactNode;
}) {
  return (
    <div className={`notice${tone === 'default' ? '' : ` ${tone}`}`}>
      <Icon name={icon} size={17} />
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({
  icon = 'note',
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Icon name={icon} size={30} />
      <strong style={{ fontSize: '0.92rem' }}>{title}</strong>
      {body ? <p className="muted" style={{ maxWidth: 320 }}>{body}</p> : null}
      {action}
    </div>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="stat">
      <span className="value">{value}</span>
      <span className="label">{label}</span>
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="segmented" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section style={{ marginTop: 18 }}>
      <div className="row-between" style={{ marginBottom: 8 }}>
        <h2 style={{ fontSize: '0.78rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-faint)' }}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
