import { CheckCircle2, XCircle, AlertCircle, AlertTriangle, User, Building2, Phone, Users, RefreshCw } from 'lucide-react';

const STATUS_CONFIG = {
  valid: {
    icon: CheckCircle2,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/40',
    glow: '0 0 24px rgba(16,185,129,0.15)',
    label: 'VALID TICKET',
    desc: 'Participant is cleared for entry.',
  },
  already_used: {
    icon: AlertTriangle,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/40',
    glow: '0 0 24px rgba(245,158,11,0.15)',
    label: 'ALREADY USED',
    desc: 'This ticket has already been scanned.',
  },
  invalid: {
    icon: XCircle,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/40',
    glow: '0 0 24px rgba(239,68,68,0.15)',
    label: 'INVALID TICKET',
    desc: 'This ticket ID does not exist in the system.',
  },
  wrong_event: {
    icon: AlertCircle,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/40',
    glow: '0 0 24px rgba(249,115,22,0.15)',
    label: 'WRONG EVENT',
    desc: 'This ticket belongs to a different event.',
  },
};

function DataRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start gap-4 py-2 border-b border-slate-800/60 last:border-0">
      <span className="label-text shrink-0">{label}</span>
      <span className="font-mono text-sm text-slate-300 text-right">{value}</span>
    </div>
  );
}

export default function VerificationResult({ result, onMarkEntry, onScanAgain, marking }) {
  if (!result) return null;

  const config = STATUS_CONFIG[result.status] || STATUS_CONFIG.invalid;
  const Icon = config.icon;
  const isValid = result.status === 'valid';
  const { participant, event, team, ticket } = result;

  return (
    <div
      className={`border ${config.border} ${config.bg} animate-slide-up`}
      style={{ boxShadow: config.glow }}
    >
      {/* Status Header */}
      <div className={`flex items-center gap-3 p-5 border-b ${config.border}`}>
        <Icon size={28} className={config.color} />
        <div>
          <h2 className={`font-mono font-semibold tracking-widest text-sm uppercase ${config.color}`}>
            {config.label}
          </h2>
          <p className="text-slate-500 text-xs font-mono mt-0.5">{config.desc}</p>
        </div>
        {ticket?.ticketId && (
          <span className="ml-auto font-mono text-xs text-slate-600 bg-navy-950 px-2 py-1 border border-slate-800">
            #{ticket.ticketId}
          </span>
        )}
      </div>

      {/* Participant Details */}
      {participant && (
        <div className="p-5 border-b border-slate-800/60">
          <div className="flex items-center gap-2 mb-3">
            <User size={14} className="text-slate-500" />
            <span className="label-text">Participant</span>
          </div>
          <DataRow label="Name" value={participant.name} />
          <DataRow label="Email" value={participant.email} />
          <DataRow label="College" value={participant.college} />
          <DataRow label="Phone" value={participant.phone} />
        </div>
      )}

      {/* Event Details */}
      {event && (
        <div className="p-5 border-b border-slate-800/60">
          <div className="flex items-center gap-2 mb-3">
            <Building2 size={14} className="text-slate-500" />
            <span className="label-text">Event</span>
          </div>
          <DataRow label="Event" value={event.title} />
          <DataRow label="Type" value={event.eventType?.toUpperCase()} />
        </div>
      )}

      {/* Team Details (if team event) */}
      {team && (
        <div className="p-5 border-b border-slate-800/60">
          <div className="flex items-center gap-2 mb-3">
            <Users size={14} className="text-slate-500" />
            <span className="label-text">Team — {team.teamName}</span>
          </div>
          {team.members?.map((m, i) => (
            <DataRow key={i} label={`Member ${i + 1}`} value={m.name} />
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="p-5 flex flex-col sm:flex-row gap-3">
        {isValid && (
          <button
            onClick={onMarkEntry}
            disabled={marking}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {marking ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                Marking...
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                Confirm Entry
              </>
            )}
          </button>
        )}
        <button onClick={onScanAgain} className="btn-ghost flex-1">
          Scan Next
        </button>
      </div>
    </div>
  );
}
